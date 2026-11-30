import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DailyReport } from './entities/daily-report.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { STORAGE_PORT, StoragePort } from '../storage/storage-port.interface';
import {
  detectImageMimeFromMagicBytes,
  MAX_UPLOAD_BYTES,
  reencodeImage,
} from '../storage/image-processing.util';
import { isFutureJakartaDate } from './daily-report-date.logic';
import { CreateDailyReportDto } from './dto/create-daily-report.dto';
import { UpdateDailyReportDto } from './dto/update-daily-report.dto';
import { QueryAdminDailyReportsDto } from './dto/query-admin-daily-reports.dto';
import { RejectDailyReportDto } from './dto/reject-daily-report.dto';

export const MAX_REPORT_PHOTOS = 3;
const MAX_TOTAL_REPORT_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface EmployeeSummary {
  id: string;
  nip: string;
  name: string;
  categoryId: string | null;
}

export interface AdminDailyReportsResult {
  reports: Array<{
    id: string;
    date: string;
    title: string;
    startTime: string;
    endTime: string;
    content: string;
    verified: boolean;
    status: string;
    rejectionReason: string | null;
    photos: string[] | null;
    createdAt: Date;
    updatedAt: Date;
    employee: EmployeeSummary;
  }>;
  notSubmitted: EmployeeSummary[];
}

@Injectable()
export class DailyReportsService {
  constructor(
    @InjectRepository(DailyReport)
    private readonly dailyReportRepository: Repository<DailyReport>,
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    @Inject(STORAGE_PORT)
    private readonly storagePort: StoragePort,
  ) {}

  async create(
    employeeId: string,
    dto: CreateDailyReportDto,
    photos: Express.Multer.File[] | undefined,
  ): Promise<DailyReport> {
    if (isFutureJakartaDate(dto.date, new Date())) {
      throw new BadRequestException(
        'Tanggal laporan tidak boleh di masa depan',
      );
    }

    const photoUrls = await this.processAndUploadPhotos(photos);

    const report = this.dailyReportRepository.create({
      employeeId,
      date: dto.date,
      title: dto.title,
      startTime: dto.startTime,
      endTime: dto.endTime,
      content: dto.content,
      photos: photoUrls.length > 0 ? photoUrls : null,
    });
    return this.dailyReportRepository.save(report);
  }

  async update(
    employeeId: string,
    id: string,
    dto: UpdateDailyReportDto,
    photos: Express.Multer.File[] | undefined,
  ): Promise<DailyReport> {
    const report = await this.findOwnOrThrow(employeeId, id);

    const hasNewPhotos = !!photos && photos.length > 0;
    if (
      dto.date === undefined &&
      dto.title === undefined &&
      dto.startTime === undefined &&
      dto.endTime === undefined &&
      dto.content === undefined &&
      !hasNewPhotos
    ) {
      throw new BadRequestException('Tidak ada perubahan yang dikirim');
    }

    if (dto.date !== undefined) {
      report.date = dto.date;
    }
    if (dto.title !== undefined) {
      report.title = dto.title;
    }
    if (dto.startTime !== undefined) {
      report.startTime = dto.startTime;
    }
    if (dto.endTime !== undefined) {
      report.endTime = dto.endTime;
    }
    if (dto.content !== undefined) {
      report.content = dto.content;
    }
    if (hasNewPhotos) {
      report.photos = await this.processAndUploadPhotos(photos);
    }
    return this.dailyReportRepository.save(report);
  }

  async delete(employeeId: string, id: string): Promise<void> {
    const report = await this.findOwnOrThrow(employeeId, id);
    await this.dailyReportRepository.remove(report);
  }

  async verify(id: string): Promise<DailyReport> {
    const report = await this.dailyReportRepository.findOne({
      where: { id },
    });
    if (!report) {
      throw new NotFoundException('Laporan tidak ditemukan');
    }
    report.verified = true;
    report.status = 'VERIFIED';
    report.rejectionReason = null;
    return this.dailyReportRepository.save(report);
  }

  async reject(id: string, dto: RejectDailyReportDto): Promise<DailyReport> {
    const report = await this.dailyReportRepository.findOne({
      where: { id },
    });
    if (!report) {
      throw new NotFoundException('Laporan tidak ditemukan');
    }
    report.verified = false;
    report.status = 'REJECTED';
    report.rejectionReason = dto.reason || 'Laporan ditolak oleh atasan.';
    return this.dailyReportRepository.save(report);
  }

