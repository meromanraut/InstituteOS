import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendOtp(email: string, otp: string) {
    await this.mailerService.sendMail({
      to: email,
      subject: 'Password Reset OTP',
      text: ` 
      Hello,

       Your password reset OTP is: ${otp} 
       This OTP is valid for 2 minutes. 

       Please do not share this code with anyone. 
       If you did not request a password reset, you can safely ignore this email.

       Regards, 
       InstituteOS Support  
       `,
    });
  }
}
