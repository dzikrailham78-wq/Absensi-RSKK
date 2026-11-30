'use client';

import { useState } from 'react';
import { RefreshCw, UserPlus, Users, Search, Pencil, Trash2, X, Check, KeyRound, Power, MapPinOff } from 'lucide-react';
import { useAdminEmployees } from '@/hooks/use-admin-employees';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { Employee } from '@/lib/api/admin/employees';
import { Select } from '@/components/ui/select';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

export default function AdminEmployeesPage() {
  const { employees, jobRoles, categories, workLocations, loading, error, reload, add, edit, remove, resetPwd } = useAdminEmployees();

  // Form tambah
  const [nip, setNip] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('Password123');
  const [jobRoleId, setJobRoleId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [workLocationId, setWorkLocationId] = useState('');
  const [accessRole, setAccessRole] = useState<'employee' | 'admin'>('employee');
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  // Search
  const [search, setSearch] = useState('');

  // Edit inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<'employee' | 'admin'>('employee');
  const [editJobRoleId, setEditJobRoleId] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editWorkLocationId, setEditWorkLocationId] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Reset Password modal
  const [resetTarget, setResetTarget] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('Password123');
  const [resetSaving, setResetSaving] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const filtered = employees.filter((e) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      e.nip.toLowerCase().includes(q) ||
      (e.name || '').toLowerCase().includes(q) ||
      (e.department || '').toLowerCase().includes(q)
    );
  });

  async function handleAdd(ev: React.FormEvent) {
    ev.preventDefault();
    if (!nip.trim()) return;
    setAdding(true);
    setAddError('');
    const err = await add({
      nip: nip.trim(),
      name: name.trim() || undefined,
      password,
      role: accessRole,
      jobRoleId: jobRoleId || undefined,
      categoryId: categoryId || undefined,
      workLocationId: workLocationId || undefined,
    });
    setAdding(false);
    if (err) { setAddError(err); return; }
    setNip(''); setName(''); setPassword('Password123'); setJobRoleId(''); setCategoryId(''); setWorkLocationId(''); setAccessRole('employee');
  }

  function startEdit(emp: Employee) {
    setEditingId(emp.id);
    setEditName(emp.name || '');
    setEditRole((emp.role as 'employee' | 'admin') || 'employee');
    setEditJobRoleId(emp.jobRoleId || '');
    setEditCategoryId(emp.categoryId || '');
    setEditWorkLocationId(emp.workLocationId || '');
    setEditDept(emp.department || '');
    setEditActive(emp.active !== false);
    setEditError('');
  }

  async function saveEdit() {
    if (!editingId) return;
    setEditSaving(true);
    setEditError('');
    const jabatan = jobRoles.find((r) => r.id === editJobRoleId);
    const err = await edit(editingId, {
      name: editName || undefined,
      role: editRole,
      jobRoleId: editJobRoleId || null,
      categoryId: editCategoryId || null,
      workLocationId: editWorkLocationId || null,
      position: jabatan?.name,
      department: editDept || undefined,
      active: editActive,
    });
    setEditSaving(false);
    if (err) { setEditError(err); return; }
    setEditingId(null);
  }

  async function handleDelete(emp: Employee) {
    const ok = window.confirm(
      `HAPUS PERMANEN pegawai ${emp.name || emp.nip}?\n\n` +
      'Seluruh data absensi, izin, laporan harian, dan jadwal shift milik pegawai ini ikut terhapus dan TIDAK dapat dikembalikan.\n\n' +
      'Kalau hanya ingin memblokir akses login, batalkan lalu pakai tombol Nonaktifkan.',
    );
    if (!ok) return;
    const err = await remove(emp.id);
    if (err) alert(err);
  }

  async function handleToggleActive(emp: Employee) {
    const nextActive = emp.active === false;
    const label = nextActive ? 'mengaktifkan' : 'menonaktifkan';
    if (!window.confirm(`Yakin ${label} akun ${emp.name || emp.nip}?`)) return;
    const err = await edit(emp.id, { active: nextActive });
    if (err) alert(err);
  }

  function openResetModal(emp: Employee) {
    setResetTarget(emp);
    setNewPassword('Password123');
    setResetError('');
    setResetSuccess('');
  }

  async function handleResetPassword() {
    if (!resetTarget) return;
    setResetSaving(true);
    setResetError('');
    setResetSuccess('');
    const err = await resetPwd(resetTarget.id, newPassword);
    setResetSaving(false);
    if (err) {
      setResetError(err);
    } else {
      setResetSuccess(`Password untuk ${resetTarget.name || resetTarget.nip} berhasil direset.`);
      setResetTarget(null);
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="DATA PEGAWAI & AKSES RSKK"
        title="Manajemen Data Pegawai"
        description="Kelola akun pegawai, jabatan, kategori shift, dan lokasi kerja RSUD Kesehatan Kerja."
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Reset Password Modal Overlay */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl">
            <h2 className="mb-1 text-sm font-bold text-slate-800 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-600" /> Reset Password
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Pegawai: <span className="font-semibold text-slate-700">{resetTarget.name || resetTarget.nip}</span>
            </p>
            <div className="space-y-1.5 mb-4">
              <Label htmlFor="newPwd" className="text-xs font-bold uppercase">Password Baru</Label>
              <Input
                id="newPwd"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="text-xs font-mono"
                autoFocus
              />
              <p className="text-[10px] text-slate-400">Minimal 8 karakter.</p>
            </div>
            {resetError && (
              <div className="mb-3 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {resetError}
              </div>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={handleResetPassword} disabled={resetSaving || newPassword.trim().length < 8}
                className="bg-amber-600 hover:bg-amber-700 text-xs">
                <Check className="mr-1 h-3 w-3" />
                {resetSaving ? 'Mereset...' : 'Konfirmasi'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setResetTarget(null)} className="text-xs">
                <X className="mr-1 h-3 w-3" />Batal
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* ===== KOLOM KIRI: Form Tambah ===== */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-emerald-600" />
              Tambah Pegawai Baru
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="newNip" className="text-xs font-bold uppercase">
                  NIP Pegawai <span className="text-rose-500">*</span>
                </Label>
                <Input id="newNip" required value={nip} onChange={(e) => setNip(e.target.value)}
                  placeholder="Contoh: USR005" className="text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newName" className="text-xs font-bold uppercase">
                  Nama Lengkap <span className="text-slate-400 text-[10px] font-normal">(opsional)</span>
                </Label>
                <Input id="newName" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Bisa diisi nanti oleh pegawai" className="text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newPass" className="text-xs font-bold uppercase">
                  Kata Sandi
                </Label>
                <Input id="newPass" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="text-xs font-mono" />
                <p className="text-[10px] text-emerald-600">Default: Password123</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newJabatan" className="text-xs font-bold uppercase">
                  Jabatan <span className="text-rose-500">*</span>
                </Label>
                <Select id="newJabatan" value={jobRoleId} onChange={(e) => setJobRoleId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500">
                  <option value="">-- Pilih Jabatan --</option>
                  {jobRoles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </Select>
                <p className="text-[10px] text-slate-400">Menentukan pilihan shift yang tersedia.</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newCategory" className="text-xs font-bold uppercase">
                  Kategori Shift
                </Label>
                <Select id="newCategory" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500">
                  <option value="">-- Pilih Kategori Shift --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.schedulingMode === 'rostered' ? 'Roster' : 'Jam Tetap'})</option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newLocation" className="text-xs font-bold uppercase">
                  Lokasi Kerja
                </Label>
                <Select id="newLocation" value={workLocationId} onChange={(e) => setWorkLocationId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500">
                  <option value="">-- Pilih Lokasi Kerja --</option>
                  {workLocations.map((l) => (
                    <option key={l.id} value={String(l.id)}>{l.name} (~{l.radiusMeters}m)</option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newAccess" className="text-xs font-bold uppercase">
                  Hak Akses <span className="text-rose-500">*</span>
                </Label>
                <Select id="newAccess" value={accessRole}
                  onChange={(e) => setAccessRole(e.target.value as 'employee' | 'admin')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs outline-none focus:border-emerald-500">
                  <option value="employee">Pegawai (akses standar)</option>
                  <option value="admin">Administrator Portal (akses penuh)</option>
                </Select>
              </div>

              {addError && (
                <div className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {addError}
                </div>
              )}

              <Button type="submit" disabled={adding || !nip.trim()}
                className="w-full bg-emerald-600 hover:bg-emerald-700">
                {adding ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Mendaftarkan...</>
                  : <><UserPlus className="mr-2 h-4 w-4" />Daftarkan Pegawai</>}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* ===== KOLOM KANAN: Daftar Pegawai ===== */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader className="border-b pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-emerald-600" />
                  Daftar Pegawai Terdaftar
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {employees.length} pegawai terdaftar
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input placeholder="Cari NIP / Nama..." value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs w-44" />
                </div>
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
            <div className="overflow-x-auto">
              <Table className="w-full border-collapse text-left text-xs">
                <TableHeader>
                  <TableRow className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <TableHead className="px-5 py-3">Pegawai / NIP</TableHead>
                    <TableHead className="px-5 py-3">Jabatan & Akses</TableHead>
                    <TableHead className="px-5 py-3 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableRow><TableCell colSpan={3} className="py-10 text-center text-slate-400">Memuat data...</TableCell></TableRow>
                  ) : filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="py-10 text-center text-slate-400">Tidak ada pegawai ditemukan.</TableCell></TableRow>
                  ) : filtered.map((emp) => (
                    editingId === emp.id ? (
                      /* ── BARIS EDIT ── */
                      <TableRow key={emp.id} className="bg-emerald-50">
                        <TableCell className="px-5 py-3" colSpan={3}>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Nama</p>
                              <Input value={editName} onChange={(e) => setEditName(e.target.value)}
                                className="text-xs h-8" />
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Jabatan</p>
                              <Select value={editJobRoleId} onChange={(e) => setEditJobRoleId(e.target.value)}
                                className="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none">
                                <option value="">-- Pilih --</option>
                                {jobRoles.map((r) => (
                                  <option key={r.id} value={r.id}>{r.name}</option>
                                ))}
                              </Select>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Kategori</p>
                              <Select value={editCategoryId} onChange={(e) => setEditCategoryId(e.target.value)}
                                className="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none">
                                <option value="">-- Kategori --</option>
                                {categories.map((c) => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </Select>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Lokasi Kerja</p>
                              <Select value={editWorkLocationId} onChange={(e) => setEditWorkLocationId(e.target.value)}
                                className="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none">
                                <option value="">-- Lokasi --</option>
                                {workLocations.map((l) => (
                                  <option key={l.id} value={String(l.id)}>{l.name}</option>
                                ))}
                              </Select>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Hak Akses</p>
                              <Select value={editRole} onChange={(e) => setEditRole(e.target.value as 'employee' | 'admin')}
                                className="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none">
                                <option value="employee">Pegawai</option>
                                <option value="admin">Admin</option>
                              </Select>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Unit Kerja</p>
                              <Input value={editDept} onChange={(e) => setEditDept(e.target.value)}
                                placeholder="Unit/Ruangan" className="text-xs h-8" />
                            </div>
                            <div className="flex items-end pb-1">
                              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
                                <input type="checkbox" checked={editActive}
                                  onChange={(e) => setEditActive(e.target.checked)}
                                  className="h-4 w-4 accent-emerald-600" />
                                Akun aktif
                              </label>
                            </div>
                          </div>
                          {!editActive && (
                            <p className="mt-2 text-[11px] text-amber-700">Pegawai nonaktif tidak bisa login.</p>
                          )}
                          {editError && <p className="mt-2 text-xs text-rose-600">{editError}</p>}
                          <div className="mt-3 flex gap-2">
                            <Button size="sm" onClick={saveEdit} disabled={editSaving}
                              className="h-7 bg-emerald-600 hover:bg-emerald-700 text-xs">
                              <Check className="mr-1 h-3 w-3" />
                              {editSaving ? 'Menyimpan...' : 'Simpan'}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="h-7 text-xs">
                              <X className="mr-1 h-3 w-3" />Batal
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      /* ── BARIS NORMAL ── */
                      <TableRow key={emp.id} className="transition hover:bg-slate-50">
                        <TableCell className="px-5 py-3.5">
                          <div className="font-bold text-slate-800">{emp.name || '—'}</div>
                          <div className="font-mono text-[10px] text-emerald-600">NIP: {emp.nip}</div>
                          {emp.department && (
                            <div className="text-[10px] text-slate-400">{emp.department}</div>
                          )}
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          <div className="text-slate-600">{emp.position || '—'}</div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <span className={cn(
                              'inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                              emp.role === 'admin'
                                ? 'border border-purple-300 bg-purple-100 text-purple-700'
                                : 'border border-slate-200 bg-slate-100 text-slate-600',
                            )}>
                              {emp.role === 'admin' ? 'Administrator' : 'Pegawai'}
                            </span>
                            {emp.active === false && (
                              <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">
                                Nonaktif
                              </span>
                            )}
                            {emp.categoryId && (
                              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                                {categories.find((c) => c.id === emp.categoryId)?.name || `Kategori #${emp.categoryId}`}
                              </span>
                            )}
                            {emp.workLocationId && (
                              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                {workLocations.find((l) => String(l.id) === String(emp.workLocationId))?.name || `Lokasi #${emp.workLocationId}`}
                              </span>
                            )}
                            {!emp.workLocationId && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                                <MapPinOff className="h-3 w-3" /> Belum ada lokasi kerja (tidak bisa absen)
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => startEdit(emp)}
                              className="h-7 border-cyan-300 text-cyan-700 hover:bg-cyan-600 hover:text-white text-xs">
                              <Pencil className="mr-1 h-3 w-3" />Edit
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => openResetModal(emp)}
                              className="h-7 border-amber-300 text-amber-700 hover:bg-amber-600 hover:text-white text-xs"
                              title="Reset password pegawai">
                              <KeyRound className="mr-1 h-3 w-3" />Reset Pwd
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleToggleActive(emp)}
                              className="h-7 border-slate-300 text-slate-600 hover:bg-slate-600 hover:text-white text-xs"
                              title={emp.active === false ? 'Aktifkan kembali akun' : 'Blokir login tanpa menghapus data'}>
                              <Power className="mr-1 h-3 w-3" />{emp.active === false ? 'Aktifkan' : 'Nonaktifkan'}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleDelete(emp)}
                              className="h-7 border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white text-xs">
                              <Trash2 className="mr-1 h-3 w-3" />Hapus
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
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