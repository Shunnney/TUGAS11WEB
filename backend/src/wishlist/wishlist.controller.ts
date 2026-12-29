import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { CreateWishlistDto, UpdateWishlistDto } from './dto';
import { WishlistService } from './wishlist.service';

@UseGuards(AuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private svc: WishlistService) {}

  @Get()
  list(@Req() req: AuthedRequest, @Query('category') category?: string) {
    return this.svc.findAll(req.user.sub, category);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateWishlistDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateWishlistDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Patch(':id/toggle')
  toggle(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.toggle(req.user.sub, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(req.user.sub, id);
  }
}
