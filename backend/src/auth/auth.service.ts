import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Coupon } from '../coupons/coupon.entity';
import { STARTER_COUPONS } from '../coupons/starter-coupons';
import { User } from '../users/user.entity';
import { LoginDto, RegisterDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Coupon) private coupons: Repository<Coupon>,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.users.findOneBy({ email })) throw new ConflictException('That email is already registered');
    const passwordHash = await bcrypt.hash(dto.password, 10); // salted + hashed
    const user = await this.users.save(this.users.create({ name: dto.name, email, passwordHash }));
    if ((await this.coupons.count()) === 0) {
      await this.coupons.save(STARTER_COUPONS.map((c) => this.coupons.create({ ...c, userId: user.id })));
    }
    return { id: user.id, name: user.name, email: user.email };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOneBy({ email: dto.email.toLowerCase() });
    const valid = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !valid) throw new UnauthorizedException('Wrong email or password'); // same message for both cases
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    return { accessToken, user: { id: user.id, name: user.name, email: user.email } };
  }
}
