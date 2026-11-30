import { AttendanceStatus } from './entities/attendance.entity';

export function isOutsideRadius(distanceM: number, radiusM: number): boolean {
  return distanceM > radiusM;
}

export function determineCheckInStatus(
  distanceM: number,
  radiusM: number,
  serverTime: Date,
  shiftStart: Date,
  toleranceInMin: number,
): AttendanceStatus {
  if (isOutsideRadius(distanceM, radiusM)) {
    return 'outside_with_note';
  }
  const onTimeDeadline = new Date(
    shiftStart.getTime() + toleranceInMin * 60 * 1000,
  );
  return serverTime.getTime() <= onTimeDeadline.getTime() ? 'ontime' : 'late';
}

export function determineCheckOutStatus(
  distanceM: number,
  radiusM: number,
  serverTime: Date,
  shiftEnd: Date,
): AttendanceStatus {
  if (isOutsideRadius(distanceM, radiusM)) {
    return 'outside_with_note';
  }
  return serverTime.getTime() < shiftEnd.getTime() ? 'early_leave' : 'ontime';
}
