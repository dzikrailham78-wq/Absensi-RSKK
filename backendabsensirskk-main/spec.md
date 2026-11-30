# Spec Backend Absensi RSKK

Dokumen ini disusun dari pembacaan kode aktual (bukan asumsi dari DESIGN.md/PROJECT.md). Bagian akhir mencantumkan diskrepansi terhadap dokumen desain lama.

## Stack

NestJS 10, TypeScript strict, TypeORM 0.3.20 + mysql2 3.11, argon2 0.45 (hash password), sharp 0.35 (re-encode foto), Joi 17 (validasi env), class-validator 0.14, @nestjs/throttler 5.2, @nestjs/schedule 6.1, helmet 7.2. Storage: local disk (default) atau Cloudinary (`STORAGE_DRIVER=cloudinary`). Push: Firebase (opsional, Noop kalau env kosong). Integrity: Google Play Integrity (opsional, Noop kalau env kosong).

## Skema Database

| Tabel | Kolom kunci | Relasi |
|---|---|---|
| `employees` | id, nip(unique), name, position, password_hash(excluded), category_id(FK), work_location_id(FK), role(`employee`\|`admin`\|`unit_head`), fcm_token, active | → shift_categories, work_locations |
| `sessions` | id, employee_id(**unique** — single session), refresh_token_hash(sha256, excluded), device_info, ip, expires_at | → employees |
| `login_attempts` | nip(PK), failed_count, locked_until, updated_at | — |
| `shift_categories` | id, name(unique), scheduling_mode(`fixed`\|`rostered`) | — |
| `shift_templates` | id, category_id(FK), name, start_time, end_time, tolerance_in_min, crosses_midnight, active | → shift_categories |
| `work_locations` | id, name, latitude/longitude DECIMAL(10,7), radius_m | — |
| `employee_shifts` (roster) | id, employee_id(FK), template_id(FK), date, **unique(employee_id,date)** | → employees, shift_templates |
| `attendances` | id, employee_id(FK), employee_shift_id(FK), type(`in`\|`out`), work_type(`wfo`\|`dinas_luar`\|`wfh`), server_time/client_time, latitude/longitude, accuracy_m, distance_m, status(`ontime`\|`late`\|`early_leave`\|`outside_with_note`\|`incomplete`), note, integrity_flags(JSON), photo_url, synced_offline. **unique(employee_shift_id,type)** | → employees, employee_shifts |
| `daily_reports` | id, employee_id(FK), date, title, content, photos(JSON, max3), start_time/end_time, verified | → employees |
| `audit_logs` | id, actor_id, action, entity, entity_id, before/after(JSON), ip, at — append-only | — |
| `reminder_logs` | id, employee_id(FK), date, created_at. **unique(employee_id,date)** — dedup reminder push | → employees |

## Rute API (prefix `/api/v1`)

Guard global chain: `ThrottlerGuard` → `JwtAuthGuard` (skip kalau `@Public`) → `RolesGuard` (cek `@Roles`). Semua rute `/me/*` scoped ke `user.sub` dari JWT — tidak ada id employee dari client.

| Rute | Guard | Fungsi |
|---|---|---|
| `GET /health` | Public | DB ping, uptime, versi, status storage/integrity/notif |
| `POST /auth/login` | Public, throttle 10/60s | login |
| `POST /auth/refresh` | Public, throttle 10/60s | rotasi refresh token |
| `POST /auth/logout` | JWT | hapus session |
| `GET/PATCH /me` | JWT | profil sendiri, ganti password |
| `PATCH /me/fcm-token` | JWT | update token push |
| `GET/POST/PATCH/DELETE /me/daily-reports[/:id]` | JWT | laporan harian sendiri, foto max 3 |
| `GET /me/shifts?from&to` | JWT | roster sendiri (maks 31 hari) |
| `GET /me/shift-templates` | JWT | template shift kategori sendiri (self-select) |
| `POST /me/shifts/select` | JWT | pilih shift sendiri (kategori rostered) |
| `POST /attendances/check-in` `/check-out` | JWT | multipart foto + geo |
| `POST /attendances/sync` | JWT | batch offline (maks 10 item) |
| `GET /me/attendances` `/me/attendances/summary` | JWT | riwayat/rekap sendiri |
| `CRUD /admin/employees` (+reset-password) | `@Roles('admin')` | kelola pegawai |
| `CRUD /admin/categories` `/admin/shift-templates` `/admin/work-locations` | admin | master data |
| `GET/POST /admin/rosters`, `/bulk`, `/generate`, `DELETE /:employeeId/:date` | admin | kelola roster |
| `GET /admin/attendances`, `POST /:id/correct` | admin | review + koreksi (audited) |
| `GET /admin/daily-reports`, `PATCH /:id/verify` | admin | review + verifikasi |

