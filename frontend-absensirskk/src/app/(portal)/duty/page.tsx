'use client';
import { todayWIB } from '@/lib/date';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Briefcase, MapPin, Paperclip, Send, X, Clock, Navigation, Calendar } from 'lucide-react';
import { useDutyRequests, type DutyType } from '@/hooks/use-duty-requests';
import { useMyWorkLocation } from '@/hooks/use-my-work-location';
import { dutyTypeLabel, formatLeaveDateRange, parseDutyReason } from '@/lib/leave-labels';
import {
  ATTACHMENT_ACCEPT,
  AttachmentViewerButton,
  validateAttachmentFile,
} from '@/components/shared/attachment-preview';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/status-badge';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

const DutyLocationPicker = dynamic(
  () => import('@/components/duty/duty-location-picker').then((m) => m.DutyLocationPicker),
  { ssr: false, loading: () => <div className="h-52 w-full animate-pulse rounded-xl bg-slate-100" /> },
);

const DUTY_TYPE_OPTIONS: { value: DutyType; hint: string }[] = [
  { value: 'masuk_dinas', hint: 'Masuk pagi di RSKK, lalu siang berangkat dinas luar.' },
  { value: 'dinas_masuk', hint: 'Dinas luar di pagi hari, lalu siang masuk kerja di RSKK.' },
  { value: 'dinas_full', hint: 'Penugasan dinas luar kota/instansi luar seharian penuh.' },
  { value: 'dinas_libur', hint: 'Penugasan dinas luar pada hari libur nasional / akhir pekan.' },
];

const todayIso = () => todayWIB();

