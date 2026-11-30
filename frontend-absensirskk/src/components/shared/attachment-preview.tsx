'use client';

import { useState } from 'react';
import { ExternalLink, FileText, Image as ImageIcon, X } from 'lucide-react';
import { resolvePhotoUrl } from '@/lib/photo-url';
import { cn } from '@/lib/utils';

export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_ACCEPT = '.pdf,.jpeg,.jpg,.png,application/pdf,image/jpeg,image/png';

const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXT_RE = /\.(pdf|jpe?g|png)$/i;

/**
 * Validasi file lampiran surat bukti (PDF, JPEG, JPG, PNG, maks. 5 MB).
 * Mengembalikan pesan error jika tidak valid, atau null jika lolos.
 */
export function validateAttachmentFile(file: File): string | null {
  const mimeOk = ALLOWED_MIMES.has(file.type);
  const extOk = ALLOWED_EXT_RE.test(file.name);
  if (!mimeOk && !extOk) {
    return 'Format lampiran harus PDF, JPEG, JPG, atau PNG.';
  }
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return 'Ukuran lampiran melebihi batas 5 MB.';
  }
  return null;
}

/** Cek apakah URL lampiran merujuk ke dokumen PDF. */
export function isPdfAttachment(url: string | null | undefined): boolean {
  if (!url) return false;
  return /\.pdf(\?|$)/i.test(url);
}

/**
 * Tombol + modal pratinjau lampiran yang otomatis menyesuaikan format (PDF atau Gambar).
 */
export function AttachmentViewerButton({
  url,
  title = 'Lampiran Surat Bukti',
  label,
  className,
}: {
  url: string | null | undefined;
  title?: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const resolved = resolvePhotoUrl(url);
  if (!resolved) return null;

  const isPdf = isPdfAttachment(url) || isPdfAttachment(resolved);
  const buttonLabel = label ?? (isPdf ? 'Lihat PDF' : 'Lihat Foto');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition',
          isPdf
            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
          className,
        )}
      >
        {isPdf ? <FileText className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
        {buttonLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold uppercase',
                    isPdf ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700',
                  )}
                >
                  {isPdf ? 'PDF' : 'Gambar'}
                </span>
                <p className="truncate text-sm font-bold text-slate-800">{title}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={resolved}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka Tab Baru
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup pratinjau"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="bg-slate-100 p-4">
              {isPdf ? (
                <iframe
                  src={resolved}
                  title={title}
                  className="h-[72vh] w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolved}
                  alt={title}
                  className="mx-auto max-h-[72vh] rounded-xl object-contain shadow-sm"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
