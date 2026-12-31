import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../entity/user.entity.js';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './guards/jwt.guard.js';
import { RoleGuard } from './guards/role.guard.js';
import { PasswordResetOtps } from '../entity/otp.entity.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, PasswordResetOtps]),
    JwtModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RoleGuard],
  exports: [TypeOrmModule, JwtAuthGuard, RoleGuard, JwtModule],
})
export class AuthModule {}
