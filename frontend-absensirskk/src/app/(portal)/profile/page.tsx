'use client';

import { useRef, useState } from 'react';
import { Camera, KeyRound, Trash2, User, Laptop, Smartphone, Globe, LogOut, ShieldAlert, ShieldCheck, Mail, Phone, Building2 } from 'lucide-react';
import { useProfile } from '@/hooks/use-profile';
import { resolvePhotoUrl } from '@/lib/photo-url';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PortalPageHeader } from '@/components/layout/portal-page-header';
import { cn } from '@/lib/utils';

export default function ProfilePage() {
  const {
    profile,
    loading,
    saving,
    message,
    sessions,
    sessionsLoading,
    revokeSessionById,
    save,
    uploadPhoto,
    removePhoto,
    changePwd,
  } = useProfile();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ name: '', email: '', phone: '', department: '' });
  const [editing, setEditing] = useState(false);

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [showPwdForm, setShowPwdForm] = useState(false);

  if (loading) return <div className="flex items-center justify-center py-20 text-sm text-slate-400"><div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500 mr-2" />Memuat profil...</div>;
  if (!profile) return <p className="text-sm text-rose-600">Gagal memuat profil.</p>;

  const startEdit = () => {
    setForm({
      name: profile.name,
      email: profile.email ?? '',
      phone: profile.phone ?? '',
      department: profile.department ?? '',
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save(form);
      setEditing(false);
    } catch {
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await changePwd(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      setShowPwdForm(false);
    } catch {
    }
  };

  const photoSrc = resolvePhotoUrl(profile.photoUrl);

  const getDeviceIcon = (info: string | null) => {
    if (!info) return Globe;
    const lower = info.toLowerCase();
    if (lower.includes('android') || lower.includes('ios') || lower.includes('mobile')) {
      return Smartphone;
    }
    return Laptop;
  };

  return (
    <div className="space-y-5">
      <PortalPageHeader
        badge="PROFIL & KEAMANAN AKUN RSKK"
        title="Profil & Perangkat Saya"
        description="Kelola foto profil, informasi kontak, kata sandi, dan sesi perangkat aktif Anda."
      />

      {message && (
        <div
          className={cn(
            'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
            message.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700',
          )}
        >
          {message.text}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-5">
          {/* ── Foto Profil ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Camera className="h-4 w-4" />
            </span>
            <p className="text-[15px] font-bold text-slate-800">Foto Profil</p>
          </div>
        </div>
        <CardContent className="flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700 ring-4 ring-emerald-200/50 shadow-md">
            {photoSrc ? (
              <img src={photoSrc} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <User className="h-8 w-8" />
            )}
          </div>
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadPhoto(file);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
            />
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => fileInputRef.current?.click()} className="gap-1.5 rounded-xl border-slate-200 hover:border-teal-300 hover:bg-teal-50">
              <Camera className="h-4 w-4" /> Ganti Foto
            </Button>
            {profile.photoUrl && (
              <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => removePhoto()} className="gap-1.5 text-rose-500 hover:text-rose-700">
                <Trash2 className="h-4 w-4" /> Hapus Foto
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Informasi Pegawai ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <User className="h-4 w-4" />
            </span>
            <p className="text-[15px] font-bold text-slate-800">Informasi Pegawai</p>
          </div>
        </div>
        <CardContent className="p-5">
          {!editing ? (
            <div className="space-y-3">
              {[
                { label: 'NIP', value: profile.nip, mono: true },
                { label: 'Nama', value: profile.name },
                { label: 'Email', value: profile.email || '-', icon: <Mail className="h-3 w-3" /> },
                { label: 'Telepon', value: profile.phone || '-', icon: <Phone className="h-3 w-3" /> },
                { label: 'Unit/Departemen', value: profile.department || '-', icon: <Building2 className="h-3 w-3" /> },
              ].map(({ label, value, mono, icon }) => (
                <div key={label} className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    {icon}{label}
                  </span>
                  <strong className={cn('text-sm text-slate-900', mono && 'font-mono text-emerald-800')}>{value}</strong>
                </div>
              ))}
              <Button type="button" size="sm" className="mt-3 gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm hover:from-emerald-700 hover:to-teal-700" onClick={startEdit}>
                Edit Profil
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-3">
              {[
                { id: 'name', label: 'Nama', type: 'text', value: form.name, required: true },
                { id: 'email', label: 'Email', type: 'email', value: form.email },
                { id: 'phone', label: 'Telepon', type: 'text', value: form.phone },
                { id: 'department', label: 'Unit/Departemen', type: 'text', value: form.department },
              ].map(({ id, label, type, value, required }) => (
                <div key={id}>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</label>
                  <input
                    type={type}
                    required={required}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                    value={value}
                    onChange={(e) => setForm((f) => ({ ...f, [id]: e.target.value }))}
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <Button type="submit" size="sm" disabled={saving} className="gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm">
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)} className="rounded-xl border-slate-200">
                  Batal
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* ── Keamanan & Password ── */}
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <p className="text-[15px] font-bold text-slate-800">Keamanan</p>
          </div>
        </div>
        <CardContent className="p-5">
          {!showPwdForm ? (
            <Button type="button" size="sm" variant="outline" onClick={() => setShowPwdForm(true)} className="gap-1.5 rounded-xl border-slate-200 hover:border-teal-300 hover:bg-teal-50">
              <KeyRound className="h-4 w-4" /> Ganti Password
            </Button>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">Password Saat Ini</label>
                <input
                  type="password"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((f) => ({ ...f, currentPassword: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">Password Baru (min. 8 karakter)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30 transition"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((f) => ({ ...f, newPassword: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={saving} className="gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm">
                  {saving ? 'Menyimpan...' : 'Ubah Password'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowPwdForm(false)} className="rounded-xl border-slate-200">
                  Batal
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* ── Sesi Login & Perangkat Aktif ── */}
        </div>
        <div className="lg:col-span-7">
      <Card className="overflow-hidden border-teal-200/60 shadow-sm">
        <div className="border-b border-teal-100/80 bg-gradient-to-r from-teal-50/60 via-white to-emerald-50/40 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Globe className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-slate-800">Sesi & Perangkat Login Aktif</p>
              <p className="text-xs text-slate-500">Daftar perangkat dengan akses login. Cabut akses perangkat lain jika diperlukan.</p>
            </div>
          </div>
        </div>
        <CardContent className="p-4">
          {sessionsLoading ? (
            <div className="flex items-center gap-2 py-6 text-xs text-slate-400">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
              Memuat sesi login...
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">Tidak ada data sesi aktif.</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s, idx) => {
                const Icon = getDeviceIcon(s.deviceInfo);
                const isCurrent = idx === 0;
                return (
                  <div
                    key={s.id}
                    className={cn(
                      'flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between',
                      isCurrent ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className={cn(
                        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                        isCurrent ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600',
                      )}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            {s.deviceInfo || 'Perangkat Tidak Diketahui'}
                          </span>
                          {isCurrent && (
                            <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Sesi Saat Ini
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                          IP: {s.ip || '—'} • Login: {new Date(s.createdAt).toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Keluarkan sesi pada perangkat ini?')) {
                          revokeSessionById(s.id);
                        }
                      }}
                      className="h-7 gap-1 rounded-lg border-rose-200 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <LogOut className="h-3 w-3" /> Cabut Akses
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  );
}
