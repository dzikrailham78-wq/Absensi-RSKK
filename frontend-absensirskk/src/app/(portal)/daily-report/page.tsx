'use client';
import { todayWIB } from '@/lib/date';

import { useRef, useState } from 'react';
import { Send, Trash2, ImagePlus, Pencil, X, Save, FileText, ClipboardList, Calendar, Clock } from 'lucide-react';
import { useDailyReports } from '@/hooks/use-daily-reports';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhotoGallery } from '@/components/shared/photo-gallery';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';
import type { DailyReport } from '@/types/daily-report';

const STATUS_BADGE: Record<string, string> = {
  VERIFIED: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-300',
  PENDING: 'bg-amber-100 text-amber-700 border-amber-300',
};
const STATUS_TEXT: Record<string, string> = { VERIFIED: 'TERVERIFIKASI', REJECTED: 'DITOLAK', PENDING: 'MENUNGGU' };

const todayIso = () => todayWIB();

export default function DailyReportPage() {
  const { month, setMonth, reports, loading, submitting, message, submit, update, remove } = useDailyReports();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    date: todayIso(),
    title: '',
    startTime: '08:00',
    endTime: '16:00',
    content: '',
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [editingReport, setEditingReport] = useState<DailyReport | null>(null);

  const startEdit = (r: DailyReport) => {
    setEditingReport(r);
    setForm({
      date: r.date,
      title: r.title,
      startTime: r.startTime.slice(0, 5),
      endTime: r.endTime.slice(0, 5),
      content: r.content,
    });
    setPhotos([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingReport(null);
    setForm({ date: todayIso(), title: '', startTime: '08:00', endTime: '16:00', content: '' });
    setPhotos([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingReport) {
        await update(editingReport.id, {
          ...form,
          photos: photos.length > 0 ? photos : undefined,
        });
        cancelEdit();
      } else {
        await submit({ ...form, photos });
        setForm({ date: todayIso(), title: '', startTime: '08:00', endTime: '16:00', content: '' });
        setPhotos([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    } catch {
    }
  };

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="LAPORAN KINERJA HARIAN RSKK"
        title="Laporan Harian Pegawai"
        description="Catat aktivitas harian, jam kerja, dan unggah dokumentasi kegiatan Anda."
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

        {/* ── Form Laporan ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-5">
          <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <ClipboardList className="h-4 w-4" />
                </span>
                <p className="text-[15px] font-bold text-slate-800">
                  {editingReport ? 'Edit Laporan Harian' : 'Tulis Laporan Harian'}
                </p>
              </div>
              {editingReport && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                  Mode Edit
                </span>
              )}
            </div>
            <p className="mt-1 pl-[42px] text-xs text-slate-500">
              {editingReport
                ? 'Perbarui rincian kegiatan harian Anda.'
                : 'Maksimal 3 foto pendukung, konten minimal 10 karakter.'}
            </p>
          </div>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reportDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Calendar className="mr-1 inline h-3 w-3" />Tanggal
                </Label>
                <Input
                  id="reportDate"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reportTitle" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Judul Kegiatan</Label>
                <Input
                  id="reportTitle"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Rapat koordinasi unit"
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reportStart" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Clock className="mr-1 inline h-3 w-3" />Jam Mulai
                  </Label>
                  <Input id="reportStart" type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} required className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reportEnd" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Clock className="mr-1 inline h-3 w-3" />Jam Selesai
                  </Label>
                  <Input id="reportEnd" type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} required className="rounded-xl" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reportContent" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Uraian Kegiatan (min. 10 karakter)</Label>
                <textarea
                  id="reportContent"
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  rows={4}
                  minLength={10}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Foto Pendukung {editingReport ? '(opsional ganti foto)' : '(opsional, maks. 3)'}
                </Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, 3))}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-1.5 rounded-xl border-slate-200 text-xs hover:border-teal-300 hover:bg-teal-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  {photos.length > 0 ? `${photos.length} foto dipilih` : 'Pilih Foto'}
                </Button>
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  type="submit"
                  disabled={submitting}
                  className={cn(
                    'flex-1 gap-2 rounded-xl py-2.5 text-sm font-bold shadow-md transition-all duration-200',
                    !submitting
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-emerald-200'
                      : '',
                  )}
                >
                  {editingReport ? <Save className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                  {submitting
                    ? 'Menyimpan...'
                    : editingReport
                      ? 'Simpan Perubahan'
                      : 'Kirim Laporan'}
                </Button>
                {editingReport && (
                  <Button type="button" variant="outline" onClick={cancelEdit} className="gap-1 rounded-xl border-slate-200">
                    <X className="h-4 w-4" /> Batal
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* ── Riwayat Laporan ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <FileText className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-slate-800">Riwayat Laporan</p>
            </div>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
            />
          </div>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-left text-xs">
                <TableHeader>
                  <TableRow className="border-b bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                    <TableHead className="px-4 py-3 font-semibold">Tanggal & Jam</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Kegiatan</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Foto</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Status</TableHead>
                    <TableHead className="px-4 py-3 text-right font-semibold">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
                          Memuat...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : reports.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-slate-400">
                        Belum ada laporan bulan ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    reports.map((r) => (
                      <TableRow key={r.id} className="transition hover:bg-teal-50/30">
                        <TableCell className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                          <div className="font-semibold text-slate-800">{r.date}</div>
                          <div className="text-[11px] text-slate-400">
                            {r.startTime.slice(0, 5)}–{r.endTime.slice(0, 5)}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs px-4 py-3">
                          <p className="font-bold text-slate-800">{r.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-slate-600">{r.content}</p>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          {r.photos && r.photos.length > 0 ? (
                            <PhotoGallery photos={r.photos} alt={`Foto laporan ${r.title}`} />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <span className={cn('inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase', STATUS_BADGE[r.status])}>
                            {STATUS_TEXT[r.status]}
                          </span>
                          {r.status === 'REJECTED' && r.rejectionReason && (
                            <div className="mt-1.5 rounded-lg bg-rose-50 px-2 py-1 text-[10px] leading-snug text-rose-600">
                              Alasan: {r.rejectionReason}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          {r.status !== 'VERIFIED' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 gap-1 rounded-lg border-teal-200 px-2 text-xs text-teal-600 hover:bg-teal-50"
                                onClick={() => startEdit(r)}
                              >
                                <Pencil className="h-3 w-3" /> Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-1 px-2 text-xs text-rose-500 hover:text-rose-700"
                                onClick={() => remove(r.id)}
                              >
                                <Trash2 className="h-3 w-3" /> Hapus
                              </Button>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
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
