import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { CreateLetterDto, UpdateLetterDto } from './dto';
import { LettersService } from './letters.service';

@UseGuards(AuthGuard)
@Controller('letters')
export class LettersController {
  constructor(private svc: LettersService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.svc.findAll(req.user.sub);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateLetterDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLetterDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Post(':id/open')
  @HttpCode(200)
  open(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.open(req.user.sub, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(req.user.sub, id);
  }
}
