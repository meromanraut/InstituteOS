import { BadRequestException } from '@nestjs/common';
import { ApiOkResponse, ApiPropertyOptional as Field } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
  IsUUID,
  IsEnum,
  IsDateString,
  Matches,
} from 'class-validator';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { UserRole } from './enum/user.role.enum.js';
import { AttendanceStatus } from './enum/attendance-status.enums.js';
import { EnrollmentStatus } from './enum/enrollment.enum.js';
import { PaymentMethod, PaymentStatus } from './enum/payment.enum.js';

const numberParam = () =>
  Transform(({ value }) =>
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  );

export class PageQuery {
  @Field({ default: 1 }) @numberParam() @IsInt() @Min(1) @Max(1000000) page = 1;
  @Field({ default: 10, maximum: 100 })
  @numberParam()
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;
  @Field() @IsOptional() @IsString() @MaxLength(100) search?: string;
  @Field() @IsOptional() @IsString() @MaxLength(40) sortBy?: string;
  @Field({ enum: ['ASC', 'DESC'] })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC';
}
export class UsersQuery extends PageQuery {
  @Field({ enum: UserRole }) @IsOptional() @IsEnum(UserRole) role?: UserRole;
}
export class CoursesQuery extends PageQuery {
  @Field() @IsOptional() @IsUUID() teacherId?: string;
}
class ScopedQuery extends PageQuery {
  @Field() @IsOptional() @IsUUID() courseId?: string;
  @Field() @IsOptional() @IsUUID() studentId?: string;
}
class DatedQuery extends ScopedQuery {
  @Field({ example: '2026-12-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  date?: string;
}
export class AttendanceQuery extends DatedQuery {
  @Field({ enum: AttendanceStatus })
  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;
}
export class EnrollmentsQuery extends ScopedQuery {
  @Field({ enum: EnrollmentStatus })
  @IsOptional()
  @IsEnum(EnrollmentStatus)
  status?: EnrollmentStatus;
}
export class PaymentsQuery extends DatedQuery {
  @Field({ enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
  @Field({ enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;
}

// Only service-defined column names enter SQL. Join only many-to-one relations.
export async function paginate<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  query: PageQuery,
  fields: string[],
  searchColumns: string[],
  defaultOrder: 'ASC' | 'DESC' = 'ASC',
  key = 'id',
) {
  const { page, limit, sortBy = fields[0], order = defaultOrder } = query;
  if (!fields.includes(sortBy))
    throw new BadRequestException('sortBy must be one of ' + fields.join(', '));
  const term = query.search?.trim();
  if (term) {
    const pattern = '%' + term.replace(/[!%_]/g, '!$&') + '%';
    qb.andWhere(
      '(' +
        searchColumns
          .map((col) => col + " ILIKE :pattern ESCAPE '!'")
          .join(' OR ') +
        ')',
      { pattern },
    );
  }
  qb.orderBy(qb.alias + '.' + sortBy, order);
  if (sortBy !== key) qb.addOrderBy(qb.alias + '.' + key, 'ASC');
  const [data, total] = await qb
    .offset((page - 1) * limit)
    .limit(limit)
    .getManyAndCount();
  const totalPages = Math.ceil(total / limit);
  return {
    success: true,
    message: 'Records retrieved',
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
}

export function ApiPage() {
  return ApiOkResponse({
    description: 'Paginated list. Use page, limit, search, sortBy and order.',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        data: { type: 'array', items: { type: 'object' } },
        meta: {
          type: 'object',
          example: {
            page: 1,
            limit: 10,
            total: 15,
            totalPages: 2,
            hasNext: true,
            hasPrevious: false,
          },
        },
      },
    },
  });
}
