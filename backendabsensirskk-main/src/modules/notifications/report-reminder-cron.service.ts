import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { QueryFailedError, Repository } from 'typeorm';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { DailyReport } from '../../modules/daily-reports/entities/daily-report.entity';
import { ReminderLog } from './entities/reminder-log.entity';
import {
  NOTIFICATION_PORT,
  NotificationPort,
} from './notification-port.interface';
import { isWithinReminderWindow } from './report-reminder.logic';
import { computeShiftWindow } from '../attendances/attendance-window.logic';
import {
  getJakartaDateString,
  previousJakartaDateString,
} from '../../common/utils/jakarta-time';

const REMINDER_TITLE = 'Laporan Kegiatan Harian';
const REMINDER_BODY = 'Jangan lupa isi laporan kegiatan hari ini';

@Injectable()
export class ReportReminderCronService {
  private readonly logger = new Logger(ReportReminderCronService.name);

  constructor(
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    @InjectRepository(DailyReport)
    private readonly dailyReportRepository: Repository<DailyReport>,
    @InjectRepository(ReminderLog)
    private readonly reminderLogRepository: Repository<ReminderLog>,
    @Inject(NOTIFICATION_PORT)
    private readonly notificationPort: NotificationPort,
  ) {}

  @Cron('0 * * * *')
  async remindMissingReports(): Promise<void> {
    const sent = await this.runSweep(new Date());
    if (sent > 0) {
      this.logger.log(`Daily-report reminder sweep: ${sent} push(es) sent`);
    }
  }

  async runSweep(now: Date): Promise<number> {
    const today = getJakartaDateString(now);

    const yesterday = previousJakartaDateString(today);

    const shifts = await this.employeeShiftRepository.find({
      where: [{ date: today }, { date: yesterday }],
      relations: ['template', 'employee'],
    });

    let sentCount = 0;
    for (const shift of shifts) {
      if (!shift.template || !shift.employee) {
        continue;
      }

      const window = computeShiftWindow({
        employeeShiftId: shift.id,
        date: shift.date,
        startTime: shift.template.startTime,
        endTime: shift.template.endTime,
        toleranceInMin: shift.template.toleranceInMin,
        crossesMidnight: shift.template.crossesMidnight,
      });
      if (!isWithinReminderWindow(now, window.shiftEnd)) {
        continue;
      }
      if (!shift.employee.fcmToken) {
        continue;
      }

      const [report, alreadyReminded] = await Promise.all([
        this.dailyReportRepository.findOne({
          where: { employeeId: shift.employeeId, date: shift.date },
        }),
        this.reminderLogRepository.findOne({
          where: { employeeId: shift.employeeId, date: shift.date },
        }),
      ]);
      if (report || alreadyReminded) {
        continue;
      }

      const delivered = await this.notificationPort.sendToToken(
        shift.employee.fcmToken,
        REMINDER_TITLE,
        REMINDER_BODY,
      );
      if (!delivered) {
        continue;
      }

      try {
        await this.reminderLogRepository.insert({
          employeeId: shift.employeeId,
          date: shift.date,
        });
        sentCount += 1;
      } catch (error) {
        if (!(error instanceof QueryFailedError)) {
          throw error;
        }
      }
    }
    return sentCount;
  }
}
