# Postman — Absensi Backend

## Import

1. Postman → Import → pilih `postman/absensi-backend.postman_collection.json`.
2. Buka collection → tab Variables → set `base` sesuai port server lokal (default `http://localhost:3001/api/v1`; kalau `npm run start:dev` jalan di port lain, misal 3000, ubah jadi `http://localhost:3000/api/v1`).
3. `accessToken` dan `refreshToken` biarkan kosong — otomatis terisi setelah request Login berhasil (lihat tab Tests pada request Login/Refresh).

## Siapkan akun test

Butuh akun dengan password yang kamu tahu. Dua opsi:

```bash
npm run seed                    # perlu SEED_PASSWORD di .env — buat ADM0001 + EMP0001
# atau
npm run create-user -- --nip=EMP0002 --name="Test User" --password=<password min 8 char> --role=employee
```

Isi `nip`/`password` di body request Login sesuai akun yang kamu buat.

## Urutan uji M2 lengkap

Jalankan berurutan, jeda antar-step tidak masalah kecuali disebutkan:

1. **Health** (folder Auth) — pastikan `status: ok`, `db: up` sebelum lanjut.
2. **Login** (folder Auth) — isi nip/password akun test, Send. Cek 200 + `accessToken`/`refreshToken` tersimpan otomatis ke collection variable (lihat panel Postman console kalau mau lihat log).
3. **Test Scenarios → A. Login Wrong Password** — kirim manual 5x (password salah) → tiap kali 401 pesan generik. Kirim ke-6 → 429 lockout. Coba sekali lagi dengan password BENAR → tetap 429 (lockout tidak bisa dilewati). *Catatan: ini mengunci NIP tsb 15 menit — pakai NIP lain dulu untuk lanjut ke step berikut, atau tunggu/reset manual tabel `login_attempts`.*
4. **Refresh** (folder Auth, pakai akun/NIP yang belum kena lockout) — Send, cek 200 + refreshToken baru berbeda dari sebelumnya (rotation).
5. **Test Scenarios → B. Refresh Token Reuse** — ikuti langkah di description request: login ulang, refresh sekali (dapat token B), lalu coba refresh pakai token LAMA (token A, sebelum rotate) → 401. Verifikasi token B pun ikut mati (reuse men-invalidate seluruh sesi). Cek tabel `audit_logs` untuk entri `refresh_token_reuse`.
6. **Single session** (manual, belum ada request khusus): Login pakai `deviceInfo: "deviceA"` → catat refreshToken A. Login lagi dengan NIP sama, `deviceInfo: "deviceB"` → catat refreshToken B. Coba Refresh pakai token A → 401 (device A mati karena device B login). Refresh pakai token B → 200 (device B tetap aktif).
7. **Logout** (folder Auth) — pakai access token yang masih hidup, Send → 204. Coba Refresh pakai refresh token yang barusan aktif → 401 (sesi sudah dihapus).
8. **Test Scenarios → C. Logout Without Authorization Header** — Send tanpa login dulu (atau setelah logout) → 401, guard menolak sebelum masuk logic.

## Urutan uji M3 lengkap (master data + roster)

Login dulu sebagai **admin** (folder Auth → Login, isi nip ADM0001) sebelum menyentuh folder Admin - Master Data / Admin - Roster — semua endpoint di situ butuh role admin (403 kalau login pakai akun employee).

1. **Admin - Master Data → Categories - List** — pastikan kategori seed (Office=fixed, Gizi=rostered) muncul.
2. **Categories - Create** — buat kategori baru, id otomatis tersimpan ke `{{categoryId}}`. Coba Send lagi dengan nama sama → 409 (nama unik).
3. **Shift Templates - Create** — pakai `{{categoryId}}` dari step 2, buat template `startTime > endTime` TANPA `crossesMidnight` dulu → 400. Ubah body pakai contoh di description (22:00-06:00, `crossesMidnight: true`) → 201, id tersimpan ke `{{templateId}}`.
4. **Work Locations - Create** — buat lokasi, id tersimpan ke `{{workLocationId}}`.
5. **Employees - Create** — buat pegawai baru pakai `{{categoryId}}`/`{{workLocationId}}` dari atas, id tersimpan ke `{{employeeId}}`. Coba Send lagi dengan NIP sama → 409.
6. **Employees - Reset Password** — reset password `{{employeeId}}`, lalu login manual (folder Auth) pakai NIP pegawai itu + password baru untuk pastikan berhasil.
7. **Admin - Roster → Bulk Assign** — assign `{{employeeId}}` ke `{{templateId}}` tanggal tertentu → `{ succeeded: 1, failed: [] }`. Kirim ulang body yang SAMA (employeeId+date sama, templateId beda) → tetap succeeded (upsert/replace), cek `audit_logs` ada entri `roster.reassign`.
8. **Bulk Assign** lagi dengan `templateId` dari kategori LAIN (mismatch kategori employee vs template) → `succeeded: 0`, `failed[0].reason` = "Template bukan dari kategori employee ini". Partial success: coba array 2 item (satu valid satu invalid) → `succeeded: 1`, `failed` isi 1 item, HTTP tetap 201 (cek `body.failed`, bukan status code, untuk tahu kegagalan per-item).
9. **List Roster** — filter `categoryId={{categoryId}}` dari step 2, cek entri roster step 7-8 muncul dengan employee+template ter-embed (password_hash tetap tidak ada).
10. **Generate (fixed category)** — pakai kategori `fixed` dengan tepat 1 template aktif (mis. Office dari seed, categoryId=1). Cek response `{ createdCount, skippedExistingCount, employeeCount, businessDayCount }`, lalu List Roster untuk pastikan tanggal Sabtu/Minggu di rentang itu TIDAK muncul. Generate lagi dengan rentang tanggal yang tumpang-tindih → `skippedExistingCount` > 0 (tidak menimpa).
11. **Generate** dengan kategori `rostered` (mis. Gizi) → 400 (bukan fixed). Generate dengan kategori fixed tapi template aktifnya 0 atau >2 → 400 dengan pesan jelas jumlah template.
12. **Delete Roster Entry** — hapus salah satu entri dari step 7, cek 200. Delete lagi entri yang sama → 404.
13. **Me → My Shifts** — login ulang (folder Auth) pakai NIP pegawai `{{employeeId}}` (BUKAN admin), lalu Send My Shifts dengan rentang yang mencakup roster yang sudah dibuat → cuma roster pegawai itu yang muncul. Coba rentang > 31 hari → 400.
14. **Scoping check**: buat pegawai kedua (Employees - Create, NIP beda), assign kategori sama, bulk-assign roster ke pegawai kedua di tanggal lain. Login sebagai pegawai kedua, Send My Shifts → HANYA melihat roster miliknya sendiri, tidak melihat roster pegawai pertama walau satu kategori.

