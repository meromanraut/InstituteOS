import { EnrollmentsQuery, ApiPage } from '../common/list.js';
import {
  Query,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create.enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Enrollments')
@ApiBearerAuth('access-token')
@Controller()
@UseGuards(JwtAuthGuard, RoleGuard)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}
  @Get('enrollments')
  @ApiPage()
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  findAll(
    @Query() q: EnrollmentsQuery,
    @Req() req: { user: { id: string; role: UserRole } },
  ) {
    return this.enrollmentsService.findAll(q, req.user);
  }

  @ApiOperation({
    summary: 'Enroll a student in a course',
    description:
      'Creates the Student–Course relationship. The user must exist with STUDENT role and the course must exist. Duplicate enrollment is not allowed. ADMIN only.',
  })
  @ApiCreatedResponse({
    description: 'Student enrolled successfully.',
  })
  @ApiBadRequestResponse({
    description:
      'User exists but is not a student, or request data is invalid.',
  })
  @ApiConflictResponse({
    description: 'Student is already enrolled in this course.',
  })
  @ApiNotFoundResponse({
    description: 'Student or course not found.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can enroll students in courses.',
  })
  // CREATE ENROLLMENT
  @Post('enrollments')
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(dto);
  }

  @ApiOperation({
    summary: 'Get courses of a student',
    description:
      'Returns all courses in which the specified student is currently enrolled.',
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Student courses fetched successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student not found.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN and TEACHER can view student courses.',
  })
  // GET ALL COURSES OF ONE STUDENT
  @Get('students/:studentId/courses')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  getStudentCourses(@Param('studentId') studentId: string) {
    return this.enrollmentsService.getStudentCourses(studentId);
  }

  @ApiOperation({
    summary: 'Get student enrollment records',
    description:
      'Returns enrollment records for a student. ADMIN can view any student; a STUDENT can view only their own enrollment records.',
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Enrollment records fetched successfully.',
  })
  @ApiForbiddenResponse({
    description:
      'Student attempted to access another student’s enrollment records.',
  })
  @ApiNotFoundResponse({
    description: 'Student not found.',
  })

  // GET STUDENT'S ENROLLMENT RECORDS
  @Get('students/:studentId/enrollments')
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  findByStudent(@Param('studentId') studentId: string, @Req() req: any) {
    return this.enrollmentsService.findByStudent(studentId, req.user);
  }

  @ApiOperation({
    summary: 'Get students enrolled in a course',
    description: 'Returns all students enrolled in the specified course.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Course students fetched successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Course not found.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN and TEACHER can view enrolled students.',
  })
  // GET ALL STUDENTS OF ONE COURSE
  @Get('courses/:courseId/students')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  getCourseStudents(
    @Param('courseId') courseId: string,
    @Req() req: { user: { id: string; role: UserRole } },
  ) {
    return this.enrollmentsService.getCourseStudents(courseId, req.user);
  }

  @ApiOperation({
    summary: 'Update enrollment',
    description:
      'Updates the student, course, or enrollment status. ADMIN only.',
  })
  @ApiParam({
    name: 'id',
    description: 'Enrollment ID',
    type: Number,
  })
  @ApiOkResponse({
    description: 'Enrollment updated successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid student or no fields provided to update.',
  })
  @ApiNotFoundResponse({
    description: 'Enrollment, student, or course not found.',
  })
  @ApiConflictResponse({
    description: 'Student is already enrolled in this course.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can update enrollment.',
  })
  // UPDATE ENROLLMENT
  @Patch('enrollments/:id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEnrollmentDto,
  ) {
    return this.enrollmentsService.update(id, dto);
  }

  @ApiOperation({
    summary: 'Remove student from a course',
    description:
      'Deletes only the Enrollment relationship. The student account and course are not deleted. ADMIN only.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    type: String,
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Student removed from course successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student, course, or enrollment not found.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can remove a student from a course.',
  })
  // REMOVE STUDENT FROM COURSE
  @Delete('courses/:courseId/students/:studentId')
  @Roles(UserRole.ADMIN)
  removeStudentFromCourse(
    @Param('courseId') courseId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.enrollmentsService.removeStudentFromCourse(courseId, studentId);
  }
}
