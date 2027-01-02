import { CoursesQuery, ApiPage } from '../common/list.js';
import { CoursesService } from './courses.service.js';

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

import { CreateCourseDto, UpdateCourseDto } from './dto/courses.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';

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
} from '@nestjs/swagger';

@ApiTags('Courses')
@ApiBearerAuth('access-token')
@Controller('courses')
@UseGuards(JwtAuthGuard, RoleGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @ApiOperation({
    summary: 'Create a course',
    description:
      'Creates a new course. Teacher assignment is optional. Only ADMIN can create courses.',
  })
  @ApiCreatedResponse({
    description: 'Course created successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid course data or selected teacher is not valid.',
  })
  @ApiForbiddenResponse({
    description: 'Only ADMIN can create courses.',
  })
  // CREATE COURSE
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createCourseDto: CreateCourseDto) {
    return this.coursesService.create(createCourseDto);
  }

  @ApiOperation({
    summary: 'Get all courses',
    description: 'Returns all courses available in the institute.',
  })
  @ApiPage()
  // GET ALL COURSES
  @Get()
  findAll(@Query() q: CoursesQuery) {
    return this.coursesService.findAll(q);
  }

  @ApiOperation({
    summary: 'Get courses assigned to a teacher',
    description: 'Returns all courses assigned to the specified teacher.',
  })
  @ApiParam({
    name: 'teacherId',
    description: 'Teacher user ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Teacher courses fetched successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Teacher or assigned courses not found.',
  })

  // GET COURSES ASSIGNED TO A TEACHER
  @Get('teacher/:teacherId')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  findByTeacherId(@Param('teacherId') teacherId: string) {
    return this.coursesService.findByTeacherId(teacherId);
  }

  @ApiOperation({
    summary: 'Get course by ID',
    description: 'Returns complete information for one course.',
  })
  @ApiParam({
    name: 'id',
    description: 'Course ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Course found successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Course not found.',
  })

  // GET ONE
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @ApiOperation({
    summary: 'Update a course',
    description:
      'Updates course information or assigns/changes its teacher. ADMIN only.',
  })
  @ApiParam({
    name: 'id',
    description: 'Course ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Course updated successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Course not found.',
  })

  // UPDATE
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateCourseDto: UpdateCourseDto) {
    return this.coursesService.update(id, updateCourseDto);
  }

  @ApiOperation({
    summary: 'Delete a course',
    description: 'Deletes a course from the system. ADMIN only.',
  })
  @ApiParam({
    name: 'id',
    description: 'Course ID',
    type: String,
  })
  @ApiOkResponse({
    description: 'Course deleted successfully.',
  })
  @ApiNotFoundResponse({
    description: 'Course not found.',
  })

  // DELETE
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }
}
