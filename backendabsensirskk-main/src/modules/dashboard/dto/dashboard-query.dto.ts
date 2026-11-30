import { IsOptional, IsString, Matches } from 'class-validator';

export class DashboardQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date harus berformat YYYY-MM-DD',
  })
  date?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([1-9]|1[0-2])$/, { message: 'month harus antara 1-12' })
  month?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}$/, { message: 'year harus 4 digit' })
  year?: string;
}