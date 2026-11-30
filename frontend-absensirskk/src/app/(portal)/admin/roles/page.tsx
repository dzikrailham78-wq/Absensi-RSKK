'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Briefcase, Shield } from 'lucide-react';
import { useAdminRoles } from '@/hooks/use-admin-roles';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminPageHeader } from '@/components/admin/admin-page-header';

const PROTECTED_CODES = ['admin', 'employee'];

interface FormState {
  code: string;
  name: string;
  description: string;
  shiftCategoryId: string;
}

const emptyForm: FormState = { code: '', name: '', description: '', shiftCategoryId: '' };

export default function AdminRolesPage() {
  const { roles, categories, loading, saving, message, create, update, remove } = useAdminRoles();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const startCreate = () => {
    setEditingCode(null);
    setForm(emptyForm);
  };

  const startEdit = (role: (typeof roles)[number]) => {
    setEditingCode(role.code);
    setForm({
      code: role.code,
      name: role.name,
      description: role.description ?? '',
      shiftCategoryId: role.shiftCategoryId ?? '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        description: form.description || undefined,
        shiftCategoryId: form.shiftCategoryId || undefined,
      };
      if (editingCode) {
        await update(editingCode, payload);
      } else {
        await create({ ...payload, code: form.code });
      }
      setForm(emptyForm);
      setEditingCode(null);
    } catch {
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="STRUKTUR JABATAN & SHIFT RSKK"
        title="Manajemen Jabatan Pegawai"
        description="Atur daftar jabatan, kode unik, dan kategori shift default tiap unit kerja."
      />
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {message && (
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-sm lg:col-span-12',
            message.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700',
          )}
        >
          {message.text}
        </div>
      )}

      <Card className="overflow-hidden border-teal-200/70 shadow-sm lg:col-span-5">
        <CardHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/50 via-white to-emerald-50/40 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Briefcase className="h-4 w-4 text-emerald-600" />
            {editingCode ? `Edit Jabatan: ${editingCode}` : 'Tambah Jabatan Baru'}
          </CardTitle>
          <p className="mt-0.5 text-xs text-slate-500">
            {editingCode
              ? 'Perbarui nama, deskripsi, atau kategori shift untuk jabatan ini.'
              : 'Tambahkan jabatan baru beserta kategori shift default-nya.'}
          </p>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingCode && (
              <div className="space-y-1.5">
                <Label
                  htmlFor="roleCode"
                  className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                >
                  Kode Jabatan (unik)
                </Label>
                <Input
                  id="roleCode"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="Contoh: dokter, perawat"
                  className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
                  required
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label
                htmlFor="roleName"
                className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Nama Jabatan
              </Label>
              <Input
                id="roleName"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Contoh: Dokter Umum"
                className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold text-slate-800 shadow-xs"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="roleDesc"
                className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Deskripsi
              </Label>
              <textarea
                id="roleDesc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Keterangan singkat tugas atau pembagian shift..."
                rows={2}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs outline-none focus:border-emerald-500"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="roleCategory"
                className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
              >
                Kategori Shift Terkait
              </Label>
              <Select
                id="roleCategory"
                value={form.shiftCategoryId}
                onChange={(e) => setForm((f) => ({ ...f, shiftCategoryId: e.target.value }))}
                className="h-9 w-full rounded-xl border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs"
              >
                <option value="">- Tidak ditentukan -</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="submit"
                disabled={saving}
                className="h-9 gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                {editingCode ? (
                  <Pencil className="h-3.5 w-3.5" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {saving ? 'Menyimpan...' : editingCode ? 'Simpan Perubahan' : 'Tambah Jabatan'}
              </Button>
              {editingCode && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={startCreate}
                  className="h-9 rounded-xl border-slate-300 text-xs font-semibold"
                >
                  Batal
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-teal-200/70 shadow-sm lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-teal-100 bg-gradient-to-r from-teal-50/50 via-white to-emerald-50/40 pb-4">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">Daftar Jabatan</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Struktur jabatan dan kategori shift yang terdaftar di sistem
            </p>
          </div>
          {!loading && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              {roles.length} Jabatan
            </span>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Memuat daftar jabatan...</p>
          ) : roles.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">Belum ada jabatan.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center">No</TableHead>
                    <TableHead className="min-w-[160px]">Jabatan</TableHead>
                    <TableHead className="min-w-[160px]">Deskripsi</TableHead>
                    <TableHead className="whitespace-nowrap">Kategori Shift</TableHead>
                    <TableHead className="whitespace-nowrap text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((r, idx) => {
                    const protectedRole = PROTECTED_CODES.includes(r.code);
                    const categoryName = categories.find((c) => c.id === r.shiftCategoryId)?.name;
                    const isEditing = editingCode === r.code;

                    return (
                      <TableRow
                        key={r.id}
                        className={cn(isEditing && 'bg-emerald-50/60 hover:bg-emerald-50/80')}
                      >
                        <TableCell className="text-center font-mono text-slate-500">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{r.name}</span>
                            {protectedRole && (
                              <span
                                title="Role bawaan sistem"
                                className="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 uppercase"
                              >
                                <Shield className="h-2.5 w-2.5" /> Sistem
                              </span>
                            )}
                          </div>
                          <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                            {r.code}
                          </span>
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {r.description ? (
                            <span className="line-clamp-2 text-xs">{r.description}</span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {categoryName ? (
                            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              {categoryName}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              title="Edit jabatan"
                              onClick={() => startEdit(r)}
                              className="h-7 w-7 p-0 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {!protectedRole && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                title="Hapus jabatan"
                                className="h-7 w-7 p-0 text-rose-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                                disabled={saving}
                                onClick={() => remove(r.code)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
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
      </div>
    </div>
  );
}