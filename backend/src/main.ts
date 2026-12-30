import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import * as fs from 'fs';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const uploadsDir = path.join(process.cwd(), 'uploads');

  // Trust reverse proxy headers (e.g. Vercel) so rate limiting tracks real client IPs
  app.set('trust proxy', 1);

  // Support both /api/* (Vercel Services) and /* (local dev) seamlessly
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.url === '/api' || req.url.startsWith('/api/')) {
      req.url = req.url.slice(4) || '/';
    }
    next();
  });

  // Keep full Helmet security headers while allowing uploaded images to render on the frontend origin
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const corsOrigin = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((s) => s.trim())
    : process.env.VERCEL
      ? true
      : 'http://localhost:5173';
  app.enableCors({ origin: corsOrigin });
  if (fs.existsSync(uploadsDir)) {
    app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });
  }

  // Reject unexpected fields and malformed input before it reaches any logic
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
