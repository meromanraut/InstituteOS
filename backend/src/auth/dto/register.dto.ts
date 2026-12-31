import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../../common/enum/user.role.enum.js';
export class RegisterDto {
  @IsOptional() @IsEnum(UserRole) role?: UserRole;
  @ApiProperty({
    description: 'Full name of the user',
    example: 'Roman Raut',
  })
  @IsString({ message: 'Username must be a string' })
  @IsNotEmpty({ message: 'Username is required' })
  @MaxLength(100, {
    message: 'Username must not exceed 100 characters',
  })
  @Matches(/^[A-Za-z\s]+$/, {
    message: 'Username can only contain letters and spaces',
  })
  user_name: string;

  @ApiProperty({
    description: 'Unique email address',
    example: 'roman@example.com',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  @MaxLength(255, {
    message: 'Email must not exceed 255 characters',
  })
  email: string;

  @ApiProperty({
    description: 'Password with uppercase letter, number and special character',
    example: 'Roman@123',
  })
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, {
    message: 'Password must be at least 8 characters long',
  })
  @Matches(/[A-Z]/, {
    message: 'Password must contain at least one uppercase letter',
  })
  @Matches(/\d/, {
    message: 'Password must contain at least one number',
  })
  @Matches(/[^A-Za-z0-9]/, {
    message: 'Password must contain at least one special character',
  })
  password: string;

  @ApiProperty({
    description: 'Contact phone number',
    example: '9800000000',
  })
  @IsString({ message: 'Phone number must be a string' })
  @IsNotEmpty({ message: 'Phone number is required' })
  @MaxLength(20, {
    message: 'Phone number must not exceed 20 characters',
  })
  phone: string;
}
