import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { AttendanceType, WorkType } from '../entities/attendance.entity';
import { transformMockAppsDetected } from './mock-apps.transform';

export class SyncAttendanceItemDto {
  @IsIn(['in', 'out'])
  type!: AttendanceType;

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

  @IsBoolean()
  mockLocation!: boolean;

  @IsOptional()
  @IsString()
  integrityToken?: string;

  @Transform(transformMockAppsDetected)
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  mockAppsDetected?: string[];

  @IsString()
  @IsNotEmpty()
  photoBase64!: string;
}

export class SyncAttendanceDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => SyncAttendanceItemDto)
  items!: SyncAttendanceItemDto[];
}
