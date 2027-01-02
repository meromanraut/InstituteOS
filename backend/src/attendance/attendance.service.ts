import { paginate, AttendanceQuery } from '../common/list.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Course } from '../entity/course.entity.js';
import { Attendance } from '../entity/attendance.entity.js';
import { Enrollment } from '../entity/enrollment.entity.js';

import { CreateAttendance } from './dto/create-attendance.dto.js';

import { UserRole } from '../common/enum/user.role.enum.js';
import { AttendanceStatus } from '../common/enum/attendance-status.enums.js';
import { UpdateAttendanceDto } from './dto/update-attendance.dto.js';

interface Requester {
  id: string;
  role: UserRole;
}

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,

    @InjectRepository(Course)
    private readonly courseRepo: Repository<Course>,

    @InjectRepository(Enrollment)
    private readonly enrollmentRepo: Repository<Enrollment>,
  ) {}

  // MARK STUDENT ATTENDANCE
  async findAll(q: AttendanceQuery, actor: { id: string; role: UserRole }) {
    const qb = this.attendanceRepo.createQueryBuilder('r');
    qb.innerJoinAndSelect('r.enrollment', 'en');
    qb.innerJoin('en.student', 's')
      .innerJoin('en.course', 'c')
      .addSelect(['s.id', 's.user_name', 'c.id', 'c.name']);
    if (actor.role === UserRole.TEACHER)
      qb.innerJoin('c.teacher', 'assigned', 'assigned.id = :actorId', {
        actorId: actor.id,
      });
    if (q.courseId) qb.andWhere('c.id = :courseId', { courseId: q.courseId });
    if (q.studentId)
      qb.andWhere('s.id = :studentId', { studentId: q.studentId });
    if (q.status) qb.andWhere('r.status = :status', { status: q.status });
    if (q.date) qb.andWhere('r.date = :date', { date: q.date });
    return paginate(
      qb,
      q,
      ['date', 'status', 'created_at', 'id'],
      ['s.user_name', 'c.name'],
      'DESC',
    );
  }

  async create(dto: CreateAttendance, requester: Requester) {
    // Find Student <-> Course enrollment
    const enrollment = await this.enrollmentRepo.findOne({
      where: {
        student_id: dto.studentId,
        course_id: dto.courseId,
      },

      relations: {
        course: {
          teacher: true,
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Student is not enrolled in the course');
    }

    if (enrollment.status !== 'ACTIVE')
      throw new ForbiddenException('Enrollment is inactive');
    // TEACHER can mark attendance only for their own course
    if (
      requester.role === UserRole.TEACHER &&
      enrollment.course.teacher?.id !== requester.id
    ) {
      throw new ForbiddenException('You do not teach this course');
    }

    const attendance = this.attendanceRepo.create({
      enrollment,
      date: dto.date,
      status: dto.status,
    });

    try {
      const savedAttendance = await this.attendanceRepo.save(attendance);

      return {
        id: savedAttendance.id,
        enrollmentId: enrollment.id,
        studentId: dto.studentId,
        courseId: dto.courseId,
        status: savedAttendance.status,
        date: savedAttendance.date,
      };
    } catch (error: any) {
      if (error.code === '23505') {
        throw new ConflictException(
          'Attendance already recorded for this student on this date',
        );
      }

      throw error;
    }
  }

  // GET COURSE ATTENDANCE
  async findByCourse(courseId: string, requester: Requester) {
    // Check if course exists
    const course = await this.courseRepo.findOne({
      where: {
        id: courseId,
      },

      relations: {
        teacher: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // TEACHER can view only their assigned course
    if (
      requester.role === UserRole.TEACHER &&
      course.teacher?.id !== requester.id
    ) {
      throw new ForbiddenException('You do not teach this course');
    }

    const attendance = await this.attendanceRepo.find({
      where: {
        enrollment: {
          course: {
            id: courseId,
          },
        },
      },

      relations: {
        enrollment: {
          student: true,
          course: true,
        },
      },

      order: {
        date: 'DESC',
      },
    });

    // Return only required attendance information
    return attendance.map((record) => ({
      id: record.id,
      enrollmentId: record.enrollment.id,

      studentId: record.enrollment.student.id,

      studentName: record.enrollment.student.user_name,

      courseId: record.enrollment.course.id,

      courseName: record.enrollment.course.name,

      status: record.status,
      date: record.date,
    }));
  }

  // GET STUDENT ATTENDANCE
  async findByStudent(studentId: string, requester: Requester) {
    const where: any = {
      enrollment: {
        student: {
          id: studentId,
        },
      },
    };

    // TEACHER can view attendance only from their own courses
    if (requester.role === UserRole.TEACHER) {
      where.enrollment.course = {
        teacher: {
          id: requester.id,
        },
      };
    }

    const attendance = await this.attendanceRepo.find({
      where,

      relations: {
        enrollment: {
          student: true,
          course: {
            teacher: true,
          },
        },
      },

      order: {
        date: 'DESC',
      },
    });

    // Return only required attendance information
    return attendance.map((record) => ({
      id: record.id,
      enrollmentId: record.enrollment.id,

      courseId: record.enrollment.course.id,

      courseName: record.enrollment.course.name,

      status: record.status,
      date: record.date,
    }));
  }

  // GET ATTENDANCE PERCENTAGE
  async getPercentage(
    enrollmentId: number,
    requester: Requester,
  ): Promise<{
    present: number;
    absent: number;
    late: number;
    presentPercentage: number;
  }> {
    // Check enrollment
    const enrollment = await this.enrollmentRepo.findOne({
      where: {
        id: enrollmentId,
      },

      relations: {
        course: {
          teacher: true,
        },

        student: true,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    // TEACHER can view percentage only for their own course
    if (
      requester.role === UserRole.TEACHER &&
      enrollment.course.teacher?.id !== requester.id
    ) {
      throw new ForbiddenException('You do not teach this course');
    }

    // Get all attendance records for this enrollment
    const attendance = await this.attendanceRepo.find({
      where: {
        enrollment: {
          id: enrollmentId,
        },
      },
    });

    if (attendance.length === 0) {
      return {
        present: 0,
        absent: 0,
        late: 0,
        presentPercentage: 0,
      };
    }

    const present = attendance.filter(
      (record) => record.status === AttendanceStatus.PRESENT,
    ).length;

    const absent = attendance.filter(
      (record) => record.status === AttendanceStatus.ABSENT,
    ).length;

    const late = attendance.filter(
      (record) => record.status === AttendanceStatus.LATE,
    ).length;

    return {
      present,
      absent,
      late,
      presentPercentage: (present / attendance.length) * 100,
    };
  }

  // update attendance
  async update(
    id: string,
    dto: UpdateAttendanceDto,
    requester: { id: string; role: string },
  ) {
    const attendance = await this.attendanceRepo.findOne({
      where: { id },
      relations: { enrollment: { course: { teacher: true } } },
    });

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    if (
      requester.role === UserRole.TEACHER &&
      attendance.enrollment.course.teacher?.id !== requester.id
    ) {
      throw new ForbiddenException('You do not teach this course');
    }

    if (dto.status) {
      attendance.status = dto.status;
    }

    const saved = await this.attendanceRepo.save(attendance);

    return {
      id: saved.id,
      status: saved.status,
      date: saved.date,
    };
  }
}
