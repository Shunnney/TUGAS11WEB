import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet()); // security headers (CSP, X-Content-Type-Options, HSTS, ...)
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' });
  // Reject unexpected fields and malformed input before it reaches any logic
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
