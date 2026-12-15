import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coupon } from './coupon.entity';
import { CreateCouponDto, UpdateCouponDto } from './dto';

@Injectable()
export class CouponsService {
  constructor(@InjectRepository(Coupon) private repo: Repository<Coupon>) {}

  findAll(userId: string) {
    return this.repo.find({ where: { userId }, order: { redeemed: 'ASC', createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateCouponDto) {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  // Every lookup is scoped to the logged-in user, so nobody can touch someone else's coupons
  private async owned(userId: string, id: string) {
    const coupon = await this.repo.findOneBy({ id, userId });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  async update(userId: string, id: string, dto: UpdateCouponDto) {
    const coupon = await this.owned(userId, id);
    return this.repo.save(Object.assign(coupon, dto));
  }

  async redeem(userId: string, id: string) {
    const coupon = await this.owned(userId, id);
    if (coupon.redeemed) throw new BadRequestException('This coupon was already redeemed');
    coupon.redeemed = true;
    coupon.redeemedAt = new Date();
    return this.repo.save(coupon);
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.owned(userId, id));
  }
}
