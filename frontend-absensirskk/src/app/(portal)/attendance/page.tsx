'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Briefcase, Camera, MapPin, RotateCcw, Send, ShieldAlert,
  Clock, Check, FileText, LogIn, LogOut, Navigation,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useGeolocation } from '@/hooks/use-geolocation';
import { useFaceCamera } from '@/hooks/use-face-camera';
import { useCheckIn } from '@/hooks/use-check-in';
import { useMyShifts } from '@/hooks/use-my-shifts';
import { useMyWorkLocation, type OfficePoint } from '@/hooks/use-my-work-location';
import { getMyLeaves } from '@/lib/api/leaves';
import { todayWIB } from '@/lib/date';
import { dutyTypeLabel, isDutyRecord, parseDutyReason } from '@/lib/leave-labels';
import type { LeaveRequest } from '@/types/leave';
import type { AttendanceType, WorkType } from '@/types/attendance';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

const AttendanceMap = dynamic(
  () => import('@/components/attendance/attendance-map').then((m) => m.AttendanceMap),
  { ssr: false, loading: () => <div className="h-56 w-full animate-pulse rounded-2xl bg-slate-100" /> },
);

const WORK_TYPE_LABELS: Record<WorkType, string> = {
  wfo: 'WFO (Kantor)',
  wfh: 'WFH (Rumah)',
  dinas_luar: 'Dinas Luar',
};

const ATTENDANCE_TYPE_OPTIONS: { value: AttendanceType; label: string; icon: React.ReactNode }[] = [
  { value: 'in', label: 'Check-In (Masuk)', icon: <LogIn className="h-4 w-4" /> },
  { value: 'out', label: 'Check-Out (Pulang)', icon: <LogOut className="h-4 w-4" /> },
];

/** Lingkaran ikon kecil dengan warna tema */
function IconCircle({ children, color = 'emerald' }: { children: React.ReactNode; color?: 'emerald' | 'sky' | 'teal' | 'slate' }) {
  const cls = {
    emerald: 'bg-emerald-100 text-emerald-700',
    sky: 'bg-sky-100 text-sky-700',
    teal: 'bg-teal-100 text-teal-700',
    slate: 'bg-slate-100 text-slate-600',
  }[color];
  return (
    <span className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full', cls)}>
      {children}
    </span>
  );
}

/** Header dalam card dengan gradien RSKK ringan */
function SectionHeader({
  icon,
  iconColor = 'emerald',
  title,
  description,
  badge,
}: {
  icon: React.ReactNode;
  iconColor?: 'emerald' | 'sky' | 'teal' | 'slate';
  title: string;
  description?: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <IconCircle color={iconColor}>{icon}</IconCircle>
          <span className="text-[15px] font-bold text-slate-800">{title}</span>
        </div>
        {badge}
      </div>
      {description && (
        <p className="mt-1 pl-[42px] text-xs text-slate-500 leading-relaxed">{description}</p>
      )}
    </div>
  );
}

