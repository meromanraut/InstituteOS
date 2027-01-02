import {
  ApiResponseInterceptor,
  ApiExceptionFilter,
  failure,
} from './common/http.js';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());
  app.useGlobalInterceptors(new ApiResponseInterceptor());
  app.useGlobalFilters(new ApiExceptionFilter());
  const web = process.env.WEB_ORIGIN || 'http://localhost:3000';
  const api =
    process.env.API_ORIGIN || 'http://localhost:' + (process.env.PORT || 4000);
  app.use(
    (
      req: import('express').Request,
      res: import('express').Response,
      next: import('express').NextFunction,
    ) => {
      if (
        req.headers.origin &&
        !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
        ![web, api].includes(req.headers.origin)
      )
        return res.status(403).json(failure(403, 'Origin is not allowed'));
      next();
    },
  );
  const attempts = new Map<string, { count: number; until: number }>();
  setInterval(() => {
    for (const [key, v] of attempts)
      if (v.until < Date.now()) attempts.delete(key);
  }, 60000).unref();
  app.use(
    '/auth',
    (
      req: import('express').Request,
      res: import('express').Response,
      next: import('express').NextFunction,
    ) => {
      const key = req.ip + '|' + req.path.toLowerCase().replace(/\/+$/, '');
      const now = Date.now();
      let entry = attempts.get(key);
      if (!entry || entry.until <= now) {
        entry = { count: 0, until: now + 60000 };
        attempts.set(key, entry);
      }
      if (++entry.count > 30)
        return res.status(429).json(failure(429, 'Try again in one minute.'));
      next();
    },
  );

  app.enableCors({
    origin: process.env.WEB_ORIGIN || 'http://localhost:3000',
    exposedHeaders: ['Authorization'],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('InstituteOS API')
    .setDescription(
      'API documentation for the InstituteOS platform. Includes authentication, students, users, courses, enrollments, attendance, and payments.',
    )
    .setVersion('1.1')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT access token',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      withCredentials: true,
    },
  });

  await app.listen(
    Number(process.env.PORT || 4000),
    process.env.HOST || '127.0.0.1',
  );
}
const secrets = [
  'ACCESS_TOKEN_SECRET',
  'REFRESH_TOKEN_SECRET',
  'OTP_TOKEN_SECRET',
].map((k) => process.env[k]);
if (secrets.some((v) => !v || v.length < 32) || new Set(secrets).size !== 3)
  throw Error('Run npm run setup to configure InstituteOS secrets.');
await bootstrap();
