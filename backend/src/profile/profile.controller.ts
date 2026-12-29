import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { UpdateProfileDto } from './dto';
import { ProfileService } from './profile.service';

@UseGuards(AuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private svc: ProfileService) {}

  @Get()
  get(@Req() req: AuthedRequest) {
    return this.svc.getOrCreate(req.user.sub);
  }

  @Patch()
  update(@Req() req: AuthedRequest, @Body() dto: UpdateProfileDto) {
    return this.svc.update(req.user.sub, dto);
  }
}
