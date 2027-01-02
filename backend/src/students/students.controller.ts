import { PageQuery, ApiPage } from '../common/list.js';
import {
  Query,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { StudentsService } from './students.service.js';
import { CreateStudentDto, UpdateStudentDto } from './dto/students.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';

@UseGuards(JwtAuthGuard, RoleGuard)
@ApiTags('Students')
@ApiBearerAuth('access-token')
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @ApiOperation({
    summary: 'Create a student',
    description:
      'Creates a new student account. Only ADMIN users can perform this operation.',
  })
  @ApiCreatedResponse({
    description: 'Student created successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid student data.',
  })
  @ApiUnauthorizedResponse({
    description: 'JWT token is missing or invalid.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can create students.',
  })

  // CREATE STUDENT
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createStudentDto: CreateStudentDto) {
    return this.studentsService.create(createStudentDto);
  }

  @ApiOperation({
    summary: 'Get all students',
    description:
      'Returns all users whose role is STUDENT. Accessible by ADMIN and TEACHER.',
  })
  @ApiPage()
  @ApiUnauthorizedResponse({
    description: 'Authentication required.',
  })
  @ApiForbiddenResponse({
    description: 'User does not have permission to view students.',
  })

  // GET ALL STUDENTS
  @Get()
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  findAll(@Query() q: PageQuery) {
    return this.studentsService.findAll(q);
  }

  @ApiOperation({
    summary: 'Get student by ID',
    description:
      'Returns the details of one student using the student user ID.',
  })
  @ApiParam({
    name: 'id',
    description: 'Student user ID',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiOkResponse({
    description: 'Student found successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student not found.',
  })

  // GET ONE STUDENT
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  findOne(@Param('id') id: string) {
    return this.studentsService.findById(id);
  }

  @ApiOperation({
    summary: 'Update a student',
    description:
      'Updates student information. Only ADMIN can update a student.',
  })
  @ApiParam({
    name: 'id',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Student updated successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student not found.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can update students.',
  })

  // UPDATE STUDENT
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateStudentDto: UpdateStudentDto) {
    return this.studentsService.update(id, updateStudentDto);
  }

  @ApiOperation({
    summary: 'Delete a student',
    description:
      'Deletes a student user account. Only ADMIN can perform this operation.',
  })
  @ApiParam({
    name: 'id',
    description: 'Student user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Student deleted successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Student not found.',
  })

  // DELETE STUDENT
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.studentsService.remove(id);
  }
}
