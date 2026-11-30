import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Employee } from '../../employees/entities/employee.entity';
import { EmployeeShift } from '../../shifts/entities/employee-shift.entity';

export type AttendanceType = 'in' | 'out';
export type AttendanceStatus =
  'ontime' | 'late' | 'early_leave' | 'outside_with_note' | 'incomplete';
export type WorkType = 'wfo' | 'dinas_luar' | 'wfh';

export interface IntegrityFlags {
  mockLocation?: boolean;
  timeDrift?: boolean;
  accuracyZero?: boolean;
  integrityVerdict?: string;
  integritySkipped?: boolean;
  integrityFailed?: boolean;
  speedAnomaly?: { kmh: number; prevAttendanceId: string };
  mockApps?: string[];
  offlineSync?: boolean;
  [key: string]: unknown;
}

@Entity('attendances')
@Index(['employeeShiftId', 'type'], { unique: true })
@Index(['employeeId', 'serverTime'])
export class Attendance {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ type: 'bigint', unsigned: true, name: 'employee_id' })
  employeeId!: string;

  @ManyToOne(() => Employee, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'employee_id' })
  employee?: Employee;

  @Column({ type: 'bigint', unsigned: true, name: 'employee_shift_id' })
  employeeShiftId!: string;

  @ManyToOne(() => EmployeeShift, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'employee_shift_id' })
  employeeShift?: EmployeeShift;

  @Column({ type: 'enum', enum: ['in', 'out'] })
  type!: AttendanceType;

  @Column({
    type: 'enum',
    enum: ['wfo', 'dinas_luar', 'wfh'],
    name: 'work_type',
  })
  workType!: WorkType;

  @Column({ type: 'datetime', precision: 3, name: 'server_time' })
  serverTime!: Date;

  @Column({ type: 'datetime', precision: 3, name: 'client_time' })
  clientTime!: Date;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  latitude!: string;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  longitude!: string;

  @Column({ type: 'float', name: 'accuracy_m' })
  accuracyM!: number;

  @Column({ type: 'float', name: 'distance_m' })
  distanceM!: number;

  @Column({
    type: 'enum',
    enum: ['ontime', 'late', 'early_leave', 'outside_with_note', 'incomplete'],
  })
  status!: AttendanceStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note!: string | null;

  @Column({ type: 'json', nullable: true, name: 'integrity_flags' })
  integrityFlags!: IntegrityFlags | null;

  @Column({
    type: 'enum',
    enum: ['valid', 'suspicious'],
    name: 'review_status',
    nullable: true,
  })
  reviewStatus!: 'valid' | 'suspicious' | null;

  @Column({ type: 'bigint', unsigned: true, name: 'reviewed_by', nullable: true })
  reviewedBy!: string | null;

  @Column({ type: 'datetime', precision: 3, name: 'reviewed_at', nullable: true })
  reviewedAt!: Date | null;

  @Column({ type: 'varchar', length: 500, name: 'photo_url' })
  photoUrl!: string;

  @Column({ type: 'boolean', name: 'synced_offline', default: false })
  syncedOffline!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
