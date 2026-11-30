import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

@Entity('leave_requests')
@Index(['nip'])
@Index(['status'])
export class LeaveRequest {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ type: 'varchar', length: 30 })
  nip!: string;

  @Column({ type: 'varchar', length: 255, name: 'employee_name' })
  employeeName!: string;

  @Column({ type: 'varchar', length: 50 })
  type!: string;

  @Column({ type: 'date', name: 'start_date' })
  startDate!: string;

  @Column({ type: 'date', name: 'end_date' })
  endDate!: string;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ type: 'varchar', length: 1000, name: 'attachment_url', nullable: true })
  attachmentUrl!: string | null;

  @Column({
    type: 'enum',
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
  })
  status!: LeaveStatus;

  @Column({ type: 'varchar', length: 500, name: 'rejection_reason', nullable: true })
  rejectionReason!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
