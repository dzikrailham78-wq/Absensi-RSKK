import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkLocation } from '../shifts/entities/work-location.entity';
import { UpdateAttendanceSettingsDto } from './dto/update-attendance-settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(WorkLocation)
    private readonly workLocationRepository: Repository<WorkLocation>,
  ) {}

  async getAttendanceSettings() {
    const location = await this.workLocationRepository.findOne({
      where: { id: 1 },
    });

    if (!location) {
      return {
        latitude: -6.20000000,
        longitude: 106.81666700,
        radiusMeters: 100,
        checkInStart: '07:00',
        checkOutEnd: '16:00',
      };
    }

    return {
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      radiusMeters: Number(location.radiusMeters || location['radius_m'] || 100),
      checkInStart: '07:00',
      checkOutEnd: '16:00',
    };
  }

  async updateAttendanceSettings(dto: UpdateAttendanceSettingsDto) {
    let location = await this.workLocationRepository.findOne({
      where: { id: 1 },
    });

    if (!location) {
      location = this.workLocationRepository.create({
        id: 1,
        name: 'Kantor Pusat',
      });
    }

    if (dto.latitude !== undefined) location.latitude = dto.latitude;
    if (dto.longitude !== undefined) location.longitude = dto.longitude;
    if (dto.radiusMeters !== undefined) {
      location.radiusMeters = dto.radiusMeters;
    }

    await this.workLocationRepository.save(location);

    return {
      message: 'Pengaturan kehadiran berhasil diperbarui',
      data: location,
    };
  }
}