## Auth

- **Login**: timing-safe (hash dummy kalau NIP tidak ada, agar durasi respons sama). Pesan error generik selalu `"NIP atau password salah"`.
- **Lockout**: 5 gagal / window 15 menit → lock 15 menit. Disimpan di tabel `login_attempts`, bukan memory.
- **JWT access**: 15 menit, HS256, payload `{sub, role}`, secret dari `JWT_SECRET` (Joi ≥32 char).
- **Refresh token**: format `<employeeId>.<64byte-hex>`, hanya hash sha256 disimpan. Rotasi tiap refresh. Reuse detection: hash tak cocok → session dihapus + `audit_logs` (`refresh_token_reuse`).
- **Single session**: unique constraint `sessions.employee_id` + upsert saat login/refresh — login baru langsung timpa session lama.
- **Role**: `employee` | `admin` | `unit_head`.

## Logic Absensi Inti

- **Resolusi shift**: roster hari ini diutamakan; kalau kosong dan jam Jakarta <12 dan shift kemarin `crossesMidnight`, pakai shift kemarin. Kalau masih kosong, **auto-assign** dari template aktif kategori pegawai yang jendelanya mencakup waktu sekarang (menulis baris `employee_shifts` baru).
- **Check-in**: jendela `shiftStart-60min..shiftEnd`; di luar itu → 422 (`Di luar jendela waktu check-in untuk shift ini`).
- **Check-out**: jendela `shiftEnd..shiftEnd+12h`; di luar itu → 422. Cron harian 20:00 UTC (03:00 WIB) menandai baris `in`-only yang lewat jendela jadi `incomplete`.
- **Status**: di luar radius → `outside_with_note` (wajib note). Check-in: bandingkan ke `shiftStart+tolerance` (`ontime`/`late`). Check-out: bandingkan ke `shiftEnd` (`early_leave` jika sebelum, else `ontime`).
- **Geofence**: haversine (`common/utils/geo.ts`) terhadap `work_locations` pegawai; wajib punya work_location, else 400.
- **Integrity flags** (JSON, informational, tidak pernah blokir): `timeDrift` (>5 menit), `mockLocation`, `accuracyZero`, `mockApps[]`, `speedAnomaly` (>150km/h vs absensi sebelumnya), `integrityVerdict`/`integrityFailed`/`integritySkipped` (Play Integrity, real check hanya kalau env lengkap), `offlineSync`.
- **Offline sync**: `/attendances/sync`, maks 10 item, diproses urut `clientTime`, tiap item independen (partial success), foto base64.
- **Uniqueness**: DB unique `(employee_shift_id, type)` jadi lapis kedua setelah cek service.

## Upload File

`image-processing.util.ts` cek magic bytes JPEG/PNG (bukan MIME/ekstensi client) → `sharp` re-encode (strip EXIF/GPS, cap 1280px, quality 80) → nama file `randomUUID()+'.jpg'`. Limit 5MB/file (`MAX_UPLOAD_BYTES`), daily-reports tambahan cap 3 foto/10MB total. `StoragePort` swap `LocalDiskStorage` (default) / `CloudinaryStorage` (`STORAGE_DRIVER=cloudinary`).

## Env (Joi, `src/config/env.validation.ts`)

Wajib: `DB_HOST/PORT/NAME/USER/PASSWORD`, `JWT_SECRET`(≥64 char — refresh token bukan JWT, jadi tidak ada `JWT_REFRESH_SECRET`). Opsional (feature-gate, default Noop/off): `CORS_ORIGIN` (comma-separated whitelist origin; kosong = CORS nonaktif), `STORAGE_DRIVER`+`PUBLIC_BASE_URL`/`CLOUDINARY_*`, `PLAY_INTEGRITY_PACKAGE_NAME`+`GOOGLE_APPLICATION_CREDENTIALS`, `FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY`, `SEED_PASSWORD`.

## HTTP hardening (`src/main.ts`)

`helmet()` aktif secara global. Body non-multipart (JSON/urlencoded) dibatasi eksplisit 100KB — upload foto (check-in/check-out, daily-report) tetap lewat multer dengan `MAX_UPLOAD_BYTES` (5MB/file) sendiri, tidak terpengaruh limit ini. CORS diaktifkan lewat `app.enableCors()` dengan whitelist dari `CORS_ORIGIN`; kalau env kosong, `origin: false` (semua request cross-origin ditolak).
