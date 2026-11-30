# Refactor: Self-Service Work Mode + Shift Selection

Status: CONFIRMED — siap dikerjakan.

## Kenapa

Sekarang absen wajib ada baris `employee_shifts` yang admin bikinin duluan
(`bulkAssign` manual per kategori `rostered`, atau `generateRoster` otomatis
per bulan buat kategori `fixed`). Mau diubah: pegawai pilih sendiri pas mau
absen — `work_mode` (WFO / Dinas Luar / WFH) lalu `shift template` (Normal,
Gizi 1, Perawat 1, dst). Admin tetep yang bikin/kelola daftar shift
template — cuma gak perlu assign ke pegawai+tanggal tertentu lagi. Kejujuran
pegawai jadi pegangan; sistem cuma nyatet, kepegawaian yang tindak lanjut
kalau ada kejanggalan di log.

## Flow baru

```
Check-in:
  → pilih work_mode: WFO | DINAS_LUAR | WFH
  → pilih shift (list shift_templates aktif, DIBATASI ke kategori pegawai — lihat "Keputusan kategori")
  → isi lokasi (GPS wajib) + foto selfie (wajib, semua work_mode, semua kondisi)
  → submit → server upsert employee_shifts (employeeId, tanggal, templateId)

Check-out:
  → pilih work_mode saja (TIDAK pilih shift lagi — lihat "Kasus shift crossing midnight")
  → isi lokasi + foto selfie
  → submit → server cari employee_shifts yang sudah ada (read-only)
```

## Kenapa nge-reuse `employee_shifts`, bukan bikin tabel baru

Ladder rung 2: tabel ini udah ada, punya unique index `(employeeId, date)`,
dan `attendances.employee_shift_id` udah FK ke situ (dipakai buat cegah
check-in/check-out dobel per shift per hari — index unique
`(employeeShiftId, type)`). Ganti caranya diisi (dulu admin nulis duluan,
sekarang auto-upsert pas pegawai pilih shift) jauh lebih murah daripada
bongkar skema `attendances` + semua logic yang udah nempel di situ
(`attendance-window.logic.ts`, `attendance-status.logic.ts`,
`attendances-cron.logic.ts`, unit test-nya).

## Kasus shift crossing midnight (dikonfirmasi via tanya-jawab)

Shift malem, misal 22:00–06:00, `crossesMidnight=true`. Check-in jam 22:00
tanggal N, check-out jam 06:00 udah tanggal N+1.

**Kalau checkout ikut pilih shift & upsert ulang** (rencana awal, salah):
upsert bakal pakai `referenceDate` = tanggal N+1 → bikin row BARU tanggal
N+1, bukan nyambung ke row tanggal N dari check-in. Rusak: unique index
`(employeeId, date)` kepisah jadi dua shift beda hari padahal satu shift
yang sama, checkout keliatan "shift baru" bukan penutup shift yang tadi.

**Fix (sudah dipakai di sistem lama, tinggal dipertahankan):**
`attendance-window.logic.ts` punya `resolveEffectiveShift` yang justru
didesain buat ini — kalau tanggal hari-ini belum ada row DAN sekarang masih
sebelum jam 12 siang WIB DAN shift kemarin `crossesMidnight`, jatuh balik
ke row kemarin. Jadi pembagian tugas:

- **Check-in** → boleh upsert (`resolveOrCreateEmployeeShift`), karena di
  situlah shift instance itu pertama kali "lahir".
- **Check-out** → TETAP read-only lookup (`resolveEffectiveShiftOrThrow`
  yang lama, tidak diubah), gak upsert apa pun. Cuma nyari row yang udah
  dibikin check-in, lewat fallback tanggal-hari-ini-atau-kemarin yang
  sudah ada. Kalau gak ketemu → error "belum check-in" (perilaku existing).

Konsekuensi ke DTO: `templateId` cuma ada di request check-in, TIDAK ada di
request check-out. `workMode` ada di keduanya (boleh beda, misal check-in
WFO check-out Dinas Luar — itu masuk akal & masing-masing event dicatat
independen).

## Perubahan konkret

