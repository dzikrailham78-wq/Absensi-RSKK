import { randomUUID } from 'crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { StoragePort } from './storage-port.interface';

@Injectable()
export class CloudinaryStorage implements StoragePort {
  private configured = false;

  constructor(private readonly configService: ConfigService) {}

  private ensureConfigured(): void {
    if (this.configured) {
      return;
    }
    cloudinary.config({
      cloud_name: this.configService.getOrThrow<string>(
        'CLOUDINARY_CLOUD_NAME',
      ),
      api_key: this.configService.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.getOrThrow<string>(
        'CLOUDINARY_API_SECRET',
      ),
    });
    this.configured = true;
  }

  upload(buffer: Buffer, mimeType = 'image/jpeg'): Promise<string> {
    this.ensureConfigured();
    const isPdf = mimeType === 'application/pdf';
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          public_id: isPdf ? `${randomUUID()}.pdf` : randomUUID(),
          folder: 'absensi',
          resource_type: isPdf ? 'raw' : 'image',
        },
        (error, result) => {
          if (error || !result) {
            reject(
              error ?? new Error('Cloudinary upload gagal tanpa detail error'),
            );
            return;
          }
          resolve(result.secure_url);
        },
      );
      stream.end(buffer);
    });
  }
}
