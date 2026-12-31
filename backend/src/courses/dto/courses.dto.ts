import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsOptional,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateCourseDto {
  @ApiProperty({
    description: 'Name of the course',
    example: 'Web Development',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Description of the course',
    example: 'Introduction to modern web application development.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'Duration of the course',
    example: '6 months',
  })
  @IsString()
  @IsNotEmpty()
  duration: string;

  @ApiProperty({
    description: 'Course fee',
    example: 25000,
    minimum: 0,
  })
  @IsNumber()
  @IsPositive()
  fee: number;
  @ApiPropertyOptional({
    description:
      'ID of the teacher assigned to the course. Course can be created without a teacher.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsString()
  teacherId?: string;
}

export class UpdateCourseDto extends PartialType(CreateCourseDto) {}
