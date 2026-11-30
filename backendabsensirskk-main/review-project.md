# review-project.md — Backend vs UI (AbsensiRSKK) gap list

Compare source: `AbsensiRSKK/app/.../feature/{login,dashboard,absen,riwayat,statistik,kegiatan}` vs `backend/src/modules`.
No code changed yet — list only, per request. Confirm scope before implementing.

## 1. Missing: employee self-profile endpoint
UI need: DashboardScreen greeting card needs `namaLengkap`, `jabatan`, `unitKerja` (dashboard/DashboardScreen.kt:227-238).
Backend: `employees.controller.ts` is `@Roles('admin')` only, whole module admin-scoped. No `GET /me` for the logged-in employee.
Gap: add `GET /me` (or `/employees/me`) returning own employee record. `jabatan`/`unitKerja` fields don't exist on `Employee` entity either — check entity, may need to add or map to existing category/location relation.

## 2. Missing: self-service change password
UI: DashboardScreen `GantiPasswordTab` (dashboard/DashboardScreen.kt:605-671) — old password + new password + confirm.
Backend: only `POST /admin/employees/:id/reset-password` (admin resets anyone, no old-password check). No employee-facing change-password route.
Gap: add `PATCH /me/password` (verify old password, then update) — different from admin reset-password flow.

## 3. Absen screen: manual "Jenis Kerja" / "Shift" picker doesn't match backend model
UI: AbsenScreen lets employee pick `workTypes = [WFO, Dinas Luar, WFH]` and `shifts = [Normal, Shift 1, Shift 2, Shift 3]` as pill chips before check-in (feature/absen/AbsenScreen.kt:107-108, 340-394).
Backend: shift is roster-driven — `employeeShiftId` resolved server-side from `GET /me/shifts` (assigned per date by admin), not chosen by employee at check-in time (`check-in.dto.ts` has no shift/workType field at all — only lat/lng/accuracy/clientTime/note/mockLocation/integrityToken/mockAppsDetected).
Gap: either (a) drop the manual pickers and have AbsenScreen call `GET /me/shifts` to show today's assigned shift read-only, or (b) if "Jenis Kerja" (WFO/WFH/Dinas Luar) is a real product need or geofence-outside classification, that's not modeled anywhere in `Attendance` entity/DTO — needs backend decision first. Recommend (a): matches existing "outside_with_note" status design (PROJECT.md: "luar radius wajib keterangan").

## 4. Kegiatan (daily activity) screen is a different shape than the backend "daily report"
UI `Kegiatan` model (feature/kegiatan/KegiatanScreen.kt:89-98): `judul`, `deskripsi`, `tanggal`, `jamMulai`, `jamSelesai`, `terverifikasi` (bool), `foto` (1 photo), multiple activities per day, edit/delete.
Backend `daily-reports` module: one report per employee per `date`, single free-text `content` field (10–10000 chars), no title, no start/end time, no photo, no verification flag, `PUT :date` upserts (one per date, not a list) (`create-daily-report.dto.ts`, `update-daily-report.dto.ts`).
Gap is the largest one — two different data models:
- no `title`/`judul` field
- no `jamMulai`/`jamSelesai` (time range) fields
- no photo upload (PROJECT.md scope note says "foto opsional maks. 3" — not implemented in DTO/entity at all, check `daily-reports/entities`)
- no per-item verification status — PROJECT.md scope says admin does "koreksi manual dengan audit log" on attendance, not on daily reports
- data model is 1-per-date, UI wants N-per-date (multiple activities same day)
Recommend: decide product-side whether daily-reports becomes multi-entry per day with title/time-range/photo/verified fields, or Kegiatan UI gets simplified to match the existing single free-text-per-day report. This needs a decision before any backend change — it's a schema change, not a wire-format tweak.

## 5. Riwayat / DetailAbsensi screen field mapping (mostly compatible, note fields)
UI `RiwayatItem`/`DetailAbsensiData` wants: jamMasuk, jamKeluar, jenis (WFO/WFH/Dinas Luar — see #3), shift, telat/statusHadir, lokasiMasuk, lokasiPulang (human-readable place names), keterangan, foto masuk + foto pulang.
Backend `GET /me/attendances?month=` returns `Attendance` rows keyed by type in/out — has status/note/photoUrl/lat/lng but:
- no human-readable location label (only lat/lng) — UI shows "RSKK Jawa Barat – Gerbang Utama"; would need to resolve against `work_locations` name, or UI just reverse-geocodes/labels client-side
- `jenis` (WFO/WFH/Dinas Luar) again not present — depends on #3 resolution
Otherwise the in/out pair + status + photoUrl maps fine.

## 6. Statistik screen — no backend support at all
UI wants monthly aggregates: hadir count, totalHariKerja, menitKerja worked, targetMenit.
Backend: no statistics/summary endpoint anywhere (`grep` for aggregate endpoints found none). Everything is currently dummy data in the screen (`ponytail:` comment already marks it as such).
Gap: needs a new `GET /me/attendances/summary?month=` (or similar) that aggregates from `attendances` + roster, computing worked minutes from in/out pairs and target minutes from assigned shift durations.

## 7. Login screen — matches
`nip` + `password` fields match `LoginDto` (nip, password, deviceInfo). UI doesn't currently send `deviceInfo` (required, non-optional in DTO) — client-side gap, not backend, but flag it: login call will 400 without it.

---

## Suggested priority if approved
1. `GET /me` employee profile (small, unblocks dashboard) + `PATCH /me/password` (small, security-sensitive — do carefully, not lazily).
2. `GET /me/attendances/summary` for Statistik (medium — aggregation logic).
3. Absen screen: drop manual work-type/shift pickers, wire to `GET /me/shifts` (UI-side mostly, confirms backend already sufficient).
4. Kegiatan: needs a product decision first (schema shape), then backend + UI rework together — biggest item, don't start without sign-off on the target shape.
