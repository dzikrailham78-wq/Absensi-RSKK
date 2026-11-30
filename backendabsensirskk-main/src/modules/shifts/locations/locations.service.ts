import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkLocation } from '../entities/work-location.entity';
import { AuditService } from '../../audit/audit.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(WorkLocation)
    private readonly locationRepository: Repository<WorkLocation>,
    private readonly auditService: AuditService,
  ) {}

  findAll(): Promise<WorkLocation[]> {
    return this.locationRepository.find({ order: { name: 'ASC' } });
  }

  async findOneOrThrow(id: string): Promise<WorkLocation> {
    const location = await this.locationRepository.findOne({
      where: { id: Number(id) },
    });
    if (!location) {
      throw new NotFoundException('Lokasi kerja tidak ditemukan');
    }
    return location;
  }

  async create(
    dto: CreateLocationDto,
    actorId: string,
    ip: string | null,
  ): Promise<WorkLocation> {
    const saved = await this.locationRepository.save(
      this.locationRepository.create({
        name: dto.name,
        latitude: dto.latitude,
        longitude: dto.longitude,
        radiusMeters: dto.radiusMeters ?? 100,
      }),
    );

    await this.auditService.record({
      actorId,
      action: 'work_location.create',
      entity: 'work_location',
      entityId: String(saved.id),
      before: null,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }

  async update(
    id: string,
    dto: UpdateLocationDto,
    actorId: string,
    ip: string | null,
  ): Promise<WorkLocation> {
    const location = await this.findOneOrThrow(id);
    const before = toAuditSnapshot(location);

    if (dto.name !== undefined) location.name = dto.name;
    if (dto.latitude !== undefined) location.latitude = dto.latitude;
    if (dto.longitude !== undefined) location.longitude = dto.longitude;
    if (dto.radiusMeters !== undefined)
      location.radiusMeters = dto.radiusMeters;

    const saved = await this.locationRepository.save(location);

    await this.auditService.record({
      actorId,
      action: 'work_location.update',
      entity: 'work_location',
      entityId: String(saved.id),
      before,
      after: toAuditSnapshot(saved),
      ip,
    });

    return saved;
  }
}

function toAuditSnapshot(location: WorkLocation): Record<string, unknown> {
  return {
    name: location.name,
    latitude: location.latitude,
    longitude: location.longitude,
    radiusMeters: location.radiusMeters,
  };
}
