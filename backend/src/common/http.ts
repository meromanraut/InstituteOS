import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExecutionContext,
  ExceptionFilter,
  HttpException,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { map } from 'rxjs';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

export class ApiResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(
      map((value) => {
        if (value?.success === true && 'data' in value) return value;
        return {
          success: true,
          message: value?.message ?? 'OK',
          data: value ?? null,
        };
      }),
    );
  }
}
export function failure(
  statusCode: number,
  message: string,
  errors: string[] = [],
) {
  return { success: false, statusCode, message, errors };
}
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;
    if (error instanceof HttpException) {
      const status = error.getStatus();
      const payload = error.getResponse();
      const reason =
        typeof payload === 'string'
          ? payload
          : (payload as { message?: string | string[] }).message;
      const errors = Array.isArray(reason) ? reason : [];
      const message =
        typeof reason === 'string' ? reason : (errors[0] ?? error.message);
      return res
        .status(status)
        .json(
          failure(
            status,
            status >= 500 ? 'Internal server error' : message,
            status >= 500 ? [] : errors,
          ),
        );
    }
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string }).code;
      if (code === '23505' || code === '23503')
        return res
          .status(409)
          .json(failure(409, 'Conflicting or linked record'));
      if (code === '22P02' || code === '22007' || code === '22008')
        return res.status(400).json(failure(400, 'Invalid identifier or date'));
    }
    Logger.error(
      error instanceof Error ? error.name : 'Unexpected error',
      'API',
    );
    return res.status(500).json(failure(500, 'Internal server error'));
  }
}
