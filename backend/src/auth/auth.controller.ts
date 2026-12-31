import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ChangePasswordDto } from './dto/change.password.dto.js';
import { JwtAuthGuard } from './guards/jwt.guard.js';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/password.reset.dtos.js';
import { type Request, type Response } from 'express';
import { RoleGuard } from './guards/role.guard.js';
import { Roles } from './decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
  };
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({
    summary: 'Register a new user',
    description:
      'Creates a new user account. Defaults to student. Only administrators can assign roles.',
  })
  @ApiCreatedResponse({
    description: 'User registered successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Registration information is invalid.',
  })
  @ApiConflictResponse({
    description: 'User already exists.',
  })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(UserRole.ADMIN)
  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @ApiOperation({
    summary: 'Login',
    description:
      'Authenticates a user and returns a JWT access token. Sets refresh token as httpOnly cookie.',
  })
  @ApiOkResponse({
    description: 'Login successful.',
  })
  @ApiBadRequestResponse({
    description: 'Login credentials not provided or invalid.',
  })
  @ApiNotFoundResponse({
    description: 'User does not exist.',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password.',
  })
  @Post('login')
  login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.login(loginDto, response);
  }

  @ApiOperation({
    summary: 'Change password',
    description: 'Changes password for the currently authenticated user.',
  })
  @ApiBearerAuth('access-token')
  @ApiOkResponse({
    description: 'Password changed successfully.',
  })
  @ApiBadRequestResponse({
    description: 'New password and confirm password do not match.',
  })
  @ApiUnauthorizedResponse({
    description: 'Incorrect old password.',
  })
  @ApiNotFoundResponse({
    description: 'User does not exist.',
  })
  @UseGuards(JwtAuthGuard)
  @Post('changepassword')
  changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.id;
    return this.authService.changePassword(userId, dto);
  }

  @ApiOperation({
    summary: 'Forgot password',
    description:
      'Sends a 6-digit OTP to the user email if the account exists. Always returns success to prevent email enumeration.',
  })
  @ApiOkResponse({
    description: 'OTP has been sent to your email.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid email address.',
  })
  @Post('forgotpassword')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @ApiOperation({
    summary: 'Verify OTP',
    description:
      'Verifies the OTP and returns a short-lived OTP token for password reset.',
  })
  @ApiOkResponse({
    description: 'OTP verified successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid email or OTP format.',
  })
  @ApiUnauthorizedResponse({
    description: 'OTP expired or failed to verify.',
  })
  @Post('verifyotp')
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @ApiOperation({
    summary: 'Reset password',
    description:
      'Resets password using the OTP token from verify OTP. Pass it as Bearer token in Authorization header.',
  })
  @ApiBearerAuth('access-token')
  @ApiOkResponse({
    description: 'Password reset successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Passwords do not match or are invalid.',
  })
  @ApiUnauthorizedResponse({
    description: 'Missing/invalid OTP token or user does not exist.',
  })
  @Post('resetpassword')
  resetPassword(@Req() req: Request, @Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(req, dto);
  }

  @ApiOperation({
    summary: 'Logout',
    description: 'Clears the refresh token cookie.',
  })
  @ApiOkResponse({
    description: 'Logout successful.',
  })
  @Post('logout')
  logout(@Req() req: Request, @Res({ passthrough: true }) response: Response) {
    return this.authService.logout(response, req.cookies?.refreshToken);
  }
}
