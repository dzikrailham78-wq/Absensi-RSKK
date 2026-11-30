'use client';

import { useMemo, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  MapPin,
  Navigation,
  Eye,
  X,
  User,
  FileSpreadsheet,
  FileText,
  Search,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useAdminAttendances } from '@/hooks/use-admin-attendances';
import {
  STATUS_LABEL,
  WORK_TYPE_LABEL,
  formatDuration,
  formatTimeWIB,
  isFlaggedRecord,
  type AttendanceDayRow,
} from '@/lib/attendance-recap';
import {
  describeCheckOut,
  exportRecapExcel,
  exportRecapPdf,
  type CheckOutState,
} from '@/lib/attendance-export';
import { resolvePhotoUrl } from '@/lib/photo-url';
import { describeIntegrityFlags, type FindingSeverity } from '@/lib/integrity-flags';
import { formatShortDate } from '@/lib/date';
import { DateRangeFilter } from '@/components/admin/date-range-filter';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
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
import { cn } from '@/lib/utils';
import type { AttendanceStatus, WorkType } from '@/types/attendance';
import type { AdminAttendanceRecord } from '@/types/admin-attendance';

const STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'ontime', label: STATUS_LABEL.ontime },
  { value: 'late', label: STATUS_LABEL.late },
  { value: 'early_leave', label: STATUS_LABEL.early_leave },
  { value: 'outside_with_note', label: STATUS_LABEL.outside_with_note },
  { value: 'incomplete', label: STATUS_LABEL.incomplete },
];

const WORK_TYPE_OPTIONS: { value: WorkType; label: string }[] = [
  { value: 'wfo', label: WORK_TYPE_LABEL.wfo },
  { value: 'wfh', label: WORK_TYPE_LABEL.wfh },
  { value: 'dinas_luar', label: WORK_TYPE_LABEL.dinas_luar },
];

const FINDING_DOT: Record<FindingSeverity, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-500',
  info: 'bg-slate-400',
};

const STATUS_BADGE: Record<AttendanceStatus, string> = {
  ontime: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  late: 'bg-amber-100 text-amber-700 border-amber-300',
  early_leave: 'bg-orange-100 text-orange-700 border-orange-300',
  outside_with_note: 'bg-sky-100 text-sky-700 border-sky-300',
  incomplete: 'bg-rose-100 text-rose-700 border-rose-300',
};

function checkOutBadgeClass(out: CheckOutState): string {
  if (out.kind === 'done') return STATUS_BADGE[out.status];
  if (out.kind === 'missed') return 'bg-rose-100 text-rose-700 border-rose-300';
  if (out.kind === 'pending') return 'bg-slate-100 text-slate-600 border-slate-300';
  return 'bg-white text-slate-400 border-slate-200';
}

function RowReviewBadge({ row }: { row: AttendanceDayRow }) {
  if (row.records.some((r) => r.reviewStatus === 'suspicious')) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
        <ShieldX className="h-3 w-3" /> Mencurigakan
      </span>
    );
  }
  if (row.flagged) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
        <ShieldAlert className="h-3 w-3" /> Ditandai
      </span>
    );
  }
  if (row.records.some((r) => r.reviewStatus === 'valid')) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
        <ShieldCheck className="h-3 w-3" /> Valid
      </span>
    );
  }
  return <span className="text-xs text-slate-400">-</span>;
}

