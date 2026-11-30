import { shouldMarkIncomplete } from './attendances-cron.logic';

describe('shouldMarkIncomplete', () => {
  const windowEnd = new Date('2026-07-20T00:00:00Z');
  const before = new Date(windowEnd.getTime() - 1000);
  const after = new Date(windowEnd.getTime() + 1000);

  it('is false when there is no check-in at all', () => {
    expect(shouldMarkIncomplete(after, windowEnd, false, null, false)).toBe(
      false,
    );
  });

  it('is false when checkout already happened', () => {
    expect(shouldMarkIncomplete(after, windowEnd, true, 'ontime', true)).toBe(
      false,
    );
  });

  it('is false while the checkout window has not passed yet', () => {
    expect(shouldMarkIncomplete(before, windowEnd, true, 'ontime', false)).toBe(
      false,
    );
  });

  it('is true once the checkout window has passed with no checkout', () => {
    expect(shouldMarkIncomplete(after, windowEnd, true, 'ontime', false)).toBe(
      true,
    );
  });

  it('is true exactly at the window boundary', () => {
    expect(
      shouldMarkIncomplete(windowEnd, windowEnd, true, 'late', false),
    ).toBe(true);
  });

  it('is idempotent — already-incomplete rows are never re-flagged', () => {
    expect(
      shouldMarkIncomplete(after, windowEnd, true, 'incomplete', false),
    ).toBe(false);
  });
});
