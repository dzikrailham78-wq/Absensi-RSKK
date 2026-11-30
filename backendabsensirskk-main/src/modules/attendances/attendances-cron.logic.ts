import { AttendanceStatus } from './entities/attendance.entity';

export function shouldMarkIncomplete(
  now: Date,
  checkOutWindowEnd: Date,
  hasIn: boolean,
  inStatus: AttendanceStatus | null,
  hasOut: boolean,
): boolean {
  if (!hasIn || hasOut) {
    return false;
  }
  if (inStatus === 'incomplete') {
    return false;
  }
  return now.getTime() >= checkOutWindowEnd.getTime();
}
