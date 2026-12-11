# DD-P0-FIX-02-REPORT — Web Auto-Streak

- **Task ID:** `DD-P0-FIX-02`
- **Priority:** `P0`
- **Scope:** Web Only (Isolated Bug Fix)
- **Previous Checkpoint:** `DD-P0-FIX-01` COMPLETED
- **Status:** `COMPLETED`

---

## 1. Root Cause

Pemeriksaan kode aktual pada aplikasi Web menemukan bahwa meskipun `GamificationState` memiliki field `streakDays` dan `lastActiveDate` serta UI (`HomeDashboard.tsx`, `MissionsView.tsx`) sudah merender nilai tersebut:

1. **Tidak ada engine transisi streak maupun pemanggilan update:** Seluruh handler aktivitas nyata di `src/App.tsx` (`handleSaveTransaction`, `handleCreateGoal`, `handleDepositGoal`, `handlePayDebt`, `handleSolveCase`, `handleCompleteQuiz`, `handleSolveEscapeRoom`, `handleFinishMiniBusiness`) tidak pernah membaca atau memperbarui `streakDays` dan `lastActiveDate`.
2. **Kurangnya guard validasi di beberapa handler state:** Handler seperti `handleSaveTransaction`, `handleCreateGoal`, dan `handleDepositGoal` belum menolak payload tidak valid di lapisan state sebelum memutasi state/XP.
3. **Edge case state awal post-wipe (`src/storage/localDb.ts:231-233`):** `wipeAllLocalData()` me-reset `streakDays: 0` sementara `lastActiveDate` mewarisi tanggal hari ini, sehingga logika streak yang hanya membandingkan `lastActiveDate === today` tanpa mengecek `streakDays === 0` berisiko mempertahankan `streakDays` di `0` pada aktivitas pertama.

---

## 2. Evaluasi Struktur Penyimpanan

Struktur `AppState.gamification` yang sudah ada (`streakDays: number`, `lastActiveDate: string`) **sudah cukup** untuk memisahkan tanggal kalender aktivitas harian pengguna (`gamification.lastActiveDate` berformat `YYYY-MM-DD`) dari tanggal akuntansi dan timestamp pembuatan transaksi (`transactions[].date`, `transactions[].createdAt`, `transactions[].updatedAt`). Oleh karena itu **tidak ada perubahan schema database maupun format backup** yang diperlukan.

---

## 3. Files Changed

| File | Jenis | Ringkasan Perubahan |
|---|---|---|
| `src/utils/streakEngine.ts` | Ditambahkan | Modul murni `streakEngine`: validasi tanggal kalender (`isValidCalendarDateISO`), ekstraksi tanggal lokal pengguna (`getLocalCalendarDateISO` berbasis `getFullYear/getMonth/getDate` atau IANA `Intl.DateTimeFormat`), selisih hari kebal DST (`diffCalendarDaysISO`), mesin transisi `updateStreakOnActivity`, serta `applyTransactionSaveToState` & `applyTransactionDeleteToState`. |
| `src/utils/streakEngine.test.ts` | Ditambahkan | 12 unit test deterministik (`node:test`) dengan controlled `Date` / fake clock mencakup seluruh skenario wajib + edge case timezone tengah malam non-WIB, DST, post-wipe `streakDays: 0`, dan past-date clock skew. |
| `src/App.tsx` | Diubah | Menghubungkan `applyTransactionSaveToState`, `applyTransactionDeleteToState`, dan `updateStreakOnActivity(..., getLocalCalendarDateISO())` ke seluruh aktivitas nyata yang valid + validasi input sebelum mutasi state; menjaga `handleClaimMission` (`DD-P0-FIX-01`), edit transaksi, hapus record, refresh/hydrasi, dan toggle tetap bebas dari mutasi streak. |
| `DD_TASK_QUEUE.md` | Diubah | Mencatat status **`DD-P0-FIX-02` Web Auto-Streak: DONE** pada baris `DD-P0-02` sambil tetap mempertahankan Android Mission Claim Guard, Android streak, dan penyelarasan XP sebagai `PENDING`. |
| `DD_IMPLEMENTATION_ROADMAP.md` | Diubah | Memperbarui deliverable #2 Fase 0 untuk menandai `DD-P0-FIX-02` DONE tanpa menandai pekerjaan Android/XP sebagai selesai. |
| `DD-P0-FIX-02-REPORT.md` | Ditambahkan | Laporan hasil implementasi dan verifikasi tugas ini. |

---

## 4. Aturan Streak & Penanganan Timezone yang Diterapkan

