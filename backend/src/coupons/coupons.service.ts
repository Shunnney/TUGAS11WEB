import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Coupon } from './coupon.entity';
import { CreateCouponDto, UpdateCouponDto } from './dto';

@Injectable()
export class CouponsService {
  constructor(
    @InjectRepository(Coupon) private repo: Repository<Coupon>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  private async attachCreatorNames(coupons: Coupon[]) {
    if (coupons.length === 0) return [];
    const ids = [...new Set(coupons.map((c) => c.userId))];
    const rows = await this.users.find({ where: { id: In(ids) }, select: ['id', 'name'] });
    const nameMap = new Map(rows.map((u) => [u.id, u.name]));
    return coupons.map((c) => ({ ...c, createdByName: nameMap.get(c.userId) ?? '' }));
  }

  // Shared coupon book across accounts; edit & delete are strictly restricted to each coupon's creator
  async findAll() {
    const items = await this.repo.find({ order: { redeemed: 'ASC', createdAt: 'DESC' } });
    return this.attachCreatorNames(items);
  }

  async create(userId: string, dto: CreateCouponDto) {
    const saved = await this.repo.save(this.repo.create({ ...dto, userId }));
    const [withName] = await this.attachCreatorNames([saved]);
    return withName;
  }

  private async findById(id: string) {
    const coupon = await this.repo.findOneBy({ id });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  private async ownedByCreator(userId: string, id: string) {
    const coupon = await this.findById(id);
    if (coupon.userId !== userId) {
      throw new ForbiddenException('Only the creator can edit or delete this coupon');
    }
    return coupon;
  }

  async update(userId: string, id: string, dto: UpdateCouponDto) {
    const coupon = await this.ownedByCreator(userId, id);
    const saved = await this.repo.save(Object.assign(coupon, dto));
    const [withName] = await this.attachCreatorNames([saved]);
    return withName;
  }

  async redeem(id: string) {
    const coupon = await this.findById(id);
    if (coupon.redeemed) throw new BadRequestException('This coupon was already redeemed');
    coupon.redeemed = true;
    coupon.redeemedAt = new Date();
    const saved = await this.repo.save(coupon);
    const [withName] = await this.attachCreatorNames([saved]);
    return withName;
  }

  async remove(userId: string, id: string) {
    await this.repo.remove(await this.ownedByCreator(userId, id));
  }
}
