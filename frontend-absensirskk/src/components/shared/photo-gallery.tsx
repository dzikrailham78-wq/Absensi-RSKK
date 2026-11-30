'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { resolvePhotoUrl } from '@/lib/photo-url';

interface PhotoGalleryProps {
  photos: string[] | null | undefined;
  alt: string;
}

/** Deretan thumbnail foto; klik untuk memperbesar. Tidak menampilkan apa pun bila tidak ada foto. */
export function PhotoGallery({ photos, alt }: PhotoGalleryProps) {
  const [openUrl, setOpenUrl] = useState<string | null>(null);
  const urls = (photos ?? [])
    .map((p) => resolvePhotoUrl(p))
    .filter((u): u is string => !!u);

  if (urls.length === 0) return null;

  return (
    <>
      <div className="mt-2 flex flex-wrap gap-2">
        {urls.map((url, i) => (
          <button
            key={`${url}-${i}`}
            type="button"
            onClick={() => setOpenUrl(url)}
            className="h-16 w-16 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:opacity-80"
            title="Klik untuk memperbesar"
          >
            <img src={url} alt={`${alt} ${i + 1}`} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      {openUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpenUrl(null)}
        >
          <button
            type="button"
            onClick={() => setOpenUrl(null)}
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-700 hover:bg-white"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={openUrl}
            alt={alt}
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}