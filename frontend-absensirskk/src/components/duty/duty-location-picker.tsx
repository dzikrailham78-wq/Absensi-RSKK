'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface DutyLocationPickerProps {
  latitude: number | null;
  longitude: number | null;
  radiusMeters?: number;
  defaultCenter?: { latitude: number; longitude: number };
  onChange: (coords: { latitude: number; longitude: number; label?: string }) => void;
}

const FALLBACK_CENTER = { latitude: -6.917464, longitude: 107.619123 };

function buildPinIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 20px; height: 20px; border-radius: 9999px;
      background: #0284c7; border: 3px solid white;
      box-shadow: 0 0 0 2px #0284c7, 0 3px 8px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

export function DutyLocationPicker({
  latitude,
  longitude,
  radiusMeters = 100,
  defaultCenter,
  onChange,
}: DutyLocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searchError, setSearchError] = useState('');

  const centerLat = latitude ?? defaultCenter?.latitude ?? FALLBACK_CENTER.latitude;
  const centerLng = longitude ?? defaultCenter?.longitude ?? FALLBACK_CENTER.longitude;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([centerLat, centerLng], latitude != null ? 16 : 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onChangeRef.current({
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
      });
    });

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (latitude == null || longitude == null) {
      markerRef.current?.remove();
      markerRef.current = null;
      circleRef.current?.remove();
      circleRef.current = null;
      return;
    }

    const pos: L.LatLngTuple = [latitude, longitude];
    if (markerRef.current) {
      markerRef.current.setLatLng(pos);
    } else {
      const m = L.marker(pos, { icon: buildPinIcon(), draggable: true }).addTo(map);
      m.on('dragend', () => {
        const ll = m.getLatLng();
        onChangeRef.current({
          latitude: Number(ll.lat.toFixed(6)),
          longitude: Number(ll.lng.toFixed(6)),
        });
      });
      markerRef.current = m;
    }

    if (circleRef.current) {
      circleRef.current.setLatLng(pos);
      circleRef.current.setRadius(radiusMeters);
    } else {
      circleRef.current = L.circle(pos, {
        color: '#0284c7',
        fillColor: '#38bdf8',
        fillOpacity: 0.2,
        radius: radiusMeters,
        weight: 2,
      }).addTo(map);
    }

    map.setView(pos, Math.max(map.getZoom(), 15));
  }, [latitude, longitude, radiusMeters]);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError('');
    setResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&q=${encodeURIComponent(q)}`,
      );
      if (!res.ok) throw new Error('Search failed');
      const data = (await res.json()) as NominatimResult[];
      if (data.length === 0) {
        setSearchError('Lokasi tidak ditemukan. Coba kata kunci lain atau klik langsung di peta.');
      } else {
        setResults(data);
      }
    } catch {
      setSearchError('Gagal mencari lokasi. Anda tetap bisa klik langsung di peta.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => setSearchError('Tidak dapat mengambil lokasi GPS saat ini.'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Cari tempat di peta (contoh: Gedung Sate)..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={searching || !query.trim()}
          onClick={handleSearch}
          className="h-8 text-xs"
        >
          {searching ? 'Mencari...' : 'Cari'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          title="Set area absensi ke posisi saya saat ini"
          onClick={handleUseMyLocation}
          className="h-8 gap-1 text-xs text-sky-700 border-sky-200 hover:bg-sky-50"
        >
          <Crosshair className="h-3.5 w-3.5" /> Pakai Lokasi Ini
        </Button>
      </div>

      {searchError && <p className="text-[11px] text-rose-600">{searchError}</p>}

      {results.length > 0 && (
        <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {results.map((r) => (
            <button
              key={r.place_id}
              type="button"
              onClick={() => {
                const shortLabel = r.display_name.split(',').slice(0, 2).join(',').trim();
                onChange({
                  latitude: Number(Number(r.lat).toFixed(6)),
                  longitude: Number(Number(r.lon).toFixed(6)),
                  label: shortLabel,
                });
                setResults([]);
              }}
              className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs transition hover:bg-sky-50"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
              <span className="line-clamp-2 text-slate-700">{r.display_name}</span>
            </button>
          ))}
        </div>
      )}

      <div
        ref={containerRef}
        className="relative z-0 isolate h-52 w-full overflow-hidden rounded-xl border border-slate-200"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {latitude != null && longitude != null ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono font-semibold text-sky-700">
            <MapPin className="h-3 w-3" />
            Area Absensi Dinas: {latitude.toFixed(6)}, {longitude.toFixed(6)} (Radius {radiusMeters}m)
          </span>
        ) : (
          <span className="text-slate-500">
            Klik pada peta atau cari tempat tujuan untuk menentukan area absensi dinas (radius {radiusMeters}m).
          </span>
        )}
      </div>
    </div>
  );
}
