import { IsDateString, IsNumberString, IsOptional } from 'class-validator';

export class QueryRosterDto {
  @IsOptional()
  @IsNumberString()
  categoryId?: string;

  @IsDateString({ strict: true })
  from!: string;

  @IsDateString({ strict: true })
  to!: string;
}
