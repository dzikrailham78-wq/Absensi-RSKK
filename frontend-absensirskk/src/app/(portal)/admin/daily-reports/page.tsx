'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  X,
  Search,
  RotateCcw,
  SlidersHorizontal,
  Images,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { useAdminDailyReports } from '@/hooks/use-admin-daily-reports';
import { formatShortDate } from '@/lib/date';
import { exportDailyReportsCsv, exportDailyReportsPdf } from '@/lib/admin-export';
import { DateRangeFilter } from '@/components/admin/date-range-filter';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { PhotoGallery } from '@/components/shared/photo-gallery';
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

const STATUS_BADGE: Record<string, string> = {
  VERIFIED: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-300',
  PENDING: 'bg-amber-100 text-amber-700 border-amber-300',
};

const STATUS_TEXT: Record<string, string> = {
  VERIFIED: 'TERVERIFIKASI',
  REJECTED: 'DITOLAK',
  PENDING: 'MENUNGGU',
};

export default function AdminDailyReportsPage() {
  const {
    from,
    to,
    setRange,
    categoryId,
    setCategoryId,
    categories,
    reports,
    loading,
    actingId,
    message,
    verify,
    reject,
  } = useAdminDailyReports();

  const singleDay = from === to;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const catName = categories.find((c) => String(c.id) === categoryId)?.name;
      const parts: string[] = [];
      if (catName) parts.push(`Kategori: ${catName}`);
      if (statusFilter) parts.push(`Status: ${statusFilter}`);
      if (search.trim()) parts.push(`Cari: "${search.trim()}"`);
      await exportDailyReportsPdf(filteredReports, {
        from,
        to,
        filterText: parts.length ? parts.join(' | ') : 'Semua data',
        summaryText: `Menunggu: ${summary.pending} | Terverifikasi: ${summary.verified} | Ditolak: ${summary.rejected} | Total: ${filteredReports.length}`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const summary = useMemo(() => {
    let pending = 0;
    let verified = 0;
    let rejected = 0;
    for (const r of reports) {
      if (r.status === 'PENDING') pending++;
      else if (r.status === 'VERIFIED') verified++;
      else if (r.status === 'REJECTED') rejected++;
    }
    return { total: reports.length, pending, verified, rejected };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const hit =
          r.employee.name.toLowerCase().includes(q) ||
          r.employee.nip.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [reports, search, statusFilter]);

  const selectedReport = useMemo(
    () => (selectedReportId ? (reports.find((r) => r.id === selectedReportId) ?? null) : null),
    [reports, selectedReportId],
  );

  const hasClientFilter = search.trim() !== '' || statusFilter !== '';

  const handleReject = async (id: string) => {
    await reject(id, reason.trim() || undefined);
    setRejectingId(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="LAPORAN KINERJA HARIAN RSKK"
        title="Laporan Harian Pegawai"
        description="Verifikasi aktivitas harian, jam kerja, dan bukti dokumentasi pegawai."
        actions={
          <>
            <Button
              type="button"
              size="sm"
              disabled={loading || filteredReports.length === 0 || exportingPdf}
              onClick={() => exportDailyReportsCsv(filteredReports, { from, to })}
              className="h-8 gap-1.5 bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading || filteredReports.length === 0 || exportingPdf}
              onClick={handleExportPdf}
              className="h-8 gap-1.5 bg-rose-600 text-xs font-bold text-white shadow-md shadow-rose-950/20 hover:bg-rose-500"
            >
              <FileText className="h-3.5 w-3.5" />
              {exportingPdf ? 'Mengunduh...' : 'Export PDF'}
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
            <p className="mt-1 text-2xl font-black text-amber-700">{summary.pending}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
              Terverifikasi
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{summary.verified}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">Ditolak</p>
            <p className="mt-1 text-2xl font-black text-rose-700">{summary.rejected}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
              Total Laporan
            </p>
            <p className="mt-1 text-2xl font-black text-slate-800">{summary.total}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Table */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="space-y-3 border-b border-slate-100 bg-white pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Filter Periode &amp; Laporan Harian
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih rentang tanggal, kategori shift, status verifikasi, atau cari pegawai
            </p>
          </div>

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
                  Cari Laporan
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nama, NIP, atau judul..."
                    className="h-9 rounded-xl border-slate-300 bg-white pl-8 text-xs font-semibold text-slate-800 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                  Status Verifikasi
                </label>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 w-auto min-w-[160px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
                >
                  <option value="">Semua Status</option>
                  <option value="PENDING">Menunggu</option>
                  <option value="VERIFIED">Terverifikasi</option>
                  <option value="REJECTED">Ditolak</option>
                </Select>
              </div>

              {hasClientFilter && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                  }}
                  className="h-9 gap-1.5 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!loading && reports.length > 0 && (
            <div className="border-b border-slate-100 bg-slate-50/40 px-4 py-2 text-xs text-slate-500">
              Menampilkan <strong className="text-slate-700">{filteredReports.length}</strong> dari{' '}
              {reports.length} laporan harian
            </div>
          )}

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Memuat laporan harian...</p>
          ) : filteredReports.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              {reports.length === 0
                ? `Belum ada laporan pada ${singleDay ? 'tanggal ini' : 'rentang ini'}.`
                : 'Tidak ada laporan yang cocok dengan filter.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center">No</TableHead>
                    <TableHead className="whitespace-nowrap">Tanggal</TableHead>
                    <TableHead className="min-w-[170px]">Pegawai</TableHead>
                    <TableHead className="min-w-[230px]">Judul &amp; Aktivitas</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Jam</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Foto</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Status</TableHead>
                    <TableHead className="whitespace-nowrap text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((r, idx) => (
                    <TableRow
                      key={r.id}
                      className={cn(r.status === 'PENDING' && 'bg-amber-50/20 hover:bg-amber-50/40')}
                    >
                      <TableCell className="text-center font-mono text-slate-500">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium text-slate-700">
                        {formatShortDate(r.date)}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900">{r.employee.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">{r.employee.nip}</div>
                      </TableCell>
                      <TableCell>
                        <div className="line-clamp-1 font-semibold text-slate-800">{r.title}</div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                          {r.content}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center font-mono text-slate-700">
                        {r.startTime.slice(0, 5)}–{r.endTime.slice(0, 5)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        {r.photos && r.photos.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                            <Images className="h-3 w-3" /> {r.photos.length} foto
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        <span
                          className={cn(
                            'inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold',
                            STATUS_BADGE[r.status],
                          )}
                        >
                          {STATUS_TEXT[r.status]}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.status === 'PENDING' && (
                            <Button
                              type="button"
                              size="sm"
                              title="Verifikasi langsung"
                              disabled={actingId === r.id}
                              onClick={() => verify(r.id)}
                              className="h-7 gap-1 bg-emerald-600 px-2 text-xs hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" /> Verifikasi
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null);
                              setReason('');
                              setSelectedReportId(r.id);
                            }}
                            className="h-7 gap-1 px-2.5 text-xs"
                          >
                            <SlidersHorizontal className="h-3 w-3" /> Detail
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Detail & Verifikasi Laporan Harian */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedReport.title}</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedReport.employee.name} ({selectedReport.employee.nip}) •{' '}
                  {formatShortDate(selectedReport.date)} •{' '}
                  <span className="font-mono">
                    {selectedReport.startTime.slice(0, 5)}–{selectedReport.endTime.slice(0, 5)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedReportId(null);
                  setRejectingId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-medium text-slate-600">Status Verifikasi</span>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[10px] font-bold',
                    STATUS_BADGE[selectedReport.status],
                  )}
                >
                  {STATUS_TEXT[selectedReport.status]}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="mb-1 font-semibold text-slate-700">Uraian Aktivitas:</p>
                <p className="whitespace-pre-line text-slate-700">{selectedReport.content}</p>
              </div>

              {selectedReport.photos && selectedReport.photos.length > 0 && (
                <div>
                  <p className="mb-1.5 font-semibold text-slate-700">
                    Dokumentasi ({selectedReport.photos.length} foto):
                  </p>
                  <PhotoGallery
                    photos={selectedReport.photos}
                    alt={`Foto laporan ${selectedReport.employee.name}`}
                  />
                </div>
              )}

              {selectedReport.status === 'REJECTED' && selectedReport.rejectionReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
                  <span className="font-semibold">Alasan ditolak:</span>{' '}
                  {selectedReport.rejectionReason}
                </div>
              )}

              {selectedReport.status === 'PENDING' && (
                <div className="border-t pt-3">
                  {rejectingId === selectedReport.id ? (
                    <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                      <Input
                        autoFocus
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Alasan penolakan (opsional)"
                        className="bg-white text-xs"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={actingId === selectedReport.id}
                          onClick={() => handleReject(selectedReport.id)}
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
                        disabled={actingId === selectedReport.id}
                        onClick={() => verify(selectedReport.id)}
                        className="gap-1.5 bg-emerald-600 text-xs hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Verifikasi Laporan
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actingId === selectedReport.id}
                        onClick={() => setRejectingId(selectedReport.id)}
                        className="gap-1.5 border-rose-300 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedReportId(null);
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
