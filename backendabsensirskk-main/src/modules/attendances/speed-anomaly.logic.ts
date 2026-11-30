import { haversineDistanceMeters } from '../../common/utils/geo';

export const SPEED_ANOMALY_THRESHOLD_KMH = 150;

export function computeSpeedKmh(
  prevLat: number,
  prevLng: number,
  prevTime: Date,
  curLat: number,
  curLng: number,
  curTime: Date,
): number {
  const distanceM = haversineDistanceMeters(prevLat, prevLng, curLat, curLng);
  const hours =
    Math.abs(curTime.getTime() - prevTime.getTime()) / (1000 * 60 * 60);
  if (hours === 0) {
    return distanceM > 0 ? Infinity : 0;
  }
  return distanceM / 1000 / hours;
}

export function isSpeedAnomaly(kmh: number): boolean {
  return kmh > SPEED_ANOMALY_THRESHOLD_KMH;
}
