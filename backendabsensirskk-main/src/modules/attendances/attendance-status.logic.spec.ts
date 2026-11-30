import {
  determineCheckInStatus,
  determineCheckOutStatus,
  isOutsideRadius,
} from './attendance-status.logic';

describe('attendance-status.logic', () => {
  describe('isOutsideRadius', () => {
    it('is false when distance equals the radius (boundary is inside)', () => {
      expect(isOutsideRadius(100, 100)).toBe(false);
    });

    it('is true when distance exceeds the radius', () => {
      expect(isOutsideRadius(101, 100)).toBe(true);
    });
  });

  describe('determineCheckInStatus', () => {
    const shiftStart = new Date('2026-07-20T01:00:00Z');

    it('is outside_with_note when beyond radius, regardless of time', () => {
      const status = determineCheckInStatus(
        150,
        100,
        shiftStart,
        shiftStart,
        15,
      );
      expect(status).toBe('outside_with_note');
    });

    it('is ontime at exactly the tolerance deadline', () => {
      const deadline = new Date(shiftStart.getTime() + 15 * 60 * 1000);
      const status = determineCheckInStatus(50, 100, deadline, shiftStart, 15);
      expect(status).toBe('ontime');
    });

    it('is late one second past the tolerance deadline', () => {
      const pastDeadline = new Date(
        shiftStart.getTime() + 15 * 60 * 1000 + 1000,
      );
      const status = determineCheckInStatus(
        50,
        100,
        pastDeadline,
        shiftStart,
        15,
      );
      expect(status).toBe('late');
    });

    it('is ontime when arriving before shiftStart', () => {
      const early = new Date(shiftStart.getTime() - 10 * 60 * 1000);
      const status = determineCheckInStatus(10, 100, early, shiftStart, 15);
      expect(status).toBe('ontime');
    });
  });

  describe('determineCheckOutStatus', () => {
    const shiftEnd = new Date('2026-07-20T09:00:00Z'); 

    it('is outside_with_note when beyond radius, regardless of time', () => {
      const status = determineCheckOutStatus(150, 100, shiftEnd, shiftEnd);
      expect(status).toBe('outside_with_note');
    });

    it('is early_leave when checking out before shiftEnd', () => {
      const before = new Date(shiftEnd.getTime() - 60 * 60 * 1000);
      const status = determineCheckOutStatus(10, 100, before, shiftEnd);
      expect(status).toBe('early_leave');
    });

    it('is ontime exactly at shiftEnd', () => {
      const status = determineCheckOutStatus(10, 100, shiftEnd, shiftEnd);
      expect(status).toBe('ontime');
    });

    it('is ontime after shiftEnd', () => {
      const after = new Date(shiftEnd.getTime() + 60 * 60 * 1000);
      const status = determineCheckOutStatus(10, 100, after, shiftEnd);
      expect(status).toBe('ontime');
    });
  });
});
