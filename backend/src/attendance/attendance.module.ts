import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AttendanceService } from './attendance.service.js';
import { AttendanceController } from './attendance.controller.js';

import { Attendance } from '../entity/attendance.entity.js';
import { Course } from '../entity/course.entity.js';
import { Enrollment } from '../entity/enrollment.entity.js';

import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attendance, Course, Enrollment]),
    AuthModule,
  ],

  controllers: [AttendanceController],

  providers: [AttendanceService],

  exports: [AttendanceService],
})
export class AttendanceModule {}
