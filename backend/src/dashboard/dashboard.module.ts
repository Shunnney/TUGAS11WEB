import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CalendarEvent } from '../calendar/calendar-event.entity';
import { Countdown } from '../countdowns/countdown.entity';
import { Coupon } from '../coupons/coupon.entity';
import { MemoryPhoto } from '../memories/memory-photo.entity';
import { Memory } from '../memories/memory.entity';
import { ProfileModule } from '../profile/profile.module';
import { WishlistItem } from '../wishlist/wishlist-item.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Memory, MemoryPhoto, WishlistItem, Countdown, CalendarEvent, Coupon]),
    ProfileModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
