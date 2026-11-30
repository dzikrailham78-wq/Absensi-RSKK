'use client';

import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Wand2,
  Trash2,
  Plus,
  RefreshCw,
  Clock,
  User,
  X,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { useAdminRoster } from '@/hooks/use-admin-roster';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

export default function AdminRosterPage() {
  const {
    from,
    setFrom,
    to,
    setTo,
    selectedEmployeeId,
    setSelectedEmployeeId,
    roster,
    employees,
    categories,
    templates,
    loading,
    acting,
    message,
    setMessage,
    loadRoster,
    assign,
    generate,
    removeEntry,
  } = useAdminRoster();

  // Modals state
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateCategory, setGenerateCategory] = useState('');
  const [generateYear, setGenerateYear] = useState(new Date().getFullYear());
  const [generateMonth, setGenerateMonth] = useState(new Date().getMonth() + 1);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignEmployeeId, setAssignEmployeeId] = useState('');
  const [assignTemplateId, setAssignTemplateId] = useState('');
  const [assignStartDate, setAssignStartDate] = useState(from);
  const [assignEndDate, setAssignEndDate] = useState(from);

  // Compute dates array between from and to
  const dateList = useMemo(() => {
    if (!from || !to) return [];
    const list: string[] = [];
    const current = new Date(from);
    const end = new Date(to);
    // Limit to max 31 days to avoid explosion
    let count = 0;
    while (current <= end && count < 35) {
      list.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
      count++;
    }
    return list;
  }, [from, to]);

  // Group roster by employeeId and date
  const rosterMap = useMemo(() => {
    const map = new Map<string, typeof roster[0]>();
    for (const r of roster) {
      map.set(`${r.employeeId}_${r.date}`, r);
    }
    return map;
  }, [roster]);

  // Filtered employees
  const displayEmployees = useMemo(() => {
    if (!selectedEmployeeId) return employees;
    return employees.filter((e) => e.id === selectedEmployeeId);
  }, [employees, selectedEmployeeId]);

  const handleQuickAssign = (employeeId: string, date: string) => {
    setAssignEmployeeId(employeeId);
    setAssignStartDate(date);
    setAssignEndDate(date);
    setShowAssignModal(true);
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generateCategory) {
      setMessage({ type: 'error', text: 'Pilih kategori terlebih dahulu.' });
      return;
    }
    try {
      await generate({
        categoryId: generateCategory,
        year: Number(generateYear),
        month: Number(generateMonth),
      });
      setShowGenerateModal(false);
    } catch {
      // error handled in hook
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignEmployeeId || !assignTemplateId || !assignStartDate || !assignEndDate) {
      setMessage({ type: 'error', text: 'Semua kolom penugasan wajib diisi.' });
      return;
    }

    // Generate date range
    const assignments = [];
    const curr = new Date(assignStartDate);
    const end = new Date(assignEndDate);
    while (curr <= end) {
      assignments.push({
        employeeId: assignEmployeeId,
        templateId: assignTemplateId,
        date: curr.toISOString().split('T')[0],
      });
      curr.setDate(curr.getDate() + 1);
    }

    try {
      await assign({ assignments });
      setShowAssignModal(false);
    } catch {
      // error handled in hook
    }
  };

  const formatDateHeader = (dStr: string) => {
    const d = new Date(dStr + 'T00:00:00');
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    return {
      dayName: dayNames[d.getDay()],
      dayNum: d.getDate(),
      month: d.toLocaleString('id-ID', { month: 'short' }),
      isSunday: d.getDay() === 0,
      isSaturday: d.getDay() === 6,
    };
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="PENJADWALAN SHIFT BERGILIR RSKK"
        title="Manajemen Jadwal Roster"
        description="Susun jadwal kerja bergilir (roster) atau terapkan jam kerja pegawai per periode."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowGenerateModal(true)}
              className="gap-2 border-teal-400/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Wand2 className="h-4 w-4" /> Generate Bulanan
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setAssignEmployeeId('');
                setAssignStartDate(from);
                setAssignEndDate(to);
                setShowAssignModal(true);
              }}
              className="gap-2 bg-emerald-600 font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
            >
              <CalendarPlus className="h-4 w-4" /> Assign Shift
            </Button>
          </>
        }
      />

      {/* Notifications */}
      {message && (
        <div
          className={cn(
            'flex items-center justify-between rounded-lg border px-4 py-3 text-sm',
            message.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700',
          )}
        >
          <div className="flex items-center gap-2">
            {message.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Card */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="border-b border-slate-100 bg-white pb-4">
          <CardTitle className="text-base font-bold text-slate-900">
            Filter Periode &amp; Pegawai
          </CardTitle>
          <CardDescription className="text-xs">
            Pilih rentang tanggal atau saring jadwal shift untuk pegawai tertentu
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
            <div>
              <Label
                htmlFor="from"
                className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Dari Tanggal
              </Label>
              <Input
                id="from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              />
            </div>
            <div>
              <Label
                htmlFor="to"
                className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Sampai Tanggal
              </Label>
              <Input
                id="to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              />
            </div>
            <div className="min-w-[200px] flex-1 sm:max-w-xs">
              <Label
                htmlFor="empFilter"
                className="mb-1 block text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Pegawai
              </Label>
              <Select
                id="empFilter"
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="h-9 w-full rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">Semua Pegawai</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.nip})
                  </option>
                ))}
              </Select>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={loadRoster}
              disabled={loading}
              className="h-9 gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              {loading ? 'Memuat...' : 'Segarkan Roster'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Roster Calendar Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-emerald-600" />
            Matriks Penugasan Shift ({dateList[0]} s/d {dateList[dateList.length - 1]})
          </CardTitle>
          <CardDescription>
            Menampilkan jadwal shift pegawai. Klik tombol (+) pada tanggal untuk menugaskan shift,
            atau tombol (x) untuk membatalkan penugasan.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 text-xs">
                  <TableHead className="w-56 sticky left-0 z-10 bg-slate-50 border-r">
                    Nama Pegawai
                  </TableHead>
                  {dateList.map((dStr) => {
                    const info = formatDateHeader(dStr);
                    return (
                      <TableHead
                        key={dStr}
                        className={cn(
                          'min-w-28 text-center p-2 border-r',
                          info.isSunday && 'bg-rose-50/50 text-rose-700',
                          info.isSaturday && 'bg-amber-50/50 text-amber-700',
                        )}
                      >
                        <div className="font-semibold">{info.dayName}</div>
                        <div className="text-[11px] text-slate-500">
                          {info.dayNum} {info.month}
                        </div>
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={dateList.length + 1}
                      className="py-12 text-center text-slate-400"
                    >
                      Memuat data jadwal roster...
                    </TableCell>
                  </TableRow>
                ) : displayEmployees.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={dateList.length + 1}
                      className="py-12 text-center text-slate-400"
                    >
                      Tidak ada data pegawai yang sesuai.
                    </TableCell>
                  </TableRow>
                ) : (
                  displayEmployees.map((emp) => (
                    <TableRow key={emp.id} className="hover:bg-slate-50/70">
                      <TableCell className="sticky left-0 z-10 bg-white border-r font-medium text-xs">
                        <div className="font-bold text-slate-800">{emp.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{emp.nip}</div>
                        {emp.department && (
                          <div className="text-[10px] text-emerald-600 truncate max-w-48">
                            {emp.department}
                          </div>
                        )}
                      </TableCell>

                      {dateList.map((dStr) => {
                        const shift = rosterMap.get(`${emp.id}_${dStr}`);
                        return (
                          <TableCell
                            key={dStr}
                            className="p-1.5 text-center border-r align-top"
                          >
                            {shift ? (
                              <div className="group relative rounded-md border border-emerald-200 bg-emerald-50/70 p-1.5 text-left transition hover:border-emerald-400 hover:shadow-xs">
                                <div className="text-[11px] font-bold text-emerald-900 leading-tight">
                                  {shift.template?.name || 'Shift'}
                                </div>
                                <div className="text-[10px] font-mono text-emerald-700 flex items-center gap-1 mt-0.5">
                                  <Clock className="h-2.5 w-2.5" />
                                  {shift.template?.startTime?.slice(0, 5)} -{' '}
                                  {shift.template?.endTime?.slice(0, 5)}
                                </div>
                                <button
                                  type="button"
                                  disabled={acting}
                                  onClick={() => removeEntry(emp.id, dStr)}
                                  className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition p-0.5 rounded text-rose-500 hover:bg-rose-100"
                                  title="Hapus jadwal shift"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleQuickAssign(emp.id, dStr)}
                                className="w-full h-10 border border-dashed border-slate-200 rounded-md flex items-center justify-center text-slate-300 hover:text-emerald-600 hover:border-emerald-300 hover:bg-emerald-50/30 transition text-xs"
                                title="Tambah jadwal"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Modal Generate Roster */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-teal-600" />
                Generate Roster Bulanan Otomatis
              </h3>
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Otomatis membuat jadwal roster untuk semua pegawai dalam kategori mode &apos;Jam Tetap&apos;
              sesuai hari kerja aktif shift template.
            </p>
            <form onSubmit={handleGenerateSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="genCat">Kategori Shift</Label>
                <Select
                  id="genCat"
                  value={generateCategory}
                  onChange={(e) => setGenerateCategory(e.target.value)}
                  required
                >
                  <option value="">Pilih Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.schedulingMode === 'rostered' ? 'Roster' : 'Jam Tetap'})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="genYear">Tahun</Label>
                  <Input
                    id="genYear"
                    type="number"
                    min={2020}
                    max={2035}
                    value={generateYear}
                    onChange={(e) => setGenerateYear(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="genMonth">Bulan (1-12)</Label>
                  <Input
                    id="genMonth"
                    type="number"
                    min={1}
                    max={12}
                    value={generateMonth}
                    onChange={(e) => setGenerateMonth(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowGenerateModal(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={acting}
                  className="bg-teal-600 hover:bg-teal-700 text-white"
                >
                  {acting ? 'Memproses...' : 'Mulai Generate'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Assign Shift Manual */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-emerald-600" />
                Penugasan Shift Pegawai
              </h3>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="asEmp">Pilih Pegawai</Label>
                <Select
                  id="asEmp"
                  value={assignEmployeeId}
                  onChange={(e) => setAssignEmployeeId(e.target.value)}
                  required
                >
                  <option value="">Pilih Pegawai</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.nip})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="asTmpl">Pilih Shift Template</Label>
                <Select
                  id="asTmpl"
                  value={assignTemplateId}
                  onChange={(e) => setAssignTemplateId(e.target.value)}
                  required
                >
                  <option value="">Pilih Template Shift</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.startTime?.slice(0, 5)} - {t.endTime?.slice(0, 5)})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="asStart">Dari Tanggal</Label>
                  <Input
                    id="asStart"
                    type="date"
                    value={assignStartDate}
                    onChange={(e) => setAssignStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="asEnd">Sampai Tanggal</Label>
                  <Input
                    id="asEnd"
                    type="date"
                    value={assignEndDate}
                    onChange={(e) => setAssignEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAssignModal(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={acting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {acting ? 'Menyimpan...' : 'Tugaskan Shift'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
