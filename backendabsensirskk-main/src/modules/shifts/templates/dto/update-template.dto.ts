import {
  IsBoolean,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
const WORK_DAYS_REGEX = /^[1-7](,[1-7]){0,6}$/;

export class UpdateTemplateDto {
  @IsOptional()
  @IsNumberString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Matches(TIME_REGEX, { message: 'startTime harus format HH:mm' })
  startTime?: string;

  @IsOptional()
  @Matches(TIME_REGEX, { message: 'endTime harus format HH:mm' })
  endTime?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(120)
  toleranceInMin?: number;

  @IsOptional()
  @IsBoolean()
  crossesMidnight?: boolean;

  @IsOptional()
  @Matches(WORK_DAYS_REGEX, { message: 'workDays harus berupa angka 1-7 dipisah koma, contoh: 1,2,3,4,5' })
  workDays?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
