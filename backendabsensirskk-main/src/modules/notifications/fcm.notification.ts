import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { App, cert, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { NotificationPort } from './notification-port.interface';

@Injectable()
export class FcmNotification implements NotificationPort {
  private readonly logger = new Logger(FcmNotification.name);
  private readonly app: App;

  constructor(configService: ConfigService) {
    this.app = initializeApp(
      {
        credential: cert({
          projectId: configService.getOrThrow<string>('FIREBASE_PROJECT_ID'),
          clientEmail: configService.getOrThrow<string>(
            'FIREBASE_CLIENT_EMAIL',
          ),
          privateKey: configService
            .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
            .replace(/\\n/g, '\n'),
        }),
      },
      'absensi-fcm',
    );
  }

  async sendToToken(
    token: string,
    title: string,
    body: string,
  ): Promise<boolean> {
    try {
      await getMessaging(this.app).send({
        token,
        notification: { title, body },
      });
      return true;
    } catch (error) {
      this.logger.warn(`FCM send failed: ${(error as Error).message}`);
      return false;
    }
  }
}
