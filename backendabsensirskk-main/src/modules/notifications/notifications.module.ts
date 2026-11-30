import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from '../employees/entities/employee.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { DailyReport } from '../daily-reports/entities/daily-report.entity';
import { ReminderLog } from './entities/reminder-log.entity';
import { FcmTokenController } from './fcm-token.controller';
import { NotificationsService } from './notifications.service';
import { ReportReminderCronService } from './report-reminder-cron.service';
import { NOTIFICATION_PORT } from './notification-port.interface';
import { NoopNotification } from './noop.notification';
import { FcmNotification } from './fcm.notification';

const FIREBASE_ENV_KEYS = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Employee,
      EmployeeShift,
      DailyReport,
      ReminderLog,
    ]),
    ConfigModule,
  ],
  controllers: [FcmTokenController],
  providers: [
    NotificationsService,
    ReportReminderCronService,
    NoopNotification,
    {
      provide: NOTIFICATION_PORT,
      inject: [ConfigService, NoopNotification],
      useFactory: (configService: ConfigService, noop: NoopNotification) =>
        FIREBASE_ENV_KEYS.every((key) => configService.get<string>(key))
          ? new FcmNotification(configService)
          : noop,
    },
  ],
  exports: [NOTIFICATION_PORT],
})
export class NotificationsModule {}
