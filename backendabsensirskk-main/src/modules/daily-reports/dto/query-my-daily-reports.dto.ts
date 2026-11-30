import { Matches } from 'class-validator';

export class QueryMyDailyReportsDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month harus format YYYY-MM' })
  month!: string;
}
