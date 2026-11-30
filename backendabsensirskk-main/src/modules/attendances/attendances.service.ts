import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, MoreThanOrEqual, QueryFailedError, Repository } from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import {
  Attendance,
  AttendanceStatus,
  AttendanceType,
  IntegrityFlags,
  WorkType,
} from './entities/attendance.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { ShiftTemplate } from '../shifts/entities/shift-template.entity';
import { Employee } from '../employees/entities/employee.entity';
import { LeaveRequest } from '../leaves/entities/leave-request.entity';
import { STORAGE_PORT, StoragePort } from '../storage/storage-port.interface';
import {
  detectImageMimeFromMagicBytes,
  MAX_UPLOAD_BYTES,
  reencodeImage,
} from '../storage/image-processing.util';
import { AuditService } from '../audit/audit.service';
import { haversineDistanceMeters } from '../../common/utils/geo';
import {
  combineJakartaDateTime,
  getJakartaDateString,
  previousJakartaDateString,
  isWorkDayAllowed,
} from '../../common/utils/jakarta-time';
import {
  computeShiftWindow,
  isWithinWindow,
  resolveEffectiveShift,
  ShiftCandidate,
} from './attendance-window.logic';
import {
  determineCheckInStatus,
  determineCheckOutStatus,
  isOutsideRadius,
} from './attendance-status.logic';
import { computeSpeedKmh, isSpeedAnomaly } from './speed-anomaly.logic';
import {
  INTEGRITY_VERIFIER_PORT,
  IntegrityVerifierPort,
} from './integrity/integrity-verifier-port.interface';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import {
  SyncAttendanceDto,
  SyncAttendanceItemDto,
} from './dto/sync-attendance.dto';
import { CorrectAttendanceDto } from './dto/correct-attendance.dto';
import { QueryAdminAttendancesDto } from './dto/query-admin-attendances.dto';

const MAX_ACCURACY_M = 500;
const TIME_DRIFT_THRESHOLD_MS = 5 * 60 * 1000;
const GENERIC_WARNING_MESSAGE = 'Absensi Anda ditandai untuk peninjauan';

export interface AttendanceResult {
  status: AttendanceStatus;
  serverTime: string;
  distanceM: number;
  warning?: true;
  message?: string;
}

export interface AttendanceSummary {
  hadir: number;
  totalHariKerja: number;
  menitKerja: number;
  targetMenit: number;
}

export interface SyncResult {
  succeeded: number;
  failed: Array<{ index: number; reason: string }>;
}

