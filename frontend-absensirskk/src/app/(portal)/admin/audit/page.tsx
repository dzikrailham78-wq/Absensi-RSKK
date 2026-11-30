'use client';

import { RefreshCw, History, Filter, RotateCcw } from 'lucide-react';
import { useAuditLog } from '@/hooks/use-audit-log';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { cn } from '@/lib/utils';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

const ENTITY_OPTIONS = [
  { value: '', label: 'Semua Entitas' },
  { value: 'Employee', label: 'Employee (Pegawai)' },
  { value: 'Attendance', label: 'Attendance (Absensi)' },
  { value: 'EmployeeShift', label: 'EmployeeShift (Roster/Shift)' },
  { value: 'ShiftTemplate', label: 'ShiftTemplate (Jam Kerja)' },
  { value: 'ShiftCategory', label: 'ShiftCategory (Kategori)' },
  { value: 'WorkLocation', label: 'WorkLocation (Lokasi Kerja)' },
  { value: 'Role', label: 'Role (Jabatan)' },
  { value: 'SystemSetting', label: 'SystemSetting (Pengaturan)' },
  { value: 'LeaveRequest', label: 'LeaveRequest (Izin/Cuti)' },
  { value: 'DailyReport', label: 'DailyReport (Laporan Harian)' },
];

const ACTION_OPTIONS = [
  { value: '', label: 'Semua Aksi' },
  { value: 'CREATE', label: 'CREATE (Tambah)' },
  { value: 'UPDATE', label: 'UPDATE (Ubah)' },
  { value: 'DELETE', label: 'DELETE (Hapus)' },
  { value: 'RESET_PASSWORD', label: 'RESET_PASSWORD' },
  { value: 'BULK_ASSIGN', label: 'BULK_ASSIGN' },
  { value: 'GENERATE_ROSTER', label: 'GENERATE_ROSTER' },
  { value: 'CORRECT_ATTENDANCE', label: 'CORRECT_ATTENDANCE' },
  { value: 'REVIEW_ATTENDANCE', label: 'REVIEW_ATTENDANCE' },
];

export default function AdminAuditPage() {
  const { items, total, filters, setFilters, resetFilters, loading, error, reload } = useAuditLog();

  const isFiltering = !!(filters.entity || filters.action || filters.actorId || filters.limit !== '200');

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="KEAMANAN & JEJAK AUDIT RSKK"
        title="Audit Log Sistem"
        description="Riwayat tindakan penting yang dilakukan Admin — langsung tercatat dari database."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={reload}
            disabled={loading}
            className="gap-1.5 bg-emerald-600 font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Segarkan Log
          </Button>
        }
      />
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-600" />
                Audit Log Sistem
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Riwayat tindakan penting yang dilakukan Admin — langsung dari database.
                {!loading && (
                  <span className="ml-2 font-medium text-slate-700">
                    Menampilkan {items.length} dari {total} log.
                  </span>
                )}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading} className="w-full sm:w-auto">
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        </CardHeader>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-3 border-b bg-slate-50/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label className="text-[11px] font-bold uppercase text-slate-500">Filter Entitas</Label>
            <Select
              value={filters.entity}
              onChange={(e) => setFilters((f) => ({ ...f, entity: e.target.value }))}
              className="h-8 text-xs bg-white"
            >
              {ENTITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] font-bold uppercase text-slate-500">Filter Aksi</Label>
            <Select
              value={filters.action}
              onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}
              className="h-8 text-xs bg-white"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] font-bold uppercase text-slate-500">ID / NIP Pelaku</Label>
            <Input
              placeholder="Filter actorId..."
              value={filters.actorId}
              onChange={(e) => setFilters((f) => ({ ...f, actorId: e.target.value }))}
              className="h-8 text-xs bg-white"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] font-bold uppercase text-slate-500">Jumlah Baris</Label>
            <Select
              value={filters.limit}
              onChange={(e) => setFilters((f) => ({ ...f, limit: e.target.value }))}
              className="h-8 text-xs bg-white"
            >
              <option value="50">50 Baris</option>
              <option value="100">100 Baris</option>
              <option value="200">200 Baris</option>
              <option value="300">300 Baris</option>
              <option value="500">500 Baris</option>
            </Select>
          </div>

          <div className="flex items-end">
            {isFiltering && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 text-xs gap-1 text-slate-600 hover:text-slate-900 w-full"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
              </Button>
            )}
          </div>
        </div>

        <CardContent className="p-0">
          {error && (
            <div className="m-4 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="overflow-x-auto">
            <Table className="w-full border-collapse text-left text-xs">
              <TableHeader>
                <TableRow className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <TableHead className="px-4 py-3 whitespace-nowrap">Waktu</TableHead>
                  <TableHead className="px-4 py-3">Pelaku</TableHead>
                  <TableHead className="px-4 py-3 font-bold">Aksi</TableHead>
                  <TableHead className="px-4 py-3">Entitas</TableHead>
                  <TableHead className="px-4 py-3">Detail Perubahan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="py-10 text-center text-slate-400">Memuat audit log...</TableCell></TableRow>
                ) : items.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-10 text-center text-slate-400">Tidak ada log aktivitas yang cocok dengan filter.</TableCell></TableRow>
                ) : items.map((x) => (
                  <TableRow key={x.id} className="transition hover:bg-slate-50">
                    <TableCell className="whitespace-nowrap px-4 py-3 font-mono text-slate-500">
                      {new Date(x.at).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <span className="font-semibold text-slate-800">{x.actorName}</span>
                      {x.actorNip && (
                        <span className="ml-1 text-slate-400 font-mono">({x.actorNip})</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                        {x.action}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-slate-600">
                      <span className="font-semibold text-teal-700">{x.entity}</span>
                      {x.entityId && (
                        <span className="ml-1 text-slate-400 font-mono">#{x.entityId}</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-md truncate px-4 py-3 text-slate-500 font-mono text-[11px]"
                      title={JSON.stringify(x.after ?? x.before ?? {})}>
                      {JSON.stringify(x.after ?? x.before ?? {})}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