export default function DutyPage() {
  const { duties, loading, submitting, message, submit } = useDutyRequests();
  const { office } = useMyWorkLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState('');

  const [form, setForm] = useState({
    dutyType: 'masuk_dinas' as DutyType,
    location: '',
    latitude: null as number | null,
    longitude: null as number | null,
    startDate: todayIso(),
    endDate: todayIso(),
    startTime: '08:00',
    endTime: '16:00',
    agenda: '',
  });

  const dateInvalid = new Date(form.endDate) < new Date(form.startDate);

  const clearAttachment = () => {
    setAttachment(null);
    setAttachmentError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateAttachmentFile(file);
    if (err) {
      clearAttachment();
      setAttachmentError(err);
      return;
    }
    setAttachmentError('');
    setAttachment(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dateInvalid || !form.location.trim() || !form.agenda.trim()) return;
    try {
      await submit({ ...form, attachment: attachment ?? undefined });
      setForm((f) => ({
        ...f,
        location: '',
        latitude: null,
        longitude: null,
        agenda: '',
        startDate: todayIso(),
        endDate: todayIso(),
      }));
      clearAttachment();
    } catch {
    }
  };

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="PENGAJUAN DINAS LUAR RSKK"
        title="Pengajuan Dinas Luar"
        description="Ajukan penugasan luar kantor dan tentukan titik lokasi dinas pada peta untuk absensi."
      />
      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {message && (
          <div
            className={cn(
              'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm lg:col-span-12',
              message.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700',
            )}
          >
            {message.text}
          </div>
        )}

        {/* ── Form Pengajuan Dinas ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-5">
          <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <Briefcase className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-slate-800">Form Pengajuan Dinas Luar</p>
                <p className="text-xs text-slate-500">Penugasan kerja di luar kantor RSKK (kunjungan instansi, rapat luar, dsb).</p>
              </div>
            </div>
          </div>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="dutyType" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Jenis Dinas</Label>
                <select
                  id="dutyType"
                  value={form.dutyType}
                  onChange={(e) => setForm((f) => ({ ...f, dutyType: e.target.value as DutyType }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-xs outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                >
                  {DUTY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{dutyTypeLabel(opt.value)}</option>
                  ))}
                </select>
                <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-500 leading-relaxed">
                  {DUTY_TYPE_OPTIONS.find((o) => o.value === form.dutyType)?.hint}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dutyLocation" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <MapPin className="mr-1 inline h-3 w-3" />Lokasi / Instansi Tujuan
                </Label>
                <Input
                  id="dutyLocation"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Contoh: Dinas Kesehatan Provinsi Jabar"
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Navigation className="mr-1 inline h-3 w-3" />Titik Lokasi Dinas di Peta
                </Label>
                <div className="isolate z-0 overflow-hidden rounded-xl border border-slate-200 shadow-xs">
                  <DutyLocationPicker
                    latitude={form.latitude}
                    longitude={form.longitude}
                    radiusMeters={office?.radiusMeters ?? 100}
                    defaultCenter={
                      office ? { latitude: office.latitude, longitude: office.longitude } : undefined
                    }
                    onChange={({ latitude, longitude, label }) =>
                      setForm((f) => ({
                        ...f,
                        latitude,
                        longitude,
                        location: label ? label : f.location,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dutyStartDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Calendar className="mr-1 inline h-3 w-3" />Tanggal Mulai
                  </Label>
                  <Input id="dutyStartDate" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dutyEndDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Calendar className="mr-1 inline h-3 w-3" />Tanggal Selesai
                  </Label>
                  <Input id="dutyEndDate" type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} required className="rounded-xl" />
                </div>
              </div>
              {dateInvalid && <p className="text-xs text-rose-600">Tanggal selesai tidak boleh sebelum tanggal mulai.</p>}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dutyStartTime" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Clock className="mr-1 inline h-3 w-3" />Jam Mulai
                  </Label>
                  <Input id="dutyStartTime" type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} required className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dutyEndTime" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Clock className="mr-1 inline h-3 w-3" />Jam Selesai
                  </Label>
                  <Input id="dutyEndTime" type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} required className="rounded-xl" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dutyAgenda" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Agenda Kegiatan / No. SPT</Label>
                <textarea
                  id="dutyAgenda"
                  value={form.agenda}
                  onChange={(e) => setForm((f) => ({ ...f, agenda: e.target.value }))}
                  rows={3}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                />
              </div>

              {/* Lampiran Surat Tugas / SPT */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lampiran Surat Tugas / SPT (opsional)</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ATTACHMENT_ACCEPT}
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5 rounded-xl border-slate-200 text-xs hover:border-teal-300 hover:bg-teal-50"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    {attachment ? 'Ganti Lampiran' : 'Upload Surat Tugas'}
                  </Button>
                  {attachment && (
                    <div className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
                      <span className="max-w-44 truncate">{attachment.name}</span>
                      <button
                        type="button"
                        onClick={clearAttachment}
                        aria-label="Hapus lampiran"
                        className="text-slate-400 hover:text-rose-600 transition"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
                {attachmentError ? (
                  <p className="text-xs text-rose-600">{attachmentError}</p>
                ) : (
                  <p className="text-xs text-slate-400">Format PDF, JPEG, JPG, atau PNG, maksimal 5 MB.</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={submitting || dateInvalid}
                className={cn(
                  'w-full gap-2 rounded-xl py-5 text-sm font-bold shadow-md transition-all duration-200',
                  !submitting && !dateInvalid
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-emerald-200'
                    : '',
                )}
              >
                <Send className="h-4 w-4" /> {submitting ? 'Mengirim...' : 'Kirim Pengajuan Dinas Luar'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* ── Riwayat Pengajuan Dinas ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-7">
          <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <Briefcase className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-slate-800">Riwayat Pengajuan Dinas</p>
            </div>
          </div>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-left text-xs">
                <TableHeader>
                  <TableRow className="border-b bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                    <TableHead className="px-4 py-3 font-semibold">Jenis & Tanggal</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Lokasi & Agenda</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Surat Tugas</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
                          Memuat...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : duties.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-slate-400">
                        Belum ada pengajuan dinas.
                      </TableCell>
                    </TableRow>
                  ) : (
                    duties.map((d) => {
                      const parsed = parseDutyReason(d.reason);
                      return (
                        <TableRow key={d.id} className="transition hover:bg-teal-50/30">
                          <TableCell className="px-4 py-3 whitespace-nowrap">
                            <p className="font-bold text-slate-800">{dutyTypeLabel(d.type)}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                              {formatLeaveDateRange(d)}
                            </p>
                            <p className="font-mono text-[10px] text-slate-400">{parsed.time}</p>
                          </TableCell>
                          <TableCell className="max-w-xs px-4 py-3">
                            <p className="font-semibold text-slate-700">{parsed.location}</p>
                            <p className="mt-0.5 line-clamp-2 text-slate-500">{parsed.agenda}</p>
                            {parsed.latitude != null && parsed.longitude != null && (
                              <span className="mt-1 inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700">
                                <Navigation className="h-2.5 w-2.5" /> {parsed.latitude.toFixed(5)}, {parsed.longitude.toFixed(5)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            {d.attachmentUrl ? (
                              <AttachmentViewerButton
                                url={d.attachmentUrl}
                                title={`Surat Tugas — ${dutyTypeLabel(d.type)} (${parsed.location})`}
                              />
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </TableCell>
                          <TableCell className="px-4 py-3">
                            <StatusBadge status={d.status} />
                            {d.status === 'REJECTED' && d.rejectionReason && (
                              <div className="mt-1.5 rounded-lg bg-rose-50 px-2 py-1 text-[10px] leading-snug text-rose-600">
                                Alasan: {d.rejectionReason}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
