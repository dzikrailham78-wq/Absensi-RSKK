import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';
import { WorkLocation } from '../shifts/entities/work-location.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkLocation]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}