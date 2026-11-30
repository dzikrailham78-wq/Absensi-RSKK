const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export function combineJakartaDateTime(
  dateStr: string,
  timeStr: string,
  dayOffset = 0,
): Date {
  const asIfUtc = new Date(`${dateStr}T${timeStr}Z`);
  const shifted = new Date(asIfUtc.getTime() + dayOffset * 24 * 60 * 60 * 1000);
  return new Date(shifted.getTime() - JAKARTA_OFFSET_MS);
}

export function getJakartaDateString(instant: Date): string {
  return new Date(instant.getTime() + JAKARTA_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

export function getJakartaHour(instant: Date): number {
  return new Date(instant.getTime() + JAKARTA_OFFSET_MS).getUTCHours();
}

export function previousJakartaDateString(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function getJakartaIsoWeekday(instant: Date): number {
  const jsDay = new Date(instant.getTime() + JAKARTA_OFFSET_MS).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function isWorkDayAllowed(
  workDays: string | null | undefined,
  instant: Date,
): boolean {
  if (!workDays) return true;
  const allowed = workDays
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean)
    .map(Number);
  if (allowed.length === 0) return true;
  return allowed.includes(getJakartaIsoWeekday(instant));
}