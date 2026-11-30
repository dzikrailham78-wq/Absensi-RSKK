import {
  IsBooleanString,
  IsDateString,
  IsNumberString,
  IsOptional,
} from 'class-validator';

export class QueryAdminAttendancesDto {
  @IsOptional()
  @IsBooleanString()
  flagged?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  date?: string;

  /** Batas awal rentang tanggal shift (YYYY-MM-DD, inklusif). */
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  /** Batas akhir rentang tanggal shift (YYYY-MM-DD, inklusif). */
  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsNumberString()
  categoryId?: string;
}