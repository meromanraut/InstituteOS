import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from '../entity/user.entity.js';
import { Course } from '../entity/course.entity.js';
import { EnrollmentStatus } from '../common/enum/enrollment.enum.js';

@Entity('enrollment')
@Unique(['student_id', 'course_id'])
export class Enrollment {
  @PrimaryGeneratedColumn()
  id: number;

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

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ACTIVE,
    nullable: false,
  })
  status: EnrollmentStatus;

  @CreateDateColumn({
    nullable: false,
  })
  enrollment_date: Date;

  @UpdateDateColumn({
    nullable: false,
  })
  updated_at: Date;

  @ManyToOne(() => User, {
    nullable: false,
  })
  @JoinColumn({
    name: 'student_id',
    referencedColumnName: 'id',
  })
  student: User;

  @ManyToOne(() => Course, {
    nullable: false,
  })
  @JoinColumn({
    name: 'course_id',
    referencedColumnName: 'id',
  })
  course: Course;
}
