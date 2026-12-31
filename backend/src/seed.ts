import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import bcrypt from 'bcrypt';
import { AppModule } from './app.module.js';
import { User } from './entity/user.entity.js';
import { UserRole } from './common/enum/user.role.enum.js';
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 12)
  throw Error('Configure ADMIN_EMAIL and ADMIN_PASSWORD first.');
const app = await NestFactory.createApplicationContext(AppModule);
try {
  const users = app.get(DataSource).getRepository(User);
  if (await users.existsBy({ role: UserRole.ADMIN }))
    console.log('An administrator already exists. No changes made.');
  else {
    if (await users.existsBy({ email })) throw Error('Email already in use.');
    await users.save(
      users.create({
        email,
        user_name: 'InstituteOS Admin',
        phone: '',
        role: UserRole.ADMIN,
        password: await bcrypt.hash(password, 12),
      }),
    );
    console.log('InstituteOS administrator created.');
  }
} finally {
  await app.close();
}
