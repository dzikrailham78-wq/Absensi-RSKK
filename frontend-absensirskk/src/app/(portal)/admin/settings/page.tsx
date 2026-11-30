'use client';

import { useEffect, useState } from 'react';
import { MapPin, Save, Plus, Pencil, Check, X, Building2 } from 'lucide-react';
import { useAdminSettings } from '@/hooks/use-admin-settings';
import { useAdminWorkLocations } from '@/hooks/use-admin-work-locations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { WorkLocation } from '@/lib/api/admin/work-locations';

export default function AdminSettingsPage() {
  const { settings, loading, saving, message, save } = useAdminSettings();
  const [form, setForm] = useState({ latitude: '', longitude: '', radiusMeters: '' });

  // Multi-locations hook
  const {
    locations,
    loading: locLoading,
    saving: locSaving,
    message: locMessage,
    setMessage: setLocMessage,
    addLocation,
    editLocation,
  } = useAdminWorkLocations();

  // Add location form
  const [showAddLoc, setShowAddLoc] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const [newLocLat, setNewLocLat] = useState('');
  const [newLocLng, setNewLocLng] = useState('');
  const [newLocRadius, setNewLocRadius] = useState('100');

  // Edit inline state
  const [editingLocId, setEditingLocId] = useState<number | null>(null);
  const [editLocName, setEditLocName] = useState('');
  const [editLocLat, setEditLocLat] = useState('');
  const [editLocLng, setEditLocLng] = useState('');
  const [editLocRadius, setEditLocRadius] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        latitude: String(settings.latitude),
        longitude: String(settings.longitude),
        radiusMeters: String(settings.radiusMeters),
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save({
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radiusMeters: Number(form.radiusMeters),
      });
    } catch {
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim() || !newLocLat || !newLocLng || !newLocRadius) return;
    const err = await addLocation({
      name: newLocName.trim(),
      latitude: Number(newLocLat),
      longitude: Number(newLocLng),
      radiusMeters: Number(newLocRadius),
    });
    if (!err) {
      setNewLocName('');
      setNewLocLat('');
      setNewLocLng('');
      setNewLocRadius('100');
      setShowAddLoc(false);
    }
  };

  const startEditLoc = (loc: WorkLocation) => {
    setEditingLocId(loc.id);
    setEditLocName(loc.name);
    setEditLocLat(String(loc.latitude));
    setEditLocLng(String(loc.longitude));
    setEditLocRadius(String(loc.radiusMeters));
  };

  const saveEditLoc = async () => {
    if (editingLocId == null) return;
    const err = await editLocation(editingLocId, {
      name: editLocName.trim() || undefined,
      latitude: editLocLat ? Number(editLocLat) : undefined,
      longitude: editLocLng ? Number(editLocLng) : undefined,
      radiusMeters: editLocRadius ? Number(editLocRadius) : undefined,
    });
    if (!err) {
      setEditingLocId(null);
    }
  };

  if (loading) return <p className="text-sm text-slate-500">Memuat pengaturan...</p>;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        badge="KONFIGURASI LOKASI & GEOFENCE RSKK"
        title="Pengaturan Lokasi Kerja"
        description="Atur titik koordinat GPS dan radius geofence kantor utama serta cabang/pos kerja."
      />

      {message && (
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-sm',
            message.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700',
          )}
        >
          {message.text}
        </div>
      )}

      {/* 1. Pengaturan Default Geofence Utama */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/50 via-white to-emerald-50/40 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-emerald-600" /> Lokasi &amp; Radius Geofence Kantor Utama
          </CardTitle>
          <CardDescription className="text-xs">
            Koordinat ini dipakai untuk memvalidasi jarak default pegawai saat check-in/check-out WFO.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="latitude"
                  className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                >
                  Latitude
                </Label>
                <Input
                  id="latitude"
                  type="number"
                  step="0.0000001"
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
                  className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold text-slate-800 shadow-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="longitude"
                  className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                >
                  Longitude
                </Label>
                <Input
                  id="longitude"
                  type="number"
                  step="0.0000001"
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
                  className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold text-slate-800 shadow-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="radiusMeters"
                  className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                >
                  Radius Toleransi (meter)
                </Label>
                <Input
                  id="radiusMeters"
                  type="number"
                  min={1}
                  max={5000}
                  value={form.radiusMeters}
                  onChange={(e) => setForm((f) => ({ ...f, radiusMeters: e.target.value }))}
                  className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold text-slate-800 shadow-xs"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Pegawai di luar radius ini saat check-in WFO akan ditandai{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                  outside_with_note
                </code>
                .
              </p>
              <Button
                type="submit"
                disabled={saving}
                className="h-9 shrink-0 gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                <Save className="h-3.5 w-3.5" />{' '}
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan Utama'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Kelola Banyak Lokasi Kerja (Multi Work Locations) */}
      <Card className="overflow-hidden border-teal-200/70 shadow-sm">
        <CardHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/50 via-white to-emerald-50/40 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-teal-600" /> Kelola Lokasi Kerja (Banyak Lokasi)
              </CardTitle>
              <CardDescription className="text-xs">
                Daftar semua unit/cabang lokasi kerja yang dapat di-assign ke pegawai.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              {!locLoading && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  {locations.length} Lokasi
                </span>
              )}
              <Button
                size="sm"
                onClick={() => setShowAddLoc(!showAddLoc)}
                className="h-9 gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Lokasi
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {locMessage && (
            <div className="border-b border-slate-100 p-4">
              <div
                className={cn(
                  'rounded-xl border px-3 py-2 text-sm',
                  locMessage.type === 'error'
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700',
                )}
              >
                {locMessage.text}
              </div>
            </div>
          )}

          {/* Form Tambah Lokasi Baru */}
          {showAddLoc && (
            <form
              onSubmit={handleAddLocation}
              className="space-y-3 border-b border-teal-100 bg-teal-50/40 p-4"
            >
              <h3 className="text-[11px] font-bold tracking-wide text-teal-900 uppercase">
                Tambah Lokasi Kerja Baru
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                <div className="space-y-1">
                  <Label
                    htmlFor="locName"
                    className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                  >
                    Nama Lokasi
                  </Label>
                  <Input
                    id="locName"
                    placeholder="Contoh: Gedung B, Klinik"
                    value={newLocName}
                    onChange={(e) => setNewLocName(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 bg-white text-xs font-semibold shadow-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="locLat"
                    className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                  >
                    Latitude
                  </Label>
                  <Input
                    id="locLat"
                    type="number"
                    step="0.0000001"
                    placeholder="-6.917464"
                    value={newLocLat}
                    onChange={(e) => setNewLocLat(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold shadow-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="locLng"
                    className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                  >
                    Longitude
                  </Label>
                  <Input
                    id="locLng"
                    type="number"
                    step="0.0000001"
                    placeholder="107.619123"
                    value={newLocLng}
                    onChange={(e) => setNewLocLng(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold shadow-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="locRad"
                    className="text-[11px] font-bold tracking-wide text-slate-600 uppercase"
                  >
                    Radius (meter)
                  </Label>
                  <Input
                    id="locRad"
                    type="number"
                    min={1}
                    value={newLocRadius}
                    onChange={(e) => setNewLocRadius(e.target.value)}
                    className="h-9 rounded-xl border-slate-300 bg-white font-mono text-xs font-semibold shadow-xs"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddLoc(false)}
                  className="h-8 rounded-xl border-slate-300 bg-white text-xs font-semibold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={locSaving}
                  className="h-8 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {locSaving ? 'Menyimpan...' : 'Simpan Lokasi'}
                </Button>
              </div>
            </form>
          )}

          {/* Tabel Daftar Lokasi */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="border-b border-teal-100 bg-gradient-to-r from-teal-50/80 to-emerald-50/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-16 text-center">ID</TableHead>
                  <TableHead>Nama Lokasi</TableHead>
                  <TableHead>Koordinat (Lat, Lng)</TableHead>
                  <TableHead className="text-center">Radius</TableHead>
                  <TableHead className="w-28 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {locLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      Memuat daftar lokasi...
                    </TableCell>
                  </TableRow>
                ) : locations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      Belum ada lokasi kerja tambahan.
                    </TableCell>
                  </TableRow>
                ) : (
                  locations.map((loc) => {
                    const isEditing = editingLocId === loc.id;
                    if (isEditing) {
                      return (
                        <TableRow key={loc.id} className="bg-emerald-50/50">
                          <TableCell className="text-center font-mono text-xs font-bold text-slate-500">
                            #{loc.id}
                          </TableCell>
                          <TableCell>
                            <Input
                              value={editLocName}
                              onChange={(e) => setEditLocName(e.target.value)}
                              className="h-8 rounded-lg bg-white text-xs font-semibold"
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1.5">
                              <Input
                                type="number"
                                step="0.0000001"
                                value={editLocLat}
                                onChange={(e) => setEditLocLat(e.target.value)}
                                className="h-8 rounded-lg bg-white font-mono text-xs"
                              />
                              <Input
                                type="number"
                                step="0.0000001"
                                value={editLocLng}
                                onChange={(e) => setEditLocLng(e.target.value)}
                                className="h-8 rounded-lg bg-white font-mono text-xs"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Input
                              type="number"
                              value={editLocRadius}
                              onChange={(e) => setEditLocRadius(e.target.value)}
                              className="mx-auto h-8 w-24 rounded-lg bg-white text-center font-mono text-xs"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                onClick={saveEditLoc}
                                disabled={locSaving}
                                className="h-7 rounded-lg bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingLocId(null)}
                                className="h-7 rounded-lg px-2 text-xs"
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    }
                    return (
                      <TableRow key={loc.id} className="text-xs">
                        <TableCell className="text-center font-mono font-bold text-slate-500">
                          #{loc.id}
                        </TableCell>
                        <TableCell className="font-semibold text-slate-900">
                          {loc.name}
                        </TableCell>
                        <TableCell className="font-mono text-slate-600">
                          {Number(loc.latitude).toFixed(6)}, {Number(loc.longitude).toFixed(6)}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700">
                            {loc.radiusMeters} m
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEditLoc(loc)}
                            className="h-7 gap-1 rounded-lg border-teal-200 text-xs font-semibold text-teal-700 hover:border-teal-300 hover:bg-teal-50"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