### Kriteria Aktivitas Harian Valid
- **Menambah streak (maksimal +1 per tanggal kalender lokal):**
  - Mencatat transaksi baru yang valid (`!data.id`, `amount > 0`, `type` valid, `category` non-empty, `date` kalender valid)
  - Membuat savings goal baru yang valid (`handleCreateGoal`)
  - Melakukan deposit valid ke goal yang ada (`handleDepositGoal`)
  - Melakukan pembayaran utang/piutang valid (`handlePayDebt`)
  - Menyelesaikan Money Mystery baru (`handleSolveCase`)
  - Menyelesaikan kuis baru (`handleCompleteQuiz`)
  - Menyelesaikan Escape Room (`handleSolveEscapeRoom`) atau Mini Business (`handleFinishMiniBusiness`)
- **Ditolak / Tidak pernah mengubah streak:**
  - Klaim misi (`handleClaimMission` — tetap terisolasi pada `DD-P0-FIX-01`)
  - Edit transaksi lama (`data.id` ada — juga mempertahankan `createdAt` asli)
  - Hapus transaksi / goal / debt
  - Buka aplikasi, refresh halaman, hydrasi state, onboarding, navigasi, ubah profil/bahasa/tema, clear demo, wipe data
  - Aktivitas dengan input tidak valid / gagal disimpan

### Penanganan Tanggal Kalender Lokal & Timezone
- Menggunakan `getLocalCalendarDateISO()` (`getFullYear()`, `getMonth() + 1`, `getDate()`) — **bukan** pemotongan string timestamp UTC (`toISOString().slice(0, 10)`) dan **bukan** asumsi hardcode WIB (`+07:00`).
- Perbandingan hari antar tanggal lokal menggunakan `Date.UTC(y, m - 1, d) / 86_400_000` atas dua tanggal `YYYY-MM-DD` yang tervalidasi sehingga kebal terhadap perubahan jam Daylight Saving Time (23h/25h).
- Jika `activityDate < lastActiveDate` (tanggal sebelumnya / perjalanan lintas zona waktu ke barat / clock mundur), `updateStreakOnActivity` mengabaikan tanpa menambah maupun mereset streak (`past_date_ignored`).
- Jika `streakDays <= 0` atau `lastActiveDate` kosong/rusak (legacy state maupun state pasca-wipe), aktivitas valid pertama menormalkan dengan aman ke `streakDays = 1, lastActiveDate = activityDate`.

---

## 5. Verification & Test Results

Seluruh pengujian dijalankan setelah edit kode terakhir:

1. **Unit Tests (`npx tsx --test src/**/*.test.ts`):**
   - **56/56 tests PASS** (`0` fail, `0` cancelled, `0` skipped — 44 baseline test termasuk 8 test `missionClaimGuard.test.ts` + 12 test baru `streakEngine.test.ts`).
2. **TypeScript Check (`npm run lint` / `tsc --noEmit`):**
   - **PASS** (`exit 0`).
3. **Production Build (`npm run build` / `compile_applet`):**
   - **PASS** (`vite build` sukses).
4. **Browser Verification (`http://localhost:3000?autostart=1`, headless Chromium `1440x900` via Playwright CLI):**
   - State awal pasca-reset (`streakDays: 0, lastActiveDate: ""`): tampil `0-day streak`.
   - Aktivitas valid ke-1 hari pertama: berubah menjadi `1-day streak`.
   - Aktivitas valid ke-2 hari sama: tetap `1-day streak`.
   - Refresh halaman: tetap `1-day streak`.
   - Klaim misi `mission-log-today`: XP naik (`30 XP -> 70 XP`), streak tetap `1-day gentle streak`.
   - Simulasi hari berikutnya (`lastActiveDate` = kemarin lokal, `streakDays: 1`) + 1 transaksi valid hari ini: naik menjadi `2-day streak`.
   - Simulasi melewatkan 1 hari (`lastActiveDate` = 2 hari lalu lokal, `streakDays: 2`) + 1 transaksi valid hari ini: reset kembali menjadi `1-day streak`.
   - Console browser: **0 error, 0 warning**.

---

## 6. Out-of-Scope Confirmation

- Tidak ada perubahan pada `android/*`, `src/utils/missionClaimGuard.ts`, `src/components/MissionsView.tsx`, `src/firebase.ts`, `src/storage/localDb.ts`, `src/services/*`, `src/i18n/*`, `src/utils/financeMath.ts`, `package.json`, `firestore.rules`, ataupun aset.
- Tidak ada operasi `git commit` maupun `git push`.
- Next recommended task: **`DD-P0-FIX-03 (Android Mission Claim Guard)`** (bersama paritas Android sesuai antrian).
