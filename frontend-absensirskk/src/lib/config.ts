export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api/v1';

export const RSKK_LAT = -6.9678187;
export const RSKK_LNG = 107.8263336;
export const MAX_ALLOWED_DISTANCE_M = 100;

// Model deteksi wajah disajikan lokal dari public/models (tanpa internet)
export const FACE_MODEL_URL = '/models/';
export const FACE_MODEL_URL_FALLBACK = '/models/';