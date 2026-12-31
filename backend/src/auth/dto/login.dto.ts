import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class LoginDto {
  @IsEmail(
    {},
    {
      message: 'Please provide a valid email address',
    },
  )
  @ApiProperty({
    description: 'Registered user email',
    example: 'admin@example.com',
  })
  @IsNotEmpty({
    message: 'Email is required',
  })
  email: string;

  @ApiProperty({
    description: 'User account password',
    example: 'Admin@123',
  })
  @IsString({
    message: 'Password must be a string',
  })
  @IsNotEmpty({
    message: 'Password is required',
  })
  password: string;
}
