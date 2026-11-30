import { isTimeRangeConsistent } from './template-time.logic';

describe('template-time.logic', () => {
  it('allows a normal same-day shift regardless of crossesMidnight', () => {
    expect(isTimeRangeConsistent('08:00', '16:00', false)).toBe(true);
    expect(isTimeRangeConsistent('08:00', '16:00', true)).toBe(true);
  });

  it('rejects end < start when crossesMidnight is false', () => {
    expect(isTimeRangeConsistent('22:00', '06:00', false)).toBe(false);
  });

  it('allows end < start when crossesMidnight is true', () => {
    expect(isTimeRangeConsistent('22:00', '06:00', true)).toBe(true);
  });

  it('treats equal start/end as non-wrapping (always consistent)', () => {
    expect(isTimeRangeConsistent('08:00', '08:00', false)).toBe(true);
  });
});
