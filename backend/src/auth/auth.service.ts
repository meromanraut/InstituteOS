import {
  BadRequestException,
  ServiceUnavailableException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../entity/user.entity.js';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../common/enum/user.role.enum.js';
import { removePassword } from '../utils/remove.password.js';
import { ConfigService } from '@nestjs/config';
import { ChangePasswordDto } from './dto/change.password.dto.js';
import { PasswordResetOtps } from '../entity/otp.entity.js';
import { randomInt } from 'node:crypto';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/password.reset.dtos.js';
import { type Request, type Response } from 'express';
import { MailService } from '../mail/mail.service.js';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(PasswordResetOtps)
    private readonly otpRepository: Repository<PasswordResetOtps>,

    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async register(registerDto: RegisterDto) {
    if (!registerDto) {
      throw new Error('Register Credentials not Provided');
    }
    const checkUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });
    if (checkUser) {
      throw new BadRequestException('User already Exist');
    }
    const saltRound = 10;

    const hashedPassword = await bcrypt.hash(registerDto.password, saltRound);
    registerDto.password = hashedPassword;

    const newUser = {
      ...registerDto,
      role: registerDto.role ?? UserRole.STUDENT,
    };
    await this.userRepository.save(newUser);

    return { message: 'User Created Successfully' };
  }

  async login(loginDto: LoginDto, response: Response) {
    if (!loginDto) {
      throw new BadRequestException('Login Credentials not Provided');
    }
    const checkUser = await this.userRepository.findOne({
      where: { email: loginDto.email },
      select: {
        id: true,
        user_name: true,
        email: true,
        role: true,
        password: true,
        phone: true,
        sessionVersion: true,
      },
    });
    if (!checkUser) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const checkPassword = await bcrypt.compare(
      loginDto.password,
      checkUser.password,
    );
    if (!checkPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const payload: {
      version: number;
      id: string;
      name: string;
      email: string;
      role: string;
    } = {
      id: checkUser.id,
      version: checkUser.sessionVersion,
      name: checkUser.user_name,
      email: checkUser.email,
      role: checkUser.role,
    };

    const accessToken: string = this.createAccessToken(payload);
    const refreshToken: string = this.createRefreshToken(payload);

    response.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 432000000,
    });

    const userDetails = removePassword(checkUser);

    return {
      message: 'User Logged in Successfully',
      token: accessToken,
      UserDetails: userDetails,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, password: true },
    });

    if (!user) {
      throw new NotFoundException('User does not exist');
    }

    const isPasswordCorrect = await bcrypt.compare(
      dto.oldPassword,
      user.password,
    );

    if (!isPasswordCorrect) {
      throw new UnauthorizedException('Incorrect password');
    }
    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('Password does not match in both fileds');
    }
    const saltRound = 10;

    const hashedPassword = await bcrypt.hash(dto.newPassword, saltRound);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      sessionVersion: () => '"sessionVersion" + 1',
    });

    return {
      message: 'Password changed successfully',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    if (
      !['MAIL_HOST', 'MAIL_USER', 'MAIL_PASSWORD', 'MAIL_FROM'].every(
        (k) => process.env[k],
      )
    )
      throw new ServiceUnavailableException(
        'Email delivery is not configured.',
      );
    const email = dto.email;

    const user = await this.userRepository.findOne({ where: { email: email } });

    if (user) {
      const generatedOtp = randomInt(0, 1000000).toString().padStart(6, '0');
      const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

      const checkOtp = await this.otpRepository.findOne({
        where: { email: user.email },
      });
      if (checkOtp)
        return { message: 'If an account exists, a code has been sent.' };

      await this.otpRepository.save({
        otp: generatedOtp,
        email: user.email,
        expiresAt: expiresAt,
      });

      try {
        await this.mailService.sendOtp(email, generatedOtp);
      } catch {
        await this.otpRepository.delete({ email });
        throw new ServiceUnavailableException('Email delivery failed');
      }
    }

    return { message: 'If an account exists, a code has been sent.' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const reqEmail = dto.email;
    const reqOtp = dto.otp;

    const user = await this.otpRepository.findOne({
      where: {
        email: reqEmail,
        expiresAt: MoreThan(new Date()),
      },
    });
    if (!user) {
      throw new UnauthorizedException('Otp expired');
    }

    if (user.otp !== reqOtp) {
      throw new UnauthorizedException('Otp failed to verify');
    }
    const deleted = await this.otpRepository.delete({ id: user.id });
    if (!deleted.affected) throw new UnauthorizedException();
    const account = await this.userRepository.findOneByOrFail({
      email: user.email,
    });

    const payload = {
      email: user.email,
      updated: account.updated_at.toISOString(),
    };
    const token = this.createOtpToken(payload);

    return { token: token, message: 'Otp verified Successfully' };
  }

  async resetPassword(request: Request, dto: ResetPasswordDto) {
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException('Unauthorized');
    }
    let payload;
    try {
      payload = this.extractPayload(token);
    } catch {
      throw new UnauthorizedException('Invalid reset token');
    }
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Password does not match in both fileds');
    }
    const user = await this.userRepository.findOne({
      where: { email: payload.email },
    });
    if (!user) {
      throw new UnauthorizedException('User Doesnt exist');
    }

    const saltRound = 10;
    const newHashedPassword = await bcrypt.hash(dto.newPassword, saltRound);

    if (payload.updated !== user.updated_at.toISOString())
      throw new UnauthorizedException();
    const changed = await this.userRepository.update(
      { id: user.id, updated_at: user.updated_at },
      {
        password: newHashedPassword,
        sessionVersion: () => '"sessionVersion" + 1',
      },
    );
    if (!changed.affected) throw new UnauthorizedException();
    return { message: 'Password Reset Successfully' };
  }

  async logout(response: Response, token?: string) {
    let current;
    try {
      if (token)
        current = this.jwtService.verify(token, {
          secret: this.configService.getOrThrow('REFRESH_TOKEN_SECRET'),
        });
    } catch {}
    if (current?.id && typeof current.version === 'number')
      await this.userRepository.increment(
        { id: current.id, sessionVersion: current.version },
        'sessionVersion',
        1,
      );

    response.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    return { message: 'Logout Successful' };
  }

  private createAccessToken(payload: {
    id: string;
    name: string;
    email: string;
    role: string;
  }): string {
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('ACCESS_TOKEN_SECRET'),
      expiresIn: '5m',
    });
    return token;
  }

  private createRefreshToken(payload: {
    id: string;
    name: string;
    email: string;
    role: string;
  }): string {
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
      expiresIn: '5d',
    });
    return token;
  }

  private createOtpToken(payload: { email: string }): string {
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('OTP_TOKEN_SECRET'),
      expiresIn: '2m',
    });
    return token;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private extractPayload(accessToken: string) {
    const payload = this.jwtService.verify(accessToken, {
      secret: this.configService.get<string>('OTP_TOKEN_SECRET'),
    });
    return payload;
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async deleteExpiredOtps() {
    await this.otpRepository.delete({ expiresAt: LessThan(new Date()) });
  }
}