  private async findOwnOrThrow(
    employeeId: string,
    id: string,
  ): Promise<DailyReport> {
    const report = await this.dailyReportRepository.findOne({
      where: { id, employeeId },
    });
    if (!report) {
      throw new NotFoundException('Laporan tidak ditemukan');
    }
    return report;
  }

  async myReports(employeeId: string, month: string): Promise<DailyReport[]> {
    const [year, monthNum] = month.split('-').map(Number);
    const firstDay = `${month}-01`;
    const nextMonthFirstDay = new Date(Date.UTC(year, monthNum, 1))
      .toISOString()
      .slice(0, 10);

    return this.dailyReportRepository
      .createQueryBuilder('report')
      .where('report.employee_id = :employeeId', { employeeId })
      .andWhere('report.date >= :from', { from: firstDay })
      .andWhere('report.date < :to', { to: nextMonthFirstDay })
      .orderBy('report.date', 'ASC')
      .getMany();
  }

  async adminList(
    query: QueryAdminDailyReportsDto,
  ): Promise<AdminDailyReportsResult> {
    const qb = this.dailyReportRepository
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.employee', 'employee');

    if (query.date) {
      qb.andWhere('report.date = :date', { date: query.date });
    }
    if (query.from && query.to && query.from > query.to) {
      throw new BadRequestException(
        'Tanggal awal tidak boleh setelah tanggal akhir',
      );
    }
    if (query.from) {
      qb.andWhere('report.date >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('report.date <= :to', { to: query.to });
    }
    if (query.categoryId) {
      qb.andWhere('employee.category_id = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    const reports = await qb
      .orderBy('report.date', 'DESC')
      .addOrderBy('employee.name', 'ASC')
      .getMany();

    return {
      reports: reports.map((report) => ({
        id: report.id,
        date: report.date,
        title: report.title,
        startTime: report.startTime,
        endTime: report.endTime,
        content: report.content,
        verified: report.verified,
        status: report.status,
        rejectionReason: report.rejectionReason,
        photos: report.photos,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        employee: toEmployeeSummary(report.employee!),
      })),
      notSubmitted: query.date
        ? await this.findNotSubmitted(query.date, query.categoryId)
        : [],
    };
  }

  private async findNotSubmitted(
    date: string,
    categoryId?: string,
  ): Promise<EmployeeSummary[]> {
    const qb = this.employeeShiftRepository
      .createQueryBuilder('shift')
      .innerJoinAndSelect('shift.employee', 'employee')
      .leftJoin(
        DailyReport,
        'report',
        'report.employee_id = shift.employee_id AND report.date = shift.date',
      )
      .where('shift.date = :date', { date })
      .andWhere('report.id IS NULL');

    if (categoryId) {
      qb.andWhere('employee.category_id = :categoryId', { categoryId });
    }

    const rows = await qb.orderBy('employee.name', 'ASC').getMany();
    return rows
      .filter((row) => !!row.employee)
      .map((row) => toEmployeeSummary(row.employee!));
  }

  private async processAndUploadPhotos(
    photos: Express.Multer.File[] | undefined,
  ): Promise<string[]> {
    if (!photos || photos.length === 0) {
      return [];
    }
    if (photos.length > MAX_REPORT_PHOTOS) {
      throw new BadRequestException(
        `Maksimal ${MAX_REPORT_PHOTOS} foto per laporan`,
      );
    }
    const totalBytes = photos.reduce((sum, p) => sum + p.buffer.length, 0);
    if (totalBytes > MAX_TOTAL_REPORT_UPLOAD_BYTES) {
      throw new BadRequestException('Total ukuran foto melebihi batas 10MB');
    }

    const urls: string[] = [];
    for (const photo of photos) {
      if (photo.buffer.length > MAX_UPLOAD_BYTES) {
        throw new BadRequestException('Ukuran foto melebihi batas 5MB');
      }
      if (!detectImageMimeFromMagicBytes(photo.buffer)) {
        throw new BadRequestException('Format foto harus JPEG atau PNG');
      }
      const reencoded = await reencodeImage(photo.buffer);
      urls.push(await this.storagePort.upload(reencoded, 'image/jpeg'));
    }
    return urls;
  }
}

function toEmployeeSummary(employee: {
  id: string;
  nip: string;
  name: string;
  categoryId: string | null;
}): EmployeeSummary {
  return {
    id: employee.id,
    nip: employee.nip,
    name: employee.name,
    categoryId: employee.categoryId,
  };
}