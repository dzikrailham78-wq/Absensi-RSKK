# Backend Aplikasi Absensi

Backend NestJS 10 + TypeScript untuk aplikasi absensi karyawan. Konteks lengkap: `PROJECT.md`, `DESIGN.md`, `CLAUDE.md`.

## Menjalankan (dev)

```bash
cp .env.example .env          # isi DB_PASSWORD, DB_ROOT_PASSWORD, JWT_SECRET (>=64 char, mis. `openssl rand -hex 64`)
docker compose -f docker/docker-compose.yml --env-file .env up -d   # MySQL 8 + adminer (localhost:8080)
npm install
npm run migration:run
npm run start:dev
```

Cek health (status, koneksi DB, versi, driver storage/integrity/notification aktif — tanpa info sensitif):

```bash
curl http://localhost:3000/api/v1/health
```

Seed data dev (akun admin + 1 pegawai dengan roster hari ini, untuk langsung coba semua fitur lewat Postman):

```bash
npm run seed
```

Import `postman/absensi-backend.postman_collection.json` ke Postman, isi variable `base=http://localhost:3000/api/v1`, ikuti urutan uji M2–M6 di `postman/README.md` untuk mencoba semua fitur (auth, master data, roster, absensi, laporan harian + FCM reminder, review admin) dari nol.

## Perintah

```bash
npm run start:dev              # dev server + watch
npm run migration:generate --name=NamaMigration
npm run migration:run
npm run migration:revert
npm test                       # unit
npm run test:e2e               # e2e — butuh DB dev hidup (docker compose up)
npm run lint
```

## Integrasi opsional (via env)

- **Cloudinary** (`CLOUDINARY_*`, `STORAGE_DRIVER=cloudinary`) — default local disk (`uploads/`).
- **Play Integrity** (`PLAY_INTEGRITY_PACKAGE_NAME` + `GOOGLE_APPLICATION_CREDENTIALS`) — default skip (NoopVerifier).
- **FCM push reminder laporan harian** (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) — default skip (NoopNotification). Cron tiap jam menit 0 mengirim reminder ke pegawai yang shift-nya berakhir ≤ 1 jam lalu dan belum mengisi laporan (maks 1x per pegawai per tanggal, tercatat di `reminder_logs`).

## Milestone selesai (M1–M6)

Auth (login/refresh/lockout/single-session) → master data & roster → absensi check-in/out (GPS, foto, integrity flags, offline sync) → laporan harian + FCM reminder → admin review/koreksi + audit log lengkap + hardening (helmet, throttle, health diperluas, request logging, graceful shutdown). Detail per milestone: `PROJECT.md`. Kontrak API & skema DB: `DESIGN.md`.

## Perlu diperbaiki

Ditemukan saat audit kode vs `DESIGN.md`/`PROJECT.md`. Status per Agustus 2026:

1. ~~Jendela waktu check-in belum ditegakkan~~ — **selesai**: check-in sekarang ditolak (422) di luar `checkInStart..checkInEnd`, simetris dengan check-out.
2. ~~`app.enableCors()` belum dipanggil~~ — **selesai**: CORS aktif di `main.ts` dengan whitelist dari env `CORS_ORIGIN` (comma-separated; kosong = CORS nonaktif, tidak ada origin cross-site yang diizinkan).
3. ~~Belum ada limit body JSON global eksplisit~~ — **selesai**: `main.ts` set limit `json`/`urlencoded` eksplisit ke 100KB (upload foto lewat multer tidak terpengaruh, tetap pakai `MAX_UPLOAD_BYTES` sendiri).
4. ~~`JWT_REFRESH_SECRET` tidak dipakai~~ — **selesai**: dihapus dari `env.validation.ts` dan `.env.example`. Refresh token tetap berbasis random bytes + sha256 (bukan JWT), didokumentasikan di komentar schema.
5. ~~`JWT_SECRET` hanya enforce ≥32 karakter~~ — **selesai**: floor validasi dinaikkan ke ≥64 karakter di `env.validation.ts`.
6. **Belum selesai** — fitur yang sudah diimplementasi tapi belum masuk `DESIGN.md`/`PROJECT.md`: auto-assign shift fallback, self-service roster (`/me/shift-templates`, `/me/shifts/select`), field `work_type`, role `unit_head`, rute daily-reports pakai `:id`+`PATCH` (bukan `:date`+`PUT`). `PROJECT.md`/`DESIGN.md`/`CLAUDE.md` tidak ditemukan di repo ini — perlu dibuat/disinkronkan terpisah (lihat `spec.md` untuk kontrak API & skema DB versi terkini, ditulis dari kode aktual).

> **Catatan migrasi env**: kalau ada `.env` lama yang masih punya baris `JWT_REFRESH_SECRET`, boleh dihapus — tidak lagi divalidasi/dipakai. Pastikan `JWT_SECRET` di-generate ulang ke ≥64 karakter (mis. `openssl rand -hex 64`) sebelum deploy, karena Joi sekarang menolak secret <64 karakter.

## Deploy produksi

Lihat `DEPLOY.md` — AlmaLinux + MariaDB + Apache reverse proxy, checklist pre-production, generate secret.

## Struktur

Lihat `PROJECT.md` § Struktur Direktori.
