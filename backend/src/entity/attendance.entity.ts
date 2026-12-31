import {
  Entity,
  Column,
  Unique,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';

import { AttendanceStatus } from '../common/enum/attendance-status.enums.js';
import { Enrollment } from './enrollment.entity.js';

@Entity('attendance')
@Unique(['enrollment', 'date'])
export class Attendance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Enrollment, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'enrollment_id',
    referencedColumnName: 'id',
  })
  enrollment: Enrollment;

  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    nullable: false,
  })
  status: AttendanceStatus;

  @Column({
    type: 'date',
    nullable: false,
  })
  date: string;

  @CreateDateColumn({
    name: 'created_at',
    nullable: false,
  })
  created_at: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    nullable: false,
  })
  updated_at: Date;
}
