import {
  BadRequestException,
  ServiceUnavailableException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentsService } from './payments.service.js';

@Injectable()
export class EsewaService {
  constructor(private readonly paymentsService: PaymentsService) {}

  private readonly productCode = process.env.ESEWA_PRODUCT_CODE!;

  private readonly secretKey = process.env.ESEWA_SECRET_KEY!;

  private readonly paymentUrl = process.env.ESEWA_PAYMENT_URL!;

  private readonly statusUrl = process.env.ESEWA_STATUS_URL!;

  private readonly successUrl = process.env.ESEWA_SUCCESS_URL!;

  private readonly failureUrl = process.env.ESEWA_FAILURE_URL!;

  private generateSignature(
    totalAmount: string,
    transactionUuid: string,
  ): string {
    const message =
      `total_amount=${totalAmount},` +
      `transaction_uuid=${transactionUuid},` +
      `product_code=${this.productCode}`;

    return crypto
      .createHmac('sha256', this.secretKey)
      .update(message)
      .digest('base64');
  }

  async initiatePayment(amount: number, transactionUuid: string) {
    if (
      ![
        this.productCode,
        this.secretKey,
        this.paymentUrl,
        this.statusUrl,
        this.failureUrl,
        this.successUrl,
      ].every(Boolean)
    )
      throw new ServiceUnavailableException('eSewa is not configured');
    if (!amount || amount <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    if (!transactionUuid) {
      throw new BadRequestException('Transaction UUID is required');
    }

    const validTransactionUuid = /^[a-zA-Z0-9-]+$/;

    if (!validTransactionUuid.test(transactionUuid)) {
      throw new BadRequestException(
        'Transaction UUID can contain only letters, numbers and hyphens',
      );
    }

    const totalAmount = amount.toFixed(2);

    const signature = this.generateSignature(totalAmount, transactionUuid);

    return {
      payment_url: this.paymentUrl,

      form_data: {
        amount: totalAmount,
        tax_amount: '0',
        total_amount: totalAmount,
        transaction_uuid: transactionUuid,
        product_code: this.productCode,
        product_service_charge: '0',
        product_delivery_charge: '0',
        success_url: this.successUrl,
        failure_url: this.failureUrl,
        signed_field_names: 'total_amount,transaction_uuid,product_code',
        signature,
      },
    };
  }

  async verifyPayment(transactionUuid: string, totalAmount: string) {
    try {
      if (!transactionUuid) {
        throw new BadRequestException('Transaction UUID is required');
      }

      if (!totalAmount) {
        throw new BadRequestException('Total amount is required');
      }

      const amount = Number(totalAmount);

      if (Number.isNaN(amount) || amount <= 0) {
        throw new BadRequestException('Invalid total amount');
      }

      const url = new URL(this.statusUrl);

      url.searchParams.set('product_code', this.productCode);

      url.searchParams.set('total_amount', amount.toFixed(2));

      url.searchParams.set('transaction_uuid', transactionUuid);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new BadRequestException(
          `eSewa verification failed: HTTP ${response.status}`,
        );
      }

      const result = await response.json();

      return result;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      console.error('eSewa verification error:', error);

      throw new InternalServerErrorException('Unable to verify eSewa payment');
    }
  }

  async handleSuccess(query: any) {
    let transaction_uuid = query.transaction_uuid;
    if (query.data)
      try {
        transaction_uuid = JSON.parse(
          Buffer.from(query.data, 'base64').toString(),
        ).transaction_uuid;
      } catch {
        throw new BadRequestException('Invalid callback');
      }
    if (typeof transaction_uuid !== 'string')
      throw new BadRequestException('Invalid transaction');

    if (!transaction_uuid) {
      throw new BadRequestException('Transaction UUID is missing');
    }

    const payment =
      await this.paymentsService.findByTransactionUuid(transaction_uuid);

    if (!payment) {
      throw new NotFoundException(
        `Payment with transaction UUID ${transaction_uuid} not found`,
      );
    }

    const totalAmount = Number(payment.amount);

    if (Number.isNaN(totalAmount) || totalAmount <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    const result = await this.verifyPayment(
      transaction_uuid,
      totalAmount.toFixed(2),
    );

    if (result.status !== 'COMPLETE') {
      throw new BadRequestException(
        `eSewa payment is not complete. Status: ${result.status}`,
      );
    }

    if (result.transaction_uuid !== transaction_uuid) {
      throw new BadRequestException('Transaction UUID does not match');
    }

    if (Number(result.total_amount) !== totalAmount) {
      throw new BadRequestException('Payment amount does not match');
    }

    const updatedPayment = await this.paymentsService.markPaymentAsPaid(
      transaction_uuid,
      totalAmount,
    );

    return {
      message: 'Payment verified successfully',
      transaction_uuid,
      status: updatedPayment.payment_status,
      ref_id: result.ref_id ?? null,
      payment: updatedPayment,
    };
  }

  async handleFailure(query: any) {
    const { transaction_uuid, total_amount } = query;

    if (!transaction_uuid) {
      throw new BadRequestException('Transaction UUID is missing');
    }

    const payment =
      await this.paymentsService.findByTransactionUuid(transaction_uuid);

    if (!payment) {
      throw new NotFoundException(`Payment ${transaction_uuid} not found`);
    }

    return {
      message: 'eSewa payment was cancelled or failed',
      transaction_uuid,
      total_amount,
      status: payment.payment_status,
    };
  }
}
