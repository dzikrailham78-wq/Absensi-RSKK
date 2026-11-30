import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Max,
  Min,
  MaxLength,
} from 'class-validator';
import { WorkType } from '../entities/attendance.entity';
import { transformMockAppsDetected } from './mock-apps.transform';

export class CheckInDto {
  @IsIn(['wfo', 'dinas_luar', 'wfh'])
  workType!: WorkType;

  @Type(() => Number)
  @IsLatitude()
  latitude!: number;

  @Type(() => Number)
  @IsLongitude()
  longitude!: number;

  @Type(() => Number)
  @Min(0)
  @Max(100000)
  accuracyM!: number;

  @IsDateString()
  clientTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  mockLocation!: boolean;

  @IsOptional()
  @IsString()
  integrityToken?: string;

  @IsOptional()
  @IsString()
  shiftTemplateId?: string;

  @IsOptional()
  @IsString()
  shiftCode?: string;

  @IsOptional()
  @IsString()
  shiftName?: string;

  @Transform(transformMockAppsDetected)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mockAppsDetected?: string[];
}
