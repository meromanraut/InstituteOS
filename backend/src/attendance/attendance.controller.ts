import { AttendanceQuery, ApiPage } from '../common/list.js';
import {
  Query,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { AttendanceService } from './attendance.service.js';
import { CreateAttendance } from './dto/create-attendance.dto.js';
import { UpdateAttendanceDto } from './dto/update-attendance.dto.js';

import { Roles } from '../auth/decorators/role.decorator.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';

import { UserRole } from '../common/enum/user.role.enum.js';

import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    role: UserRole;
  };
}

@ApiTags('Attendance')
@ApiBearerAuth('access-token')
@Controller('attendance')
@UseGuards(JwtAuthGuard, RoleGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}
  @Get() @ApiPage() @Roles(UserRole.ADMIN, UserRole.TEACHER) findAll(
    @Query() q: AttendanceQuery,
    @Req() req: { user: { id: string; role: UserRole } },
  ) {
    return this.attendanceService.findAll(q, req.user);
  }

  @ApiOperation({
    summary: 'Mark student attendance',
    description:
      'Creates an attendance record for a student enrolled in a course. ADMIN can mark attendance for any course. TEACHER can mark attendance only for their assigned course.',
  })
  @ApiCreatedResponse({
    description: 'Attendance marked successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student enrollment not found.',
  })
  @ApiForbiddenResponse({
    description: 'Teacher is not assigned to the selected course.',
  })
  // MARK STUDENT ATTENDANCE
  @Post()
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  create(@Body() dto: CreateAttendance, @Req() req: AuthenticatedRequest) {
    return this.attendanceService.create(dto, req.user);
  }

  @ApiOperation({
    summary: 'Get course attendance',
    description:
      'Returns attendance records for a course. ADMIN can view any course. TEACHER can view only their assigned course.',
  })
  @ApiParam({
    name: 'id',
    description: 'Course ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Course attendance fetched successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Course not found.',
  })
  @ApiForbiddenResponse({
    description: 'Teacher is not assigned to this course.',
  })
  // GET COURSE ATTENDANCE
  @Get('courses/:id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  findByCourse(
    @Param('id', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.attendanceService.findByCourse(courseId, req.user);
  }

  @ApiOperation({
    summary: 'Get student attendance',
    description:
      'Returns attendance records for a student. ADMIN can view all records. TEACHER can view attendance only for courses assigned to them.',
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Student attendance fetched successfully.',
  })
  @ApiForbiddenResponse({
    description:
      'Teacher does not have access to the student attendance records.',
  })
  // GET STUDENT ATTENDANCE
  @Get('students/:studentId')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  findByStudent(
    @Param('studentId', ParseUUIDPipe)
    studentId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.attendanceService.findByStudent(studentId, req.user);
  }

  @ApiOperation({
    summary: 'Get attendance percentage',
    description:
      'Calculates attendance percentage for an enrollment. ADMIN can view any enrollment. TEACHER can view enrollments belonging to their assigned course.',
  })
  @ApiParam({
    name: 'enrollmentId',
    description: 'Enrollment ID',
    type: Number,
  })
  @ApiOkResponse({
    description: 'Attendance percentage calculated successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Enrollment not found.',
  })
  @ApiForbiddenResponse({
    description: 'Teacher is not assigned to this course.',
  })
  // GET ATTENDANCE PERCENTAGE
  @Get('enrollments/:enrollmentId/percentage')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  getPercentage(
    @Param('enrollmentId', ParseIntPipe)
    enrollmentId: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.attendanceService.getPercentage(enrollmentId, req.user);
  }

  // UPDATE ATTENDANCE
  @Patch(':id')
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Correct an existing attendance record (e.g., LATE → PRESENT)',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAttendanceDto,
    @Req() req: Request & { user: { id: string; role: string } },
  ) {
    return this.attendanceService.update(id, dto, req.user);
  }
}
