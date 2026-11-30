import {
  computeSpeedKmh,
  isSpeedAnomaly,
  SPEED_ANOMALY_THRESHOLD_KMH,
} from './speed-anomaly.logic';

describe('speed-anomaly.logic', () => {
  describe('computeSpeedKmh', () => {
    it('is 0 for the same point at different times', () => {
      const t1 = new Date('2026-07-20T01:00:00Z');
      const t2 = new Date('2026-07-20T02:00:00Z');
      expect(computeSpeedKmh(-6.2, 106.8, t1, -6.2, 106.8, t2)).toBe(0);
    });

    it('computes a plausible speed for a realistic commute', () => {
      const t1 = new Date('2026-07-20T01:00:00Z');
      const t2 = new Date('2026-07-20T01:30:00Z');
      const kmh = computeSpeedKmh(-6.2, 106.816667, t1, -6.29, 106.816667, t2);
      expect(kmh).toBeGreaterThan(15);
      expect(kmh).toBeLessThan(25);
    });

    it('is Infinity for a nonzero distance covered in zero time', () => {
      const t = new Date('2026-07-20T01:00:00Z');
      expect(computeSpeedKmh(-6.2, 106.8, t, -6.3, 106.9, t)).toBe(Infinity);
    });

    it('is symmetric with respect to which point is "previous"', () => {
      const t1 = new Date('2026-07-20T01:00:00Z');
      const t2 = new Date('2026-07-20T02:00:00Z');
      const a = computeSpeedKmh(-6.2, 106.8, t1, -6.3, 106.9, t2);
      const b = computeSpeedKmh(-6.3, 106.9, t2, -6.2, 106.8, t1);
      expect(a).toBeCloseTo(b, 6);
    });
  });

  describe('isSpeedAnomaly', () => {
    it('is false at and below the threshold', () => {
      expect(isSpeedAnomaly(SPEED_ANOMALY_THRESHOLD_KMH)).toBe(false);
      expect(isSpeedAnomaly(100)).toBe(false);
    });

    it('is true above the threshold', () => {
      expect(isSpeedAnomaly(SPEED_ANOMALY_THRESHOLD_KMH + 0.01)).toBe(true);
      expect(isSpeedAnomaly(Infinity)).toBe(true);
    });
  });
});
