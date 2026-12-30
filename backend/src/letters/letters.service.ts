import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateLetterDto } from './dto';
import { Letter } from './letter.entity';

@Injectable()
export class LettersService {
  constructor(@InjectRepository(Letter) private repo: Repository<Letter>) {}

  // Shared across both bestie accounts so each can read & open the other's letters
  findAll() {
    return this.repo.find({ order: { opened: 'ASC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateLetterDto) {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  private async findById(id: string) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new NotFoundException('Letter not found');
    return item;
  }

  // Letters are immutable once sealed — no account may edit them
  update() {
    throw new ForbiddenException('Letters cannot be edited once sealed');
  }

  async open(id: string) {
    const item = await this.findById(id);
    if (!item.opened) {
      item.opened = true;
      item.openedAt = new Date();
      return this.repo.save(item);
    }
    return item;
  }

  // Only the account that wrote the letter can delete it
  async remove(userId: string, id: string) {
    const item = await this.findById(id);
    if (item.userId !== userId) {
      throw new ForbiddenException('Only the author can delete this letter');
    }
    await this.repo.remove(item);
  }
}
