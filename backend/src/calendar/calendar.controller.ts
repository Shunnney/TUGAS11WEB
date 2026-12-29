import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { CalendarService } from './calendar.service';
import { CreateCalendarEventDto, UpdateCalendarEventDto } from './dto';

@UseGuards(AuthGuard)
@Controller('calendar')
export class CalendarController {
  constructor(private svc: CalendarService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.svc.findAll(req.user.sub);
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateCalendarEventDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCalendarEventDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(req.user.sub, id);
  }
}
