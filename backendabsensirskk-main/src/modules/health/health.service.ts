import { readFileSync } from 'fs';
import { join } from 'path';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

const { version } = JSON.parse(
  readFileSync(join(process.cwd(), 'package.json'), 'utf8'),
) as { version: string };

export interface HealthReport {
  status: string;
  db: string;
  uptime: number;
  version: string;
  storageDriver: string;
  integrityVerifier: 'noop' | 'google';
  notifications: 'noop' | 'fcm';
}

@Injectable()
export class HealthService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  async check(): Promise<HealthReport> {
    let db = 'down';
    try {
      await this.dataSource.query('SELECT 1');
      db = 'up';
    } catch {
      db = 'down';
    }

    const report: HealthReport = {
      status: db === 'up' ? 'ok' : 'error',
      db,
      uptime: process.uptime(),
      version,
      storageDriver:
        this.configService.get<string>('STORAGE_DRIVER') === 'cloudinary'
          ? 'cloudinary'
          : 'local',

      integrityVerifier:
        this.configService.get<string>('PLAY_INTEGRITY_PACKAGE_NAME') &&
        process.env.GOOGLE_APPLICATION_CREDENTIALS
          ? 'google'
          : 'noop',
      notifications:
        this.configService.get<string>('FIREBASE_PROJECT_ID') &&
        this.configService.get<string>('FIREBASE_CLIENT_EMAIL') &&
        this.configService.get<string>('FIREBASE_PRIVATE_KEY')
          ? 'fcm'
          : 'noop',
    };

    if (db === 'down') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
