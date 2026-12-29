import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Adventure } from './adventure.entity';
import { CreateAdventureDto, UpdateAdventureDto } from './dto';

@Injectable()
export class AdventuresService {
  constructor(@InjectRepository(Adventure) private repo: Repository<Adventure>) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { startDate: 'DESC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateAdventureDto) {
    return this.repo.save(this.repo.create({ ...dto, checklist: dto.checklist ?? [], userId }));
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Adventure not found');
    return item;
  }

  async update(userId: string, id: string, dto: UpdateAdventureDto) {
    const item = await this.owned(userId, id);
    return this.repo.save(Object.assign(item, dto));
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
