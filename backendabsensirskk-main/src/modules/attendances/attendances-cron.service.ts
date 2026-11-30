import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import { Attendance } from './entities/attendance.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { AuditService } from '../audit/audit.service';
import {
  getJakartaDateString,
  previousJakartaDateString,
} from '../../common/utils/jakarta-time';
import { computeShiftWindow } from './attendance-window.logic';
import { shouldMarkIncomplete } from './attendances-cron.logic';

@Injectable()
export class AttendancesCronService {
  private readonly logger = new Logger(AttendancesCronService.name);

  constructor(
    @InjectRepository(EmployeeShift)
    private readonly employeeShiftRepository: Repository<EmployeeShift>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly auditService: AuditService,
  ) {}

  @Cron('0 20 * * *', { timeZone: 'UTC' })
  async markIncompleteShifts(): Promise<void> {
    const now = new Date();
    const today = getJakartaDateString(now);
    const h1 = previousJakartaDateString(today);
    const h2 = previousJakartaDateString(h1);

    const candidates = await this.employeeShiftRepository.find({
      where: [{ date: h1 }, { date: h2 }],
      relations: ['template'],
    });

    let markedCount = 0;
    for (const shift of candidates) {
      if (!shift.template) {
        continue;
      }
      if (shift.date === h2 && !shift.template.crossesMidnight) {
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

      const [inRow, outRow] = await Promise.all([
        this.attendanceRepository.findOne({
          where: { employeeShiftId: shift.id, type: 'in' },
        }),
        this.attendanceRepository.findOne({
          where: { employeeShiftId: shift.id, type: 'out' },
        }),
      ]);

      const shouldMark = shouldMarkIncomplete(
        now,
        window.checkOutEnd,
        !!inRow,
        inRow?.status ?? null,
        !!outRow,
      );
      if (!shouldMark || !inRow) {
        continue;
      }

      const before = { status: inRow.status };
      inRow.status = 'incomplete';
      await this.attendanceRepository.save(inRow);

      await this.auditService.record({
        actorId: null,
        action: 'attendance.mark_incomplete',
        entity: 'attendance',
        entityId: inRow.id,
        before,
        after: { status: 'incomplete' },
        ip: null,
      });
      markedCount += 1;
    }

    this.logger.log(
      `Incomplete-shift sweep: ${markedCount} attendance row(s) marked incomplete`,
    );
  }
}
