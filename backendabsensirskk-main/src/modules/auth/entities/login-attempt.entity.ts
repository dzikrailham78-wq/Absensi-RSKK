import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('login_attempts')
export class LoginAttempt {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  nip!: string;

  @Column({ type: 'smallint', name: 'failed_count', default: 0 })
  failedCount!: number;

  @Column({ type: 'datetime', name: 'locked_until', nullable: true })
  lockedUntil!: Date | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
