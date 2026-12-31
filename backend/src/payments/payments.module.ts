import { Enrollment } from '../entity/enrollment.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PaymentsService } from './payments.service.js';
import { PaymentsController } from './payments.controller.js';
import { Payment } from '../entity/payment.entity.js';
import { User } from '../entity/user.entity.js';
import { Course } from '../entity/course.entity.js';
import { EsewaService } from './esewa.service.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Payment, User, Course, Enrollment]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, EsewaService],
})
export class PaymentsModule {}
