import { API_BASE_URL } from './config';

export function resolvePhotoUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  // URL penuh (mis. dari Cloudinary) dipakai apa adanya
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  return `${origin}${photoUrl}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
}