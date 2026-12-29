import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Countdown } from './countdown.entity';
import { CountdownsController } from './countdowns.controller';
import { CountdownsService } from './countdowns.service';

@Module({
  imports: [TypeOrmModule.forFeature([Countdown])],
  controllers: [CountdownsController],
  providers: [CountdownsService],
  exports: [TypeOrmModule],
})
export class CountdownsModule {}
