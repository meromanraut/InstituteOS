import { paginate, PageQuery } from '../common/list.js';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import bcrypt from 'bcrypt';

import { User } from '../entity/user.entity.js';
import { UserRole } from '../common/enum/user.role.enum.js';
import { removePassword } from '../utils/remove.password.js';
import { CreateStudentDto, UpdateStudentDto } from './dto/students.dto.js';

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // CREATE STUDENT
  async create(createStudentDto: CreateStudentDto) {
    const existingUser = await this.userRepository.findOne({
      where: {
        email: createStudentDto.email,
      },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(createStudentDto.password, 10);

    const student = this.userRepository.create({
      ...createStudentDto,
      password: hashedPassword,
      role: UserRole.STUDENT,
    });

    const savedStudent = await this.userRepository.save(student);

    return {
      success: true,
      message: 'Student created successfully',
      data: removePassword(savedStudent),
    };
  }

  // GET ALL STUDENTS
  async findAll(q: PageQuery) {
    const qb = this.userRepository.createQueryBuilder('r');
    qb.where('r.role = :role', { role: UserRole.STUDENT });
    return paginate(
      qb,
      q,
      ['user_name', 'email', 'created_at', 'updated_at', 'id'],
      ['r.user_name', 'r.email', 'r.phone'],
    );
  }

  // GET ONE STUDENT
  async findById(id: string) {
    const student = await this.userRepository.findOne({
      where: {
        id,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return {
      success: true,
      message: 'Student found successfully',
      data: removePassword(student),
    };
  }

  // UPDATE STUDENT
  async update(id: string, updateStudentDto: UpdateStudentDto) {
    const student = await this.userRepository.findOne({
      where: {
        id,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    if (updateStudentDto.email && updateStudentDto.email !== student.email) {
      const existingUser = await this.userRepository.findOne({
        where: {
          email: updateStudentDto.email,
        },
      });

      if (existingUser) {
        throw new ConflictException('Email already exists');
      }
    }

    Object.assign(student, updateStudentDto);

    student.role = UserRole.STUDENT;

    const updatedStudent = await this.userRepository.save(student);

    return {
      success: true,
      message: 'Student updated successfully',
      data: removePassword(updatedStudent),
    };
  }

  // DELETE STUDENT
  async remove(id: string) {
    const student = await this.userRepository.findOne({
      where: {
        id,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    await this.userRepository.remove(student);

    return {
      success: true,
      message: 'Student deleted successfully',
      data: null,
    };
  }
}
