import { isFutureJakartaDate } from './daily-report-date.logic';

describe('isFutureJakartaDate', () => {
  const now = new Date('2026-07-19T11:30:00Z');

  it('accepts today (WIB)', () => {
    expect(isFutureJakartaDate('2026-07-19', now)).toBe(false);
  });

  it('accepts past dates', () => {
    expect(isFutureJakartaDate('2026-07-18', now)).toBe(false);
    expect(isFutureJakartaDate('2025-12-31', now)).toBe(false);
  });

  it('rejects tomorrow and beyond', () => {
    expect(isFutureJakartaDate('2026-07-20', now)).toBe(true);
    expect(isFutureJakartaDate('2027-01-01', now)).toBe(true);
  });

  it('uses the WIB calendar, not UTC: 23:00 WIB is still today in Jakarta', () => {
    const lateEvening = new Date('2026-07-19T16:00:00Z');
    expect(isFutureJakartaDate('2026-07-19', lateEvening)).toBe(false);
    expect(isFutureJakartaDate('2026-07-20', lateEvening)).toBe(true);
  });

  it('uses the WIB calendar, not UTC: past 17:00 UTC the WIB date has rolled over', () => {
    const afterMidnightWib = new Date('2026-07-19T18:00:00Z');
    expect(isFutureJakartaDate('2026-07-20', afterMidnightWib)).toBe(false);
    expect(isFutureJakartaDate('2026-07-21', afterMidnightWib)).toBe(true);
  });
});