export default function AdminRekapPage() {
  const {
    from,
    to,
    setRange,
    categoryId,
    setCategoryId,
    categories,
    search,
    setSearch,
    status,
    setStatus,
    workType,
    setWorkType,
    flaggedOnly,
    setFlaggedOnly,
    hasActiveFilters,
    resetFilters,
    allRows,
    rows,
    summary,
    loading,
    actingId,
    message,
    correct,
    markReview,
  } = useAdminAttendances();

  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [previewPhotoRecord, setPreviewPhotoRecord] = useState<AdminAttendanceRecord | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('ontime');
  const [editNote, setEditNote] = useState('');
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);

  const selectedRow = useMemo(
    () => (selectedRowKey ? (rows.find((r) => r.key === selectedRowKey) ?? null) : null),
    [rows, selectedRowKey],
  );

  const startEdit = (r: AdminAttendanceRecord) => {
    setEditingId(r.id);
    setEditStatus(r.status);
    setEditNote(r.note ?? '');
  };

  const saveEdit = async (id: string) => {
    await correct(id, editStatus, editNote.trim() || undefined);
    setEditingId(null);
  };

  const buildExportMeta = () => {
    const categoryName = categories.find((c) => c.id === categoryId)?.name;
    return {
      from,
      to,
      categoryName,
      filters: { search, status, workType, flaggedOnly },
    };
  };

  const handleExportExcel = async () => {
    setExporting('excel');
    try {
      await exportRecapExcel(rows, summary, buildExportMeta());
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      await exportRecapPdf(rows, summary, buildExportMeta());
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="VERIFIKASI & REKAP PRESENSI RSKK"
        title="Rekap & Validasi Absensi"
        description="Rekap masuk dan pulang per pegawai per hari beserta verifikasi swafoto & GPS."
        actions={
          <>
            <Button
              type="button"
              size="sm"
              disabled={loading || rows.length === 0 || exporting !== null}
              onClick={handleExportExcel}
              className="h-8 gap-1.5 bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {exporting === 'excel' ? 'Mengunduh...' : 'Export Excel'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading || rows.length === 0 || exporting !== null}
              onClick={handleExportPdf}
              className="h-8 gap-1.5 bg-rose-600 text-xs font-bold text-white shadow-md shadow-rose-950/20 hover:bg-rose-500"
            >
              <FileText className="h-3.5 w-3.5" />
              {exporting === 'pdf' ? 'Mengunduh...' : 'Export PDF'}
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

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
              Total Hadir
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{summary.hadir}</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">
              Terlambat
            </p>
            <p className="mt-1 text-2xl font-black text-amber-700">{summary.terlambat}</p>
          </CardContent>
        </Card>
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-orange-700 uppercase">
              Pulang Awal
            </p>
            <p className="mt-1 text-2xl font-black text-orange-700">{summary.pulangAwal}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">
              Tidak Lengkap
            </p>
            <p className="mt-1 text-2xl font-black text-rose-700">{summary.tidakLengkap}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              Ditandai
            </p>
            <p className="mt-1 text-2xl font-black text-slate-800">{summary.ditandai}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="space-y-3 border-b border-slate-100 bg-white pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Filter Periode &amp; Data Absensi
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih rentang tanggal, kategori shift, status, atau cari pegawai tertentu
            </p>
          </div>

          {/* Filter Server & Klien */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
            <DateRangeFilter
              from={from}
              to={to}
              onRangeChange={setRange}
              categoryId={categoryId}
              onCategoryChange={setCategoryId}
              categories={categories}
            />

            <div className="flex flex-wrap items-end gap-3 border-t border-slate-200/70 pt-3">
              <div className="min-w-[210px] flex-1 sm:max-w-xs">
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                  Cari Pegawai
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nama atau NIP..."
                    className="h-9 rounded-xl border-slate-300 bg-white pl-8 text-xs font-semibold text-slate-800 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                  Status
                </label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AttendanceStatus | '')}
                  className="h-9 w-auto min-w-[155px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
                >
                  <option value="">Semua Status</option>
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                  Mode Kerja
                </label>
                <Select
                  value={workType}
                  onChange={(e) => setWorkType(e.target.value as WorkType | '')}
                  className="h-9 w-auto min-w-[135px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
                >
                  <option value="">Semua Mode</option>
                  {WORK_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={flaggedOnly}
                  onChange={(e) => setFlaggedOnly(e.target.checked)}
                  className="accent-rose-600"
                />
                Hanya yang ditandai
              </label>

              {hasActiveFilters && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={resetFilters}
                  className="h-9 gap-1.5 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!loading && allRows.length > 0 && (
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/40 px-4 py-2 text-xs text-slate-500">
              <span>
                Menampilkan <strong className="text-slate-700">{rows.length}</strong> dari{' '}
                {allRows.length} baris rekap
              </span>
            </div>
          )}

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">Memuat rekap absensi...</p>
          ) : rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              {allRows.length === 0
                ? `Tidak ada data presensi pada ${from === to ? `tanggal ${from}` : `rentang ${from} s/d ${to}`}.`
                : 'Tidak ada data yang cocok dengan filter.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-11 text-center">No</TableHead>
                    <TableHead className="whitespace-nowrap">Tanggal</TableHead>
                    <TableHead className="min-w-[190px]">Pegawai</TableHead>
                    <TableHead className="whitespace-nowrap">Mode</TableHead>
                    <TableHead className="min-w-[180px]">Masuk</TableHead>
                    <TableHead className="min-w-[180px]">Pulang</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Durasi</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Penanda</TableHead>
                    <TableHead className="whitespace-nowrap text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => {
                    const out = describeCheckOut(row);
                    const inPhoto = row.checkIn ? resolvePhotoUrl(row.checkIn.photoUrl) : null;
                    const outPhoto = row.checkOut ? resolvePhotoUrl(row.checkOut.photoUrl) : null;

                    return (
                      <TableRow
                        key={row.key}
                        className={cn(
                          row.flagged && 'bg-rose-50/30 hover:bg-rose-50/60',
                        )}
                      >
                        <TableCell className="text-center font-mono text-slate-500">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-medium text-slate-700">
                          {formatShortDate(row.date)}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-slate-900">{row.employee.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="font-mono">{row.employee.nip}</span>
                            {row.shiftName && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {row.shiftName}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {row.workTypes.length > 0 ? (
                            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {row.workTypes.map((w) => WORK_TYPE_LABEL[w]).join(' / ')}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.checkIn ? (
                            <div className="flex items-center gap-1.5">
                              <span className="w-11 shrink-0 font-mono font-semibold text-slate-800">
                                {formatTimeWIB(row.checkIn.serverTime)}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                                  STATUS_BADGE[row.checkIn.status],
                                )}
                              >
                                {STATUS_LABEL[row.checkIn.status] ?? row.checkIn.status}
                              </span>
                              {inPhoto && (
                                <button
                                  type="button"
                                  title="Lihat foto masuk"
                                  onClick={() => setPreviewPhotoRecord(row.checkIn!)}
                                  className="rounded p-1 text-teal-600 transition hover:bg-teal-50"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {out.kind === 'done' ? (
                            <div className="flex items-center gap-1.5">
                              <span className="w-11 shrink-0 font-mono font-semibold text-slate-800">
                                {out.time}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                                  checkOutBadgeClass(out),
                                )}
                              >
                                {out.label}
                              </span>
                              {outPhoto && row.checkOut && (
                                <button
                                  type="button"
                                  title="Lihat foto pulang"
                                  onClick={() => setPreviewPhotoRecord(row.checkOut!)}
                                  className="rounded p-1 text-teal-600 transition hover:bg-teal-50"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span
                              className={cn(
                                'inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                                checkOutBadgeClass(out),
                              )}
                            >
                              {out.label}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center font-mono text-slate-700">
                          {formatDuration(row.durationMin)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center">
                          <RowReviewBadge row={row} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(null);
                              setSelectedRowKey(row.key);
                            }}
                            className="h-7 gap-1 text-xs"
                          >
                            <SlidersHorizontal className="h-3 w-3" /> Detail
                          </Button>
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

      {/* Modal Detail & Validasi Baris (Masuk + Pulang) */}
      {selectedRow && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedRow.employee.name}
                  </h3>
                  <span className="font-mono text-xs text-slate-500">
                    ({selectedRow.employee.nip})
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatShortDate(selectedRow.date)}
                  {selectedRow.shiftName ? ` • ${selectedRow.shiftName}` : ''}
                  {selectedRow.durationMin != null
                    ? ` • Durasi: ${formatDuration(selectedRow.durationMin)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRowKey(null);
                  setEditingId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {selectedRow.records.map((r) => {
                const photoSrc = resolvePhotoUrl(r.photoUrl);
                const findings = describeIntegrityFlags(r.integrityFlags);
                const flagged = isFlaggedRecord(r);

                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        {photoSrc ? (
                          <div
                            onClick={() => setPreviewPhotoRecord(r)}
                            className="group relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                          >
                            <img
                              src={photoSrc}
                              alt={`Selfie ${r.employee.name}`}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-white opacity-0 transition group-hover:opacity-100">
                              <Eye className="h-4 w-4" />
                            </div>
                          </div>
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border bg-slate-100 text-slate-400">
                            <User className="h-5 w-5" />
                          </div>
                        )}

                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-800">
                            {r.type === 'in' ? 'Check-In (Masuk)' : 'Check-Out (Pulang)'} •{' '}
                            <span className="font-mono">{formatTimeWIB(r.serverTime)} WIB</span> •{' '}
                            <span className="uppercase">{WORK_TYPE_LABEL[r.workType]}</span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                              <Navigation className="h-3 w-3" />
                              ~{Math.round(r.distanceM ?? 0)} m
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-slate-600">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {Number(r.latitude).toFixed(6)}, {Number(r.longitude).toFixed(6)} (±
                              {Math.round(r.accuracyM ?? 0)}m)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {r.reviewStatus === 'valid' ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" /> VALID
                          </span>
                        ) : r.reviewStatus === 'suspicious' ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            <ShieldX className="h-3 w-3" /> MENCURIGAKAN
                          </span>
                        ) : flagged ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            <ShieldAlert className="h-3 w-3" /> FLAGGED
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                            STATUS_BADGE[r.status],
                          )}
                        >
                          {STATUS_LABEL[r.status] ?? r.status}
                        </span>
                      </div>
                    </div>

                    {r.note && (
                      <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Catatan:</span> {r.note}
                      </div>
                    )}

                    {findings.length > 0 && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-xs">
                        <p className="mb-1 font-semibold text-rose-800">Alasan ditandai sistem:</p>
                        <ul className="space-y-0.5">
                          {findings.map((f) => (
                            <li key={f.key} className="flex items-start gap-1.5 text-slate-700">
                              <span
                                className={cn(
                                  'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                                  FINDING_DOT[f.severity],
                                )}
                              />
                              {f.label}
                            </li>
                          ))}
                        </ul>
                        {r.reviewedAt && (
                          <p className="mt-1.5 text-[10px] text-slate-500">
                            Ditinjau admin: {new Date(r.reviewedAt).toLocaleString('id-ID')}
                          </p>
                        )}
                      </div>
                    )}

                    {editingId === r.id ? (
                      <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                        <p className="text-xs font-bold text-amber-900">Koreksi Status Kehadiran</p>
                        <Select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as AttendanceStatus)}
                          className="w-full bg-white text-xs"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </Select>
                        <Input
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Alasan koreksi status oleh admin (opsional)"
                          className="bg-white text-xs"
                        />
                        <div className="flex gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            disabled={actingId === r.id}
                            onClick={() => saveEdit(r.id)}
                            className="bg-emerald-600 text-xs hover:bg-emerald-700"
                          >
                            Simpan Koreksi
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                            className="text-xs"
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(r)}
                          className="h-7 text-xs"
                        >
                          Koreksi Status
                        </Button>
                        {photoSrc && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewPhotoRecord(r)}
                            className="h-7 gap-1 border-teal-200 text-xs text-teal-700 hover:bg-teal-50"
                          >
                            <Eye className="h-3 w-3" /> Lihat Foto
                          </Button>
                        )}
                        {(r.reviewStatus === 'suspicious' || flagged) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actingId === r.id}
                            onClick={() => markReview(r.id, 'valid')}
                            className="h-7 gap-1 border-emerald-300 text-xs text-emerald-700 hover:bg-emerald-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Tandai Valid
                          </Button>
                        )}
                        {r.reviewStatus !== 'suspicious' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actingId === r.id}
                            onClick={() => markReview(r.id, 'suspicious')}
                            className="h-7 gap-1 border-rose-300 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            <ShieldX className="h-3.5 w-3.5" /> Tandai Mencurigakan
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedRowKey(null);
                  setEditingId(null);
                }}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview Foto Selfie & Detail Absensi */}
      {previewPhotoRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Bukti Swafoto (Selfie) Presensi
                </h3>
                <p className="text-xs text-slate-500">
                  {previewPhotoRecord.employee.name} ({previewPhotoRecord.employee.nip})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhotoRecord(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Foto Besar */}
            <div className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-950">
              {resolvePhotoUrl(previewPhotoRecord.photoUrl) ? (
                <img
                  src={resolvePhotoUrl(previewPhotoRecord.photoUrl)!}
                  alt={`Bukti Selfie ${previewPhotoRecord.employee.name}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="text-xs text-slate-400">Foto tidak dapat dimuat.</p>
              )}
            </div>

            {/* Metadata Presensi */}
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Jenis:</span>
                <span className="font-bold text-slate-800">
                  {previewPhotoRecord.type === 'in' ? 'Check-In (Masuk)' : 'Check-Out (Pulang)'} (
                  {previewPhotoRecord.workType.toUpperCase()})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waktu Presensi:</span>
                <span className="font-mono text-slate-700">
                  {new Date(previewPhotoRecord.serverTime).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jarak ke Kantor:</span>
                <span className="font-bold text-emerald-700">
                  ~{Math.round(previewPhotoRecord.distanceM ?? 0)} meter
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Koordinat &amp; Akurasi:</span>
                <span className="font-mono text-slate-700">
                  {Number(previewPhotoRecord.latitude).toFixed(6)},{' '}
                  {Number(previewPhotoRecord.longitude).toFixed(6)} (±
                  {Math.round(previewPhotoRecord.accuracyM ?? 0)}m)
                </span>
              </div>
              {previewPhotoRecord.note && (
                <div className="border-t pt-1 text-slate-600">
                  <span className="font-semibold text-slate-700">Catatan:</span>{' '}
                  {previewPhotoRecord.note}
                </div>
              )}
              {previewPhotoRecord.reviewStatus && (
                <div className="flex justify-between border-t pt-1.5">
                  <span className="text-slate-500">Status Review:</span>
                  <span
                    className={cn(
                      'font-bold',
                      previewPhotoRecord.reviewStatus === 'valid'
                        ? 'text-emerald-700'
                        : 'text-rose-700',
                    )}
                  >
                    {previewPhotoRecord.reviewStatus === 'valid' ? 'Valid' : 'Mencurigakan'}
                  </span>
                </div>
              )}
              {describeIntegrityFlags(previewPhotoRecord.integrityFlags).length > 0 && (
                <div className="border-t pt-1.5">
                  <p className="mb-1 font-semibold text-rose-800">Alasan ditandai sistem:</p>
                  <ul className="space-y-0.5">
                    {describeIntegrityFlags(previewPhotoRecord.integrityFlags).map((f) => (
                      <li key={f.key} className="flex items-start gap-1.5 text-slate-700">
                        <span
                          className={cn(
                            'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                            FINDING_DOT[f.severity],
                          )}
                        />
                        {f.label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewPhotoRecord(null)}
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
