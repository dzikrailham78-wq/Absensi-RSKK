import { Exclude } from 'class-transformer';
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
import { ShiftCategory } from '../../shifts/entities/shift-category.entity';
import { WorkLocation } from '../../shifts/entities/work-location.entity';
import { Role } from '../../roles/entities/role.entity';

export type EmployeeRole = 'employee' | 'admin' | 'unit_head';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 30 })
  nip!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  position!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  department!: string | null;

  @Column({ type: 'varchar', length: 500, name: 'photo_url', nullable: true })
  photoUrl!: string | null;

  @Column({ type: 'varchar', length: 50, name: 'job_role_id', nullable: true })
  jobRoleId!: string | null;

  @ManyToOne(() => Role, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'job_role_id' })
  jobRole?: Role | null;

  @Exclude()
  @Column({ type: 'varchar', length: 255, name: 'password_hash' })
  passwordHash!: string;

  @Column({
    type: 'bigint',
    unsigned: true,
    name: 'category_id',
    nullable: true,
  })
  categoryId!: string | null;

  @ManyToOne(() => ShiftCategory, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category?: ShiftCategory | null;

  @Column({
    type: 'bigint',
    unsigned: true,
    name: 'work_location_id',
    nullable: true,
  })
  workLocationId!: string | null;

  @ManyToOne(() => WorkLocation, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'work_location_id' })
  workLocation?: WorkLocation | null;

  @Column({
    type: 'enum',
    enum: ['employee', 'admin', 'unit_head'],
    default: 'employee',
  })
  role!: EmployeeRole;

  @Column({ type: 'varchar', length: 255, name: 'fcm_token', nullable: true })
  fcmToken!: string | null;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}