'use client';

import { useMemo, useState } from 'react';
import {
  Car,
  Check,
  FileSpreadsheet,
  FileText,
  MapPin,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAdminDuty } from '@/hooks/use-admin-duty';
import {
  calculateLeaveDuration,
  dutyTypeLabel,
  formatLeaveDateRange,
  parseDutyReason,
} from '@/lib/leave-labels';
import { resolvePhotoUrl } from '@/lib/photo-url';
import { AttachmentViewerButton } from '@/components/shared/attachment-preview';
import { exportDutyCsv, exportDutyPdf } from '@/lib/admin-export';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/status-badge';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { cn } from '@/lib/utils';

const DUTY_TYPE_OPTIONS = [
  { value: 'masuk_dinas', label: 'Masuk - Dinas' },
  { value: 'dinas_masuk', label: 'Dinas - Masuk' },
  { value: 'dinas_full', label: 'Dinas Full' },
  { value: 'dinas_libur', label: 'Dinas Hari Libur' },
];

export default function AdminDutyPage() {
  const {
    duties,
    stats,
    loading,
    actingId,
    message,
    filters,
    setFilters,
    resetFilters,
    decide,
    reload,
  } = useAdminDuty();

  const [selectedDutyId, setSelectedDutyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const parts: string[] = [];
      if (filters.status) parts.push(`Status: ${filters.status}`);
      if (filters.type) parts.push(`Kategori: ${dutyTypeLabel(filters.type)}`);
      if (filters.employee.trim()) parts.push(`Cari: "${filters.employee.trim()}"`);
      await exportDutyPdf(duties, {
        filterText: parts.length ? parts.join(' | ') : 'Semua data',
        summaryText: `Menunggu: ${stats.pending} | Disetujui: ${stats.approved} | Ditolak: ${stats.rejected} | Total: ${stats.total}`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const selectedDuty = useMemo(
    () => (selectedDutyId ? (duties.find((d) => d.id === selectedDutyId) ?? null) : null),
    [duties, selectedDutyId],
  );

  const handleReject = async (id: string) => {
    await decide(id, 'REJECTED', rejectionReason.trim() || undefined);
    setRejectingId(null);
    setRejectionReason('');
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="PENUGASAN DINAS LUAR RSKK"
        title="Permohonan Dinas Luar Pegawai"
        description="Verifikasi penugasan dinas luar, kesesuaian lokasi dinas, dan surat perintah tugas (SPT)."
        actions={
          <>
            <Button
              type="button"
              size="sm"
              disabled={loading || duties.length === 0 || exportingPdf}
              onClick={() => exportDutyCsv(duties)}
              className="h-8 gap-1.5 bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading || duties.length === 0 || exportingPdf}
              onClick={handleExportPdf}
              className="h-8 gap-1.5 bg-rose-600 text-xs font-bold text-white shadow-md shadow-rose-950/20 hover:bg-rose-500"
            >
              <FileText className="h-3.5 w-3.5" />
              {exportingPdf ? 'Mengunduh...' : 'Export PDF'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={reload}
              disabled={loading}
              className="h-8 gap-1.5 border-teal-400/40 bg-white/10 text-xs font-bold text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Segarkan
            </Button>
          </>
        }
      />

      {message && (
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-sm',
            message.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700',
          )}
        >
          {message.text}
        </div>
      )}

      {/* Counter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">
              Menunggu Verifikasi
            </p>
            <p className="mt-1 text-2xl font-black text-amber-700">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
              Disetujui
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{stats.approved}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">Ditolak</p>
            <p className="mt-1 text-2xl font-black text-rose-700">{stats.rejected}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              Total Pengajuan Dinas
            </p>
            <p className="mt-1 text-2xl font-black text-slate-800">{stats.total}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Table */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="space-y-3 border-b border-slate-100 bg-white pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Filter Permohonan Dinas Luar
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Saring daftar berdasarkan status persetujuan, kategori dinas, atau nama pegawai
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Status
              </label>
              <Select
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                className="h-9 w-auto min-w-[155px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Status</option>
                <option value="PENDING">Menunggu</option>
                <option value="APPROVED">Disetujui</option>
                <option value="REJECTED">Ditolak</option>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Kategori Dinas
              </label>
              <Select
                value={filters.type}
                onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
                className="h-9 w-auto min-w-[175px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Kategori Dinas</option>
                {DUTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-[200px] flex-1 sm:max-w-xs">
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Cari Pegawai / Lokasi
              </label>
              <Input
                type="search"
                value={filters.employee}
                onChange={(e) => setFilters((f) => ({ ...f, employee: e.target.value }))}
                placeholder="Nama, NIP, atau lokasi..."
                className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              />
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={resetFilters}
              className="h-9 gap-1.5 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!loading && duties.length > 0 && (
            <div className="border-b border-slate-100 bg-slate-50/40 px-4 py-2 text-xs text-slate-500">
              Menampilkan <strong className="text-slate-700">{duties.length}</strong> permohonan dinas luar
            </div>
          )}

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Memuat data dinas luar...</p>
          ) : duties.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Tidak ada data pengajuan dinas luar.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center">No</TableHead>
                    <TableHead className="min-w-[170px]">Pegawai</TableHead>
                    <TableHead className="whitespace-nowrap">Kategori</TableHead>
                    <TableHead className="min-w-[200px]">Lokasi &amp; Agenda</TableHead>
                    <TableHead className="min-w-[160px]">Tanggal &amp; Jam</TableHead>
                    <TableHead className="whitespace-nowrap text-center">SPT</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Status</TableHead>
                    <TableHead className="whitespace-nowrap text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {duties.map((d, idx) => {
                    const { location, agenda, time } = parseDutyReason(d.reason);
                    const sptUrl = d.attachmentUrl ? resolvePhotoUrl(d.attachmentUrl) : null;

                    return (
                      <TableRow
                        key={d.id}
                        className={cn(d.status === 'PENDING' && 'bg-amber-50/20 hover:bg-amber-50/40')}
                      >
                        <TableCell className="text-center font-mono text-slate-500">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-slate-900">{d.employeeName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{d.nip}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <Car className="h-3 w-3" />
                            {dutyTypeLabel(d.type)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 font-medium text-slate-800">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="line-clamp-1">{location}</span>
                          </div>
                          {agenda && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                              {agenda}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="font-medium text-slate-700">
                            {formatLeaveDateRange(d)}{' '}
                            <span className="text-[11px] text-slate-500">
                              ({calculateLeaveDuration(d)})
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">Jam: {time}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center">
                          {sptUrl ? (
                            <a
                              href={sptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100"
                            >
                              <FileText className="h-3 w-3" /> Lihat SPT
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center">
                          <StatusBadge status={d.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {d.status === 'PENDING' && (
                              <Button
                                type="button"
                                size="sm"
                                title="Setujui langsung"
                                disabled={actingId === d.id}
                                onClick={() => decide(d.id, 'APPROVED')}
                                className="h-7 gap-1 bg-emerald-600 px-2 text-xs hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" /> Setujui
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectingId(null);
                                setRejectionReason('');
                                setSelectedDutyId(d.id);
                              }}
                              className="h-7 gap-1 px-2.5 text-xs"
                            >
                              <SlidersHorizontal className="h-3 w-3" /> Detail
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Detail & Keputusan Dinas Luar */}
      {selectedDuty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Detail Permohonan Dinas Luar
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedDuty.employeeName} ({selectedDuty.nip})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDutyId(null);
                  setRejectingId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const { location, agenda, time } = parseDutyReason(selectedDuty.reason);
              const sptUrl = selectedDuty.attachmentUrl
                ? resolvePhotoUrl(selectedDuty.attachmentUrl)
                : null;

              return (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span className="font-bold text-emerald-700">
                      {dutyTypeLabel(selectedDuty.type)}
                    </span>
                    <StatusBadge status={selectedDuty.status} />
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-slate-500">Lokasi Tujuan:</span>
                      <span className="text-right font-semibold text-slate-800">{location}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-slate-500">Tanggal &amp; Durasi:</span>
                      <span className="text-right font-medium text-slate-800">
                        {formatLeaveDateRange(selectedDuty)} ({calculateLeaveDuration(selectedDuty)})
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-slate-500">Jam Tugas:</span>
                      <span className="font-mono font-medium text-slate-800">{time}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="mb-1 font-semibold text-slate-700">Agenda / Keperluan:</p>
                    <p className="whitespace-pre-line text-slate-600">{agenda || '-'}</p>
                  </div>

                  {selectedDuty.attachmentUrl && (
                    <AttachmentViewerButton
                      url={selectedDuty.attachmentUrl}
                      title={`Dokumen SPT — ${selectedDuty.employeeName}`}
                      label={/\.pdf(\?|$)/i.test(selectedDuty.attachmentUrl) ? 'Buka Dokumen SPT (PDF)' : 'Buka Dokumen SPT (Foto)'}
                      className="px-3 py-2 font-bold"
                    />
                  )}

                  {selectedDuty.status === 'REJECTED' && selectedDuty.rejectionReason && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
                      <span className="font-semibold">Alasan ditolak:</span>{' '}
                      {selectedDuty.rejectionReason}
                    </div>
                  )}

                  {selectedDuty.status === 'PENDING' && (
                    <div className="border-t pt-3">
                      {rejectingId === selectedDuty.id ? (
                        <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                          <Input
                            autoFocus
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Alasan penolakan (opsional)"
                            className="bg-white text-xs"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={actingId === selectedDuty.id}
                              onClick={() => handleReject(selectedDuty.id)}
                              className="text-xs"
                            >
                              Konfirmasi Tolak
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setRejectingId(null)}
                              className="text-xs"
                            >
                              Batal
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={actingId === selectedDuty.id}
                            onClick={() => decide(selectedDuty.id, 'APPROVED')}
                            className="gap-1.5 bg-emerald-600 text-xs hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" /> Setujui Permohonan
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actingId === selectedDuty.id}
                            onClick={() => setRejectingId(selectedDuty.id)}
                            className="gap-1.5 border-rose-300 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <X className="h-3.5 w-3.5" /> Tolak
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedDutyId(null);
                  setRejectingId(null);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
