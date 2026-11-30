'use client';

import { Search } from 'lucide-react';
import { useAdminReports, type LeaveCategory } from '@/hooks/use-admin-reports';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { cn } from '@/lib/utils';

export default function AdminReportsPage() {
  const {
    year,
    setYear,
    month,
    setMonth,
    typeFilter,
    setTypeFilter,
    search,
    setSearch,
    employeeStats,
    totals,
    loading,
    error,
    MONTHS,
  } = useAdminReports();

  const years = [0, 1, 2].map((offset) => String(new Date().getFullYear() - offset));

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="LAPORAN KEHADIRAN & CUTI RSKK"
        title="Laporan Rekapitulasi Cuti, Izin & Sakit"
        description="Pantau statistik cuti, sakit, izin, dan dinas luar pegawai per bulan atau per tahun."
      />

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Counter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-emerald-700 uppercase">
              Total Cuti
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{totals.cuti} hari</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200 bg-rose-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-rose-700 uppercase">
              Total Sakit
            </p>
            <p className="mt-1 text-2xl font-black text-rose-700">{totals.sakit} hari</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase">
              Total Izin
            </p>
            <p className="mt-1 text-2xl font-black text-amber-700">{totals.izin} hari</p>
          </CardContent>
        </Card>
        <Card className="border-sky-200 bg-sky-50">
          <CardContent className="p-4">
            <p className="text-[10px] font-bold tracking-wide text-sky-700 uppercase">
              Total Dinas Luar
            </p>
            <p className="mt-1 text-2xl font-black text-sky-700">{totals.dinas} hari</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Table */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="space-y-3 border-b border-slate-100 bg-white pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Filter Periode &amp; Data Pegawai
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih tahun, bulan, jenis ketidakhadiran, atau cari pegawai tertentu
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Tahun
              </label>
              <Select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="h-9 w-auto min-w-[100px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Bulan
              </label>
              <Select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-9 w-auto min-w-[140px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Bulan</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={String(i + 1)}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                Jenis
              </label>
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as LeaveCategory | '')}
                className="h-9 w-auto min-w-[140px] rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Jenis</option>
                <option value="cuti">Cuti</option>
                <option value="sakit">Sakit</option>
                <option value="izin">Izin</option>
                <option value="dinas">Dinas Luar</option>
              </Select>
            </div>

            <div className="min-w-[200px] flex-1 sm:max-w-xs">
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
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!loading && employeeStats.length > 0 && (
            <div className="border-b border-slate-100 bg-slate-50/40 px-4 py-2 text-xs text-slate-500">
              Menampilkan <strong className="text-slate-700">{employeeStats.length}</strong> pegawai
            </div>
          )}

          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Memuat rekapitulasi...</p>
          ) : employeeStats.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">
              Tidak ada data pada filter ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center">No</TableHead>
                    <TableHead className="min-w-[200px]">Pegawai</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Cuti</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Sakit</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Izin</TableHead>
                    <TableHead className="whitespace-nowrap text-center">Dinas Luar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employeeStats.map((s, idx) => (
                    <TableRow key={s.nip}>
                      <TableCell className="text-center font-mono text-slate-500">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900">{s.employeeName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{s.nip}</div>
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        <span
                          className={cn(
                            'inline-block min-w-[28px] rounded-full px-2 py-0.5 text-xs font-bold',
                            s.cutiDays > 0
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'text-slate-400',
                          )}
                        >
                          {s.cutiDays}
                        </span>
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        <span
                          className={cn(
                            'inline-block min-w-[28px] rounded-full px-2 py-0.5 text-xs font-bold',
                            s.sakitDays > 0
                              ? 'border border-rose-200 bg-rose-50 text-rose-700'
                              : 'text-slate-400',
                          )}
                        >
                          {s.sakitDays}
                        </span>
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        <span
                          className={cn(
                            'inline-block min-w-[28px] rounded-full px-2 py-0.5 text-xs font-bold',
                            s.izinDays > 0
                              ? 'border border-amber-200 bg-amber-50 text-amber-700'
                              : 'text-slate-400',
                          )}
                        >
                          {s.izinDays}
                        </span>
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        <span
                          className={cn(
                            'inline-block min-w-[28px] rounded-full px-2 py-0.5 text-xs font-bold',
                            s.dinasDays > 0
                              ? 'border border-sky-200 bg-sky-50 text-sky-700'
                              : 'text-slate-400',
                          )}
                        >
                          {s.dinasDays}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
