
'use client';

import { useState } from 'react';
import {
  RefreshCw, PlusCircle, Clock, CheckCircle, XCircle, Timer,
  Pencil, Trash2, X, FolderOpen,
} from 'lucide-react';
import { useWorkhours, formatWorkDays, calcShiftDuration } from '@/hooks/use-workhours';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { ShiftCategory, ShiftTemplate } from '@/lib/api/admin/workhours';
import { Select } from '@/components/ui/select';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

const DAYS = [
  { value: '1', label: 'Senin' }, { value: '2', label: 'Selasa' },
  { value: '3', label: 'Rabu' },  { value: '4', label: 'Kamis' },
  { value: '5', label: 'Jumat' }, { value: '6', label: 'Sabtu' },
  { value: '7', label: 'Minggu' },
];

const BLANK_FORM = {
  editingId: '',
  name: '',
  categoryId: '',
  startTime: '07:00',
  endTime: '14:00',
  toleranceInMin: 15,
  workDays: ['1', '2', '3', '4', '5'],
  active: true,
};

const BLANK_CAT_FORM = { name: '', schedulingMode: 'fixed' as 'fixed' | 'rostered' };

export default function AdminWorkhoursPage() {
  const {
    categories, shifts, loading, error, stats,
    reload, addCategory, editCategory, saveShift, deleteShift, toggleActive,
  } = useWorkhours();

  // ── Shift form ──
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');

  // ── Category inline form ──
  const [catForm, setCatForm] = useState(BLANK_CAT_FORM);
  const [catFormMode, setCatFormMode] = useState<'hidden' | 'add' | 'edit'>('hidden');
  const [editingCatId, setEditingCatId] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [catFormError, setCatFormError] = useState('');

  // ── Delete confirm inline ──
  const [deleteTarget, setDeleteTarget] = useState<ShiftTemplate | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deleteError, setDeleteError] = useState('');

  function resetForm() { setForm(BLANK_FORM); setFormError(''); }

  function startEdit(s: ShiftTemplate) {
    setForm({
      editingId: s.id,
      name: s.name,
      categoryId: s.categoryId,
      startTime: s.startTime.slice(0, 5),
      endTime: s.endTime.slice(0, 5),
      toleranceInMin: s.toleranceInMin,
      workDays: s.workDays.split(',').map((d) => d.trim()),
      active: s.active !== false,
    });
    setFormError('');
  }

  function toggleDay(d: string) {
    setForm((f) => ({
      ...f,
      workDays: f.workDays.includes(d) ? f.workDays.filter((x) => x !== d) : [...f.workDays, d],
    }));
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form.name.trim()) return;
    if (!form.categoryId) { setFormError('Pilih kategori shift terlebih dahulu.'); return; }
    if (form.workDays.length === 0) { setFormError('Centang minimal 1 hari kerja.'); return; }

    setSaving(true);
    setFormError('');
    const crossesMidnight = form.startTime > form.endTime;
    const err = await saveShift({
      categoryId: form.categoryId,
      name: form.name.trim(),
      startTime: form.startTime.length === 5 ? `${form.startTime}:00` : form.startTime,
      endTime: form.endTime.length === 5 ? `${form.endTime}:00` : form.endTime,
      toleranceInMin: Number(form.toleranceInMin),
      crossesMidnight,
      workDays: form.workDays.sort().join(','),
      active: form.active,
    }, form.editingId || undefined);
    setSaving(false);
    if (err) { setFormError(err); return; }
    resetForm();
  }

  // ── Category form handlers ──
  function openAddCategory() {
    setCatForm(BLANK_CAT_FORM);
    setEditingCatId('');
    setCatFormError('');
    setCatFormMode('add');
  }

  function openEditCategory(cat: ShiftCategory) {
    setCatForm({ name: cat.name, schedulingMode: cat.schedulingMode });
    setEditingCatId(cat.id);
    setCatFormError('');
    setCatFormMode('edit');
  }

  function closeCatForm() {
    setCatFormMode('hidden');
    setCatFormError('');
  }

  async function handleSaveCategory(ev: React.FormEvent) {
    ev.preventDefault();
    if (!catForm.name.trim()) { setCatFormError('Nama kategori tidak boleh kosong.'); return; }

    setCatSaving(true);
    setCatFormError('');

    let err: string | null = null;
    if (catFormMode === 'add') {
      err = await addCategory({ name: catForm.name.trim(), schedulingMode: catForm.schedulingMode });
    } else if (catFormMode === 'edit' && editingCatId) {
      err = await editCategory(editingCatId, { name: catForm.name.trim(), schedulingMode: catForm.schedulingMode });
    }
    setCatSaving(false);
    if (err) { setCatFormError(err); return; }
    closeCatForm();
  }

  // ── Delete handlers ──
  function promptDelete(s: ShiftTemplate) {
    setDeleteTarget(s);
    setDeleteConfirmName('');
    setDeleteError('');
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteConfirmName.trim() !== deleteTarget.name.trim()) {
      setDeleteError('Nama shift tidak cocok. Ketik ulang dengan benar.');
      return;
    }
    const err = await deleteShift(deleteTarget.id);
    if (err) { setDeleteError(err); return; }
    setDeleteTarget(null);
  }

  async function handleToggle(s: ShiftTemplate) {
    await toggleActive(s.id, !s.active);
  }

  const filtered = shifts.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return s.name.toLowerCase().includes(q) || (s.code || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="PENGATURAN JAM KERJA RSKK"
        title="Kategori & Template Jam Kerja"
        description="Atur kategori shift, jam masuk/pulang, hari kerja, dan toleransi keterlambatan pegawai."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={reload}
            disabled={loading}
            className="gap-1.5 bg-emerald-600 font-bold text-white shadow-md shadow-emerald-950/20 hover:bg-emerald-500"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Segarkan Data
          </Button>
        }
      />
      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Jam Kerja', value: stats.total, icon: Clock, color: 'teal' },
          { label: 'Shift Aktif', value: stats.active, icon: CheckCircle, color: 'emerald' },
          { label: 'Shift Non-Aktif', value: stats.inactive, icon: XCircle, color: 'rose' },
          { label: 'Rata-rata Toleransi', value: `${stats.avgTolerance} Mnt`, icon: Timer, color: 'blue' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className={`border-${color}-200`}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-600">{label}</p>
                <p className={`text-2xl font-black text-${color}-700 mt-0.5`}>{value}</p>
              </div>
              <div className={`h-10 w-10 rounded-xl bg-${color}-100 text-${color}-700 flex items-center justify-center border border-${color}-200`}>
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Kelola Kategori ── */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FolderOpen className="h-4 w-4 text-teal-600" />
              Kelola Kategori Shift
            </CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openAddCategory}
              className="shrink-0 text-xs border-teal-300 text-teal-700 hover:bg-teal-600 hover:text-white"
            >
              <PlusCircle className="mr-1 h-3.5 w-3.5" />
              Tambah Kategori
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Inline form tambah/edit kategori */}
          {catFormMode !== 'hidden' && (
            <form
              onSubmit={handleSaveCategory}
              className="border-b border-slate-100 bg-teal-50 px-5 py-4 space-y-3"
            >
              <p className="text-xs font-black uppercase text-teal-700">
                {catFormMode === 'add' ? '+ Tambah Kategori Baru' : 'Edit Kategori'}
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="space-y-1 flex-1">
                  <Label className="text-xs font-bold uppercase">Nama Kategori *</Label>
                  <Input
                    required
                    value={catForm.name}
                    onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Contoh: Medis, Administrasi..."
                    className="text-xs"
                    autoFocus
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold uppercase">Mode Penjadwalan</Label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setCatForm((f) => ({ ...f, schedulingMode: 'fixed' }))}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-bold transition',
                        catForm.schedulingMode === 'fixed'
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-500 hover:bg-slate-100',
                      )}
                    >
                      Jam Tetap
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatForm((f) => ({ ...f, schedulingMode: 'rostered' }))}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-bold transition',
                        catForm.schedulingMode === 'rostered'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-500 hover:bg-slate-100',
                      )}
                    >
                      Roster
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={catSaving || !catForm.name.trim()}
                    className="bg-teal-600 hover:bg-teal-700 text-xs"
                  >
                    {catSaving
                      ? <><RefreshCw className="mr-1 h-3 w-3 animate-spin" />Menyimpan...</>
                      : 'Simpan'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={closeCatForm}
                    className="text-xs text-rose-600 hover:text-rose-700"
                  >
                    <X className="mr-1 h-3 w-3" />Batal
                  </Button>
                </div>
              </div>

              {catFormError && (
                <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {catFormError}
                </div>
              )}
            </form>
          )}

          {/* Tabel kategori */}
          <div className="overflow-x-auto">
            <Table className="w-full border-collapse text-left text-xs">
              <TableHeader>
                <TableRow className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <TableHead className="px-5 py-3">Nama Kategori</TableHead>
                  <TableHead className="px-5 py-3">Mode</TableHead>
                  <TableHead className="px-5 py-3 text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {loading ? (
                  <TableRow><TableCell colSpan={3} className="py-6 text-center text-slate-400">Memuat data...</TableCell></TableRow>
                ) : categories.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="py-6 text-center text-slate-400">Belum ada kategori.</TableCell></TableRow>
                ) : categories.map((cat) => (
                  <TableRow key={cat.id} className="transition hover:bg-slate-50">
                    <TableCell className="px-5 py-3 font-bold text-slate-800">{cat.name}</TableCell>
                    <TableCell className="px-5 py-3">
                      <span className={cn(
                        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold',
                        cat.schedulingMode === 'rostered'
                          ? 'border-indigo-300 bg-indigo-100 text-indigo-700'
                          : 'border-teal-300 bg-teal-100 text-teal-700',
                      )}>
                        {cat.schedulingMode === 'rostered' ? 'Roster' : 'Jam Tetap'}
                      </span>
                    </TableCell>
                    <TableCell className="px-5 py-3 text-center">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditCategory(cat)}
                        className="h-7 border-cyan-300 text-cyan-700 hover:bg-cyan-600 hover:text-white text-xs"
                      >
                        <Pencil className="mr-1 h-3 w-3" />Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ── Main Grid: form + tabel shift ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Form shift */}
        <Card className="lg:col-span-1 lg:sticky lg:top-20 self-start">
          <CardHeader className="border-b pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm">
                <PlusCircle className="h-4 w-4 text-teal-600" />
                {form.editingId ? 'Edit Shift' : 'Tambah Shift Baru'}
              </CardTitle>
              {form.editingId && (
                <Button size="sm" variant="ghost" onClick={resetForm} className="h-6 text-xs text-rose-600 hover:text-rose-700">
                  <X className="h-3 w-3 mr-1" />Batal
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nama shift */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Nama Shift *</Label>
                <Input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Shift Pagi, Shift Siang..." className="text-xs" />
              </div>

              {/* Kategori */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Kategori Shift *</Label>
                <div className="flex gap-2">
                  <Select value={form.categoryId}
                    onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-500">
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.schedulingMode === 'rostered' ? 'Roster' : 'Tetap'})
                      </option>
                    ))}
                  </Select>
                  <Button type="button" size="sm" variant="outline" onClick={openAddCategory}
                    className="shrink-0 text-xs px-2">+ Baru</Button>
                </div>
              </div>

              {/* Jam */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase">Jam Masuk</Label>
                  <Input type="time" value={form.startTime}
                    onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} className="text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold uppercase">Jam Pulang</Label>
                  <Input type="time" value={form.endTime}
                    onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} className="text-xs" />
                </div>
              </div>

              {/* Toleransi */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Toleransi Terlambat (menit)</Label>
                <Input type="number" min={0} max={120} value={form.toleranceInMin}
                  onChange={(e) => setForm((f) => ({ ...f, toleranceInMin: Number(e.target.value) }))}
                  className="text-xs" />
              </div>

              {/* Hari kerja */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase">Hari Kerja *</Label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => (
                    <button key={d.value} type="button" onClick={() => toggleDay(d.value)}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-[11px] font-bold transition',
                        form.workDays.includes(d.value)
                          ? 'border-teal-400 bg-teal-100 text-teal-800'
                          : 'border-slate-300 bg-white text-slate-500 hover:bg-slate-50',
                      )}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status Aktif */}
              <div className="flex items-center gap-2">
                <input type="checkbox" id="shiftActive" checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600" />
                <Label htmlFor="shiftActive" className="text-xs cursor-pointer">Shift Aktif</Label>
              </div>

              {formError && (
                <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              )}

              <Button type="submit" disabled={saving || !form.name.trim()}
                className="w-full bg-teal-600 hover:bg-teal-700">
                {saving ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</>
                  : <><PlusCircle className="mr-2 h-4 w-4" />Simpan ke Database</>}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Tabel shift */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="border-b pb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm">Daftar Shift &amp; Jam Kerja</CardTitle>
                <div className="flex items-center gap-2">
                  <Input placeholder="Cari nama shift..." value={search}
                    onChange={(e) => setSearch(e.target.value)} className="w-full text-xs sm:w-36" />
                  <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading}>
                    <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {error && (
                <div className="m-4 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {/* Inline delete confirm */}
              {deleteTarget && (
                <div className="border-b border-rose-200 bg-rose-50 px-5 py-4 space-y-2">
                  <p className="text-xs font-bold text-rose-700">
                    Konfirmasi hapus shift &ldquo;<span className="font-black">{deleteTarget.name}</span>&rdquo;
                  </p>
                  <p className="text-xs text-rose-600">Ketik nama shift di bawah untuk mengkonfirmasi penghapusan:</p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      value={deleteConfirmName}
                      onChange={(e) => { setDeleteConfirmName(e.target.value); setDeleteError(''); }}
                      placeholder={deleteTarget.name}
                      className="text-xs border-rose-300 focus:border-rose-500"
                      autoFocus
                    />
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        onClick={confirmDelete}
                        disabled={deleteConfirmName.trim() !== deleteTarget.name.trim()}
                        className="bg-rose-600 hover:bg-rose-700 text-xs"
                      >
                        <Trash2 className="mr-1 h-3 w-3" />Hapus
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(null)}
                        className="text-xs text-slate-600"
                      >
                        <X className="mr-1 h-3 w-3" />Batal
                      </Button>
                    </div>
                  </div>
                  {deleteError && (
                    <p className="text-xs text-rose-600 font-bold">{deleteError}</p>
                  )}
                </div>
              )}

              <div className="overflow-x-auto">
                <Table className="w-full border-collapse text-left text-xs">
                  <TableHeader>
                    <TableRow className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <TableHead className="px-5 py-3">Nama Shift</TableHead>
                      <TableHead className="px-5 py-3">Jam Operasional</TableHead>
                      <TableHead className="px-5 py-3">Toleransi &amp; Hari</TableHead>
                      <TableHead className="px-5 py-3 text-center">Status</TableHead>
                      <TableHead className="px-5 py-3 text-center">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-slate-100">
                    {loading ? (
                      <TableRow><TableCell colSpan={5} className="py-10 text-center text-slate-400">Memuat data...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="py-10 text-center text-slate-400">
                        {search ? 'Shift tidak ditemukan.' : 'Belum ada shift. Tambahkan melalui form di samping.'}
                      </TableCell></TableRow>
                    ) : filtered.map((s) => (
                      <TableRow key={s.id} className="transition hover:bg-slate-50">
                        <TableCell className="px-5 py-4">
                          <div className="font-bold text-slate-800">{s.name}</div>
                          {s.code && <div className="font-mono text-[10px] text-teal-600">{s.code}</div>}
                        </TableCell>
                        <TableCell className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg border border-emerald-300 bg-emerald-100 px-2 py-1 font-mono font-black text-emerald-800">
                              {s.startTime.slice(0, 5)}
                            </span>
                            <span className="text-slate-400">s/d</span>
                            <span className="rounded-lg border border-teal-300 bg-teal-100 px-2 py-1 font-mono font-black text-teal-800">
                              {s.endTime.slice(0, 5)}
                            </span>
                          </div>
                          <div className="mt-1 text-[10px] text-slate-400">
                            {calcShiftDuration(s.startTime, s.endTime)}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-4">
                          <div className="font-mono text-amber-700 font-bold">
                            +{s.toleranceInMin} mnt
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            {formatWorkDays(s.workDays)}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-4 text-center">
                          <button type="button" onClick={() => handleToggle(s)}
                            className="transition hover:scale-105" title="Klik untuk toggle aktif/nonaktif">
                            <span className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black uppercase',
                              s.active !== false
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                                : 'border-slate-300 bg-slate-100 text-slate-600',
                            )}>
                              {s.active !== false ? '● Aktif' : 'Non-Aktif'}
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => startEdit(s)}
                              className="h-7 border-cyan-300 text-cyan-700 hover:bg-cyan-600 hover:text-white text-xs">
                              <Pencil className="mr-1 h-3 w-3" />Edit
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => promptDelete(s)}
                              className="h-7 border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white text-xs">
                              <Trash2 className="mr-1 h-3 w-3" />Hapus
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
