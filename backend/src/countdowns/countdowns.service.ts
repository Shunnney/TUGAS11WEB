import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Countdown } from './countdown.entity';
import { CreateCountdownDto, UpdateCountdownDto } from './dto';

@Injectable()
export class CountdownsService {
  constructor(@InjectRepository(Countdown) private repo: Repository<Countdown>) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { isPrimary: 'DESC', targetDate: 'ASC', createdAt: 'DESC' } });
  }

  async create(userId: string, dto: CreateCountdownDto) {
    if (dto.isPrimary) {
      await this.repo.update({ userId, isPrimary: true }, { isPrimary: false });
    }
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Countdown not found');
    return item;
  }

  async update(userId: string, id: string, dto: UpdateCountdownDto) {
    const item = await this.owned(userId, id);
    if (dto.isPrimary) {
      await this.repo.update({ userId, isPrimary: true }, { isPrimary: false });
    }
    return this.repo.save(Object.assign(item, dto));
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