export default function AttendancePage() {
  const { user } = useAuth();
  const [attendanceType, setAttendanceType] = useState<AttendanceType>('in');
  const [workType, setWorkType] = useState<WorkType>('wfo');
  const [note, setNote] = useState('');

  const { office, source: officeSource, loading: officeLoading } = useMyWorkLocation();
  const [activeDuty, setActiveDuty] = useState<LeaveRequest | null>(null);
  const [dutyLoading, setDutyLoading] = useState(true);

  // Cek apakah pegawai memiliki pengajuan dinas luar yang disetujui untuk hari ini
  useEffect(() => {
    const today = todayWIB();
    getMyLeaves()
      .then((leaves) => {
        const match = leaves.find(
          (lv) =>
            lv.status === 'APPROVED' &&
            isDutyRecord(lv) &&
            lv.startDate <= today &&
            lv.endDate >= today,
        );
        setActiveDuty(match ?? null);
      })
      .catch(() => setActiveDuty(null))
      .finally(() => setDutyLoading(false));
  }, []);

  // Tentukan mode otomatis: default WFO, atau dinamis jika ada pengajuan dinas yang di-ACC hari ini
  const resolvedWorkType = useMemo<WorkType>(() => {
    if (!activeDuty) return 'wfo';
    const t = activeDuty.type;
    if (t === 'masuk_dinas') return attendanceType === 'in' ? 'wfo' : 'dinas_luar';
    if (t === 'dinas_masuk') return attendanceType === 'in' ? 'dinas_luar' : 'wfo';
    return 'dinas_luar';
  }, [activeDuty, attendanceType]);

  useEffect(() => {
    if (workType !== resolvedWorkType) {
      setWorkType(resolvedWorkType);
    }
  }, [resolvedWorkType, workType]);

  const dutyParsed = useMemo(
    () => (activeDuty ? parseDutyReason(activeDuty.reason) : null),
    [activeDuty],
  );

  const hasDutyPoint =
    workType === 'dinas_luar' &&
    !!dutyParsed &&
    dutyParsed.latitude != null &&
    dutyParsed.longitude != null;

  const effectiveOffice = useMemo<OfficePoint | null>(() => {
    if (hasDutyPoint && dutyParsed?.latitude != null && dutyParsed?.longitude != null) {
      return {
        id: 'duty-point',
        name: dutyParsed.location !== '-' ? dutyParsed.location : 'Titik Dinas Luar',
        latitude: dutyParsed.latitude,
        longitude: dutyParsed.longitude,
        radiusMeters: office?.radiusMeters ?? 100,
      };
    }
    return office;
  }, [hasDutyPoint, dutyParsed, office]);

  const enforceRadius = workType === 'wfo' || hasDutyPoint;
  const { state: geo, checkLocation } = useGeolocation(workType, effectiveOffice, enforceRadius);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camera = useFaceCamera({ videoRef, canvasRef });
  const checkIn = useCheckIn();
  const myShifts = useMyShifts();

  const isGeoResolved = geo.status === 'resolved';
  const locationOk = isGeoResolved && geo.withinRadius;
  const canOpenCamera = locationOk && camera.status === 'idle';
  const canCapture = camera.status === 'ready';
  const canSubmit =
    camera.status === 'captured' &&
    !!camera.capturedBlob &&
    checkIn.status !== 'submitting' &&
    checkIn.status !== 'success';

  // Cek GPS saat jenis kerja berubah, atau setelah titik lokasi kerja & dinas selesai dimuat.
  useEffect(() => {
    if (!officeLoading && !dutyLoading) checkLocation();
  }, [checkLocation, officeLoading, dutyLoading]);

  const handleOpenCamera = async () => {
    await camera.start();
  };

  const handleCapture = () => {
    const now = new Date();
    const timeStr = now.toLocaleString('id-ID');
    const latStr = isGeoResolved ? geo.coords.latitude.toFixed(6) : '-';
    const lngStr = isGeoResolved ? geo.coords.longitude.toFixed(6) : '-';
    const accuracy = isGeoResolved && geo.coords.accuracy != null ? Math.round(geo.coords.accuracy) : '-';

    camera.capture({
      title: `${user?.nip || '-'} - ${user?.name || 'Pegawai'} | ${attendanceType === 'out' ? 'CHECK-OUT' : 'CHECK-IN'} | ${WORK_TYPE_LABELS[workType]}`,
      subtitle: `${timeStr} | GPS: ${latStr}, ${lngStr} (${accuracy}m)`,
      accentColor: workType === 'dinas_luar' ? '#38bdf8' : '#10b981',
    });
  };

  const handleRetake = () => {
    camera.retake();
    checkIn.reset();
  };

  const handleResetAfterSuccess = () => {
    camera.stop();
    camera.retake();
    checkIn.reset();
    setNote('');
    checkLocation();
  };

  const handleSubmit = async () => {
    if (!camera.capturedBlob) return;
    const file = new File([camera.capturedBlob], `absensi-${Date.now()}.jpg`, { type: 'image/jpeg' });
    try {
      await checkIn.submit({
        workType,
        photo: file,
        note: note.trim() || undefined,
        shiftTemplateId: attendanceType === 'in' ? myShifts.todayShift?.templateId : undefined,
      }, attendanceType);
      camera.stop();
    } catch {
    }
  };

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="PRESENSI & SWAFOTO RSKK"
        title="Swafoto Absensi"
        description={
          attendanceType === 'out'
            ? 'Ambil foto selfie dan verifikasi GPS untuk merekam kepulangan Anda hari ini.'
            : 'Ambil foto selfie dan verifikasi GPS untuk merekam kehadiran Anda hari ini.'
        }
      />

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">

      {/* ── 0. Jenis Absensi ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <SectionHeader
            icon={<Clock className="h-4 w-4" />}
            iconColor="teal"
            title="Jenis Absensi"
            description="Pilih Check-In saat datang, Check-Out saat pulang."
          />
        </div>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 gap-3">
            {ATTENDANCE_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={camera.status !== 'idle' || checkIn.status === 'success'}
                onClick={() => setAttendanceType(opt.value)}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
                  attendanceType === opt.value
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-200'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
                )}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── 1. Mode Kehadiran ── */}
      {activeDuty ? (
        /* Mode Dinas Luar — sky accent */
        <Card className="overflow-hidden border-sky-200 shadow-sm">
          <div className="border-b border-sky-100/80 bg-gradient-to-r from-sky-50/70 via-white to-cyan-50/40 px-5 py-4">
            <SectionHeader
              icon={<Briefcase className="h-4 w-4" />}
              iconColor="sky"
              title="Mode Kehadiran Otomatis (Dinas Luar)"
              badge={
                <span className="rounded-full bg-sky-600 px-3 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  {WORK_TYPE_LABELS[workType]}
                </span>
              }
            />
          </div>
          <CardContent className="space-y-3 p-4">
            {/* Info jadwal dinas */}
            <div className="flex items-start gap-2 rounded-xl border border-sky-200/70 bg-sky-50/60 px-4 py-3 text-xs text-sky-900">
              <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
              <div className="space-y-0.5">
                <p>
                  Jadwal dinas disetujui:{' '}
                  <strong>{dutyTypeLabel(activeDuty.type)}</strong>
                </p>
                <p className="text-sky-700">
                  Untuk{' '}
                  <strong>
                    {attendanceType === 'in' ? 'Check-In (Masuk)' : 'Check-Out (Pulang)'}
                  </strong>
                  , sistem menetapkan mode <strong>{WORK_TYPE_LABELS[workType]}</strong>.
                </p>
              </div>
            </div>

            {/* Area absensi dinas */}
            {workType === 'dinas_luar' && dutyParsed && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-200/50 bg-white px-4 py-3 text-xs text-sky-800">
                <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
                <div>
                  <p className="font-semibold">Area Absensi Dinas</p>
                  <p className="text-sky-700">
                    {dutyParsed.location} — radius {effectiveOffice?.radiusMeters ?? 100}m
                    {hasDutyPoint
                      ? ` • ${dutyParsed.latitude?.toFixed(6)}, ${dutyParsed.longitude?.toFixed(6)}`
                      : ''}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Mode WFO biasa — emerald accent */
        <Card className="overflow-hidden border-emerald-200/60 shadow-sm">
          <div className="border-b border-emerald-100/80 bg-gradient-to-r from-emerald-50/60 via-white to-teal-50/30 px-5 py-4">
            <SectionHeader
              icon={<MapPin className="h-4 w-4" />}
              iconColor="emerald"
              title="Jenis Kehadiran"
              badge={
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  WFO (Kantor)
                </span>
              }
            />
          </div>
          <CardContent className="p-4">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-4 py-3 text-xs text-emerald-800 leading-relaxed">
              Anda harus berada dalam radius{' '}
              <strong>{office?.radiusMeters ?? '-'}m</strong> dari{' '}
              <strong>{office?.name ?? 'lokasi kerja'}</strong>. Jika bertugas di luar kantor,
              ajukan Dinas Luar terlebih dahulu.
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── 2. Shift Kerja Hari Ini ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <SectionHeader
            icon={<Clock className="h-4 w-4" />}
            iconColor="teal"
            title="Shift Kerja Hari Ini"
            description={
              myShifts.category?.schedulingMode === 'rostered'
                ? 'Pilih shift yang Anda jalani hari ini sesuai jadwal bergilir Anda.'
                : 'Shift kerja aktif Anda yang ditentukan oleh unit kerja.'
            }
            badge={
              myShifts.category ? (
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 shadow-xs">
                  {myShifts.category.name} ·{' '}
                  {myShifts.category.schedulingMode === 'rostered' ? 'Roster' : 'Jam Tetap'}
                </span>
              ) : undefined
            }
          />
        </div>
        <CardContent className="space-y-3 p-4">
          {myShifts.todayShift && (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Shift Terpilih:{' '}
                <strong>{myShifts.todayShift.template?.name}</strong>{' '}
                ({myShifts.todayShift.template?.startTime?.slice(0, 5)} -{' '}
                {myShifts.todayShift.template?.endTime?.slice(0, 5)})
              </span>
            </div>
          )}

          {myShifts.successMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
              {myShifts.successMessage}
            </div>
          )}
          {myShifts.error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-700">
              {myShifts.error}
            </div>
          )}

          {myShifts.templates.length > 0 && (
            <div className="space-y-2">
              <Label className="pl-0.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Pilihan Shift Tersedia
              </Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {myShifts.templates.map((tmpl) => {
                  const isSelected = myShifts.todayShift?.templateId === tmpl.id;
                  return (
                    <button
                      key={tmpl.id}
                      type="button"
                      disabled={myShifts.selecting}
                      onClick={() => myShifts.chooseShift(tmpl.id)}
                      className={cn(
                        'flex flex-col items-start rounded-xl border p-3 text-left transition-all duration-200',
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50 shadow-sm ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40',
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{tmpl.name}</span>
                        {isSelected && (
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Aktif
                          </span>
                        )}
                      </div>
                      <span className="mt-1 font-mono text-[11px] text-slate-500">
                        {tmpl.startTime?.slice(0, 5)} – {tmpl.endTime?.slice(0, 5)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── 3. Lokasi GPS ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <SectionHeader
            icon={<MapPin className="h-4 w-4" />}
            iconColor="teal"
            title="Lokasi GPS"
          />
        </div>
        <CardContent className="space-y-3 p-4">
          {officeSource === 'none' && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <div>
                <p className="font-semibold text-sm">Lokasi kerja belum ditetapkan</p>
                <p className="mt-0.5 leading-relaxed">
                  Akun Anda belum memiliki lokasi kerja, sehingga absensi (WFO, WFH, maupun Dinas Luar)
                  akan ditolak. Hubungi admin untuk mengaturnya di menu Kelola Pegawai.
                </p>
              </div>
            </div>
          )}
          <LocationBanner
            geo={geo}
            workType={workType}
            radiusM={effectiveOffice?.radiusMeters ?? 0}
            targetLabel={effectiveOffice?.name ?? 'kantor'}
            onRetry={checkLocation}
          />

          {isGeoResolved && (
            <div className="isolate z-0 overflow-hidden rounded-2xl border border-slate-200 shadow-xs">
              <AttendanceMap
                targetLat={
                  (workType === 'wfo' || hasDutyPoint) && effectiveOffice
                    ? effectiveOffice.latitude
                    : geo.coords.latitude
                }
                targetLng={
                  (workType === 'wfo' || hasDutyPoint) && effectiveOffice
                    ? effectiveOffice.longitude
                    : geo.coords.longitude
                }
                radiusM={geo.radiusEnforced && effectiveOffice ? effectiveOffice.radiusMeters : 0}
                targetLabel={
                  workType === 'wfo' || hasDutyPoint
                    ? (effectiveOffice?.name ?? 'Lokasi Kerja')
                    : 'Posisi Anda Saat Ini'
                }
                isDutyMode={workType === 'dinas_luar'}
                userCoords={geo.coords}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── 4. Swafoto & Catatan (Kolom Kanan di Desktop) ── */}
        </div>
        <div className="space-y-5 lg:col-span-5">
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <SectionHeader
            icon={<Camera className="h-4 w-4" />}
            iconColor="emerald"
            title="Swafoto"
            description="Pastikan wajah Anda terlihat jelas, hanya 1 orang dalam frame."
          />
        </div>
        <CardContent className="space-y-4 p-4">
          {/* Viewport kamera */}
          <div className="relative mx-auto aspect-[4/3] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 shadow-md ring-1 ring-slate-700/40">
            <video
              ref={videoRef}
              className={cn('h-full w-full object-cover', camera.status === 'captured' && 'hidden')}
              autoPlay
              muted
              playsInline
            />
            <canvas
              ref={canvasRef}
              className={cn(
                'pointer-events-none absolute inset-0 h-full w-full',
                camera.status === 'captured' && 'hidden',
              )}
            />
            {camera.previewUrl && (
              <img src={camera.previewUrl} alt="Preview swafoto" className="h-full w-full object-cover" />
            )}

            {camera.status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-700/80 ring-2 ring-slate-600">
                  <ShieldAlert className="h-7 w-7 text-slate-300" />
                </div>
                <p className="text-sm font-medium text-slate-300">
                  {locationOk
                    ? 'Klik "Buka Kamera" untuk mulai.'
                    : 'Menunggu validasi lokasi GPS terlebih dahulu...'}
                </p>
              </div>
            )}
            {(camera.status === 'denied' || camera.status === 'unavailable') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-rose-300">
                <ShieldAlert className="h-8 w-8" />
                {camera.errorMessage}
              </div>
            )}
            {(camera.status === 'loading-models' || camera.status === 'starting') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-slate-300">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-500 border-t-emerald-400" />
                Menyiapkan kamera...
              </div>
            )}
            {camera.status === 'no-face' && (
              <div className="absolute inset-x-0 bottom-0 bg-amber-500/90 py-2 text-center text-xs font-bold text-white backdrop-blur-sm">
                Arahkan Wajah untuk Ambil Foto
              </div>
            )}
            {camera.status === 'multiple-faces' && (
              <div className="absolute inset-x-0 bottom-0 bg-rose-600/90 py-2 text-center text-xs font-bold text-white backdrop-blur-sm">
                Hanya Boleh 1 Orang
              </div>
            )}
          </div>

          {camera.errorMessage && camera.status !== 'denied' && camera.status !== 'unavailable' && (
            <p className="text-center text-xs text-rose-600">{camera.errorMessage}</p>
          )}

          {/* Tombol kamera */}
          <div className="flex justify-center gap-3">
            {camera.status === 'idle' && (
              <Button
                disabled={!canOpenCamera}
                onClick={handleOpenCamera}
                className="gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" /> Buka Kamera
              </Button>
            )}
            {camera.status !== 'idle' && camera.status !== 'captured' && (
              <Button
                disabled={!canCapture}
                onClick={handleCapture}
                className="gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" /> Ambil Foto
              </Button>
            )}
            {camera.status === 'captured' && (
              <Button
                variant="outline"
                onClick={handleRetake}
                className="gap-2 rounded-xl border-slate-300 px-6 py-2.5 text-sm font-bold"
              >
                <RotateCcw className="h-4 w-4" /> Ambil Ulang
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── 5. Catatan + Submit ── */}
      <Card className="overflow-hidden border-slate-200/80 shadow-sm">
        <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50/80 via-white to-slate-50/50 px-5 py-4">
          <SectionHeader
            icon={<FileText className="h-4 w-4" />}
            iconColor="slate"
            title="Catatan (Opsional)"
            description="Tambahkan keterangan jika diperlukan, misalnya menunggu approval dinas."
          />
        </div>
        <CardContent className="space-y-4 p-4">
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Contoh: menunggu approval dinas, dsb."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-xs outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
          />

          {checkIn.message && (
            <div
              className={cn(
                'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
                checkIn.status === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700',
              )}
            >
              {checkIn.status === 'error'
                ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                : <Check className="mt-0.5 h-4 w-4 shrink-0" />}
              {checkIn.message}
            </div>
          )}

          {checkIn.status === 'success' ? (
            <Button
              onClick={handleResetAfterSuccess}
              variant="outline"
              className="w-full gap-2 rounded-xl border-2 border-slate-300 py-5 text-sm font-bold"
            >
              <RotateCcw className="h-4 w-4" /> Absen Lagi
            </Button>
          ) : (
            <Button
              disabled={!canSubmit}
              onClick={handleSubmit}
              className={cn(
                'w-full gap-2 rounded-xl py-5 text-sm font-bold shadow-md transition-all duration-200',
                canSubmit
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-emerald-200'
                  : 'bg-slate-100 text-slate-400',
              )}
            >
              <Send className="h-4 w-4" />
              {checkIn.status === 'submitting'
                ? 'Mengirim...'
                : attendanceType === 'out'
                  ? 'Kirim Check-Out'
                  : 'Kirim Check-In'}
            </Button>
          )}
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}

function LocationBanner({
  geo,
  workType,
  radiusM,
  targetLabel,
  onRetry,
}: {
  geo: ReturnType<typeof useGeolocation>['state'];
  workType: WorkType;
  radiusM: number;
  targetLabel: string;
  onRetry: () => void;
}) {
  if (geo.status === 'idle' || geo.status === 'locating') {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-500 shrink-0" />
        Memindai koordinat GPS...
      </div>
    );
  }

  if (geo.status === 'resolved') {
    const ok = geo.withinRadius;
    return (
      <div
        className={cn(
          'flex flex-col items-start gap-2 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3',
          ok
            ? 'border-emerald-200 bg-emerald-50/80 text-emerald-700'
            : 'border-rose-200 bg-rose-50/80 text-rose-700',
        )}
      >
        <div className="flex items-center gap-2">
          <MapPin className={cn('h-4 w-4 shrink-0', ok ? 'text-emerald-500' : 'text-rose-400')} />
          <span className="text-xs leading-relaxed">
            {geo.radiusEnforced
              ? ok
                ? `Di dalam radius: ~${geo.distanceM}m dari ${targetLabel}.`
                : `Di luar radius: ~${geo.distanceM}m dari ${targetLabel} (maks. ${radiusM}m).`
              : `Lokasi terekam (~${geo.distanceM}m dari ${targetLabel}). ${workType === 'dinas_luar' ? 'Mode Dinas Luar' : 'Mode WFH'} tidak dibatasi radius.`}
          </span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            'shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition',
            ok
              ? 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-100'
              : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-100',
          )}
        >
          Cek Ulang
        </button>
      </div>
    );
  }

  const reason = 'reason' in geo ? geo.reason : 'Browser tidak mendukung geolokasi.';
  return (
    <div className="flex flex-col items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
        <span className="text-xs">{reason}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
      >
        Coba Lagi
      </button>
    </div>
  );
}
