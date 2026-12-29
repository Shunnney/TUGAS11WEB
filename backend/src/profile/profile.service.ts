import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { UpdateProfileDto } from './dto';
import { FriendshipProfile } from './friendship-profile.entity';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(FriendshipProfile) private profiles: Repository<FriendshipProfile>,
    @InjectRepository(User) private users: Repository<User>,
  ) {}

  async getOrCreate(userId: string) {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    let profile = await this.profiles.findOneBy({ userId });
    if (!profile) {
      profile = await this.profiles.save(this.profiles.create({ userId }));
    }

    return {
      ...profile,
      name: user.name,
      email: user.email,
      joinedAt: user.createdAt,
    };
  }

  async update(userId: string, dto: UpdateProfileDto) {
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    if (dto.name !== undefined && dto.name.trim()) {
      user.name = dto.name.trim();
      await this.users.save(user);
    }

    let profile = await this.profiles.findOneBy({ userId });
    if (!profile) {
      profile = this.profiles.create({ userId });
    }

    const { name: _ignored, ...profileFields } = dto;
    Object.assign(profile, profileFields);
    const saved = await this.profiles.save(profile);

    return {
      ...saved,
      name: user.name,
      email: user.email,
      joinedAt: user.createdAt,
    };
  }
}
