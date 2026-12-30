import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { AddPhotosDto, CreateMemoryDto, UpdateMemoryDto, UpdatePhotoDto } from './dto';
import { MemoriesService } from './memories.service';

@UseGuards(AuthGuard)
@Controller('memories')
export class MemoriesController {
  constructor(private svc: MemoriesService) {}

  @Get()
  list(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('location') location?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('tag') tag?: string,
  ) {
    return this.svc.findAll({ category, search, location, dateFrom, dateTo, tag });
  }

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateMemoryDto) {
    return this.svc.create(req.user.sub, dto);
  }

  @Patch(':id')
  update(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMemoryDto) {
    return this.svc.update(req.user.sub, id, dto);
  }

  @Post(':id/photos')
  addPhotos(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddPhotosDto) {
    return this.svc.addPhotos(req.user.sub, id, dto);
  }

  @Patch(':id/photos/:photoId')
  updatePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('photoId', ParseUUIDPipe) photoId: string,
    @Body() dto: UpdatePhotoDto,
  ) {
    return this.svc.updatePhoto(id, photoId, dto);
  }

  @Delete(':id/photos/:photoId')
  removePhoto(@Param('id', ParseUUIDPipe) id: string, @Param('photoId', ParseUUIDPipe) photoId: string) {
    return this.svc.removePhoto(id, photoId);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.svc.remove(id);
  }
}
