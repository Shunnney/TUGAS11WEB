import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { AdventuresService } from './adventures.service';
import { CreateAdventureDto, UpdateAdventureDto } from './dto';

@UseGuards(AuthGuard)
@Controller('adventures')
export class AdventuresController {
  constructor(private svc: AdventuresService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.svc.findAll(req.user.sub);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateAdventureDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAdventureDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(req.user.sub, id);
  }
}
