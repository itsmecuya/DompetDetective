# DD-P0-FIX-01-REPORT — Web Mission Claim Guard

- **Task ID:** `DD-P0-FIX-01`
- **Priority:** `P0`
- **Scope:** Web Only (Isolated Bug Fix)
- **Status:** `COMPLETED`

---

## 1. Root Cause

Pemeriksaan kode aktual pada aplikasi Web menemukan dua celah pada alur klaim misi:

1. **Celah Reward Logic (`src/App.tsx:537–558`, `handleClaimMission`):**
   - Handler hanya memeriksa `if (m.id === missionId && !m.claimed)` tanpa memvalidasi `m.completed` maupun integritas field misi (`xpReward`, `targetCount`, `progressCount`).
   - Lebih parah lagi, ketika dipanggil untuk misi yang belum selesai, handler memaksa `progressCount: m.targetCount, completed: true, claimed: true`, langsung menambahkan `xpReward`, dan memanggil `triggerCelebration()`.
2. **Celah UI (`src/components/MissionsView.tsx:254–262`):**
   - Untuk seluruh misi yang belum diklaim (`!m.claimed`), UI merender tombol aktif (`Complete & Claim +{xp} XP`) yang memanggil `onClaimMission(m.id)` meski `m.completed === false`.

---

## 2. Files Changed

| File | Jenis | Ringkasan Perubahan |
|---|---|---|
| `src/utils/missionClaimGuard.ts` | Ditambahkan | Fungsi murni deterministik `claimCompletedMission(gamification, missionId)` yang memvalidasi input, keberadaan misi, validitas angka/struktur misi, status `claimed`, dan `completed === true && progressCount >= targetCount`. |
| `src/utils/missionClaimGuard.test.ts` | Ditambahkan | 8 unit test (`node:test`) mencakup seluruh skenario wajib penolakan, klaim valid, idempotensi klik ganda, invariansi XP/badge/streak, dan data misi rusak/tidak valid. |
| `src/App.tsx` | Diubah | `handleClaimMission` memanggil `claimCompletedMission(prev.gamification, missionId)`; mengembalikan `prev` apa adanya bila ditolak dan hanya memicu `triggerCelebration()` via `queueMicrotask` saat klaim valid berhasil. |
| `src/components/MissionsView.tsx` | Diubah | Memisahkan status misi menjadi `Claimed`, tombol aktif `Claim +{xp} XP` (`completed && !claimed && progressCount >= targetCount`), atau tombol nonaktif `disabled` (`aria-disabled="true"`, label lokal `t.missions.lockedHint`) serta menampilkan indikator progres numerik (`progress/target`). |
| `DD_TASK_QUEUE.md` | Diubah | Menandai sub-task `DD-P0-FIX-01` (Web Mission Claim Guard) selesai pada baris `DD-P0-02` tanpa mengubah status sub-task yang masih pending. |
| `DD_IMPLEMENTATION_ROADMAP.md` | Diubah | Mencatat status `DONE` untuk `DD-P0-FIX-01` pada butir deliverable Fase 0. |
| `DD-P0-FIX-01-REPORT.md` | Ditambahkan | Laporan hasil implementasi dan verifikasi tugas ini. |

---

## 3. Before & After Behavior

### Before
- Misi yang belum selesai (`completed: false`) menampilkan tombol aktif `Complete & Claim +XX XP`.
- Menekan tombol atau memanggil `handleClaimMission(missionId)` langsung menandai misi sebagai `completed: true, claimed: true`, menambahkan XP (`40–320 XP`), dan memicu efek selebrasi.

### After
- Misi yang belum selesai (`!m.completed`) menampilkan progres aktual (`0/1`, `1/3`, `4/10`) serta tombol nonaktif (`disabled`, `aria-disabled="true"`, teks terlokalisasi `Keep exploring to unlock` / `Terus jelajahi untuk membuka`) tanpa handler klik klaim.
- Di lapisan reward logic (`handleClaimMission` -> `claimCompletedMission`), klaim ditolak dengan `0` perubahan state (`prev` dikembalikan apa adanya, XP tetap, badge/streak/kuis/escape room tidak berubah, tidak ada selebrasi) apabila:
  - `!m.completed` atau `m.progressCount < m.targetCount`,
  - `m.claimed === true`,
  - `missionId` kosong / tidak ditemukan, atau
  - struktur misi rusak (`xpReward <= 0` / non-finite, `targetCount <= 0`, `progressCount < 0`, tipe field tidak valid).
