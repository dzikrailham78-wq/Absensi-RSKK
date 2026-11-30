export type WorkType = 'wfo' | 'wfh' | 'dinas_luar';

export type AttendanceType = 'in' | 'out';

export type AttendanceStatus =
  | 'ontime'
  | 'late'
  | 'early_leave'
  | 'outside_with_note'
  | 'incomplete';

export interface CheckInLocation {
  latitude: number;
  longitude: number;
  accuracyM: number;
}

export interface CheckInFormInput {
  workType: WorkType;
  photo: File;
  note?: string;
  shiftTemplateId?: string;
}

export interface CheckInResult {
  id: string;
  status: AttendanceStatus;
  message?: string;
  warning?: boolean;
}

export interface AttendanceRecord {
  id: string;
  type: 'in' | 'out';
  workType: WorkType;
  serverTime: string;
  status: AttendanceStatus;
  note?: string | null;
}

export interface GeoCoords {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

export type GeofenceState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'unsupported' }
  | { status: 'denied'; reason: string }
  | { status: 'unavailable'; reason: string }
  | { status: 'timeout'; reason: string }
  | {
      status: 'resolved';
      coords: GeoCoords;
      distanceM: number;
      withinRadius: boolean;
      radiusEnforced: boolean; 
    };