import { CreatePaymentDto, UpdatePaymentDto } from './dto/payment.dto.js';
import { Enrollment } from '../entity/enrollment.entity.js';
import { Course } from '../entity/course.entity.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Payment } from '../entity/payment.entity.js';
import { Repository } from 'typeorm';
import { PaymentStatus } from '../common/enum/payment.enum.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
  ) {}

  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const { student_id, course_id, amount } = createPaymentDto;
    const balance = await this.getOutstandingAmount(student_id, course_id);
    if (amount > balance.outstanding_amount)
      throw new BadRequestException('Payment exceeds outstanding balance');
    const payment = this.paymentRepository.create(createPaymentDto);

    return await this.paymentRepository.save(payment);
  }

  async findAll(): Promise<Payment[]> {
    return await this.paymentRepository.find({
      order: {
        payment_date: 'DESC',
      },
    });
  }

  async findByTransactionUuid(transactionUuid: string) {
    return this.paymentRepository.findOne({
      where: {
        transaction_uuid: transactionUuid,
      },
    });
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: {
        payment_id: Number(id),
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }
    return payment;
  }

  async findByStudent(studentId: string): Promise<Payment[]> {
    return await this.paymentRepository.find({
      where: {
        student_id: studentId,
      },
      order: {
        payment_date: 'DESC',
      },
    });
  }

  async getTotalPaid(studentId: string) {
    const result = await this.paymentRepository
      .createQueryBuilder('payment')
      .select('COALESCE(SUM(payment.amount), 0)', 'total')
      .where('payment.student_id = :studentId', { studentId })
      .andWhere('payment.payment_status = :status', {
        status: 'PAID',
      })
      .getRawOne();

    return {
      student_id: studentId,
      total_paid: Number(result.total),
    };
  }

  async getOutstandingAmount(studentId: string, courseId: string) {
    if (
      !(await this.courseRepository.manager.existsBy(Enrollment, {
        student_id: studentId,
        course_id: courseId,
      }))
    )
      throw new BadRequestException('Student is not enrolled in this course');
    const course = await this.courseRepository.findOne({
      where: {
        id: courseId,
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    const totalFee = Number(course.fee);

    const result = await this.paymentRepository
      .createQueryBuilder('payment')
      .select('COALESCE(SUM(payment.amount), 0)', 'total')
      .where('payment.student_id = :studentId', { studentId })
      .andWhere('payment.course_id = :courseId', { courseId })
      .andWhere('payment.payment_status = :status', {
        status: PaymentStatus.PAID,
      })
      .getRawOne();

    const totalPaid = Number(result.total);

    const outstandingAmount = Number(
      Math.max(totalFee - totalPaid, 0).toFixed(2),
    );
    return {
      student_id: studentId,
      course_id: courseId,
      total_fee: totalFee,
      total_paid: totalPaid,
      outstanding_amount: outstandingAmount,
    };
  }

  async getTotalPaidByAllStudents() {
    const result = await this.paymentRepository
      .createQueryBuilder('payment')
      .select('COALESCE(SUM(payment.amount), 0)', 'totalPaid')
      .where('payment.payment_status = :status', {
        status: PaymentStatus.PAID,
      })
      .getRawOne();

    return {
      totalPaid: Number(result.totalPaid),
    };
  }

  async filterPayments(
    status?: PaymentStatus,
    date?: string,
  ): Promise<Payment[]> {
    const query = this.paymentRepository.createQueryBuilder('payment');

    if (status) {
      query.andWhere('payment.payment_status = :status', { status });
    }
    if (date) {
      query.andWhere('DATE(payment.payment_date) = :date', { date });
    }
    query.orderBy('payment.payment_date', 'DESC');

    return query.getMany();
  }

  async update(
    id: string,
    UpdatePaymentDto: UpdatePaymentDto,
  ): Promise<Payment> {
    const payment = await this.findOne(id);

    Object.assign(payment, UpdatePaymentDto);

    return await this.paymentRepository.save(payment);
  }

  // Delete
  async remove(id: string): Promise<{ message: string }> {
    const payment = await this.findOne(id);

    await this.paymentRepository.remove(payment);

    return {
      message: `Payment with ID ${id} deleted successfully`,
    };
  }

  async markPaymentAsPaid(
    transactionUuid: string,
    totalAmount: number,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: {
        transaction_uuid: transactionUuid,
      },
    });

    if (!payment) {
      throw new NotFoundException(
        `Payment with transaction UUID ${transactionUuid} not found`,
      );
    }

    if (Number(payment.amount) !== Number(totalAmount)) {
      throw new BadRequestException('Payment amount does not match');
    }

    if (payment.payment_status === PaymentStatus.PAID) {
      return payment;
    }

    payment.payment_status = PaymentStatus.PAID;

    return this.paymentRepository.save(payment);
  }
}