**Migration baru:**
- `attendances.work_mode` enum(`wfo`,`dinas_luar`,`wfh`), NOT NULL, default
  tidak perlu (isi eksplisit tiap insert).

**DTO:**
- `check-in.dto.ts`, `sync-attendance.dto.ts` (item type `in`): tambah
  `workMode` + `templateId`.
- `check-out.dto.ts`, `sync-attendance.dto.ts` (item type `out`): tambah
  `workMode` saja.

**`attendances.service.ts`:**
- **Check-in path**: `resolveEffectiveShiftOrThrow` diganti jadi
  `resolveOrCreateEmployeeShift(employeeId, templateId, referenceDate)`:
  ambil `employee.categoryId`, validasi `templateId` ada, `active = true`,
  DAN `template.categoryId === employee.categoryId` (gak cocok → 400, gak
  boleh lintas kategori), lalu
  `employeeShiftRepository.upsert({employeeId, templateId, date}, {conflictPaths:['employeeId','date']})`.
- **Check-out path**: tetap `resolveEffectiveShiftOrThrow` lama (read-only,
  fallback ke kemarin kalau `crossesMidnight`) — lihat bagian midnight di
  atas kenapa ini wajib dipisah dari check-in.
- `persist(...)`: simpan `workMode` ke kolom baru (di kedua path).
- Radius/GPS: tidak berubah — tetap wajib dihitung & disimpan di semua
  work_mode. `attendance-status.logic.ts` tidak disentuh.

**Endpoint baru — `GET /me/shift-options`** (`me-shifts.controller.ts` +
`RosterService`): dropdown pemilihan shift di app butuh daftar template
buat kategori pegawai yang login. Reuse pola `myShifts` yang udah ada
(scoped ke `user.sub`, employee lookup categoryId, lalu
`templateRepository.find({where:{categoryId, active:true}})`). Tidak buat
controller/module baru — nempel di controller & service yang sudah ada.

**Admin roster (`roster.service.ts`, `roster.controller.ts`):**
- `bulkAssign` jadi gak dipakai lagi buat alur check-in normal (karena
  pegawai udah self-assign). Tetap dibiarkan hidup — dipakai kalau
  admin/kepegawaian mau nyatet rencana shift di depan buat keperluan
  laporan/planning. Kalau ternyata gak kepake sama sekali, baru dihapus —
  jangan dihapus sekarang atas dugaan.
- `generateRoster` (kategori `fixed`) — sama, dibiarkan, evaluasi
  belakangan.

## Keputusan — kategori (FINAL)

Dipilih opsi **strict by category**: shift yang muncul buat dipilih pegawai
cuma yang `shift_templates.category_id = employees.category_id` dia.
Endpoint list-shift-pilihan wajib filter pakai `req.user.sub` → employee →
`categoryId`, bukan terima `categoryId` dari body/query client (employee
gak boleh nyari shift kategori lain lewat parameter — sama aturan self-scope
yang udah ada di CLAUDE.md §Keamanan poin 6).

## Yang TIDAK berubah (dikonfirmasi tetap)

- Foto selfie + GPS wajib di semua kondisi, semua work_mode.
- Status `ontime`/`late`/`early_leave` tetap dihitung sama seperti sekarang.
- `attendance-status.logic.ts`, `attendance-window.logic.ts`,
  `speed-anomaly.logic.ts`, cron auto-`incomplete` — tidak disentuh.
- Deteksi integrity (mock location, mock apps, time drift, speed anomaly)
  tidak berubah.

## Test yang perlu ditambah/diupdate

- `attendances.service.spec.ts`: upsert `employee_shifts` baru di
  check-in; tolak kalau `templateId` bukan kategori pegawai; check-out
  shift malem (lintas tanggal) tetap nyambung ke row check-in yang benar,
  bukan bikin row baru.
- Unit test kecil buat `resolveOrCreateEmployeeShift` (template
  invalid/nonaktif/beda kategori harus ditolak).

## Next step

Eksekusi: migration → DTO → service → endpoint `/me/shift-options`, satu
commit per lapisan biar gampang di-review.
