import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('password_reset_otps')
export class PasswordResetOtps {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'varchar',
    length: 6,
    nullable: false,
  })
  otp: string;

  @Column({
    type: 'varchar',
    length: 255,
    unique: true,
    nullable: false,
  })
  email: string;

  @Column({
    type: 'timestamp',
    nullable: false,
  })
  expiresAt: Date;
}
