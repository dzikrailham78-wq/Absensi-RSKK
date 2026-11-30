import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShiftTemplate } from '../entities/shift-template.entity';
import { ShiftCategory } from '../entities/shift-category.entity';
import { EmployeeShift } from '../entities/employee-shift.entity';
import { AuditService } from '../../audit/audit.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { isTimeRangeConsistent } from './template-time.logic';

@Injectable()
export class TemplatesService {
  constructor(
    @InjectRepository(ShiftTemplate)
    private readonly templateRepository: Repository<ShiftTemplate>,
    @InjectRepository(ShiftCategory)
    private readonly categoryRepository: Repository<ShiftCategory>,
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    private readonly auditService: AuditService,
  ) {}

  findAll(): Promise<ShiftTemplate[]> {
    return this.templateRepository.find({ order: { name: 'ASC' } });
  }

  async findOneOrThrow(id: string): Promise<ShiftTemplate> {
    const template = await this.templateRepository.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException('Shift template tidak ditemukan');
    }
    return template;
  }

  async create(
    dto: CreateTemplateDto,
    actorId: string,
    ip: string | null,
  ): Promise<ShiftTemplate> {
    const category = await this.categoryRepository.findOne({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new BadRequestException('Kategori tidak ditemukan');
    }

    const crossesMidnight = dto.crossesMidnight ?? false;
    if (!isTimeRangeConsistent(dto.startTime, dto.endTime, crossesMidnight)) {
      throw new BadRequestException(
        'endTime lebih awal dari startTime hanya boleh jika crossesMidnight=true',
      );
    }

    const saved = await this.templateRepository.save(
      this.templateRepository.create({
        categoryId: dto.categoryId,
        name: dto.name,
        startTime: dto.startTime,
        endTime: dto.endTime,
        toleranceInMin: dto.toleranceInMin ?? 0,
        crossesMidnight,
        workDays: dto.workDays ?? '1,2,3,4,5,6,7',
        active: true,
      }),
    );

    await this.auditService.record({
      actorId,
      action: 'shift_template.create',
      entity: 'shift_template',
      entityId: saved.id,
      before: null,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }

  async update(
    id: string,
    dto: UpdateTemplateDto,
    actorId: string,
    ip: string | null,
  ): Promise<ShiftTemplate> {
    const template = await this.findOneOrThrow(id);

    if (dto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new BadRequestException('Kategori tidak ditemukan');
      }
    }

    const startTime = dto.startTime ?? template.startTime;
    const endTime = dto.endTime ?? template.endTime;
    const crossesMidnight = dto.crossesMidnight ?? template.crossesMidnight;
    if (!isTimeRangeConsistent(startTime, endTime, crossesMidnight)) {
      throw new BadRequestException(
        'endTime lebih awal dari startTime hanya boleh jika crossesMidnight=true',
      );
    }

    const before = toAuditSnapshot(template);
    Object.assign(template, dto);
    const saved = await this.templateRepository.save(template);

    await this.auditService.record({
      actorId,
      action: 'shift_template.update',
      entity: 'shift_template',
      entityId: saved.id,
      before,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }

  async remove(id: string, actorId: string, ip: string | null): Promise<void> {
    const template = await this.findOneOrThrow(id);

    const usageCount = await this.employeeShiftRepository.count({
      where: { templateId: id },
    });
    if (usageCount > 0) {
      throw new ConflictException(
        'Template sudah dipakai di roster — nonaktifkan lewat active=false, jangan dihapus',
      );
    }

    await this.templateRepository.delete({ id });

    await this.auditService.record({
      actorId,
      action: 'shift_template.delete',
      entity: 'shift_template',
      entityId: id,
      before: toAuditSnapshot(template),
      after: null,
      ip,
    });
  }
}

function toAuditSnapshot(template: ShiftTemplate): Record<string, unknown> {
  return {
    categoryId: template.categoryId,
    name: template.name,
    startTime: template.startTime,
    endTime: template.endTime,
    toleranceInMin: template.toleranceInMin,
    crossesMidnight: template.crossesMidnight,
    active: template.active,
  };
}
