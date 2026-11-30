import {
  computeShiftWindow,
  isWithinWindow,
  resolveEffectiveShift,
  ShiftCandidate,
} from './attendance-window.logic';

const officeShift: ShiftCandidate = {
  employeeShiftId: '1',
  date: '2026-07-20',
  startTime: '08:00:00',
  endTime: '16:00:00',
  toleranceInMin: 15,
  crossesMidnight: false,
};

const nightShiftToday: ShiftCandidate = {
  employeeShiftId: '2',
  date: '2026-07-20',
  startTime: '22:00:00',
  endTime: '06:00:00',
  toleranceInMin: 0,
  crossesMidnight: true,
};

describe('resolveEffectiveShift', () => {
  it('prefers todayShift when present, ignoring yesterday', () => {
    const now = new Date('2026-07-20T05:00:00Z');
    expect(resolveEffectiveShift(now, officeShift, nightShiftToday)).toBe(
      officeShift,
    );
  });

  it('falls back to a crosses-midnight yesterday shift before local noon when there is no today roster', () => {
    const now = new Date('2026-07-21T02:00:00Z');
    expect(resolveEffectiveShift(now, null, nightShiftToday)).toBe(
      nightShiftToday,
    );
  });

  it('still falls back to yesterday in the afternoon while within the check-out grace window', () => {
    const now = new Date('2026-07-21T06:00:00Z');
    expect(resolveEffectiveShift(now, null, nightShiftToday)).toBe(
      nightShiftToday,
    );
  });

  it('does not fall back to yesterday once the check-out grace window has ended', () => {
    const now = new Date('2026-07-21T12:00:00Z');
    expect(resolveEffectiveShift(now, null, nightShiftToday)).toBeNull();
  });

  it('does not fall back to a non-crosses-midnight yesterday shift', () => {
    const now = new Date('2026-07-21T02:00:00Z');
    expect(resolveEffectiveShift(now, null, officeShift)).toBeNull();
  });

  it('returns null when there is no shift at all', () => {
    const now = new Date('2026-07-20T05:00:00Z');
    expect(resolveEffectiveShift(now, null, null)).toBeNull();
  });
});