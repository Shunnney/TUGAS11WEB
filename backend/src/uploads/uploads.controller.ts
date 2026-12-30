import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthGuard, AuthedRequest } from '../auth/auth.guard';
import { StorageService } from './storage.service';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const multerOptions = {
  storage: memoryStorage(), // stateless & safe on Vercel read-only serverless filesystems
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB per image
  fileFilter: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, accept: boolean) => void) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new BadRequestException('Only JPG, PNG, WebP, or GIF images are allowed'), false);
      return;
    }
    cb(null, true);
  },
};

@UseGuards(AuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private storage: StorageService) {}

  @Post('image')
  @UseInterceptors(FileInterceptor('file', multerOptions))
  async uploadImage(@Req() req: AuthedRequest, @UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Please choose an image file to upload');
    return this.storage.uploadImage(req.user.sub, file);
  }

  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 15, multerOptions))
  async uploadImages(@Req() req: AuthedRequest, @UploadedFiles() files: Express.Multer.File[] | undefined) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Please select at least one image to upload');
    }
    const uploaded = await Promise.all(files.map((file) => this.storage.uploadImage(req.user.sub, file)));
    return { files: uploaded };
  }
}
