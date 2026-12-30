import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdventuresModule } from './adventures/adventures.module';
import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { CalendarModule } from './calendar/calendar.module';
import { CountdownsModule } from './countdowns/countdowns.module';
import { CouponsModule } from './coupons/coupons.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LettersModule } from './letters/letters.module';
import { MemoriesModule } from './memories/memories.module';
import { ProfileModule } from './profile/profile.module';
import { UploadsModule } from './uploads/uploads.module';
import { WishlistModule } from './wishlist/wishlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../.env.local', '.env.local', '.env'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => {
        const url = c.getOrThrow<string>('DATABASE_URL').trim().replace(/^["']|["']$/g, '');
        const useSsl = url.includes('neon.tech') || url.includes('sslmode=require');
        return {
          type: 'postgres' as const,
          url,
          ...(useSsl ? { ssl: true } : {}),
          autoLoadEntities: true,
          synchronize: true,
        };
      },
    }),
    AuthModule,
    CouponsModule,
    ProfileModule,
    MemoriesModule,
    WishlistModule,
    AdventuresModule,
    LettersModule,
    CountdownsModule,
    CalendarModule,
    UploadsModule,
    AiModule,
    DashboardModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
