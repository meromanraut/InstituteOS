import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EnrollmentsService } from './enrollments.service.js';

import { EnrollmentsController } from './enrollments.controller.js';

import { User } from '../entity/user.entity.js';
import { Course } from '../entity/course.entity.js';
import { Enrollment } from '../entity/enrollment.entity.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Enrollment, User, Course]), AuthModule],
  controllers: [EnrollmentsController],
  providers: [EnrollmentsService],
})
export class EnrollmentsModule {}
