import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateStudentDto {
  @ApiProperty({
    description: 'Full name of the student',
    example: 'Roman Raut',
  })
  @IsString()
  @IsNotEmpty()
  user_name: string;

  @ApiProperty({
    description: 'Unique email address of the student',
    example: 'roman@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Student account password',
    example: 'Student@123',
    minLength: 6,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @ApiProperty({
    description: 'Student contact number',
    example: '9800000000',
  })
  @IsString()
  @IsNotEmpty()
  phone: string;
}

export class UpdateStudentDto extends PartialType(
  OmitType(CreateStudentDto, ['password'] as const),
) {}
