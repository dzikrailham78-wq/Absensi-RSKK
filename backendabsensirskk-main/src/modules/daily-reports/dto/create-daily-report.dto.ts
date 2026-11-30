import {
  IsDateString,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

export class CreateDailyReportDto {
  @IsDateString({ strict: true })
  date!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @Matches(TIME_REGEX, { message: 'startTime harus format HH:mm' })
  startTime!: string;

  @Matches(TIME_REGEX, { message: 'endTime harus format HH:mm' })
  endTime!: string;

  @IsString()
  @MinLength(10, { message: 'content minimal 10 karakter' })
  @MaxLength(10000)
  content!: string;
}
