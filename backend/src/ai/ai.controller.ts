import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { AiService } from './ai.service';
import { PlanRequestDto } from './dto';

@UseGuards(AuthGuard)
@Controller('ai')
export class AiController {
  constructor(private svc: AiService) {}

  @Get('status')
  status() {
    return this.svc.getStatus();
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(200)
  @Post('plan')
  plan(@Body() dto: PlanRequestDto) {
    return this.svc.plan(dto);
  }
}
