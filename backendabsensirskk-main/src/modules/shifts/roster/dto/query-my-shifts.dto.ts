import { IsDateString } from 'class-validator';

export class QueryMyShiftsDto {
  @IsDateString({ strict: true })
  from!: string;

  @IsDateString({ strict: true })
  to!: string;
}
