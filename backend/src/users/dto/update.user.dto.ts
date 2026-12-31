import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import { UserRole } from '../../common/enum/user.role.enum.js';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional({
    description: 'Updated user name',
    example: 'Roman Raut',
  })
  @IsOptional()
  @IsString({ message: 'Username must be a string' })
  @IsNotEmpty({ message: 'Username cannot be empty' })
  @MaxLength(100, {
    message: 'Username must not exceed 100 characters',
  })
  @Matches(/^[A-Za-z\s]+$/, {
    message: 'Username can only contain letters and spaces',
  })
  user_name?: string;

  @ApiPropertyOptional({
    description: 'Updated email',
    example: 'roman@example.com',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(255, {
    message: 'Email must not exceed 255 characters',
  })
  email?: string;

  @ApiPropertyOptional({
    description: 'Updated phone number',
    example: '9800000000',
  })
  @IsOptional()
  @IsString({ message: 'Phone number must be a string' })
  @IsNotEmpty({ message: 'Phone number cannot be empty' })
  @MaxLength(20, {
    message: 'Phone number must not exceed 20 characters',
  })
  phone?: string;

  @ApiPropertyOptional({
    description: 'User role',
    enum: UserRole,
    example: UserRole.TEACHER,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Invalid user role' })
  role?: UserRole;
}
