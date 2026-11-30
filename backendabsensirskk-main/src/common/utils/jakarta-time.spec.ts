import {
  combineJakartaDateTime,
  getJakartaDateString,
  getJakartaHour,
  previousJakartaDateString,
} from './jakarta-time';

describe('jakarta-time', () => {
  describe('combineJakartaDateTime', () => {
    it('converts 08:00 WIB to 01:00 UTC same date', () => {
      const instant = combineJakartaDateTime('2026-07-20', '08:00:00');
      expect(instant.toISOString()).toBe('2026-07-20T01:00:00.000Z');
    });

    it('converts 00:00 WIB to 17:00 UTC the previous date', () => {
      const instant = combineJakartaDateTime('2026-07-20', '00:00:00');
      expect(instant.toISOString()).toBe('2026-07-19T17:00:00.000Z');
    });

    it('applies dayOffset for a crosses-midnight shift end (next calendar day)', () => {
      const instant = combineJakartaDateTime('2026-07-20', '06:00:00', 1);
      expect(instant.toISOString()).toBe('2026-07-20T23:00:00.000Z');
    });
  });

  describe('getJakartaDateString', () => {
    it('returns the WIB calendar date for a UTC instant just after local midnight', () => {
      expect(getJakartaDateString(new Date('2026-07-19T17:00:00Z'))).toBe(
        '2026-07-20',
      );
    });

    it('returns the WIB calendar date for a UTC instant just before local midnight', () => {
      expect(getJakartaDateString(new Date('2026-07-19T16:59:59Z'))).toBe(
        '2026-07-19',
      );
    });
  });

  describe('getJakartaHour', () => {
    it('returns the WIB wall-clock hour', () => {
      expect(getJakartaHour(new Date('2026-07-20T01:00:00Z'))).toBe(8);
      expect(getJakartaHour(new Date('2026-07-19T17:00:00Z'))).toBe(0);
    });
  });

  describe('previousJakartaDateString', () => {
    it('returns the calendar day before', () => {
      expect(previousJakartaDateString('2026-07-20')).toBe('2026-07-19');
    });

    it('handles month boundaries', () => {
      expect(previousJakartaDateString('2026-08-01')).toBe('2026-07-31');
    });
  });
});
