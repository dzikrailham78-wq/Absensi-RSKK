import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Attendance } from '../../attendances/entities/attendance.entity';
import { EmployeeShift } from '../entities/employee-shift.entity';
import { Employee } from '../../employees/entities/employee.entity';
import { ShiftTemplate } from '../entities/shift-template.entity';
import { ShiftCategory } from '../entities/shift-category.entity';
import { WorkLocation } from '../entities/work-location.entity';
import { AuditService } from '../../audit/audit.service';
import { getJakartaDateString } from '../../../common/utils/jakarta-time';
import { BulkAssignDto } from './dto/bulk-assign.dto';
import { GenerateRosterDto } from './dto/generate-roster.dto';
import { QueryRosterDto } from './dto/query-roster.dto';
import {
  AssignmentCandidate,
  daysBetweenInclusive,
  enumerateBusinessDays,
  GENERATE_MAX_RANGE_DAYS,
  ME_SHIFTS_MAX_RANGE_DAYS,
  validateAssignmentItem,
} from './roster.logic';

export interface BulkAssignResult {
  succeeded: number;
  failed: Array<{ index: number; reason: string }>;
}

export interface GenerateRosterResult {
  createdCount: number;
  skippedExistingCount: number;
  employeeCount: number;
  businessDayCount: number;
}

@Injectable()
export class RosterService {
  constructor(
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(ShiftTemplate)
    private readonly templateRepository: Repository<ShiftTemplate>,
    @InjectRepository(ShiftCategory)
    private readonly categoryRepository: Repository<ShiftCategory>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly auditService: AuditService,
  ) {}

