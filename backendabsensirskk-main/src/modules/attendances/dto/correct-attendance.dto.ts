import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { AttendanceStatus } from '../entities/attendance.entity';

export class CorrectAttendanceDto {
  @IsIn(['ontime', 'late', 'early_leave', 'outside_with_note', 'incomplete'])
  status!: AttendanceStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
