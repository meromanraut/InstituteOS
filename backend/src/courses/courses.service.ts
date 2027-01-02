import { paginate, CoursesQuery } from '../common/list.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../entity/user.entity.js';
import { Course } from '../entity/course.entity.js';

import { CreateCourseDto, UpdateCourseDto } from './dto/courses.dto.js';

import { UserRole } from '../common/enum/user.role.enum.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // CREATE
  async create(createCourseDto: CreateCourseDto) {
    const { teacherId, ...courseData } = createCourseDto;

    let teacher: User | null = null;

    if (teacherId) {
      teacher = await this.userRepository.findOne({
        where: {
          id: teacherId,
          role: UserRole.TEACHER,
        },
      });

      if (!teacher) {
        throw new BadRequestException('Teacher not found');
      }
    }

    const course = this.courseRepository.create({
      ...courseData,
      teacher,
    });

    return this.courseRepository.save(course);
  }

  // READ ALL
  async findAll(q: CoursesQuery) {
    const qb = this.courseRepository.createQueryBuilder('r');
    qb.leftJoin('r.teacher', 'teacher');
    if (q.teacherId)
      qb.andWhere('teacher.id = :teacherId', { teacherId: q.teacherId });
    return paginate(
      qb,
      q,
      ['name', 'fee', 'duration', 'id'],
      ['r.name', 'r.description', 'teacher.user_name'],
    );
  }

  // GET COURSES ASSIGNED TO A TEACHER
  async findByTeacherId(teacherId: string) {
    return this.courseRepository.find({
      where: {
        teacher: {
          id: teacherId,
          role: UserRole.TEACHER,
        },
      },
    });
  }

  // READ ONE
  async findOne(id: string) {
    const course = await this.courseRepository.findOne({
      where: {
        id,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  // UPDATE
  async update(id: string, updateCourseDto: UpdateCourseDto) {
    const course = await this.findOne(id);

    const { teacherId, ...courseData } = updateCourseDto;

    Object.assign(course, courseData);

    if (teacherId !== undefined) {
      const teacher = await this.userRepository.findOne({
        where: {
          id: teacherId,
          role: UserRole.TEACHER,
        },
      });

      if (!teacher) {
        throw new BadRequestException('Teacher not found');
      }

      course.teacher = teacher;
    }

    return this.courseRepository.save(course);
  }

  // DELETE
  async remove(id: string) {
    const course = await this.findOne(id);

    await this.courseRepository.remove(course);

    return {
      message: 'Course deleted successfully',
    };
  }
}
