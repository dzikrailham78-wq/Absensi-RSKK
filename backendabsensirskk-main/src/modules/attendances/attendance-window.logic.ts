import { combineJakartaDateTime } from '../../common/utils/jakarta-time';

export interface ShiftCandidate {
  employeeShiftId: string;
  date: string;
  startTime: string;
  endTime: string;
  toleranceInMin: number;
  crossesMidnight: boolean;
  workDays?: string;
}

export interface ShiftWindow {
  checkInStart: Date;
  checkInEnd: Date;
  checkOutStart: Date;
  checkOutEnd: Date;
  shiftStart: Date;
  shiftEnd: Date;
}

const CHECK_IN_LEAD_MIN = 60;
const CHECK_OUT_GRACE_HOURS = 12;

export function resolveEffectiveShift(
  now: Date,
  todayShift: ShiftCandidate | null,
  yesterdayShift: ShiftCandidate | null,
): ShiftCandidate | null {
  if (todayShift) {
    const todayWindow = computeShiftWindow(todayShift);
    if (
      isWithinWindow(now, todayWindow.checkInStart, todayWindow.checkOutEnd)
    ) {
      return todayShift;
    }
  }

  if (yesterdayShift?.crossesMidnight) {
    const window = computeShiftWindow(yesterdayShift);
    if (isWithinWindow(now, window.checkInStart, window.checkOutEnd)) {
      return yesterdayShift;
    }
  }

  return todayShift ?? null;
}

export function computeShiftWindow(shift: ShiftCandidate): ShiftWindow {
  const shiftStart = combineJakartaDateTime(shift.date, shift.startTime);
  const shiftEnd = combineJakartaDateTime(
    shift.date,
    shift.endTime,
    shift.crossesMidnight ? 1 : 0,
  );

  const checkInStart = new Date(
    shiftStart.getTime() - CHECK_IN_LEAD_MIN * 60 * 1000,
  );
  const checkOutEnd = new Date(
    shiftEnd.getTime() + CHECK_OUT_GRACE_HOURS * 60 * 60 * 1000,
  );

  return {
    checkInStart,
    checkInEnd: shiftEnd,
    checkOutStart: checkInStart,
    checkOutEnd,
    shiftStart,
    shiftEnd,
  };
}

export function isWithinWindow(now: Date, start: Date, end: Date): boolean {
  return now.getTime() >= start.getTime() && now.getTime() <= end.getTime();
}