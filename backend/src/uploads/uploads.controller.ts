import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';
import { AuthGuard } from '../auth/auth.guard';

export const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const multerOptions = {
  storage: diskStorage({
    destination: (_req: unknown, _file: Express.Multer.File, cb: (err: Error | null, dest: string) => void) =>
      cb(null, UPLOADS_DIR),
    filename: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, name: string) => void) => {
      const ext = MIME_EXT[file.mimetype] ?? '.jpg';
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB per image
  fileFilter: (_req: unknown, file: Express.Multer.File, cb: (err: Error | null, accept: boolean) => void) => {
    if (!MIME_EXT[file.mimetype]) {
      cb(new BadRequestException('Only JPG, PNG, WebP, or GIF images are allowed'), false);
      return;
    }
    cb(null, true);
  },
};

@UseGuards(AuthGuard)
@Controller('uploads')
export class UploadsController {
  @Post('image')
  @UseInterceptors(FileInterceptor('file', multerOptions))
  uploadImage(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Please choose an image file to upload');
    return {
      url: `/uploads/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 15, multerOptions))
  uploadImages(@UploadedFiles() files: Express.Multer.File[] | undefined) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Please select at least one image to upload');
    }
    return {
      files: files.map((file) => ({
        url: `/uploads/${file.filename}`,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
      })),
    };
  }
}