## Urutan uji M4a lengkap (check-in/check-out)

Butuh employee yang punya roster HARI INI. `npm run seed` sudah assign EMP0001 ke kategori Office + roster hari ini otomatis (lihat `src/database/seed.ts`). Field `photo` di semua request Attendance harus diisi manual — klik field itu di tab Body, pilih file JPEG/PNG asli dari komputer (Postman tidak bisa auto-attach file lewat import).

1. Login sebagai **EMP0001** (folder Auth → Login).
2. **Attendance → Check-In** — isi field photo, koordinat contoh di body sudah pas di lokasi Kantor Pusat seed (dalam radius 100m). Send → 201, `status` ontime/late tergantung jam saat ini vs jendela shift (Office 08:00-16:00 toleransi 15 menit).
3. **Test Scenarios → F. Double Check-In** — Send lagi (isi photo lagi) untuk shift yang sama → 409.
4. **Attendance → Check-Out** — isi photo, koordinat sama → 201, `status` early_leave (kalau sebelum 16:00) atau ontime.
5. **Me → My Attendances** dengan `month` bulan ini → muncul 2 baris (in + out) milik EMP0001 saja.
6. **Test Scenarios → D. Check-In Outside Radius Without Note** — perlu employee LAIN yang belum check-in hari ini (buat via Employees - Create + assign kategori/lokasi + generate/bulk-assign roster hari ini, atau `npm run create-user`). Isi photo, koordinat jauh, note kosong → 400.
7. **Test Scenarios → E. Check-In Outside Radius With Note** — request sama persis tapi isi note → 201, `status: outside_with_note`, `distanceM` gede.
8. **Test Scenarios → G. Check-In With mockLocation=true** — employee lain lagi yang belum check-in, `mockLocation=true` → 201 (TETAP tercatat) + `warning: true`. Cek `integrity_flags` di DB.
9. Coba `accuracyM` > 100 di request manapun → 422 "Akurasi GPS buruk". Coba `accuracyM=0` → tetap 201 tapi `integrity_flags` berisi `accuracyZero: true`.
10. Coba check-in dengan employee yang TIDAK punya roster hari ini → 404 "Tidak ada jadwal shift untuk hari ini".

Catatan device lokal: kalau `STORAGE_DRIVER=local` (default dev), URL foto di response/DB berbentuk `http://localhost:<PORT>/uploads/<uuid>.jpg` — buka langsung di browser untuk verifikasi foto ke-upload & ke-strip metadata-nya (selalu keluar sebagai JPEG walau upload PNG).

## Urutan uji M4b lengkap (integrity flags, offline sync, cron, admin review)

Play Integrity verdict TIDAK bisa dites lewat Postman tanpa project Google beneran — di dev, `PLAY_INTEGRITY_PACKAGE_NAME`/`GOOGLE_APPLICATION_CREDENTIALS` biasanya kosong sehingga server otomatis pakai NoopVerifier (lihat `.env.example`). Kirim `integrityToken` apa saja di Check-In → hasilnya selalu `integrity_flags.integritySkipped: true`, TANPA `warning: true` (skip bukan sinyal mencurigakan).

