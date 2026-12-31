import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule, MailerOptions } from '@nestjs-modules/mailer';

import { MailService } from './mail.service.js';

@Module({
  imports: [
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const host = configService.get<string>('MAIL_HOST');
        const port = Number(configService.get<string>('MAIL_PORT', '587'));

        const secure =
          configService.get<string>('MAIL_SECURE', 'false').toLowerCase() ===
          'true';

        const user = configService.get<string>('MAIL_USER');
        const pass = configService.get<string>('MAIL_PASSWORD');
        const from = configService.get<string>('MAIL_FROM');

        if (!host || !user || !pass || !from) {
          return { transport: { jsonTransport: true } } as MailerOptions;
        }

        return {
          transport: {
            host,
            port,
            secure,
            auth: {
              user,
              pass,
            },
          },
          defaults: {
            from,
          } as MailerOptions['defaults'],
        };
      },
    }),
  ],

  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