interface AttendanceInput {
  workType: WorkType;
  latitude: number;
  longitude: number;
  accuracyM: number;
  clientTime: string;
  note?: string;
  mockLocation: boolean;
  integrityToken?: string;
  mockAppsDetected?: string[];
}

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(ShiftTemplate)
    private readonly templateRepository: Repository<ShiftTemplate>,
    @InjectRepository(LeaveRequest)
    private readonly leaveRepository: Repository<LeaveRequest>,
    @Inject(STORAGE_PORT)
    private readonly storagePort: StoragePort,
    @Inject(INTEGRITY_VERIFIER_PORT)
    private readonly integrityVerifier: IntegrityVerifierPort,
    private readonly auditService: AuditService,
  ) {}

  async checkIn(
    employeeId: string,
    dto: CheckInDto,
    photo: Express.Multer.File | undefined,
  ): Promise<AttendanceResult> {
    const now = new Date();
    return this.processAttendance({
      employeeId,
      type: 'in',
      input: dto,
      referenceTime: now,
      serverTime: now,
      photoBuffer: photo?.buffer,
      offlineSync: false,
    });
  }

  async checkOut(
    employeeId: string,
    dto: CheckOutDto,
    photo: Express.Multer.File | undefined,
  ): Promise<AttendanceResult> {
    const now = new Date();
    return this.processAttendance({
      employeeId,
      type: 'out',
      input: dto,
      referenceTime: now,
      serverTime: now,
      photoBuffer: photo?.buffer,
      offlineSync: false,
    });
  }

  async sync(employeeId: string, dto: SyncAttendanceDto): Promise<SyncResult> {
    const receivedAt = new Date();
    const ordered = dto.items
      .map((item, index) => ({ item, index }))
      .sort(
        (a, b) =>
          new Date(a.item.clientTime).getTime() -
          new Date(b.item.clientTime).getTime(),
      );

    const result: SyncResult = { succeeded: 0, failed: [] };

    for (const { item, index } of ordered) {
      try {
        await this.processAttendance({
          employeeId,
          type: item.type,
          input: item,
          referenceTime: new Date(item.clientTime),
          serverTime: receivedAt,
          photoBuffer: this.decodeBase64Photo(item),
          offlineSync: true,
        });
        result.succeeded += 1;
      } catch (error) {
        result.failed.push({ index, reason: extractErrorMessage(error) });
      }
    }

    return result;
  }

  async myAttendances(
    employeeId: string,
    month: string,
  ): Promise<Attendance[]> {
    const [year, monthNum] = month.split('-').map(Number);
    const firstDay = `${month}-01`;
    const nextMonthDate = new Date(Date.UTC(year, monthNum, 1));
    const nextMonthFirstDay = nextMonthDate.toISOString().slice(0, 10);

    const from = combineJakartaDateTime(firstDay, '00:00:00');
    const to = combineJakartaDateTime(nextMonthFirstDay, '00:00:00');

    return this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employeeShift', 'employeeShift')
      .leftJoinAndSelect('employeeShift.template', 'template')
      .where('attendance.employee_id = :employeeId', { employeeId })
      .andWhere('attendance.server_time >= :from', { from })
      .andWhere('attendance.server_time < :to', { to })
      .orderBy('attendance.server_time', 'ASC')
      .getMany();
  }

  async mySummary(
    employeeId: string,
    month: string,
  ): Promise<AttendanceSummary> {
    const [year, monthNum] = month.split('-').map(Number);
    const firstDay = `${month}-01`;
    const nextMonthFirstDay = new Date(Date.UTC(year, monthNum, 1))
      .toISOString()
      .slice(0, 10);

    const shifts = await this.employeeShiftRepository
      .createQueryBuilder('employeeShift')
      .leftJoinAndSelect('employeeShift.template', 'template')
      .where('employeeShift.employee_id = :employeeId', { employeeId })
      .andWhere('employeeShift.date >= :firstDay', { firstDay })
      .andWhere('employeeShift.date < :nextMonthFirstDay', {
        nextMonthFirstDay,
      })
      .getMany();

    if (shifts.length === 0) {
      return { hadir: 0, totalHariKerja: 0, menitKerja: 0, targetMenit: 0 };
    }

    const attendances = await this.attendanceRepository.find({
      where: { employeeShiftId: In(shifts.map((s) => s.id)) },
    });
    const byShift = new Map<string, Attendance[]>();
    for (const attendance of attendances) {
      const list = byShift.get(attendance.employeeShiftId) ?? [];
      list.push(attendance);
      byShift.set(attendance.employeeShiftId, list);
    }

    let hadir = 0;
    let menitKerja = 0;
    let targetMenit = 0;

    for (const shift of shifts) {
      if (!shift.template) {
        continue;
      }
      const window = computeShiftWindow({
        employeeShiftId: shift.id,
        date: shift.date,
        startTime: shift.template.startTime,
        endTime: shift.template.endTime,
        toleranceInMin: shift.template.toleranceInMin,
        crossesMidnight: shift.template.crossesMidnight,
      });
      targetMenit += Math.round(
        (window.shiftEnd.getTime() - window.shiftStart.getTime()) / 60000,
      );

      const rows = byShift.get(shift.id) ?? [];
      const checkIn = rows.find((r) => r.type === 'in');
      const checkOut = rows.find((r) => r.type === 'out');
      if (checkIn) {
        hadir += 1;
      }
      if (checkIn && checkOut) {
        menitKerja += Math.round(
          (checkOut.serverTime.getTime() - checkIn.serverTime.getTime()) /
            60000,
        );
      }
    }

    return { hadir, totalHariKerja: shifts.length, menitKerja, targetMenit };
  }

  async adminList(query: QueryAdminAttendancesDto): Promise<Attendance[]> {
    const qb = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employee', 'employee')
      .leftJoinAndSelect('attendance.employeeShift', 'employeeShift')
      .leftJoinAndSelect('employeeShift.template', 'template');

    if (query.flagged === 'true') {
      qb.andWhere('attendance.integrity_flags IS NOT NULL');
    }
    if (query.date) {
      qb.andWhere('employeeShift.date = :date', { date: query.date });
    }
    if (query.from && query.to && query.from > query.to) {
      throw new BadRequestException(
        'Tanggal awal tidak boleh setelah tanggal akhir',
      );
    }
    if (query.from) {
      qb.andWhere('employeeShift.date >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('employeeShift.date <= :to', { to: query.to });
    }
    if (query.categoryId) {
      qb.andWhere('employee.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    return qb.orderBy('attendance.server_time', 'DESC').getMany();
  }

  /**
   * Lokasi kerja milik pegawai yang sedang login (titik acuan geofence).
   * Mengembalikan `location: null` bila admin belum menetapkan lokasi kerja.
   */
  async myWorkLocation(employeeId: string): Promise<{
    location: {
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      radiusMeters: number;
    } | null;
  }> {
    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
      relations: ['workLocation'],
    });
    if (!employee) {
      throw new NotFoundException('Employee tidak ditemukan');
    }
    const loc = employee.workLocation;
    if (!loc) {
      return { location: null };
    }
    return {
      location: {
        id: loc.id,
        name: loc.name,
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
        radiusMeters: loc.radiusMeters,
      },
    };
  }

  async correct(
    id: string,
    dto: CorrectAttendanceDto,
    actorId: string,
    ip: string | null,
  ): Promise<Attendance> {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
    });
    if (!attendance) {
      throw new NotFoundException('Attendance tidak ditemukan');
    }

    const before = { status: attendance.status, note: attendance.note };
    attendance.status = dto.status;
    if (dto.note !== undefined) {
      attendance.note = dto.note;
    }
    const saved = await this.attendanceRepository.save(attendance);

    await this.auditService.record({
      actorId,
      action: 'attendance.correct',
      entity: 'attendance',
      entityId: id,
      before,
      after: { status: saved.status, note: saved.note },
      ip,
    });

    return saved;
  }

  async review(
    id: string,
    status: 'valid' | 'suspicious',
    actorId: string,
  ): Promise<Attendance> {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
    });
    if (!attendance) {
      throw new NotFoundException('Attendance tidak ditemukan');
    }

    const before = { reviewStatus: attendance.reviewStatus };
    attendance.reviewStatus = status;
    attendance.reviewedBy = actorId;
    attendance.reviewedAt = new Date();
    const saved = await this.attendanceRepository.save(attendance);

    await this.auditService.record({
      actorId,
      action: 'attendance.review',
      entity: 'attendance',
      entityId: id,
      before,
      after: { reviewStatus: saved.reviewStatus },
      ip: null,
    });

    return saved;
  }

  private decodeBase64Photo(item: SyncAttendanceItemDto): Buffer {
    return Buffer.from(item.photoBase64, 'base64');
  }

  private async processAttendance(params: {
    employeeId: string;
    type: AttendanceType;
    input: AttendanceInput;
    referenceTime: Date;
    serverTime: Date;
    photoBuffer: Buffer | undefined;
    offlineSync: boolean;
  }): Promise<AttendanceResult> {
    const {
      employeeId,
      type,
      input,
      referenceTime,
      serverTime,
      photoBuffer,
      offlineSync,
    } = params;

    const shift = await this.resolveEffectiveShiftOrThrow(
      employeeId,
      referenceTime,
      (input as any).shiftTemplateId,
    );
    if (!isWorkDayAllowed(shift.workDays, referenceTime)) {
      throw new UnprocessableEntityException(
        'Shift ini tidak beroperasi pada hari ini',
      );
    }
    const window = computeShiftWindow(shift);

    if (type === 'in') {
      const existingIn = await this.attendanceRepository.findOne({
        where: { employeeShiftId: shift.employeeShiftId, type: 'in' },
      });
      if (existingIn) {
        throw new ConflictException('Sudah check-in untuk shift ini');
      }
      if (
        !isWithinWindow(referenceTime, window.checkInStart, window.checkInEnd)
      ) {
        throw new UnprocessableEntityException(
          'Di luar jendela waktu check-in untuk shift ini',
        );
      }
    } else {
      const existingIn = await this.attendanceRepository.findOne({
        where: { employeeShiftId: shift.employeeShiftId, type: 'in' },
      });
      if (!existingIn) {
        throw new ConflictException('Belum check-in untuk shift ini');
      }
      if (
        !isWithinWindow(referenceTime, window.checkOutStart, window.checkOutEnd)
      ) {
        throw new UnprocessableEntityException(
          'Di luar jendela waktu check-out untuk shift ini',
        );
      }
      const existingOut = await this.attendanceRepository.findOne({
        where: { employeeShiftId: shift.employeeShiftId, type: 'out' },
      });
      if (existingOut) {
        throw new ConflictException('Sudah check-out untuk shift ini');
      }
    }

    const employee = await this.getEmployeeWithLocationOrThrow(employeeId);
    const dutyCoords =
      input.workType === 'dinas_luar'
        ? await this.resolveApprovedDutyCoords(
            employee.nip,
            getJakartaDateString(referenceTime),
          )
        : null;
    const distanceM = dutyCoords
      ? haversineDistanceMeters(
          input.latitude,
          input.longitude,
          dutyCoords.latitude,
          dutyCoords.longitude,
        )
      : this.computeDistance(input, employee);

    this.assertNoteWhenOutsideRadius(
      distanceM,
      employee.workLocation!.radiusMeters,
      input.note,
    );
    this.assertAccuracy(input.accuracyM);

    const status =
      type === 'in'
        ? determineCheckInStatus(
            distanceM,
            employee.workLocation!.radiusMeters,
            referenceTime,
            window.shiftStart,
            shift.toleranceInMin,
          )
        : determineCheckOutStatus(
            distanceM,
            employee.workLocation!.radiusMeters,
            referenceTime,
            window.shiftEnd,
          );

    return this.persist({
      employeeId,
      employeeShiftId: shift.employeeShiftId,
      type,
      input,
      serverTime,
      distanceM,
      status,
      photoBuffer,
      offlineSync,
    });
  }

  private async resolveEffectiveShiftOrThrow(
    employeeId: string,
    referenceTime: Date,
    inputShiftTemplateId?: string,
  ): Promise<ShiftCandidate> {
    const referenceDate = getJakartaDateString(referenceTime);
    const previousDate = previousJakartaDateString(referenceDate);

    if (inputShiftTemplateId) {
      const template = await this.templateRepository.findOne({
        where: [{ id: inputShiftTemplateId }, { name: inputShiftTemplateId }],
      });
      if (template) {
        await this.employeeShiftRepository.upsert(
          { employeeId, templateId: template.id, date: referenceDate },
          { conflictPaths: ['employeeId', 'date'] },
        );
        const row = await this.employeeShiftRepository.findOne({
          where: { employeeId, date: referenceDate },
          relations: ['template'],
        });
        if (row && row.template) {
          return {
            employeeShiftId: row.id,
            date: row.date,
            startTime: row.template.startTime,
            endTime: row.template.endTime,
            toleranceInMin: row.template.toleranceInMin,
            crossesMidnight: row.template.crossesMidnight,
            workDays: row.template.workDays,
          };
        }
      }
    }

    const [todayRow, yesterdayRow] = await Promise.all([
      this.employeeShiftRepository.findOne({
        where: { employeeId, date: referenceDate },
        relations: ['template'],
      }),
      this.employeeShiftRepository.findOne({
        where: { employeeId, date: previousDate },
        relations: ['template'],
      }),
    ]);

    const toCandidate = (row: EmployeeShift | null): ShiftCandidate | null => {
      if (!row || !row.template) {
        return null;
      }
      return {
        employeeShiftId: row.id,
        date: row.date,
        startTime: row.template.startTime,
        endTime: row.template.endTime,
        toleranceInMin: row.template.toleranceInMin,
        crossesMidnight: row.template.crossesMidnight,
        workDays: row.template.workDays,
      };
    };

    const effective = resolveEffectiveShift(
      referenceTime,
      toCandidate(todayRow),
      toCandidate(yesterdayRow),
    );
    if (effective) {
      return effective;
    }

    const autoAssigned = await this.autoAssignShift(
      employeeId,
      referenceTime,
      inputShiftTemplateId,
    );
    if (!autoAssigned) {
      throw new NotFoundException(
        'Tidak ada jadwal shift yang cocok untuk jam ini',
      );
    }
    return autoAssigned;
  }

  private async autoAssignShift(
    employeeId: string,
    referenceTime: Date,
    preferredTemplateId?: string,
  ): Promise<ShiftCandidate | null> {
    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
    });

    let templates: ShiftTemplate[] = [];
    if (preferredTemplateId) {
      const preferred = await this.templateRepository.findOne({
        where: { id: preferredTemplateId, active: true },
      });
      if (preferred) templates = [preferred];
    }

    if (!templates.length) {
      if (!employee?.categoryId) {
        return null;
      }
      templates = await this.templateRepository.find({
        where: { categoryId: employee.categoryId, active: true },
      });
    }

    if (!templates.length) {
      return null;
    }

    const referenceDate = getJakartaDateString(referenceTime);
    const previousDate = previousJakartaDateString(referenceDate);

    for (const date of [referenceDate, previousDate]) {
      for (const template of templates) {
        const candidate: ShiftCandidate = {
          employeeShiftId: '',
          date,
          startTime: template.startTime,
          endTime: template.endTime,
          toleranceInMin: template.toleranceInMin,
          crossesMidnight: template.crossesMidnight,
          workDays: template.workDays,
        };
        const window = computeShiftWindow(candidate);
        if (
          !isWithinWindow(
            referenceTime,
            window.checkInStart,
            window.checkOutEnd,
          )
        ) {
          continue;
        }
        await this.employeeShiftRepository.upsert(
          { employeeId, templateId: template.id, date },
          { conflictPaths: ['employeeId', 'date'] },
        );
        const row = await this.employeeShiftRepository.findOneOrFail({
          where: { employeeId, date },
        });
        return { ...candidate, employeeShiftId: row.id };
      }
    }

    return null;
  }

  private async getEmployeeWithLocationOrThrow(
    employeeId: string,
  ): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
      relations: ['workLocation'],
    });
    if (!employee) {
      throw new NotFoundException('Employee tidak ditemukan');
    }
    if (!employee.workLocation) {
      throw new BadRequestException(
        'Pegawai belum memiliki lokasi kerja yang ditetapkan. Hubungi admin untuk mengatur lokasi kerja sebelum bisa melakukan absensi.',
      );
    }
    return employee;
  }

  private async resolveApprovedDutyCoords(
    nip: string,
    date: string,
  ): Promise<{ latitude: number; longitude: number } | null> {
    const approved = await this.leaveRepository.find({
      where: {
        nip,
        status: 'APPROVED',
        startDate: LessThanOrEqual(date),
        endDate: MoreThanOrEqual(date),
      },
      order: { createdAt: 'DESC' },
    });

    for (const lv of approved) {
      const isDuty =
        lv.type.toLowerCase().includes('dinas') ||
        lv.reason.toLowerCase().includes('lokasi:');
      if (!isDuty) continue;

      const match = lv.reason.match(
        /\[GPS:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\]/i,
      );
      if (match) {
        const latitude = Number(match[1]);
        const longitude = Number(match[2]);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
          return { latitude, longitude };
        }
      }
    }
    return null;
  }

  private computeDistance(input: AttendanceInput, employee: Employee): number {
    return haversineDistanceMeters(
      input.latitude,
      input.longitude,
      Number(employee.workLocation!.latitude),
      Number(employee.workLocation!.longitude),
    );
  }

  private assertNoteWhenOutsideRadius(
    distanceM: number,
    radiusM: number,
    note: string | undefined,
  ): void {
    if (
      isOutsideRadius(distanceM, radiusM) &&
      (!note || note.trim().length === 0)
    ) {
      throw new BadRequestException(
        'Catatan wajib diisi jika berada di luar radius lokasi kerja',
      );
    }
  }

  private assertAccuracy(accuracyM: number): void {
    if (accuracyM > MAX_ACCURACY_M) {
      throw new UnprocessableEntityException(
        'Akurasi GPS buruk, coba lagi di tempat terbuka',
      );
    }
  }

  private async persist(params: {
    employeeId: string;
    employeeShiftId: string;
    type: AttendanceType;
    input: AttendanceInput;
    serverTime: Date;
    distanceM: number;
    status: AttendanceStatus;
    photoBuffer: Buffer | undefined;
    offlineSync: boolean;
  }): Promise<AttendanceResult> {
    const {
      employeeId,
      employeeShiftId,
      type,
      input,
      serverTime,
      distanceM,
      status,
      photoBuffer,
      offlineSync,
    } = params;

    if (!photoBuffer) {
      throw new BadRequestException('Foto selfie wajib diunggah');
    }
    if (photoBuffer.length > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('Ukuran foto melebihi batas 5MB');
    }
    const detectedMime = detectImageMimeFromMagicBytes(photoBuffer);
    if (!detectedMime) {
      throw new BadRequestException('Format foto harus JPEG atau PNG');
    }
    const reencoded = await reencodeImage(photoBuffer);
    const photoUrl = await this.storagePort.upload(reencoded, 'image/jpeg');

    const clientTimeDate = new Date(input.clientTime);

    const flags: IntegrityFlags = {};
    let isSuspicious = false;

    if (
      Math.abs(serverTime.getTime() - clientTimeDate.getTime()) >
      TIME_DRIFT_THRESHOLD_MS
    ) {
      flags.timeDrift = true;
      isSuspicious = true;
    }
    if (input.mockLocation === true) {
      flags.mockLocation = true;
      isSuspicious = true;
    }
    if (input.accuracyM === 0) {
      flags.accuracyZero = true;
      isSuspicious = true;
    }
    if (input.mockAppsDetected && input.mockAppsDetected.length > 0) {
      flags.mockApps = input.mockAppsDetected;
      isSuspicious = true;
    }
    if (offlineSync) {
      flags.offlineSync = true;
    }
    if (input.integrityToken) {
      const verifyResult = await this.integrityVerifier.verify(
        input.integrityToken,
      );
      if (verifyResult.skipped) {
        flags.integritySkipped = true;
      } else if (verifyResult.failed) {
        flags.integrityFailed = true;
        flags.integrityVerdict = verifyResult.verdict;
        isSuspicious = true;
      } else {
        flags.integrityVerdict = verifyResult.verdict;
      }
    }

    const speedFlag = await this.checkSpeedAnomaly(
      employeeId,
      input.latitude,
      input.longitude,
      clientTimeDate,
    );
    if (speedFlag) {
      flags.speedAnomaly = speedFlag;
      isSuspicious = true;
    }

    const hasStoredFlags = Object.keys(flags).length > 0;
    const hasWarning = isSuspicious;

    try {
      await this.attendanceRepository.insert({
        employeeId,
        employeeShiftId,
        type,
        workType: input.workType,
        serverTime,
        clientTime: clientTimeDate,
        latitude: input.latitude.toString(),
        longitude: input.longitude.toString(),
        accuracyM: input.accuracyM,
        distanceM,
        status,
        note: input.note ?? null,
        integrityFlags: (hasStoredFlags
          ? flags
          : null) as QueryDeepPartialEntity<IntegrityFlags>,
        photoUrl,
        syncedOffline: offlineSync,
      });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        throw new ConflictException(
          `Sudah ${type === 'in' ? 'check-in' : 'check-out'} untuk shift ini`,
        );
      }
      throw error;
    }

    return {
      status,
      serverTime: serverTime.toISOString(),
      distanceM,
      ...(hasWarning
        ? { warning: true as const, message: GENERIC_WARNING_MESSAGE }
        : {}),
    };
  }

  private async checkSpeedAnomaly(
    employeeId: string,
    lat: number,
    lng: number,
    clientTime: Date,
  ): Promise<{ kmh: number; prevAttendanceId: string } | null> {
    const previous = await this.attendanceRepository.findOne({
      where: { employeeId },
      order: { serverTime: 'DESC' },
    });
    if (!previous) {
      return null;
    }

    const kmh = computeSpeedKmh(
      Number(previous.latitude),
      Number(previous.longitude),
      previous.clientTime,
      lat,
      lng,
      clientTime,
    );
    if (!isSpeedAnomaly(kmh)) {
      return null;
    }
    return { kmh, prevAttendanceId: previous.id };
  }
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof HttpException) {
    const response = error.getResponse();
    if (
      typeof response === 'object' &&
      response !== null &&
      'message' in response
    ) {
      const message = (response as { message: string | string[] }).message;
      return Array.isArray(message) ? message.join(', ') : message;
    }
    return error.message;
  }
  return 'Kesalahan tak terduga';
}