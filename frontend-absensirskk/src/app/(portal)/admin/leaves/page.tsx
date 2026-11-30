'use client';

import { useState } from 'react';
import { Check, X, RotateCcw, Paperclip, Pencil, FileSpreadsheet, FileText } from 'lucide-react';
import { useAdminLeaves } from '@/hooks/use-admin-leaves';
import { leaveTypeLabel, formatLeaveDateRange, calculateLeaveDuration } from '@/lib/leave-labels';
import { exportLeavesCsv, exportLeavesPdf } from '@/lib/admin-export';
import { AttachmentViewerButton } from '@/components/shared/attachment-preview';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { StatusBadge } from '@/components/status-badge';
import { cn } from '@/lib/utils';
import type { LeaveRequest, LeaveStatus } from '@/types/leave';

const TYPE_OPTIONS = [
  { value: '', label: 'Semua Jenis Izin' },
  { value: 'sakit', label: 'Sakit (Surat Dokter)' },
  { value: 'izin', label: 'Izin Keperluan Pribadi' },
  { value: 'cuti', label: 'Cuti Tahunan' },
];

export default function AdminLeavesPage() {
  const { leaves, counts, filters, setFilters, resetFilters, loading, actingId, message, decide, edit } =
    useAdminLeaves();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Modal edit izin (PATCH /leaves/:id)
  const [editingLeave, setEditingLeave] = useState<LeaveRequest | null>(null);
  const [editStatus, setEditStatus] = useState<LeaveStatus>('PENDING');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const parts: string[] = [];
      if (filters.status) parts.push(`Status: ${filters.status}`);
      if (filters.type) parts.push(`Jenis: ${leaveTypeLabel(filters.type)}`);
      if (filters.search.trim()) parts.push(`Cari: "${filters.search.trim()}"`);
      await exportLeavesPdf(leaves, {
        filterText: parts.length ? parts.join(' | ') : 'Semua data',
        summaryText: `Menunggu: ${counts.pending} | Disetujui: ${counts.approved} | Ditolak: ${counts.rejected} | Total: ${counts.total}`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleReject = async (id: string) => {
    await decide(id, 'REJECTED', rejectionReason.trim() || undefined);
    setRejectingId(null);
    setRejectionReason('');
  };

  const openEditModal = (lv: LeaveRequest) => {
    setEditingLeave(lv);
    setEditStatus(lv.status);
    setEditReason(lv.rejectionReason || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLeave) return;
    setSavingEdit(true);
    await edit(editingLeave.id, editStatus, editReason.trim() || undefined);
    setSavingEdit(false);
    setEditingLeave(null);
  };

  const isFiltering = !!(filters.status || filters.type || filters.search);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="MANAJEMEN CUTI & IZIN RSKK"
        title="Persetujuan Cuti, Izin & Sakit"
        description="Tinjau, setujui, atau tolak pengajuan ketidakhadiran pegawai RSUD Kesehatan Kerja."
        actions={
          <>
            <Button
              type="button"
              size="sm"
              disabled={loading || leaves.length === 0 || exportingPdf}
              onClick={() => exportLeavesCsv(leaves)}
              className="h-8 gap-1.5 bg-emerald-600 text-xs font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading || leaves.length === 0 || exportingPdf}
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
            <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">Menunggu</p>
            <p className="mt-1 text-2xl font-black text-amber-700">{counts.pending}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">Disetujui</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{counts.approved}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">Ditolak</p>
            <p className="mt-1 text-2xl font-black text-rose-700">{counts.rejected}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">Total Pengajuan</p>
            <p className="mt-1 text-2xl font-black text-slate-800">{counts.total}</p>
          </CardContent>
        </Card>
      </div>

      {/* Table & Filters */}
      <Card>
        <div className="grid grid-cols-1 gap-3 border-b p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as typeof filters.status }))}
          >
            <option value="">Semua Status</option>
            <option value="PENDING">Menunggu</option>
            <option value="APPROVED">Disetujui</option>
            <option value="REJECTED">Ditolak</option>
          </Select>

          <Select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Input
            type="search"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            placeholder="Cari nama atau NIP..."
          />

          {isFiltering && (
            <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1.5 self-center">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
            </Button>
          )}
        </div>

        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">Memuat data...</div>
          ) : leaves.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              {isFiltering ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada pengajuan izin/cuti.'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pegawai</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Alasan</TableHead>
                  <TableHead>Lampiran</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.map((lv) => (
                  <TableRow key={lv.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-800">{lv.employeeName}</p>
                      <p className="text-xs text-slate-400 font-mono">{lv.nip}</p>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-slate-700">{leaveTypeLabel(lv.type)}</span>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium text-slate-700">{formatLeaveDateRange(lv)}</p>
                      <p className="text-[11px] text-slate-400">{calculateLeaveDuration(lv)}</p>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="truncate text-xs text-slate-600" title={lv.reason}>
                        {lv.reason}
                      </p>
                      {lv.rejectionReason && (
                        <p className="truncate text-[11px] text-rose-600" title={lv.rejectionReason}>
                          Ditolak: {lv.rejectionReason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {lv.attachmentUrl ? (
                        <AttachmentViewerButton
                          url={lv.attachmentUrl}
                          title={`Lampiran ${lv.employeeName} — ${leaveTypeLabel(lv.type)}`}
                        />
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={lv.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {lv.status === 'PENDING' ? (
                        rejectingId === lv.id ? (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Input
                              autoFocus
                              value={rejectionReason}
                              onChange={(e) => setRejectionReason(e.target.value)}
                              placeholder="Alasan (opsional)"
                              className="h-8 w-36 text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={actingId === lv.id}
                              onClick={() => handleReject(lv.id)}
                            >
                              Tolak
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setRejectingId(null)}>
                              Batal
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              disabled={actingId === lv.id}
                              onClick={() => decide(lv.id, 'APPROVED')}
                              className="gap-1 bg-emerald-600 hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" /> Setujui
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={actingId === lv.id}
                              onClick={() => setRejectingId(lv.id)}
                              className="gap-1 text-rose-600 hover:text-rose-700"
                            >
                              <X className="h-3.5 w-3.5" /> Tolak
                            </Button>
                          </div>
                        )
                      ) : (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(lv)}
                            className="h-7 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 gap-1"
                          >
                            <Pencil className="h-3 w-3" /> Edit Izin
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal Edit Status / Alasan Izin (PATCH /leaves/:id) */}
      {editingLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Pencil className="h-4 w-4 text-emerald-600" />
                Edit Keputusan Pengajuan Izin
              </h3>
              <button
                type="button"
                onClick={() => setEditingLeave(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="text-xs space-y-1 bg-slate-50 p-3 rounded-lg border">
              <p>Pegawai: <strong>{editingLeave.employeeName}</strong> ({editingLeave.nip})</p>
              <p>Jenis: <strong>{leaveTypeLabel(editingLeave.type)}</strong></p>
              <p>Periode: <strong>{formatLeaveDateRange(editingLeave)}</strong></p>
              <p className="text-slate-500">Alasan Permohonan: {editingLeave.reason}</p>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="editStatus">Status Izin</Label>
                <Select
                  id="editStatus"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LeaveStatus)}
                  required
                >
                  <option value="PENDING">MENUNGGU (PENDING)</option>
                  <option value="APPROVED">DISETUJUI (APPROVED)</option>
                  <option value="REJECTED">DITOLAK (REJECTED)</option>
                </Select>
              </div>

              {editStatus === 'REJECTED' && (
                <div className="space-y-1.5">
                  <Label htmlFor="editReason">Alasan Penolakan</Label>
                  <Input
                    id="editReason"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="Contoh: Kuota cuti tidak mencukupi, dsb."
                    required
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingLeave(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={savingEdit}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}