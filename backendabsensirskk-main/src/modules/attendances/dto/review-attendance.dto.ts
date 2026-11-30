import { IsIn } from 'class-validator';

export class ReviewAttendanceDto {
  @IsIn(['valid', 'suspicious'])
  status!: 'valid' | 'suspicious';
}