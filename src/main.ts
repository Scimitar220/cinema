import 'dotenv/config';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { join } from 'path';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { ensureDatabase } from './database/ensure-database';

async function bootstrap() {
  await ensureDatabase();
  const app = await NestFactory.create(AppModule);
  app.use(json());
  app.use(urlencoded({ extended: true }));
  app.use(require('express').static(join(process.cwd(), 'public')));
  app.setGlobalPrefix('api/v1');
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  const port = Number(process.env.PORT || 3000);
  await app.listen(port);
  console.log(`Cinema Reservation API running at http://localhost:${port}/api/v1`);
}

bootstrap();
