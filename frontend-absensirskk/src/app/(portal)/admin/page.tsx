'use client';

import {
  RefreshCw,
  RotateCcw,
  CalendarClock,
  Users,
  CheckCircle2,
  Clock,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  Building2,
  Calendar,
} from 'lucide-react';
import { useAdminDashboard } from '@/hooks/use-admin-dashboard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

interface MetricCardProps {
  label: string;
  value: number | string;
  sublabel?: string;
  icon: React.ReactNode;
  bgGradient: string;
  textColor: string;
  borderColor: string;
}

function MetricCard({
  label,
  value,
  sublabel,
  icon,
  bgGradient,
  textColor,
  borderColor,
}: MetricCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-4 shadow-xs transition hover:shadow-md ${bgGradient} ${borderColor}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
          {label}
        </span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 shadow-xs ${textColor}`}>
          {icon}
        </div>
      </div>
      <p className={`mt-2 text-2xl font-black tracking-tight ${textColor}`}>{value}</p>
      {sublabel && <p className="mt-1 text-[11px] font-medium text-slate-500">{sublabel}</p>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { filter, setFilter, stats, loading, error, setToday, reset, reload } =
    useAdminDashboard();

  return (
    <div className="space-y-6">
      {/* Hospital Admin Monitoring Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#071d2e] via-[#0c2f48] to-[#071d2e] p-6 text-white shadow-xl border border-teal-500/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-emerald-500/15 blur-2xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>COMMAND CENTER & MONITORING RSKK</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-white">
              Dashboard Statistik Presensi Pegawai
            </h1>
            <p className="text-xs text-slate-300">
              Pantau kepatuhan kehadiran, kedisiplinan shift, dan status izin pegawai RSUD Kesehatan Kerja secara real-time.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={reload}
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-950/20"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      {/* Filter and Content Card */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Filter Periode & Rentang Waktu
              </CardTitle>
              <CardDescription className="text-xs">
                Pilih tanggal spesifik atau rentang bulan untuk mengagregasi data kehadiran
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-5">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                Tanggal Spesifik
              </label>
              <input
                type="date"
                value={filter.date ?? ''}
                onChange={(e) => setFilter({ date: e.target.value || undefined })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                Bulan
              </label>
              <Select
                value={filter.month ?? ''}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, date: undefined, month: e.target.value || undefined }))
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Bulan</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={String(i + 1)}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 uppercase tracking-wide">
                Tahun
              </label>
              <Select
                value={filter.year ?? ''}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, date: undefined, year: e.target.value || undefined }))
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Tahun</option>
                {[0, 1, 2].map((offset) => {
                  const y = new Date().getFullYear() - offset;
                  return (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  );
                })}
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="default"
                onClick={setToday}
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                <CalendarClock className="h-3.5 w-3.5" /> Hari Ini
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={reset}
                className="gap-1.5 border-slate-300 font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
              </Button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs font-semibold text-slate-400">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent mb-2" />
              <p>Mengambil statistik presensi dari server RSKK...</p>
            </div>
          ) : stats ? (
            <>
              {/* 8 Metric Cards Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MetricCard
                  label="Total Absensi"
                  value={stats.totalAbsensi}
                  sublabel="Log absensi tercatat"
                  icon={<Calendar className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-blue-50/50"
                  textColor="text-blue-900"
                  borderColor="border-blue-200"
                />
                <MetricCard
                  label="Tepat Waktu"
                  value={stats.tepatWaktu}
                  sublabel="Presensi on-time"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-emerald-50/50"
                  textColor="text-emerald-900"
                  borderColor="border-emerald-200"
                />
                <MetricCard
                  label="Terlambat"
                  value={stats.terlambat}
                  sublabel="Melewati toleransi"
                  icon={<Clock className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-amber-50/50"
                  textColor="text-amber-900"
                  borderColor="border-amber-200"
                />
                <MetricCard
                  label="Check-Out Selesai"
                  value={stats.checkOut}
                  sublabel="Sudah absen pulang"
                  icon={<LogOut className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-teal-50/50"
                  textColor="text-teal-900"
                  borderColor="border-teal-200"
                />
                <MetricCard
                  label="Pegawai Aktif"
                  value={stats.pegawaiAktif}
                  sublabel="Total staf terdaftar"
                  icon={<Users className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-sky-50/50"
                  textColor="text-sky-900"
                  borderColor="border-sky-200"
                />
                <MetricCard
                  label="Belum Pulang"
                  value={stats.belumPulang}
                  sublabel="Masih bertugas"
                  icon={<Clock className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-indigo-50/50"
                  textColor="text-indigo-900"
                  borderColor="border-indigo-200"
                />
                <MetricCard
                  label={stats.rateLabel}
                  value={`${stats.ratePercent}%`}
                  sublabel="Tingkat ketepatan"
                  icon={<ShieldCheck className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-emerald-50/50"
                  textColor="text-emerald-900"
                  borderColor="border-emerald-200"
                />
                <MetricCard
                  label="Izin Menunggu"
                  value={stats.izinMenunggu}
                  sublabel="Perlu persetujuan admin"
                  icon={<AlertTriangle className="h-4 w-4" />}
                  bgGradient="bg-gradient-to-br from-white to-amber-50/50"
                  textColor="text-amber-900"
                  borderColor="border-amber-200"
                />
              </div>

              {/* Composition Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="font-extrabold text-slate-800 uppercase tracking-wide">
                    Komposisi Kehadiran Pegawai
                  </span>
                  <div className="flex flex-wrap items-center gap-3 font-bold text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      Hadir Tepat: {stats.komposisi.hadirPersen}%
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                      Terlambat: {stats.komposisi.terlambatPersen}%
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      Belum Hadir / Pulang: {stats.komposisi.pulangPersen}%
                    </span>
                  </div>
                </div>

                <div className="flex h-3.5 overflow-hidden rounded-full bg-slate-100 p-0.5 shadow-inner">
                  <div
                    className="rounded-l-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${stats.komposisi.hadirPersen}%` }}
                    title={`Tepat Waktu: ${stats.komposisi.hadirPersen}%`}
                  />
                  <div
                    className="bg-amber-500 transition-all duration-300"
                    style={{ width: `${stats.komposisi.terlambatPersen}%` }}
                    title={`Terlambat: ${stats.komposisi.terlambatPersen}%`}
                  />
                  <div
                    className="rounded-r-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${stats.komposisi.pulangPersen}%` }}
                    title={`Lainnya: ${stats.komposisi.pulangPersen}%`}
                  />
                </div>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
