import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ShiftCategory } from './shift-category.entity';

@Entity('shift_templates')
export class ShiftTemplate {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ type: 'bigint', unsigned: true, name: 'category_id' })
  categoryId!: string;

  @ManyToOne(() => ShiftCategory, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category?: ShiftCategory;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'time', name: 'start_time' })
  startTime!: string;

  @Column({ type: 'time', name: 'end_time' })
  endTime!: string;

  @Column({ type: 'smallint', name: 'tolerance_in_min', default: 0 })
  toleranceInMin!: number;

  @Column({ type: 'boolean', name: 'crosses_midnight', default: false })
  crossesMidnight!: boolean;

  @Column({
    type: 'varchar',
    length: 20,
    name: 'work_days',
    default: '1,2,3,4,5,6,7',
  })
  workDays!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
