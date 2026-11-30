import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShiftCategory } from '../entities/shift-category.entity';
import { AuditService } from '../../audit/audit.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(ShiftCategory)
    private readonly categoryRepository: Repository<ShiftCategory>,
    private readonly auditService: AuditService,
  ) {}

  findAll(): Promise<ShiftCategory[]> {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  async findOneOrThrow(id: string): Promise<ShiftCategory> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }
    return category;
  }

  async create(
    dto: CreateCategoryDto,
    actorId: string,
    ip: string | null,
  ): Promise<ShiftCategory> {
    const existing = await this.categoryRepository.findOne({
      where: { name: dto.name },
    });
    if (existing) {
      throw new ConflictException('Nama kategori sudah dipakai');
    }

    const saved = await this.categoryRepository.save(
      this.categoryRepository.create({
        name: dto.name,
        schedulingMode: dto.schedulingMode,
      }),
    );

    await this.auditService.record({
      actorId,
      action: 'category.create',
      entity: 'shift_category',
      entityId: saved.id,
      before: null,
      after: { name: saved.name, schedulingMode: saved.schedulingMode },
      ip,
    });

    return saved;
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
    actorId: string,
    ip: string | null,
  ): Promise<ShiftCategory> {
    const category = await this.findOneOrThrow(id);

    if (dto.name && dto.name !== category.name) {
      const existing = await this.categoryRepository.findOne({
        where: { name: dto.name },
      });
      if (existing) {
        throw new ConflictException('Nama kategori sudah dipakai');
      }
    }

    const before = {
      name: category.name,
      schedulingMode: category.schedulingMode,
    };
    Object.assign(category, dto);
    const saved = await this.categoryRepository.save(category);

    await this.auditService.record({
      actorId,
      action: 'category.update',
      entity: 'shift_category',
      entityId: saved.id,
      before,
      after: { name: saved.name, schedulingMode: saved.schedulingMode },
      ip,
    });

    return saved;
  }
}
