import { IsDateString, IsNumberString } from 'class-validator';

export class GenerateRosterDto {
  @IsNumberString()
  categoryId!: string;

  @IsDateString({ strict: true })
  from!: string;

  @IsDateString({ strict: true })
  to!: string;
}