1. **Siapkan base64 foto kecil** untuk request Sync: `base64 -w0 foto.jpg > foto.b64` (Linux) lalu tempel isinya ke field `photoBase64`.
2. **Attendance → Sync** — isi 1 item type `in`, `clientTime` beberapa jam ke belakang (hari ini, dalam jendela shift Office 08:00-16:00 WIB), `photoBase64` dari langkah 1. Send → 201, `{ succeeded: 1, failed: [] }`.
3. Cek di DB: `SELECT type,status,synced_offline,integrity_flags FROM attendances;` — `synced_offline=1`, `integrity_flags` berisi `offlineSync: true` dan (karena clientTime jauh dari waktu sync) `timeDrift: true`.
4. **Sync lagi** dengan item yang SAMA persis (clientTime, type sama) → `{ succeeded: 0, failed: [{index:0, reason:"Sudah check-in untuk shift ini"}] }` — partial-fail reporting, HTTP tetap 201.
5. **Uji mockAppsDetected**: tambah field `mockAppsDetected: ["com.fake.gps"]` (array asli di JSON body, bukan string) ke item Sync type `out` (clientTime beda dari check-in) → sukses, `integrity_flags.mockApps` berisi array itu, response check-in/out biasa (bukan sync) akan punya `warning: true`.
6. **Uji speed anomaly**: Sync 2 item berurutan dengan `clientTime` selisih beberapa menit tapi koordinat ratusan km berbeda (misal Jakarta -6.2,106.8 lalu Bandung -6.9,107.6) → item kedua kena `integrity_flags.speedAnomaly: {kmh, prevAttendanceId}`.
7. **Admin - Attendances → List Flagged** (login admin dulu) — `flagged=true` cuma nampilin baris yang `integrity_flags` ada isinya (termasuk yang cuma `integritySkipped`/`offlineSync`, itu memang tersimpan sebagai metadata walau gak nge-warning ke user).
8. **Admin - Attendances → Correct** — ambil `id` dari hasil List Flagged, PATCH status jadi `ontime` + note alasan koreksi. Cek `audit_logs` action `attendance.correct` ada `before`/`after` status lengkap.
9. **Cron incomplete** (gak ada endpoint manual — jalan otomatis 03:00 WIB tiap hari via `@nestjs/schedule`): untuk uji manual tanpa nunggu jadwal, jalankan lewat `ts-node`/nest REPL memanggil `AttendancesCronService.markIncompleteShifts()`, atau tunggu jadwal asli di server yang nyala terus. Efeknya: baris `in` yang gak punya `out` dan jendela check-out-nya (`end_time + 12 jam`) udah lewat → `status` jadi `incomplete`, tercatat di `audit_logs` action `attendance.mark_incomplete` dengan `actor_id: null` (sistem, bukan admin). Jalanin dua kali berturut-turut → efek kedua nihil (idempotent, cek gak ada audit_logs entry dobel).

## Urutan uji M5 lengkap (laporan harian + FCM reminder)

Login sebagai EMPLOYEE (EMP0001) dulu.

1. **Daily Reports → Create (multipart)** — isi `date` hari ini, `content` bebas ≥ 10 karakter, field `photos` opsional (maks 3 file JPEG/PNG asli, pipeline validasi/re-encode sama dengan selfie absen). Send → 201, respon berisi `photos` array URL.
2. **Test Scenarios → H** — `date` masa depan → 400.
3. **Test Scenarios → I** — kirim Create lagi dengan `date` sama → 409, pesan mengarahkan pakai PUT.
4. **Daily Reports → Edit (PUT, tanpa cutoff)** — ganti `content` dan/atau attach `photos` baru (array baru MENGGANTIKAN semua foto lama). Bisa kapan saja, tidak ada cutoff (Test Scenarios → J). Tanpa perubahan apa pun → 400; tanggal yang belum ada laporannya → 404.
5. **Daily Reports → Riwayat (bulan)** — `month` bulan ini → hanya laporan milik pegawai yang login.
6. **Admin - Daily Reports → List** (login admin) — filter `date`/`categoryId`; respon `{ reports, notSubmitted }`. `notSubmitted` = pegawai yang punya roster tanggal itu tapi belum mengisi (hanya terisi kalau `date` diberikan).
7. **Daily Reports → FCM Token (PATCH)** — simpan token device → 204. Reminder push jalan via cron tiap jam menit 0: shift berakhir dalam 1 jam terakhir + belum ada laporan tanggal shift dimulai (crosses_midnight menempel ke tanggal mulai) → push "Jangan lupa isi laporan kegiatan hari ini", maks 1x per (pegawai, tanggal) via tabel `reminder_logs`. Tanpa env `FIREBASE_*` lengkap, NoopNotification aktif (tidak ada push, hanya log debug) — set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` untuk push beneran.

## Reset state manual (kalau perlu ulang testing)

```sql
DELETE FROM daily_reports;
DELETE FROM reminder_logs;
DELETE FROM attendances;
DELETE FROM login_attempts;
DELETE FROM sessions;
-- hati-hati urutan FK (RESTRICT) kalau mau reset roster/master data:
DELETE FROM employee_shifts;
DELETE FROM shift_templates;
DELETE FROM shift_categories;
DELETE FROM work_locations;
```

Jalankan lewat adminer (`http://localhost:8080` saat `docker compose up`) atau `docker exec` ke container MySQL.
