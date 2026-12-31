import {
  IsDateString,
  IsEnum,
  IsUUID,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import {
  PaymentMethod,
  PaymentStatus,
} from '../../common/enum/payment.enum.js';

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  student_id: string;

  @ApiProperty({
    description: 'Payment amount',
    example: 15000,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsString()
  @IsNotEmpty()
  @IsUUID()
  course_id: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;

  @ApiPropertyOptional({
    description: 'Date of payment',
    example: '2026-09-22',
  })
  @IsOptional()
  @IsDateString()
  payment_date?: string;

  @ApiProperty({
    description: 'Method used for payment',
    enum: PaymentMethod,
    example: PaymentMethod.ONLINE,
  })
  @IsEnum(PaymentMethod)
  payment_method: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Current payment status',
    enum: PaymentStatus,
    example: PaymentStatus.PAID,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  payment_status: PaymentStatus;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  transaction_uuid?: string;
}

export class UpdatePaymentDto extends PartialType(CreatePaymentDto) {}
