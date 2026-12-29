import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateLetterDto, UpdateLetterDto } from './dto';
import { Letter } from './letter.entity';

@Injectable()
export class LettersService {
  constructor(@InjectRepository(Letter) private repo: Repository<Letter>) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { opened: 'ASC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateLetterDto) {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Letter not found');
    return item;
  }

  async update(userId: string, id: string, dto: UpdateLetterDto) {
    const item = await this.owned(userId, id);
    return this.repo.save(Object.assign(item, dto));
  }

  async open(userId: string, id: string) {
    const item = await this.owned(userId, id);
    if (!item.opened) {
      item.opened = true;
      item.openedAt = new Date();
      return this.repo.save(item);
    }
    return item;
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
