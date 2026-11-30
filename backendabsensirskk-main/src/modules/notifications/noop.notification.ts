import { Injectable, Logger } from '@nestjs/common';
import { NotificationPort } from './notification-port.interface';

@Injectable()
export class NoopNotification implements NotificationPort {
  private readonly logger = new Logger(NoopNotification.name);

  async sendToToken(): Promise<boolean> {
    this.logger.debug('FCM not configured — push skipped');
    return false;
  }
}
