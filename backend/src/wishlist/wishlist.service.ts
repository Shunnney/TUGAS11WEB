import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWishlistDto, UpdateWishlistDto } from './dto';
import { WishlistItem } from './wishlist-item.entity';

@Injectable()
export class WishlistService {
  constructor(@InjectRepository(WishlistItem) private repo: Repository<WishlistItem>) {}

  findAll(userId: string, category?: string) {
    const where: Record<string, unknown> = { userId };
    if (category && category !== 'all') where.category = category;
    return this.repo.find({ where, order: { completed: 'ASC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateWishlistDto) {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  private async owned(userId: string, id: string) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Wishlist item not found');
    return item;
  }

  async update(userId: string, id: string, dto: UpdateWishlistDto) {
    const item = await this.owned(userId, id);
    if (dto.completed !== undefined && dto.completed !== item.completed) {
      item.completedAt = dto.completed ? new Date() : null;
    }
    return this.repo.save(Object.assign(item, dto));
  }

  async toggle(userId: string, id: string) {
    const item = await this.owned(userId, id);
    item.completed = !item.completed;
    item.completedAt = item.completed ? new Date() : null;
    return this.repo.save(item);
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
