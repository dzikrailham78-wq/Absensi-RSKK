import { IsNumber, IsOptional, Max, Min } from 'class-validator';

export class UpdateAttendanceSettingsDto {
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5000)
  radiusMeters?: number;
}