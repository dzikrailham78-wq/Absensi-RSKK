import { isWithinReminderWindow } from './report-reminder.logic';

describe('isWithinReminderWindow', () => {
  const shiftEnd = new Date('2026-07-19T09:00:00Z');

  it('fires exactly at shift end', () => {
    expect(
      isWithinReminderWindow(new Date('2026-07-19T09:00:00Z'), shiftEnd),
    ).toBe(true);
  });

  it('fires within the hour after shift end', () => {
    expect(
      isWithinReminderWindow(new Date('2026-07-19T09:30:00Z'), shiftEnd),
    ).toBe(true);
    expect(
      isWithinReminderWindow(new Date('2026-07-19T10:00:00Z'), shiftEnd),
    ).toBe(true);
  });

  it('does not fire before shift end', () => {
    expect(
      isWithinReminderWindow(new Date('2026-07-19T08:59:59Z'), shiftEnd),
    ).toBe(false);
  });

  it('does not fire more than one hour after shift end', () => {
    expect(
      isWithinReminderWindow(new Date('2026-07-19T10:00:01Z'), shiftEnd),
    ).toBe(false);
    expect(
      isWithinReminderWindow(new Date('2026-07-19T12:00:00Z'), shiftEnd),
    ).toBe(false);
  });
});
