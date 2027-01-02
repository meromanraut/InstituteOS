import { PaymentsQuery, ApiPage } from '../common/list.js';
import { randomUUID } from 'node:crypto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { RoleGuard } from '../auth/guards/role.guard.js';
import { Roles } from '../auth/decorators/role.decorator.js';
import { UserRole } from '../common/enum/user.role.enum.js';
import { PaymentMethod } from '../common/enum/payment.enum.js';
import {
  UseGuards,
  applyDecorators,
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto, UpdatePaymentDto } from './dto/payment.dto.js';
import { PaymentStatus } from '../common/enum/payment.enum.js';
import { EsewaPaymentDto } from './dto/esewa-payment.dto.js';
import { EsewaService } from './esewa.service.js';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

const Finance = () =>
  applyDecorators(UseGuards(JwtAuthGuard, RoleGuard), Roles(UserRole.ADMIN));
@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly esewaService: EsewaService,
  ) {}

  @ApiOperation({
    summary: 'Create payment',
  })
  @ApiCreatedResponse({
    description: 'Payment created successfully.',
  })
  // Create a payment
  @Finance()
  @Post()
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentsService.create(createPaymentDto);
  }

  @ApiOperation({
    summary: 'Get all payments',
  })
  @ApiPage()

  // Get all payments
  @Finance()
  @Get()
  findAll(@Query() q: PaymentsQuery) {
    return this.paymentsService.findAll(q);
  }

  @Finance()
  @Get('student/:studentId/course/:courseId/outStanding')
  getOutStandingAmount(
    @Param('studentId') studentId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.paymentsService.getOutstandingAmount(studentId, courseId);
  }

  @Finance()
  @Get('filter')
  filterPayments(
    @Query('status') status?: PaymentStatus,
    @Query('date') date?: string,
  ) {
    return this.paymentsService.filterPayments(status, date);
  }

  @Finance()
  @Get('total-paid')
  async getTotalPaidByAllStudents() {
    return this.paymentsService.getTotalPaidByAllStudents();
  }

  @Finance()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }

  @ApiOperation({
    summary: 'Get student payment history',
    description:
      'Returns all payment records belonging to the specified student.',
  })
  @ApiParam({
    name: 'studentId',
    description: 'Student user ID',
    type: String,
  })
  // Get payment history of a student
  @Finance()
  @Get('student/:studentId')
  findByStudent(@Param('studentId') studentId: string) {
    return this.paymentsService.findByStudent(studentId);
  }

  @ApiOperation({
    summary: 'Get total amount paid by student',
  })

  // Calculate total amount paid by a student
  @Finance()
  @Get('student/:studentId/total')
  getTotalPaid(@Param('studentId') studentId: string) {
    return this.paymentsService.getTotalPaid(studentId);
  }

  @ApiOperation({
    summary: 'Update payment',
  })

  // put
  @Finance()
  @Put(':id')
  update(@Param('id') id: string, @Body() UpdatePaymentDto: UpdatePaymentDto) {
    return this.paymentsService.update(id, UpdatePaymentDto);
  }

  // patch
  @Finance()
  @Patch(':id')
  partialUpdate(
    @Param('id') id: string,
    @Body() UpdatePaymentDto: UpdatePaymentDto,
  ) {
    return this.paymentsService.update(id, UpdatePaymentDto);
  }

  @ApiOperation({
    summary: 'Delete payment',
  })
  // Delete
  @Finance()
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.paymentsService.remove(id);
  }

  @Finance()
  @Post('esewa/initiate')
  async initiateEsewaPayment(@Body() dto: EsewaPaymentDto) {
    const paymentInfo = await this.paymentsService.getOutstandingAmount(
      dto.student_id,
      dto.course_id,
    );

    if (paymentInfo.outstanding_amount <= 0) {
      throw new BadRequestException('No outstanding amount for this course');
    }

    const transactionUuid = randomUUID();

    const form = await this.esewaService.initiatePayment(
      paymentInfo.outstanding_amount,
      transactionUuid,
    );
    await this.paymentsService.create({
      ...dto,
      amount: paymentInfo.outstanding_amount,
      description: 'eSewa',
      transaction_uuid: transactionUuid,
      payment_method: PaymentMethod.ONLINE,
      payment_status: PaymentStatus.PENDING,
    });
    return form;
  }

  @Finance()
  @Post('esewa/verify')
  verifyEsewaPayment(
    @Body('transaction_uuid')
    transactionUuid: string,

    @Body('total_amount')
    totalAmount: string,
  ) {
    return this.esewaService.verifyPayment(transactionUuid, totalAmount);
  }

  @Get('esewa/success')
  async esewaSuccess(@Query() query: any) {
    return this.esewaService.handleSuccess(query);
  }

  @Get('esewa/failure')
  async esewaFailure(@Query() query: any) {
    return this.esewaService.handleFailure(query);
  }
}
