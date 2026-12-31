import { IsNotEmpty, IsString } from 'class-validator';

export class EsewaPaymentDto {
  @IsString()
  @IsNotEmpty()
  student_id: string;

  @IsString()
  @IsNotEmpty()
  course_id: string;
}
