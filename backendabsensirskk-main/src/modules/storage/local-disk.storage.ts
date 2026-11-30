import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { Injectable } from '@nestjs/common';
import { StoragePort } from './storage-port.interface';

const UPLOADS_DIR = join(process.cwd(), 'uploads');

const EXT_BY_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

@Injectable()
export class LocalDiskStorage implements StoragePort {
  async upload(buffer: Buffer, mimeType = 'image/jpeg'): Promise<string> {
    await mkdir(UPLOADS_DIR, { recursive: true });
    const ext = EXT_BY_MIME[mimeType] ?? 'jpg';
    const filename = `${randomUUID()}.${ext}`;
    await writeFile(join(UPLOADS_DIR, filename), buffer);

    return `/uploads/${filename}`;
  }
}