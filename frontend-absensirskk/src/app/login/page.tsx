'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Lock, LogIn, ShieldCheck, HeartPulse, Sparkles, Building2, PhoneCall } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib/errors';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const employee = await login(nip, password);
      router.replace(employee.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Login gagal. Periksa kembali NIP dan kata sandi Anda.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#071724] via-[#0d283d] to-[#082030] p-4 sm:p-6 text-slate-100">
      {/* Ambient Medical Glow Background Orbs */}
      <div className="pointer-events-none absolute -top-48 -right-48 h-[550px] w-[550px] rounded-full bg-emerald-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[550px] w-[550px] rounded-full bg-teal-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[450px] w-[450px] rounded-full bg-cyan-600/10 blur-[140px]" />

      <div className="relative z-10 w-full max-w-md">
        {/* Main Card */}
        <div className="overflow-hidden rounded-3xl border border-emerald-500/25 bg-[#0b1d2e]/90 shadow-2xl backdrop-blur-xl">
          {/* Card Top Accent Line */}
          <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400" />

          <div className="p-7 sm:p-9">
            {/* Hospital Branding Header */}
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="relative mb-4 flex items-center justify-center">
                {/* Glowing Medical Cross Badge */}
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-3xl font-black text-white shadow-xl shadow-emerald-500/30">
                  +
                </div>
                <span className="absolute -bottom-2 -right-2 rounded-full border border-white/20 bg-emerald-500 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow-md">
                  RSKK
                </span>
              </div>

              <div className="space-y-1">
                <span className="inline-block rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  PEMERINTAH PROVINSI JAWA BARAT
                </span>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  RSUD KESEHATAN KERJA
                </h1>
                <p className="text-xs font-semibold text-emerald-400">
                  Portal Sistem Presensi & Manajemen Pegawai
                </p>
                <p className="text-[11px] text-slate-400">
                  Geofencing Presensi • Monitoring K3 • Shift Roster
                </p>
              </div>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs font-semibold leading-relaxed text-rose-200">
                <span className="shrink-0 font-bold">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300">
                  <span>Nomor Induk Pegawai (NIP)</span>
                </label>
                <div className="relative">
                  <User className="absolute top-3.5 left-3.5 h-4 w-4 text-emerald-400/70" />
                  <input
                    type="text"
                    required
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="Contoh: ADM001 / NIP Pegawai"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-3 pr-4 pl-11 text-sm font-medium text-white placeholder-slate-500 shadow-inner outline-none transition duration-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300">
                  <span>Kata Sandi</span>
                </label>
                <div className="relative">
                  <Lock className="absolute top-3.5 left-3.5 h-4 w-4 text-emerald-400/70" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 py-3 pr-4 pl-11 text-sm font-medium text-white placeholder-slate-500 shadow-inner outline-none transition duration-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 px-4 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-700/30 transition-all duration-200 hover:from-emerald-500 hover:to-teal-500 hover:shadow-emerald-600/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>{loading ? 'Memverifikasi Akses...' : 'Masuk Portal RSKK'}</span>
              </button>
            </form>

            {/* Help/Notice Box */}
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 font-bold text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Autentikasi Terintegrasi</span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-400">
                Gunakan NIP dan kata sandi yang telah terdaftar di Subbag Kepegawaian & SIMRS RSKK.
              </p>
            </div>
          </div>

          {/* Footer Motto */}
          <div className="border-t border-slate-800 bg-[#07131f] px-6 py-3.5 text-center">
            <p className="text-[11px] font-semibold text-emerald-400/90">
              Melayani dengan Integritas, Profesional, & Berkeselamatan
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
