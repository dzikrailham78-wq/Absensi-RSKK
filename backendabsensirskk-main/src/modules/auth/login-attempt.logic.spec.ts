import {
  decideAfterFailure,
  isLocked,
  remainingLockSeconds,
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_DURATION_MS,
} from './login-attempt.logic';

describe('login-attempt.logic', () => {
  const now = new Date('2026-07-19T00:00:00.000Z');

  describe('decideAfterFailure', () => {
    it('starts at 1 when there is no prior state', () => {
      expect(decideAfterFailure(null, now)).toEqual({
        failedCount: 1,
        lockedUntil: null,
      });
    });

    it('increments within the attempt window', () => {
      const current = {
        failedCount: 2,
        lockedUntil: null,
        updatedAt: new Date(now.getTime() - 1000),
      };
      expect(decideAfterFailure(current, now)).toEqual({
        failedCount: 3,
        lockedUntil: null,
      });
    });

    it('resets the counter once the window has elapsed', () => {
      const current = {
        failedCount: 4,
        lockedUntil: null,
        updatedAt: new Date(now.getTime() - 16 * 60 * 1000),
      };
      expect(decideAfterFailure(current, now)).toEqual({
        failedCount: 1,
        lockedUntil: null,
      });
    });

    it('locks out once MAX_FAILED_ATTEMPTS is reached', () => {
      const current = {
        failedCount: MAX_FAILED_ATTEMPTS - 1,
        lockedUntil: null,
        updatedAt: new Date(now.getTime() - 1000),
      };
      const decision = decideAfterFailure(current, now);
      expect(decision.failedCount).toBe(MAX_FAILED_ATTEMPTS);
      expect(decision.lockedUntil).toEqual(
        new Date(now.getTime() + LOCKOUT_DURATION_MS),
      );
    });

    it('keeps locking (extends) on further failures past the threshold', () => {
      const current = {
        failedCount: MAX_FAILED_ATTEMPTS,
        lockedUntil: new Date(now.getTime() + 1000),
        updatedAt: new Date(now.getTime() - 1000),
      };
      const decision = decideAfterFailure(current, now);
      expect(decision.failedCount).toBe(MAX_FAILED_ATTEMPTS + 1);
      expect(decision.lockedUntil).not.toBeNull();
    });
  });

  describe('isLocked', () => {
    it('is false when there is no state', () => {
      expect(isLocked(null, now)).toBe(false);
    });

    it('is false when lockedUntil is in the past', () => {
      const state = {
        failedCount: 5,
        lockedUntil: new Date(now.getTime() - 1),
        updatedAt: now,
      };
      expect(isLocked(state, now)).toBe(false);
    });

    it('is true when lockedUntil is in the future', () => {
      const state = {
        failedCount: 5,
        lockedUntil: new Date(now.getTime() + 1000),
        updatedAt: now,
      };
      expect(isLocked(state, now)).toBe(true);
    });
  });

  describe('remainingLockSeconds', () => {
    it('rounds up to the nearest second', () => {
      const state = {
        failedCount: 5,
        lockedUntil: new Date(now.getTime() + 1500),
        updatedAt: now,
      };
      expect(remainingLockSeconds(state, now)).toBe(2);
    });
  });
});
