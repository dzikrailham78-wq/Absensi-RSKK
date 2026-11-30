import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { LeaveStatus } from '../entities/leave-request.entity';

export class UpdateLeaveStatusDto {
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status!: LeaveStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectionReason?: string;
}