import { paginate, EnrollmentsQuery } from '../common/list.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../entity/user.entity.js';
import { Course } from '../entity/course.entity.js';
import { Enrollment } from '../entity/enrollment.entity.js';

import { CreateEnrollmentDto } from './dto/create.enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';

import { UserRole } from '../common/enum/user.role.enum.js';
import { EnrollmentStatus } from '../common/enum/enrollment.enum.js';

import { removePassword } from '../utils/remove.password.js';

interface Requester {
  id?: string;
  name?: string;
  email?: string;
  role?: UserRole;
}

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
  ) {}

  // CREATE ENROLLMENT
  // Creates a Student <-> Course relationship
  async findAll(q: EnrollmentsQuery, actor: { id: string; role: UserRole }) {
    const qb = this.enrollmentRepository.createQueryBuilder('r');
    qb.innerJoin('r.student', 's')
      .innerJoin('r.course', 'c')
      .addSelect(['s.id', 's.user_name', 'c.id', 'c.name']);
    qb.addSelect('s.email');
    if (actor.role === UserRole.TEACHER)
      qb.innerJoin('c.teacher', 'assigned', 'assigned.id = :actorId', {
        actorId: actor.id,
      });
    if (q.courseId) qb.andWhere('c.id = :courseId', { courseId: q.courseId });
    if (q.studentId)
      qb.andWhere('s.id = :studentId', { studentId: q.studentId });
    if (q.status) qb.andWhere('r.status = :status', { status: q.status });
    return paginate(
      qb,
      q,
      ['enrollment_date', 'status', 'id'],
      ['s.user_name', 's.email', 'c.name'],
      'DESC',
    );
  }

  async create(createEnrollmentDto: CreateEnrollmentDto) {
    const { studentId, courseId, status } = createEnrollmentDto;

    // Check if student exists
    const student = await this.userRepository.findOne({
      where: {
        id: studentId,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Make sure the selected user has STUDENT role
    if (student.role !== UserRole.STUDENT) {
      throw new BadRequestException('Only students can enroll in courses');
    }

    // Check if course exists
    const course = await this.courseRepository.findOne({
      where: {
        id: courseId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Prevent duplicate Student <-> Course enrollment
    const existingEnrollment = await this.enrollmentRepository.findOne({
      where: {
        student_id: studentId,
        course_id: courseId,
      },
    });

    if (existingEnrollment) {
      throw new ConflictException('Student is already enrolled in this course');
    }

    // Create enrollment relationship
    const enrollment = this.enrollmentRepository.create({
      student_id: studentId,
      course_id: courseId,
      status: status ?? EnrollmentStatus.ACTIVE,
    });

    // Save enrollment
    const savedEnrollment = await this.enrollmentRepository.save(enrollment);

    return {
      success: true,
      message: 'Student enrolled in course successfully',
      data: savedEnrollment,
    };
  }

  // GET STUDENT COURSES
  // Returns all courses in which a student is enrolled
  async getStudentCourses(studentId: string) {
    // Check if student exists
    const student = await this.userRepository.findOne({
      where: {
        id: studentId,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Find all enrollments and load related courses
    const enrollments = await this.enrollmentRepository.find({
      where: {
        student_id: studentId,
      },

      relations: {
        course: true,
      },

      order: {
        enrollment_date: 'DESC',
      },
    });

    return {
      success: true,
      message: 'Student courses fetched successfully',

      data: {
        student: removePassword(student),

        courses: enrollments.map((enrollment) => ({
          ...enrollment.course,
          enrollment_status: enrollment.status,
          enrollment_date: enrollment.enrollment_date,
        })),
      },
    };
  }

  // GET STUDENT ENROLLMENT RECORDS
  // ADMIN can view any student's enrollments
  // STUDENT can view only their own enrollments
  async findByStudent(studentId: string, requester?: Requester) {
    if (!requester) {
      throw new UnauthorizedException('User not authorized');
    }

    const requesterId = requester.id;
    const requesterRole = requester.role;

    // Check if the logged-in student is viewing their own record
    const isOwnStudentRecord = requesterId === studentId;

    // Restrict access to ADMIN or the student themself
    if (
      requesterRole !== UserRole.ADMIN &&
      (requesterRole !== UserRole.STUDENT || !isOwnStudentRecord)
    ) {
      throw new ForbiddenException(
        'Access denied. You can only view your own enrollments.',
      );
    }

    // Check if student exists
    const student = await this.userRepository.findOne({
      where: {
        id: studentId,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Find all enrollment records and load related courses
    const enrollments = await this.enrollmentRepository.find({
      where: {
        student_id: studentId,
      },

      relations: {
        course: true,
      },

      order: {
        enrollment_date: 'DESC',
      },
    });

    return {
      success: true,
      message: 'Student enrollments fetched successfully',
      data: enrollments,
    };
  }

  // GET COURSE STUDENTS
  // Returns all students enrolled in a specific course
  async getCourseStudents(courseId: string, requester: Requester) {
    if (
      requester.role === UserRole.TEACHER &&
      (!requester.id ||
        !(await this.courseRepository.existsBy({
          id: courseId,
          teacher: { id: requester.id },
        })))
    )
      throw new ForbiddenException('You do not teach this course');

    // Check if course exists
    const course = await this.courseRepository.findOne({
      where: {
        id: courseId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Find all enrollments and load related students
    const enrollments = await this.enrollmentRepository.find({
      where: {
        course_id: courseId,
      },

      relations: {
        student: true,
      },

      order: {
        enrollment_date: 'DESC',
      },
    });

    return {
      success: true,
      message: 'Course students fetched successfully',

      data: {
        course,

        students: enrollments
          .filter((enrollment) => enrollment.student.role === UserRole.STUDENT)
          .map((enrollment) => ({
            ...removePassword(enrollment.student),
            enrollment_status: enrollment.status,
            enrollment_date: enrollment.enrollment_date,
          })),
      },
    };
  }

  // UPDATE ENROLLMENT
  // Updates student, course, or enrollment status
  async update(id: number, updateEnrollmentDto: UpdateEnrollmentDto) {
    const { studentId, courseId, status } = updateEnrollmentDto;

    // Check that at least one field was provided
    this.validateUpdateFields(studentId, courseId, status);

    // Check if enrollment exists
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        id,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    // Validate new student if provided
    if (studentId) {
      await this.validateStudent(studentId);
    }

    // Validate new course if provided
    if (courseId) {
      await this.validateCourse(courseId);
    }

    // Use new values when provided
    // Otherwise keep existing values
    const finalStudentId = studentId ?? enrollment.student_id;

    const finalCourseId = courseId ?? enrollment.course_id;

    // Prevent duplicate Student <-> Course enrollment
    await this.checkDuplicateEnrollment(finalStudentId, finalCourseId, id);

    // Update student if provided
    if (studentId !== undefined) {
      enrollment.student_id = studentId;
    }

    // Update course if provided
    if (courseId !== undefined) {
      enrollment.course_id = courseId;
    }

    // Update status if provided
    if (status !== undefined) {
      enrollment.status = status;
    }

    // Save updated enrollment
    const updatedEnrollment = await this.enrollmentRepository.save(enrollment);

    return {
      success: true,
      message: 'Enrollment updated successfully',
      data: updatedEnrollment,
    };
  }

  // VALIDATE UPDATE FIELDS
  // Prevents an empty PATCH request
  private validateUpdateFields(
    studentId?: string,
    courseId?: string,
    status?: EnrollmentStatus,
  ) {
    if (
      studentId === undefined &&
      courseId === undefined &&
      status === undefined
    ) {
      throw new BadRequestException('No fields provided to update');
    }
  }

  // VALIDATE STUDENT
  // Checks if the user exists and has STUDENT role
  private async validateStudent(studentId: string) {
    const student = await this.userRepository.findOne({
      where: {
        id: studentId,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    if (student.role !== UserRole.STUDENT) {
      throw new BadRequestException('Selected user is not a student');
    }
  }

  // VALIDATE COURSE
  // Checks if the course exists
  private async validateCourse(courseId: string) {
    const course = await this.courseRepository.findOne({
      where: {
        id: courseId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }
  }

  // CHECK DUPLICATE ENROLLMENT
  // Prevents the same student from joining the same course twice
  private async checkDuplicateEnrollment(
    studentId: string,
    courseId: string,
    currentEnrollmentId: number,
  ) {
    const existingEnrollment = await this.enrollmentRepository.findOne({
      where: {
        student_id: studentId,
        course_id: courseId,
      },
    });

    if (existingEnrollment && existingEnrollment.id !== currentEnrollmentId) {
      throw new ConflictException('Student is already enrolled in this course');
    }
  }

  // REMOVE STUDENT FROM COURSE
  // Deletes only the Enrollment relationship
  // Student and Course records remain unchanged
  async removeStudentFromCourse(courseId: string, studentId: string) {
    // Check if course exists
    const course = await this.courseRepository.findOne({
      where: {
        id: courseId,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if student exists
    const student = await this.userRepository.findOne({
      where: {
        id: studentId,
        role: UserRole.STUDENT,
      },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // Find Student <-> Course relationship
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        student_id: studentId,
        course_id: courseId,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Student is not enrolled in this course');
    }

    // Delete only the enrollment relationship
    await this.enrollmentRepository.remove(enrollment);

    return {
      success: true,
      message: 'Student removed from course successfully',

      data: {
        student_id: studentId,
        course_id: courseId,
      },
    };
  }
}
