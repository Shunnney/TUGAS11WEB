import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { CouponsService } from './coupons.service';
import { CreateCouponDto, UpdateCouponDto } from './dto';

@UseGuards(AuthGuard) // every route below requires a valid JWT, otherwise 401
@Controller('coupons')
export class CouponsController {
  constructor(private svc: CouponsService) {}

  @Get() list(@Req() req: AuthedRequest) { return this.svc.findAll(req.user.sub); }

  @Post() create(@Req() req: AuthedRequest, @Body() dto: CreateCouponDto) { return this.svc.create(req.user.sub, dto); }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCouponDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Post(':id/redeem') @HttpCode(200)
  redeem(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) { return this.svc.redeem(req.user.sub, id); }

  @Delete(':id') @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(req.user.sub, id); }
}
