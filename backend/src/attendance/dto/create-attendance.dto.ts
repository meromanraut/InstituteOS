import { IsNotEmpty, IsUUID, IsEnum, IsDateString } from 'class-validator';
import { AttendanceStatus } from '../../common/enum/attendance-status.enums.js';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAttendance {
  @ApiProperty({
    description: 'Student user ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsNotEmpty()
  studentId: string;

  @ApiProperty({
    description: 'Course ID',
    example: '7c16a196-fcd3-4b42-ae62-c866bb4b53ad',
  })
  @IsUUID()
  @IsNotEmpty()
  courseId: string;

  @ApiProperty({
    description: 'Attendance date',
    example: '2026-09-22',
  })
  @IsDateString()
  @IsNotEmpty()
  date: string;

  @ApiProperty({
    description: 'Attendance status',
    enum: AttendanceStatus,
    example: AttendanceStatus.PRESENT,
  })
  @IsEnum(AttendanceStatus)
  @IsNotEmpty()
  status: AttendanceStatus;
}
