function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function isTimeRangeConsistent(
  startTime: string,
  endTime: string,
  crossesMidnight: boolean,
): boolean {
  const wraps = toMinutes(endTime) < toMinutes(startTime);
  return wraps ? crossesMidnight : true;
}
