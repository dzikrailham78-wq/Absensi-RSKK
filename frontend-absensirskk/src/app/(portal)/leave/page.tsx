'use client';
import { todayWIB } from '@/lib/date';

import { useRef, useState } from 'react';
import { RefreshCw, Send, Paperclip, ImagePlus, X, FileText, ClipboardList, Calendar } from 'lucide-react';
import { useLeaveRequests } from '@/hooks/use-leave-requests';
import { calculateLeaveDuration, formatLeaveDateRange, leaveTypeLabel } from '@/lib/leave-labels';
import {
  ATTACHMENT_ACCEPT,
  AttachmentViewerButton,
  validateAttachmentFile,
} from '@/components/shared/attachment-preview';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { PortalPageHeader } from '@/components/layout/portal-page-header';

const LEAVE_TYPE_OPTIONS = [
  { value: 'sakit', label: 'Sakit (Surat Dokter)' },
  { value: 'izin', label: 'Izin Kepentingan Pribadi' },
  { value: 'cuti', label: 'Cuti Tahunan / Alasan Penting' },
];

const todayIso = () => todayWIB();

const STATUS_BADGE: Record<string, string> = {
  APPROVED: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-300',
  PENDING: 'bg-amber-100 text-amber-700 border-amber-300',
};

const STATUS_TEXT: Record<string, string> = {
  APPROVED: 'DISETUJUI',
  REJECTED: 'DITOLAK',
  PENDING: 'MENUNGGU',
};

export default function LeavePage() {
  const { leaves, loading, submitting, message, submit, reload } = useLeaveRequests();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    type: 'sakit',
    startDate: todayIso(),
    endDate: todayIso(),
    reason: '',
  });
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateAttachmentFile(file);
    if (err) {
      setAttachmentFile(null);
      setAttachmentError(err);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setAttachmentError('');
    setAttachmentFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (new Date(form.endDate) < new Date(form.startDate)) return;
    try {
      await submit({
        ...form,
        attachment: attachmentFile || undefined,
      });
      setForm({ type: 'sakit', startDate: todayIso(), endDate: todayIso(), reason: '' });
      setAttachmentFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
    }
  };

  const dateInvalid = new Date(form.endDate) < new Date(form.startDate);

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="PENGAJUAN IZIN & CUTI RSKK"
        title="Pengajuan Izin / Cuti"
        description="Ajukan dispensasi izin keperluan pribadi, sakit (surat dokter), atau cuti tahunan."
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

        {/* ── Form Pengajuan ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-5">
          <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                <ClipboardList className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-slate-800">Form Pengajuan Izin / Cuti</p>
                <p className="text-xs text-slate-500">Dispensasi surat izin keperluan pribadi, sakit dokter, atau cuti.</p>
              </div>
            </div>
          </div>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="leaveType" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Jenis Pengajuan</Label>
                <Select
                  id="leaveType"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-xs outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                >
                  {LEAVE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="leaveReason" className="text-xs font-semibold uppercase tracking-wider text-slate-500">Alasan / Keterangan</Label>
                <textarea
                  id="leaveReason"
                  required
                  rows={3}
                  placeholder="Tuliskan keterangan detail pengajuan izin..."
                  value={form.reason}
                  onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="leaveStartDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Calendar className="mr-1 inline h-3 w-3" />Tanggal Mulai
                  </Label>
                  <Input
                    id="leaveStartDate"
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="leaveEndDate" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <Calendar className="mr-1 inline h-3 w-3" />Tanggal Selesai
                  </Label>
                  <Input
                    id="leaveEndDate"
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    aria-invalid={dateInvalid}
                    className="rounded-xl"
                  />
                </div>
              </div>
              {dateInvalid && (
                <p className="text-xs text-rose-600">Tanggal selesai tidak boleh sebelum tanggal mulai.</p>
              )}

              {/* Lampiran Surat / Bukti */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lampiran Surat Dokter / Bukti (opsional)</Label>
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
                    {attachmentFile ? 'Ganti Lampiran' : 'Upload Surat Bukti'}
                  </Button>
                  {attachmentFile && (
                    <div className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
                      <span className="max-w-44 truncate">{attachmentFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentFile(null);
                          setAttachmentError('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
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
                className={cn(
                  'w-full gap-2 rounded-xl py-5 text-sm font-bold shadow-md transition-all duration-200',
                  !submitting && !dateInvalid
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-emerald-200'
                    : '',
                )}
                disabled={submitting || dateInvalid}
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Mengirim...' : 'Kirim Pengajuan ke Admin RSKK'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* ── Riwayat Pengajuan ── */}
        <Card className="overflow-hidden border-teal-200/60 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-slate-800">Status & Riwayat Pengajuan</p>
                <p className="text-xs text-slate-500">Pantau status verifikasi dan tanggapan dari Admin.</p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading} className="gap-1.5 rounded-xl border-slate-200 text-xs hover:border-teal-300 hover:bg-teal-50">
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-left text-xs">
                <TableHeader>
                  <TableRow className="border-b bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                    <TableHead className="px-4 py-3 font-semibold">Jenis</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Rentang Tanggal</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Keterangan</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Lampiran</TableHead>
                    <TableHead className="px-4 py-3 font-semibold">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
                          Memuat riwayat...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : leaves.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-slate-400">
                        Belum ada pengajuan izin/cuti yang dibuat.
                      </TableCell>
                    </TableRow>
                  ) : (
                    leaves.map((x) => (
                      <TableRow key={x.id} className="transition hover:bg-teal-50/30">
                        <TableCell className="px-4 py-3 font-semibold text-slate-800">{leaveTypeLabel(x.type)}</TableCell>
                        <TableCell className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                          {formatLeaveDateRange(x)}
                          <div className="font-sans text-[10px] text-slate-400">{calculateLeaveDuration(x)}</div>
                        </TableCell>
                        <TableCell className="max-w-xs px-4 py-3">
                          <div className="line-clamp-2 text-slate-600">{x.reason || '-'}</div>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          {x.attachmentUrl ? (
                            <AttachmentViewerButton
                              url={x.attachmentUrl}
                              title={`Lampiran ${leaveTypeLabel(x.type)} (${formatLeaveDateRange(x)})`}
                            />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <span
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase',
                              STATUS_BADGE[x.status],
                            )}
                          >
                            {STATUS_TEXT[x.status]}
                          </span>
                          {x.status === 'REJECTED' && x.rejectionReason && (
                            <div className="mt-1.5 rounded-lg bg-rose-50 px-2 py-1 text-[10px] leading-snug text-rose-600">
                              Alasan: {x.rejectionReason}
                            </div>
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
