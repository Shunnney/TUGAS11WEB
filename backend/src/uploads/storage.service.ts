import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class StorageService {
  private readonly s3: S3Client | null;
  private readonly endpoint: string;
  private readonly bucket: string;
  private readonly localUploadsDir = path.join(process.cwd(), 'uploads');

  constructor(private config: ConfigService) {
    this.endpoint = (this.config.get<string>('AWS_ENDPOINT_URL_S3') ?? '').trim().replace(/\/$/, '');
    this.bucket = (this.config.get<string>('NEON_STORAGE_BUCKET') ?? 'media').trim();
    const region = (this.config.get<string>('AWS_REGION') ?? 'us-east-1').trim();
    const accessKeyId = (this.config.get<string>('AWS_ACCESS_KEY_ID') ?? '').trim();
    const secretAccessKey = (this.config.get<string>('AWS_SECRET_ACCESS_KEY') ?? '').trim();

    if (this.endpoint && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({
        region,
        endpoint: this.endpoint,
        forcePathStyle: true, // required by Neon Object Storage
        credentials: { accessKeyId, secretAccessKey },
      });
    } else {
      this.s3 = null;
    }
  }

  isConfigured() {
    return Boolean(this.s3);
  }

  async uploadImage(userId: string, file: Express.Multer.File) {
    if (!this.s3) {
      throw new ServiceUnavailableException(
        'Neon Object Storage is not configured. Run `neon deploy` or set AWS_ENDPOINT_URL_S3, AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY.',
      );
    }

    const ext = MIME_EXT[file.mimetype] ?? '.jpg';
    const key = `uploads/${userId}/${randomUUID()}${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      url: `${this.endpoint}/${this.bucket}/${key}`,
      filename: key,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  async deleteByUrl(url?: string) {
    if (!url) return;

    // 1. Delete from Neon Object Storage if URL belongs to this bucket
    const publicPrefix = this.endpoint ? `${this.endpoint}/${this.bucket}/` : '';
    if (this.s3 && publicPrefix && url.startsWith(publicPrefix)) {
      const key = decodeURIComponent(url.slice(publicPrefix.length));
      if (key && !key.includes('..')) {
        await this.s3
          .send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
          .catch(() => {});
      }
      return;
    }

    // 2. Legacy cleanup for older local-disk uploads in local dev
    if (url.startsWith('/uploads/')) {
      const base = path.basename(url);
      if (!base || base.includes('..') || base.includes('/') || base.includes('\\')) return;
      const full = path.join(this.localUploadsDir, base);
      if (full.startsWith(this.localUploadsDir) && fs.existsSync(full)) {
        fs.unlink(full, () => {});
      }
    }
  }
}
