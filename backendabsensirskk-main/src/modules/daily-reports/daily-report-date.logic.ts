import { getJakartaDateString } from '../../common/utils/jakarta-time';

export function isFutureJakartaDate(dateStr: string, now: Date): boolean {
  return dateStr > getJakartaDateString(now);
}
