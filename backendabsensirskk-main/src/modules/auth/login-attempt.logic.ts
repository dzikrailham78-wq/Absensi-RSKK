export const MAX_FAILED_ATTEMPTS = 5;
export const ATTEMPT_WINDOW_MS = 3 * 60 * 1000;
export const LOCKOUT_DURATION_MS = 3 * 60 * 1000;

export interface LoginAttemptState {
  failedCount: number;
  lockedUntil: Date | null;
  updatedAt: Date;
}

export interface LoginAttemptDecision {
  failedCount: number;
  lockedUntil: Date | null;
}

export function decideAfterFailure(
  current: LoginAttemptState | null,
  now: Date,
): LoginAttemptDecision {
  const withinWindow =
    current !== null &&
    now.getTime() - current.updatedAt.getTime() < ATTEMPT_WINDOW_MS;

  const failedCount = withinWindow ? current!.failedCount + 1 : 1;

  const lockedUntil =
    failedCount >= MAX_FAILED_ATTEMPTS
      ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
      : null;

  return { failedCount, lockedUntil };
}

export function isLocked(state: LoginAttemptState | null, now: Date): boolean {
  return !!state?.lockedUntil && state.lockedUntil.getTime() > now.getTime();
}

export function remainingLockSeconds(
  state: LoginAttemptState,
  now: Date,
): number {
  return Math.max(
    0,
    Math.ceil((state.lockedUntil!.getTime() - now.getTime()) / 1000),
  );
}
