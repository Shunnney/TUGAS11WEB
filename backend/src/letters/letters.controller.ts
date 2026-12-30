import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { CreateLetterDto } from './dto';
import { LettersService } from './letters.service';

@UseGuards(AuthGuard)
@Controller('letters')
export class LettersController {
  constructor(private svc: LettersService) {}

  @Get()
  list() {
    return this.svc.findAll();
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateLetterDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update() {
    return this.svc.update();
  }

  @Post(':id/open')
  @HttpCode(200)
  open(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.open(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(req.user.sub, id);
  }
}
