import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { ShiftCategory } from '../shifts/entities/shift-category.entity';
import { WorkLocation } from '../shifts/entities/work-location.entity';
import { Role } from '../roles/entities/role.entity';
import { AuditService } from '../audit/audit.service';
import { hashPassword, verifyPassword } from '../auth/password.util';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { STORAGE_PORT, StoragePort } from '../storage/storage-port.interface';
import {
  MAX_UPLOAD_BYTES,
  detectImageMimeFromMagicBytes,
  reencodeImage,
} from '../storage/image-processing.util';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(ShiftCategory)
    private readonly categoryRepository: Repository<ShiftCategory>,
    @InjectRepository(WorkLocation)
    private readonly locationRepository: Repository<WorkLocation>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly auditService: AuditService,
    @Inject(STORAGE_PORT)
    private readonly storagePort: StoragePort,
    private readonly dataSource: DataSource,
  ) {}

  findAll(): Promise<Employee[]> {
    return this.employeeRepository.find({ order: { nip: 'ASC' } });
  }

  async findOneOrThrow(idOrNip: string): Promise<Employee> {
    const isNum = /^\d+$/.test(idOrNip);
    const where = isNum
      ? [{ id: idOrNip }, { nip: idOrNip }]
      : [{ nip: idOrNip }];
    const employee = await this.employeeRepository.findOne({ where });
    if (!employee) {
      throw new NotFoundException('Employee tidak ditemukan');
    }
    return employee;
  }

  async create(
    dto: CreateEmployeeDto,
    actorId: string,
    ip: string | null,
  ): Promise<Employee> {
    const existing = await this.employeeRepository.findOne({
      where: { nip: dto.nip },
    });
    if (existing) {
      throw new ConflictException('NIP sudah terdaftar');
    }

    if (dto.categoryId) {
      await this.assertCategoryExists(dto.categoryId);
    }
    if (dto.workLocationId) {
      await this.assertLocationExists(dto.workLocationId);
    }

    const resolvedCategoryId = await this.resolveCategoryFromJobRole(
      dto.jobRoleId,
      dto.categoryId,
    );
    if (resolvedCategoryId) {
      await this.assertCategoryExists(resolvedCategoryId);
    }

    const passwordHash = await hashPassword(dto.password);
    const saved = await this.employeeRepository.save(
      this.employeeRepository.create({
        nip: dto.nip,
        name: dto.name,
        passwordHash,
        role: dto.role,
        position: dto.position ?? null,
        jobRoleId: dto.jobRoleId ?? null,
        categoryId: resolvedCategoryId,
        workLocationId: dto.workLocationId ?? null,
        active: true,
      }),
    );

    await this.auditService.record({
      actorId,
      action: 'employee.create',
      entity: 'employee',
      entityId: saved.id,
      before: null,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }

  async update(
    id: string,
    dto: UpdateEmployeeDto,
    actorId: string,
    ip: string | null,
  ): Promise<Employee> {
    const employee = await this.findOneOrThrow(id);

    if (dto.categoryId) {
      await this.assertCategoryExists(dto.categoryId);
    }
    if (dto.workLocationId) {
      await this.assertLocationExists(dto.workLocationId);
    }

    const before = toAuditSnapshot(employee);
    if (dto.name !== undefined) employee.name = dto.name;
    if (dto.role !== undefined) employee.role = dto.role;
    if (dto.position !== undefined) employee.position = dto.position;
    if (dto.department !== undefined) employee.department = dto.department;

    if (dto.jobRoleId !== undefined || dto.categoryId !== undefined) {
      const resolvedCategoryId = await this.resolveCategoryFromJobRole(
        dto.jobRoleId,
        dto.categoryId,
      );
      if (resolvedCategoryId) {
        await this.assertCategoryExists(resolvedCategoryId);
      }
      employee.categoryId = resolvedCategoryId;
    }
    if (dto.jobRoleId !== undefined) employee.jobRoleId = dto.jobRoleId || null;

    if (dto.workLocationId !== undefined)
      employee.workLocationId = dto.workLocationId;
    if (dto.active !== undefined) employee.active = dto.active;

    const saved = await this.employeeRepository.save(employee);

    await this.auditService.record({
      actorId,
      action: 'employee.update',
      entity: 'employee',
      entityId: saved.id,
      before,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }

  async updateOwnProfile(
    id: string,
    dto: UpdateMyProfileDto,
  ): Promise<Employee> {
    const employee = await this.findOneOrThrow(id);

    if (dto.name !== undefined) employee.name = dto.name;
    if (dto.email !== undefined) employee.email = dto.email;
    if (dto.phone !== undefined) employee.phone = dto.phone;
    if (dto.department !== undefined) employee.department = dto.department;

    return this.employeeRepository.save(employee);
  }

  async updateOwnPhoto(
    id: string,
    photo: Express.Multer.File | undefined,
  ): Promise<Employee> {
    const employee = await this.findOneOrThrow(id);

    if (!photo) {
      employee.photoUrl = null;
      return this.employeeRepository.save(employee);
    }

    if (photo.buffer.length > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('Ukuran foto melebihi batas 5MB');
    }
    const detectedMime = detectImageMimeFromMagicBytes(photo.buffer);
    if (!detectedMime) {
      throw new BadRequestException('Format foto harus JPEG atau PNG');
    }
    const reencoded = await reencodeImage(photo.buffer);
    employee.photoUrl = await this.storagePort.upload(reencoded, 'image/jpeg');

    return this.employeeRepository.save(employee);
  }

  async resetPassword(
    id: string,
    dto: ResetPasswordDto,
    actorId: string,
    ip: string | null,
  ): Promise<void> {
    const employee = await this.findOneOrThrow(id);
    employee.passwordHash = await hashPassword(dto.password);
    await this.employeeRepository.save(employee);

    await this.auditService.record({
      actorId,
      action: 'employee.reset_password',
      entity: 'employee',
      entityId: employee.id,
      before: null,
      after: null,
      ip,
    });
  }

  async changeOwnPassword(id: string, dto: ChangePasswordDto): Promise<void> {
    const employee = await this.findOneOrThrow(id);
    const valid = await verifyPassword(
      employee.passwordHash,
      dto.currentPassword,
    );
    if (!valid) {
      throw new UnauthorizedException('Password saat ini salah');
    }
    employee.passwordHash = await hashPassword(dto.newPassword);
    await this.employeeRepository.save(employee);
  }

  async remove(
    idOrNip: string,
    actorId: string,
    ip: string | null,
  ): Promise<void> {
    const employee = await this.findOneOrThrow(idOrNip);
    const before = toAuditSnapshot(employee);

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {

      await qr.query('DELETE FROM `reminder_logs` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `daily_reports` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `leave_requests` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `attendances` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `employee_shifts` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `sessions` WHERE employee_id = ?', [employee.id]);
      await qr.query('DELETE FROM `employees` WHERE id = ?', [employee.id]);
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    await this.auditService.record({
      actorId,
      action: 'employee.delete',
      entity: 'employee',
      entityId: employee.id,
      before,
      after: null,
      ip,
    });
  }

  private async assertCategoryExists(categoryId: string): Promise<void> {
    const category = await this.categoryRepository.findOne({
      where: { id: categoryId },
    });
    if (!category) {
      throw new BadRequestException('Kategori tidak ditemukan');
    }
  }

  private async assertLocationExists(workLocationId: string): Promise<void> {
    const location = await this.locationRepository.findOne({
      where: { id: Number(workLocationId) },
    });
    if (!location) {
      throw new BadRequestException('Lokasi kerja tidak ditemukan');
    }
  }

  private async resolveCategoryFromJobRole(
    jobRoleId: string | undefined,
    manualCategoryId: string | undefined,
  ): Promise<string | null> {
    if (manualCategoryId) {
      return manualCategoryId;
    }
    if (!jobRoleId) {
      return null;
    }
    const role = await this.roleRepository.findOne({
      where: { id: jobRoleId },
    });
    if (!role) {
      throw new BadRequestException('Jabatan tidak ditemukan');
    }
    return role.shiftCategoryId || null;
  }
}

function toAuditSnapshot(employee: Employee): Record<string, unknown> {
  return {
    nip: employee.nip,
    name: employee.name,
    role: employee.role,
    categoryId: employee.categoryId,
    workLocationId: employee.workLocationId,
    active: employee.active,
  };
}