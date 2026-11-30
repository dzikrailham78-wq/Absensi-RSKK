
const REMINDER_WINDOW_MS = 60 * 60 * 1000;

export function isWithinReminderWindow(now: Date, shiftEnd: Date): boolean {
  const elapsed = now.getTime() - shiftEnd.getTime();
  return elapsed >= 0 && elapsed <= REMINDER_WINDOW_MS;
}
