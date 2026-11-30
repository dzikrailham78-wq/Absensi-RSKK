export interface DashboardStats {
  period: { date: string | null; month: string | null; year: string | null };
  totalAbsensi: number;
  tepatWaktu: number;
  terlambat: number;
  checkOut: number;
  pegawaiAktif: number;
  belumPulang: number;
  izinMenunggu: number;
  ratePercent: number;
  rateLabel: string;
  komposisi: { hadirPersen: number; terlambatPersen: number; pulangPersen: number };
  generatedAt: string;
}