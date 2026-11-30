import { haversineDistanceMeters } from './geo';

describe('haversineDistanceMeters', () => {
  it('is 0 for identical points', () => {
    expect(
      haversineDistanceMeters(-6.2, 106.816667, -6.2, 106.816667),
    ).toBeCloseTo(0, 3);
  });

  it('matches a known distance: Monas to Bandung city hall ~118km (within 2km tolerance)', () => {
    const distance = haversineDistanceMeters(
      -6.175392,
      106.827153,
      -6.921147,
      107.60708,
    );
    expect(distance).toBeGreaterThan(116000);
    expect(distance).toBeLessThan(120000);
  });

  it('matches a known short distance: ~100m offset in latitude', () => {
    const distance = haversineDistanceMeters(
      -6.2,
      106.816667,
      -6.2009,
      106.816667,
    );
    expect(distance).toBeGreaterThan(95);
    expect(distance).toBeLessThan(105);
  });

  it('is symmetric', () => {
    const a = haversineDistanceMeters(-6.2, 106.8, -6.21, 106.81);
    const b = haversineDistanceMeters(-6.21, 106.81, -6.2, 106.8);
    expect(a).toBeCloseTo(b, 6);
  });
});
