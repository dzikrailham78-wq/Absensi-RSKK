import type { ReactNode } from 'react';

interface PortalPageHeaderProps {
  badge: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

/**
 * Header banner standar halaman portal (Pegawai & Admin) dengan tema RSKK (Deep Healthcare Navy + Emerald).
 */
export function PortalPageHeader({ badge, title, description, actions }: PortalPageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-teal-500/20 bg-gradient-to-r from-[#071d2e] via-[#0c2f48] to-[#071d2e] p-5 text-white shadow-xl sm:p-6">
      <div className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full bg-emerald-500/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 left-1/3 h-32 w-32 rounded-full bg-teal-400/10 blur-2xl" />

      <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-300 uppercase">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span>{badge}</span>
          </div>
          <h1 className="mt-2 text-xl font-black tracking-tight text-white sm:text-2xl">
            {title}
          </h1>
          <p className="mt-0.5 text-xs text-slate-300">{description}</p>
        </div>

        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
