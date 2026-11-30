'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Clock,
  CalendarCheck2,
  ArrowRight,
  Camera,
  CheckCircle2,
  Building2,
  User,
  ShieldCheck,
  Calendar,
  AlertCircle,
  FileText,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useCheckIn } from '@/hooks/use-check-in';
import { useMyShifts } from '@/hooks/use-my-shifts';
import { useAttendanceHistory } from '@/hooks/use-attendance-history';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardPage() {
  const { user } = useAuth();
  const { status, message, submit, reset } = useCheckIn();
  const myShifts = useMyShifts();
  const { summary } = useAttendanceHistory();

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [greeting, setGreeting] = useState<string>('Selamat Datang');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 11) setGreeting('Selamat Pagi');
    else if (hour < 15) setGreeting('Selamat Siang');
    else if (hour < 19) setGreeting('Selamat Sore');
    else setGreeting('Selamat Malam');
  }, []);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPhotoFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoPreview(url);
    } else {
      setPhotoPreview(null);
    }
    reset();
  };

  const handleCheckIn = async () => {
    if (!photoFile) {
      fileInputRef.current?.click();
      return;
    }
    try {
      await submit({
        workType: 'wfo',
        photo: photoFile,
        shiftTemplateId: myShifts.todayShift?.templateId,
      });
      setPhotoFile(null);
      setPhotoPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      // Handled in hook
    }
  };

  const isBusy = status === 'locating' || status === 'submitting';

  // Calculate percentage of hours completed
  const percentHours =
    summary && summary.targetMenit > 0
      ? Math.min(100, Math.round((summary.menitKerja / summary.targetMenit) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Hospital Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2338] via-[#0f344e] to-[#0a2338] p-6 sm:p-8 text-white shadow-xl border border-teal-500/20">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 right-48 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>RSUD KESEHATAN KERJA PROVINSI JAWA BARAT</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}, {user?.name || 'Pegawai'}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Selamat bertugas memberikan pelayanan prima bagi kesehatan kerja masyarakat Jawa Barat.
              Pastikan melakukan presensi kehadiran tepat waktu sesuai jadwal dinas Anda.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 font-black text-xl shadow-md">
              +
            </div>
            <div className="text-left leading-tight">
              <span className="text-[11px] font-medium text-emerald-300 uppercase tracking-wider block">
                NIP Pegawai
              </span>
              <span className="text-sm font-extrabold text-white">{user?.nip || '—'}</span>
              <span className="text-[10px] text-slate-300 block uppercase font-semibold mt-0.5">
                Peran: {user?.role || 'Pegawai'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {message && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm font-semibold shadow-xs ${
            status === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {status === 'error' ? (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          )}
          <div className="flex-1">{message}</div>
        </div>
      )}

      {/* Metric & Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Kehadiran */}
        <Card className="border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40 shadow-xs hover:shadow-md transition">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800 uppercase tracking-wide">
              <span>Kehadiran Bulan Ini</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">
              {summary ? `${summary.hadir} / ${summary.totalHariKerja}` : '—'}{' '}
              <span className="text-sm font-medium text-slate-500">Hari</span>
            </div>
            <div className="mt-2 text-xs text-emerald-700 font-medium">
              Tercatat pada siklus bulan berjalan
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Jam Kerja Efektif */}
        <Card className="border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40 shadow-xs hover:shadow-md transition">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-bold text-teal-800 uppercase tracking-wide">
              <span>Jam Kerja Efektif</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">
              {summary ? `${Math.floor(summary.menitKerja / 60)}` : '—'}{' '}
              <span className="text-sm font-medium text-slate-500">
                / {summary ? `${Math.floor(summary.targetMenit / 60)}` : '—'} Jam
              </span>
            </div>
            {/* Progress bar */}
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${percentHours}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-teal-800">{percentHours}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Shift Hari Ini */}
        <Card className="sm:col-span-2 border-slate-200 bg-white shadow-xs hover:shadow-md transition">
          <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>Jadwal Dinas / Shift Hari Ini</span>
              </div>
              <Link
                href="/attendance"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                <span>Kelola Shift</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="mt-3">
              {myShifts.todayShift ? (
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <div>
                    <div className="text-base font-black text-slate-900">
                      {myShifts.todayShift.template?.name}
                    </div>
                    <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 mt-0.5">
                      <Clock className="h-3 w-3" />
                      <span>
                        {myShifts.todayShift.template?.startTime?.slice(0, 5)} -{' '}
                        {myShifts.todayShift.template?.endTime?.slice(0, 5)} WIB
                      </span>
                    </div>
                  </div>
                  <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                    Shift Aktif
                  </span>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-3 text-center">
                  <p className="text-xs text-slate-600">
                    Belum ada shift terdaftar hari ini. Anda dapat memilih shift di menu Presensi.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Action Grid */}
      <div className="grid gap-6 sm:grid-cols-2">
        {/* Info Pegawai & Profil Card */}
        <Card className="border-slate-200 bg-white shadow-xs">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" />
              <span>Data Identitas Pegawai</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Informasi kepegawaian dan unit penugasan di RSUD Kesehatan Kerja
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 font-medium">Nama Lengkap</span>
              <strong className="text-slate-900 font-bold">{user?.name || '—'}</strong>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 font-medium">Nomor Induk Pegawai</span>
              <span className="font-mono font-bold text-emerald-800">{user?.nip || '—'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 font-medium">Hak Akses</span>
              <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 uppercase border border-emerald-200">
                {user?.role || 'Pegawai'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 font-medium">Kategori Shift</span>
              <strong className="text-slate-900 font-bold">
                {myShifts.category
                  ? `${myShifts.category.name} (${
                      myShifts.category.schedulingMode === 'rostered' ? 'Roster Bergilir' : 'Jam Tetap'
                    })`
                  : 'Reguler'}
              </strong>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500 font-medium">Lokasi Penugasan</span>
              <div className="flex items-center gap-1 text-slate-800 font-bold text-xs">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span>RSUD Kesehatan Kerja Jabar</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Check-In Card */}
        <Card className="border-emerald-200 bg-gradient-to-br from-white via-emerald-50/20 to-teal-50/30 shadow-xs flex flex-col">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-600" />
              <span>Presensi Cepat (Swafoto Masuk)</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Kirim bukti kehadiran selfie langsung dengan verifikasi lokasi GPS RSKK
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4 flex flex-1 flex-col justify-between gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={handlePhotoChange}
            />

            {/* Photo Preview Box */}
            {photoPreview ? (
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-emerald-500/50 bg-emerald-950/5 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Selfie Preview"
                  className="h-36 w-36 rounded-2xl object-cover shadow-md border-2 border-white ring-2 ring-emerald-500/40"
                />
                <p className="mt-2 text-xs font-semibold text-emerald-800">
                  Foto selfie siap dikirimkan
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 text-[11px] font-bold text-emerald-600 hover:underline"
                >
                  Ganti Foto
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mb-2">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">Ambil / Pilih Foto Selfie</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pastikan wajah tampak jelas dan berada di area RSUD Kesehatan Kerja
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Button
                onClick={handleCheckIn}
                disabled={isBusy}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold shadow-md shadow-emerald-700/20 py-2.5"
              >
                {isBusy ? 'Memproses Lokasi & Foto...' : 'Kirim Presensi Masuk (Check-In)'}
              </Button>
              <div className="text-center">
                <Link
                  href="/attendance"
                  className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  <span>Buka Halaman Presensi Penuh</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/history"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/30 transition group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition">
            <CalendarCheck2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">Riwayat Saya</p>
            <p className="truncate text-[10.5px] text-slate-500">Log kehadiran</p>
          </div>
        </Link>

        <Link
          href="/daily-report"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/30 transition group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition">
            <ClipboardList className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">Laporan Harian</p>
            <p className="truncate text-[10.5px] text-slate-500">Catat kinerja</p>
          </div>
        </Link>

        <Link
          href="/leave"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/30 transition group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 group-hover:bg-cyan-600 group-hover:text-white transition">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">Izin & Cuti</p>
            <p className="truncate text-[10.5px] text-slate-500">Form pengajuan</p>
          </div>
        </Link>

        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-emerald-300 hover:bg-emerald-50/30 transition group"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white transition">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">Profil & Sesi</p>
            <p className="truncate text-[10.5px] text-slate-500">Keamanan akun</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