  async myAvailableTemplates(employeeId: string): Promise<{
    category: Pick<ShiftCategory, 'id' | 'name' | 'schedulingMode'>;
    workLocation: Pick<
      WorkLocation,
      'id' | 'name' | 'latitude' | 'longitude' | 'radiusMeters'
    > | null;
    templates: ShiftTemplate[];
  }> {
    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
      relations: ['workLocation'],
    });
    if (!employee?.categoryId) {
      throw new BadRequestException('Employee belum memiliki kategori shift');
    }
    const category = await this.categoryRepository.findOne({
      where: { id: employee.categoryId },
    });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }
    const templates = await this.templateRepository.find({
      where: { categoryId: category.id, active: true },
      order: { startTime: 'ASC' },
    });
    return {
      category: {
        id: category.id,
        name: category.name,
        schedulingMode: category.schedulingMode,
      },
      workLocation: employee.workLocation
        ? {
            id: employee.workLocation.id,
            name: employee.workLocation.name,
            latitude: employee.workLocation.latitude,
            longitude: employee.workLocation.longitude,
            radiusMeters: employee.workLocation.radiusMeters,
          }
        : null,
      templates,
    };
  }

  async selectShift(
    employeeId: string,
    templateId: string,
    actorId: string,
    ip: string | null,
  ): Promise<EmployeeShift> {
    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
    });
    if (!employee?.categoryId) {
      throw new BadRequestException('Employee belum memiliki kategori shift');
    }
    const category = await this.categoryRepository.findOne({
      where: { id: employee.categoryId },
    });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }
    const template = await this.templateRepository.findOne({
      where: { id: templateId, categoryId: category.id, active: true },
    });
    if (!template) {
      throw new BadRequestException(
        'Shift template tidak valid untuk kategori Anda',
      );
    }

    const date = getJakartaDateString(new Date());
    const existing = await this.employeeShiftRepository.findOne({
      where: { employeeId, date },
    });
    if (existing && existing.templateId === templateId) {
      return this.employeeShiftRepository.findOneOrFail({
        where: { employeeId, date },
        relations: ['template'],
      });
    }
    if (existing) {
      const alreadyAttended = await this.attendanceRepository.exists({
        where: { employeeShiftId: existing.id },
      });
      if (alreadyAttended) {
        throw new ConflictException(
          'Sudah ada absensi untuk shift hari ini, tidak bisa ganti shift',
        );
      }
    }

    await this.employeeShiftRepository.upsert(
      { employeeId, templateId, date },
      { conflictPaths: ['employeeId', 'date'] },
    );

    await this.auditService.record({
      actorId,
      action: existing ? 'roster.self_reassign' : 'roster.self_assign',
      entity: 'employee_shift',
      entityId: employeeId,
      before: existing
        ? { date: existing.date, templateId: existing.templateId }
        : null,
      after: { date, templateId },
      ip,
    });

    return this.employeeShiftRepository.findOneOrFail({
      where: { employeeId, date },
      relations: ['template'],
    });
  }

  async bulkAssign(
    dto: BulkAssignDto,
    actorId: string,
    ip: string | null,
  ): Promise<BulkAssignResult> {
    const employeeIds = [...new Set(dto.assignments.map((a) => a.employeeId))];
    const templateIds = [...new Set(dto.assignments.map((a) => a.templateId))];

    const employees = await this.employeeRepository.find({
      where: { id: In(employeeIds) },
    });
    const templates = await this.templateRepository.find({
      where: { id: In(templateIds) },
    });
    const employeeMap = new Map(employees.map((e) => [e.id, e]));
    const templateMap = new Map(templates.map((t) => [t.id, t]));

    const existing = await this.employeeShiftRepository.find({
      where: { employeeId: In(employeeIds) },
    });
    const existingMap = new Map(
      existing.map((e) => [`${e.employeeId}|${e.date}`, e]),
    );

    const result: BulkAssignResult = { succeeded: 0, failed: [] };

    for (const [index, item] of dto.assignments.entries()) {
      const candidate: AssignmentCandidate = {
        employee: employeeMap.get(item.employeeId) ?? null,
        template: templateMap.get(item.templateId) ?? null,
      };
      const reason = validateAssignmentItem(candidate);
      if (reason) {
        result.failed.push({ index, reason });
        continue;
      }

      const key = `${item.employeeId}|${item.date}`;
      const previous = existingMap.get(key);

      await this.employeeShiftRepository.upsert(
        {
          employeeId: item.employeeId,
          templateId: item.templateId,
          date: item.date,
        },
        { conflictPaths: ['employeeId', 'date'] },
      );

      await this.auditService.record({
        actorId,
        action: previous ? 'roster.reassign' : 'roster.assign',
        entity: 'employee_shift',
        entityId: item.employeeId,
        before: previous
          ? { date: previous.date, templateId: previous.templateId }
          : null,
        after: { date: item.date, templateId: item.templateId },
        ip,
      });

      result.succeeded += 1;
    }

    return result;
  }

  async generate(
    dto: GenerateRosterDto,
    actorId: string,
    ip: string | null,
  ): Promise<GenerateRosterResult> {
    const category = await this.categoryRepository.findOne({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }
    if (category.schedulingMode !== 'fixed') {
      throw new BadRequestException(
        'Generate roster hanya untuk kategori scheduling_mode=fixed',
      );
    }

    if (dto.from > dto.to) {
      throw new BadRequestException('from harus <= to');
    }
    if (daysBetweenInclusive(dto.from, dto.to) > GENERATE_MAX_RANGE_DAYS) {
      throw new BadRequestException(
        `Rentang tanggal maksimal ${GENERATE_MAX_RANGE_DAYS} hari`,
      );
    }

    const activeTemplates = await this.templateRepository.find({
      where: { categoryId: dto.categoryId, active: true },
    });
    if (activeTemplates.length === 0) {
      throw new BadRequestException(
        'Kategori ini belum punya shift template aktif',
      );
    }
    if (activeTemplates.length > 1) {
      throw new BadRequestException(
        'Kategori fixed harus punya tepat 1 shift template aktif, saat ini ada ' +
          activeTemplates.length,
      );
    }
    const template = activeTemplates[0];

    const employees = await this.employeeRepository.find({
      where: { categoryId: dto.categoryId, active: true },
    });
    const businessDays = enumerateBusinessDays(dto.from, dto.to);

    if (employees.length === 0 || businessDays.length === 0) {
      return {
        createdCount: 0,
        skippedExistingCount: 0,
        employeeCount: employees.length,
        businessDayCount: businessDays.length,
      };
    }

    const employeeIds = employees.map((e) => e.id);
    const existing = await this.employeeShiftRepository.find({
      where: { employeeId: In(employeeIds), date: In(businessDays) },
    });
    const existingKeys = new Set(
      existing.map((e) => `${e.employeeId}|${e.date}`),
    );

    const rowsToInsert: Array<{
      employeeId: string;
      templateId: string;
      date: string;
    }> = [];
    let skippedExistingCount = 0;
    for (const employee of employees) {
      for (const date of businessDays) {
        const key = `${employee.id}|${date}`;
        if (existingKeys.has(key)) {
          skippedExistingCount += 1;
          continue;
        }
        rowsToInsert.push({
          employeeId: employee.id,
          templateId: template.id,
          date,
        });
      }
    }

    if (rowsToInsert.length > 0) {
      await this.employeeShiftRepository.insert(rowsToInsert);
    }

    await this.auditService.record({
      actorId,
      action: 'roster.generate',
      entity: 'shift_category',
      entityId: category.id,
      before: null,
      after: {
        from: dto.from,
        to: dto.to,
        templateId: template.id,
        createdCount: rowsToInsert.length,
        skippedExistingCount,
        employeeCount: employees.length,
      },
      ip,
    });

    return {
      createdCount: rowsToInsert.length,
      skippedExistingCount,
      employeeCount: employees.length,
      businessDayCount: businessDays.length,
    };
  }

  async remove(
    employeeId: string,
    date: string,
    actorId: string,
    ip: string | null,
  ): Promise<void> {
    const existing = await this.employeeShiftRepository.findOne({
      where: { employeeId, date },
    });
    if (!existing) {
      throw new NotFoundException('Roster tidak ditemukan');
    }

    await this.employeeShiftRepository.delete({ id: existing.id });

    await this.auditService.record({
      actorId,
      action: 'roster.delete',
      entity: 'employee_shift',
      entityId: employeeId,
      before: { date: existing.date, templateId: existing.templateId },
      after: null,
      ip,
    });
  }

  async list(query: QueryRosterDto): Promise<EmployeeShift[]> {
    if (query.from > query.to) {
      throw new BadRequestException('from harus <= to');
    }

    const qb = this.employeeShiftRepository
      .createQueryBuilder('shift')
      .leftJoinAndSelect('shift.employee', 'employee')
      .leftJoinAndSelect('shift.template', 'template')
      .where('shift.date BETWEEN :from AND :to', {
        from: query.from,
        to: query.to,
      });

    if (query.categoryId) {
      qb.andWhere('employee.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    return qb.orderBy('shift.date', 'ASC').getMany();
  }

  async myShifts(
    employeeId: string,
    from: string,
    to: string,
  ): Promise<EmployeeShift[]> {
    if (from > to) {
      throw new BadRequestException('from harus <= to');
    }
    if (daysBetweenInclusive(from, to) > ME_SHIFTS_MAX_RANGE_DAYS) {
      throw new BadRequestException(
        `Rentang tanggal maksimal ${ME_SHIFTS_MAX_RANGE_DAYS} hari`,
      );
    }

    return this.employeeShiftRepository.find({
      where: { employeeId, date: In(enumerateInclusiveDates(from, to)) },
      relations: ['template'],
      order: { date: 'ASC' },
    });
  }
}

function enumerateInclusiveDates(from: string, to: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor.getTime() <= end.getTime()) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
