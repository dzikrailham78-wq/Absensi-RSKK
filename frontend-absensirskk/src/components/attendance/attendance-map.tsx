'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { GeoCoords } from '@/types/attendance';

export interface AttendanceMapProps {
  targetLat: number;
  targetLng: number;
  radiusM: number;
  targetLabel: string;
  isDutyMode?: boolean;
  userCoords: GeoCoords | null;
  className?: string;
}

function buildTargetIcon(color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 18px; height: 18px; border-radius: 9999px;
      background: ${color}; border: 3px solid white;
      box-shadow: 0 0 0 2px ${color}, 0 2px 6px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export function AttendanceMap({
  targetLat,
  targetLng,
  radiusM,
  targetLabel,
  isDutyMode = false,
  userCoords,
  className,
}: AttendanceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const targetMarkerRef = useRef<L.Marker | null>(null);
  const targetCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);

  const accentColor = isDutyMode ? '#0284c7' : '#059669';
  const fillColor = isDutyMode ? '#38bdf8' : '#10b981';


  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([targetLat, targetLng], 16);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    targetMarkerRef.current = L.marker([targetLat, targetLng], {
      icon: buildTargetIcon(accentColor),
    })
      .addTo(map)
      .bindPopup(
        `<b>${escapeHtml(targetLabel)}</b><br/><span style="font-size:11px;color:${accentColor};">${
          isDutyMode ? 'Titik Geofencing Dinas Luar' : 'Titik Absensi Geofencing'
        }</span>`,
      );

    targetCircleRef.current = L.circle([targetLat, targetLng], {
      color: accentColor,
      fillColor,
      fillOpacity: 0.22,
      radius: radiusM,
      weight: 2,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      targetMarkerRef.current = null;
      targetCircleRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([targetLat, targetLng], map.getZoom());
    targetMarkerRef.current
      ?.setLatLng([targetLat, targetLng])
      .setIcon(buildTargetIcon(accentColor))
      .setPopupContent(
        `<b>${escapeHtml(targetLabel)}</b><br/><span style="font-size:11px;color:${accentColor};">${
          isDutyMode ? 'Titik Geofencing Dinas Luar' : 'Titik Absensi Geofencing'
        }</span>`,
      );
    targetCircleRef.current
      ?.setLatLng([targetLat, targetLng])
      .setRadius(radiusM)
      .setStyle({ color: accentColor, fillColor });
    setTimeout(() => map.invalidateSize(), 150);
  }, [targetLat, targetLng, radiusM, targetLabel, isDutyMode, accentColor, fillColor]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userCoords) return;

    const pos: L.LatLngTuple = [userCoords.latitude, userCoords.longitude];
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(pos);
    } else {
      userMarkerRef.current = L.circleMarker(pos, {
        radius: 7,
        fillColor: '#3b82f6',
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup('<b>Posisi Anda</b>');
    }
  }, [userCoords]);

  return (
    <div
      ref={containerRef}
      className={
        className ??
        'relative z-0 isolate h-56 w-full overflow-hidden rounded-2xl border border-slate-200'
      }
    />
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}