import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Course } from './course.entity.js';
import { User } from '../entity/user.entity.js';
import { PaymentMethod, PaymentStatus } from '../common/enum/payment.enum.js';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn()
  payment_id: number;

  @Column({
    type: 'uuid',
    nullable: false,
  })
  student_id: string;

  @Column({
    type: 'uuid',
    nullable: false,
  })
  course_id: string;
  @ManyToOne(() => Course, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: false,
  })
  amount: number;

  @Column({
    type: 'text',
    default: '',
    nullable: false,
  })
  description: string;

  @Column({
    type: 'date',
    default: () => 'CURRENT_DATE',
    nullable: false,
  })
  payment_date: Date;

  @Column({
    type: 'time',
    default: () => 'CURRENT_TIME',
    nullable: false,
  })
  payment_time: string;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
  })
  payment_method: PaymentMethod;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  payment_status: PaymentStatus;

  @Column({
    type: 'varchar',
    unique: true,
    nullable: true,
  })
  transaction_uuid: string;

  // Payment belongs to a student user
  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'student_id',
    referencedColumnName: 'id',
  })
  student: User;
}