- Saat misi benar-benar selesai melalui aktivitas nyata (mis. mencatat transaksi untuk `mission-log-today`), tombol berubah menjadi `Claim +40 XP`, klik pertama menambah tepat `+40 XP` dan mengubah status menjadi `Claimed`, dan pemanggilan ulang / klik ganda tidak menambah XP lagi.

---

## 4. Verification & Test Results

Seluruh verifikasi dijalankan setelah perubahan kode selesai:

1. **Unit & Integration Tests (`npx tsx --test src/**/*.test.ts`):**
   - **44/44 tests PASS** (`fail 0`, `cancelled 0`, `skipped 0`).
   - Termasuk **8/8 test baru** di `src/utils/missionClaimGuard.test.ts`:
     1. Misi belum selesai -> klaim ditolak.
     2. Misi selesai & belum diklaim -> klaim berhasil.
     3. Misi sudah diklaim -> klaim ditolak.
     4. Pemanggilan klaim 2 kali -> XP hanya bertambah 1 kali.
     5. Klaim ditolak -> XP tidak berubah.
     6. Klaim ditolak -> badge, streak, solved cases, completed quizzes, dan reward lain tidak berubah.
     7. Misi selesai diklaim -> status `claimed` menjadi `true` secara akurat tanpa mengubah misi lain.
     8. Data misi tidak valid (ID tidak dikenal, ID kosong, `xpReward` negatif/`NaN`, `targetCount <= 0`, `completed: true` dengan `progressCount < targetCount`, daftar misi kosong) -> ditolak tanpa reward.
   - Seluruh 36 baseline test (`i18n`, `googleDriveService`, `debtPayoffEngine`, `financeMath`, `mysteryEngine`) tetap lulus tanpa regresi.

2. **TypeScript Check (`npm run lint` / `tsc --noEmit`):**
   - **PASS** (`exit 0`, 0 error).

3. **Production Build (`npm run build` / `vite build`):**
   - **PASS** (`vite build` berhasil tanpa error).

4. **Browser Verification (`http://localhost:3000?autostart=1` via `playwright-cli`, Chromium `1440x900`):**
   - Tab `Missions`: XP awal `185 XP`; seluruh 5 misi belum selesai menampilkan tombol `disabled` (`Keep exploring to unlock`) dan progres `0/1`, `1/3`, `4/10`. Force-click pada tombol nonaktif menjaga XP tetap `185 XP`.
   - Mencatat 1 transaksi nyata melalui `+ Add Clue` (`15000`) menaikkan XP transaksi (`+15 XP` -> `200 XP`) dan membuka misi `mission-log-today` (`1/1`, tombol aktif `Claim +40 XP`).
   - Klik tombol `Claim +40 XP` menaikkan XP tepat menjadi `240 XP` dan mengubah kartu menjadi `Claimed` tanpa tombol klaim tersisa.
   - Console browser: **0 error, 0 warning**.

---

## 5. Remaining Risks & Out-of-Scope Items

- **Android ViewModel Guard belum disentuh (sesuai batas scope Web Only):** `android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt` (`claimMission`) masih menunggu task perbaikan Android terpisah.
- **Web Auto-Streak (`DD-P0-FIX-02`)** dan **Penyelarasan Threshold Level XP** belum dikerjakan dalam task ini sesuai aturan isolasi.
- **Konfirmasi Scope Untouched:** Tidak ada perubahan pada `android/*`, `src/firebase.ts`, `src/storage/localDb.ts`, `src/services/*`, `src/i18n/*`, `src/utils/financeMath.ts`, `package.json`, `firestore.rules`, aset QRIS/gambar, maupun operasi `git commit`/`git push`.
