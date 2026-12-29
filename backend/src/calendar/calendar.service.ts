import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CalendarEvent } from './calendar-event.entity';
import { CreateCalendarEventDto, UpdateCalendarEventDto } from './dto';

@Injectable()
export class CalendarService {
  constructor(@InjectRepository(CalendarEvent) private repo: Repository<CalendarEvent>) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { eventDate: 'ASC', eventTime: 'ASC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateCalendarEventDto) {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Calendar event not found');
    return item;
  }

  async update(userId: string, id: string, dto: UpdateCalendarEventDto) {
    const item = await this.owned(userId, id);
    return this.repo.save(Object.assign(item, dto));
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
