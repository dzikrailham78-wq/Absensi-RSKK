import api from '@/lib/api';

export interface MyWorkLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export async function getMyWorkLocation(): Promise<MyWorkLocation | null> {
  const res = await api.get<{ location: MyWorkLocation | null }>('/me/work-location');
  return res.data?.location ?? null;
}