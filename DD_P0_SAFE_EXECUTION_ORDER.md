# DD_P0_SAFE_EXECUTION_ORDER — Dompet Detective

**Task ID:** `DD-P0-01`  
**Prinsip Utama:** Satu task terisolasi per siklus edit-verifikasi-commit/snapshot. **Jangan pernah** menggabungkan migrasi IndexedDB, perubahan Google OAuth scope, Canonical Vault Schema v2, atau enkripsi backup ke dalam bug fix sederhana.

---

## 0. Prosedur Backup Wajib Sebelum Task Apa Pun Dimulai

Karena workspace container saat ini **tidak memiliki `.git`**, setiap task wajib diawali backup bersih sebelum menyentuh file pertama:
1. **Inisialisasi Snapshot Lokal (Direkomendasikan sekali di awal):** Buat git commit baseline bersih atau salin direktori kerja (`src/`, `android/app/src/`, `package.json`) ke folder snapshot bertanggal di luar tree aktif sebelum mengubah kode.
2. **Per-Task Micro-Backup:** Sebelum mengedit file target pada suatu Task ID, salin file yang masuk daftar *Files to Modify* agar diff/rollback dapat dilakukan dalam hitungan detik bila tes gagal.
3. **Aturan Data Pengguna:** Jangan pernah mengubah atau menghapus file backup uji existing di Drive/perangkat pengguna tanpa snapshot pra-restore.

---

## 1. Urutan Eksekusi Aman Fase 0 (Bertahap & Terisolasi)

### Jalur A — Quick Wins & Bug Fixes Mandiri (Risiko Rendah, Nilai Segera)

#### Step 1 (TASK PERTAMA YANG DIREKOMENDASIKAN): `DD-P0-FIX-01` — Web Mission Claim Guard
- **Root Cause Terverifikasi:** `src/App.tsx:537-558` (`handleClaimMission`) dan `src/components/MissionsView.tsx:254-262` mengizinkan klaim XP pada misi dengan `completed === false`.
- **Ketergantungan:** Tidak ada.
- **Estimasi Kompleksitas:** `S` (1 PR sangat kecil).
- **Pre-Implementation Check:** `npm run lint` + `npx tsx --test src/**/*.test.ts` (36/36 pass).
- **Post-Implementation Test:** `npm run lint`, `npx tsx --test src/**/*.test.ts` (termasuk unit test baru guard `claimCompletedMission`), `npm run build`, dan cek UI `/missions` di `http://localhost:3000`.
- **Acceptance Criteria:**
  1. Tombol misi yang belum selesai (`!m.completed`) non-aktif/tidak memicu `onClaimMission`.
  2. Pemanggilan langsung `handleClaimMission(id)` atau fungsi murni untuk misi `!m.completed` atau `m.claimed` menghasilkan 0 perubahan XP dan status `claimed` tetap `false`.
  3. Misi yang benar-benar `completed && !claimed` masih bisa diklaim tepat 1x.
  4. Seluruh test i18n 12 bahasa tetap 100% lulus.
- **Rollback Procedure:** Kembalikan 2 file (`src/App.tsx`, `src/components/MissionsView.tsx`) dan hapus file helper/test baru bila ada; jalankan ulang `npm run lint && npx tsx --test src/**/*.test.ts`.

---

#### Step 2: `DD-P0-FIX-02` — Android `createdAtIso` Edit Preservation + ViewModel Claim Guard
- **Root Cause Terverifikasi:**
  - `DompetViewModel.kt:291-304` menimpa `createdAtIso = Instant.now().toString()` pada setiap edit transaksi karena `DompetDao.kt` belum memiliki `getTransactionByIdOnce(id)`.
  - `DompetViewModel.kt:467-480` (`claimMission`) belum mengecek `if (!mission.completed) return@launch`.
- **Ketergantungan:** Tidak ada (terpisah dari Web). *Catatan: Verifikasi compile & test harus dijalankan di Windows lokal.*
- **Estimasi Kompleksitas:** `S`.
- **Pre-Implementation Check:** Simpan snapshot `DompetDao.kt` & `DompetViewModel.kt`.
- **Post-Implementation Test (Windows Lokal):** `gradlew.bat testDebugUnitTest lintDebug` + uji unit edit transaksi mempertahankan `createdAtIso` asli dan guard `claimMission`.
- **Acceptance Criteria:**
  1. Mengedit transaksi lama tidak mengubah `createdAtIso` di Room.
  2. Mengedit transaksi demo tetap menandai `isDemo = false` tanpa merusak tanggal pembuatan asli.
  3. `DompetViewModel.claimMission` menolak misi dengan `completed == false`.
- **Rollback Procedure:** Restore `DompetDao.kt`, `DompetViewModel.kt`, dan hapus unit test baru; verifikasi ulang di Android Studio / Gradle.

---

#### Step 3: `DD-P0-FIX-03` — Web Auto-Streak Engine
- **Root Cause Terverifikasi:** `src/App.tsx` tidak pernah memperbarui `gamification.streakDays` maupun `gamification.lastActiveDate` pada aktivitas pengguna mana pun.
- **Ketergantungan:** Jalankan setelah `DD-P0-FIX-01` (karena sama-sama menyentuh `src/App.tsx`).
- **Estimasi Kompleksitas:** `S–M`.
- **Post-Implementation Test:** `npm run lint`, `npx tsx --test src/**/*.test.ts` (unit test `applyRealActivityStreak` untuk hari pertama, hari sama, kemarin berurutan, jeda >1 hari), `npm run build`.
- **Acceptance Criteria:**
  1. Aktivitas nyata pertama hari ini menyetel `lastActiveDate = todayIso` dan menambah streak jika `lastActiveDate == yesterdayIso`, mempertahankan jika sudah `todayIso`, atau mereset ke `1` jika terputus >1 hari.
  2. Demo seed & onboarding tidak memalsukan kenaikan streak; edit transaksi existing tidak menaikkan streak ganda.
- **Rollback Procedure:** Kembalikan `src/App.tsx` dan `src/utils/gamificationEngine.ts`.

---

#### Step 4: `DD-P0-FIX-05` — Unused Dependencies Cleanup (`package.json`) *(Dapat paralel dengan Android Step 2)*
- **Root Cause Terverifikasi:** `@google/genai`, `express`, `@types/express`, `dotenv`, dan `autoprefixer` memiliki **0 pemakaian** di kode maupun konfigurasi build/lint. Sebaliknya `eslint`, `@firebase/eslint-plugin-security-rules`, dan `motion` **aktif terpakai** sehingga wajib dipertahankan.
- **Ketergantungan:** Tidak ada.
- **Estimasi Kompleksitas:** `S`.
- **Post-Implementation Test:** `npm install` (atau `bun install`), `npm run lint`, `npx tsx --test src/**/*.test.ts`, `npm run build`, `npx eslint firestore.rules`.
- **Acceptance Criteria:** 0 error pada typecheck, build, test, dan eslint rules setelah 5 package unused dihapus.
- **Rollback Procedure:** Restore `package.json` dan lockfile, lalu jalankan `npm install`.

---

#### Step 5: `DD-P0-FIX-04` — XP & Level Parity Alignment (Web + Android)
- **Root Cause Terverifikasi:** Threshold level berbeda (`[0,150,400,800,1400]` Web vs `[0,120,300,600,1000]` Android); XP Escape Room (`100`+replay vs `80`), Goal Create (`+25` vs `0`), Goal Deposit (`+20/+60` vs `+15`), dan Quiz (`45/50/55/60` vs `30`).
- **Ketergantungan:** Jalankan setelah `DD-P0-FIX-01`, `DD-P0-FIX-02`, `DD-P0-FIX-03`.
- **Estimasi Kompleksitas:** `M`.
- **Post-Implementation Test:** Web `npx tsx --test` + `npm run lint` + Windows `gradlew.bat testDebugUnitTest` (termasuk `FinanceMathTest.kt` yang diperbarui ke `150`).
- **Acceptance Criteria:** Untuk XP yang sama, level & progres bar identik 100% antara Web dan Android; tidak ada sumber XP berulang tanpa batas di Escape Room.
- **Rollback Procedure:** Restore `FinanceMath.kt`, `MissionsScreen.kt`, `DompetViewModel.kt`, `FinanceMathTest.kt`, dan `src/App.tsx`.

---

### Jalur B — Infrastructure & Security Hardening (WAJIB TERISOLASI SATU PER SATU)

> **Aturan Keras:** Setiap task di Jalur B ini berdiri sebagai siklus terpisah, harus lolos seluruh regression test sebelum lanjut ke task berikutnya, dan **tidak boleh dicampur** dengan task lain.

#### Step 6: `DD-P0-SYNC-01` — Sync Lock & Deterministic Snapshot di `DriveBackupPanel.tsx`
- **Root Cause Terverifikasi:** `DriveBackupPanel.tsx` hanya memakai React state `busyAction` (asinkron) dan mengkomputasi merge/snapshot memakai closure `state` sebelum `await updateDriveBackup(...)` lalu meng-apply ulang terhadap `prev` setelah await selesai (`baris 376-473`).
- **Ketergantungan:** Jalur A selesai pada file Web terkait (untuk menghindari merge conflict, tidak wajib secara teknis tetapi disarankan).
- **Estimasi Kompleksitas:** `M`.
- **Acceptance Criteria:**
  1. `useRef` mutex mencegah dua operasi backup/restore/sync berjalan bersamaan pada klik ganda atau tombol berbeda.
  2. Snapshot yang dikirim ke Drive identik 100% dengan state yang di-commit ke state React lokal.
  3. `lastSyncedCloudExportedAtIso` menggunakan timestamp payload/Drive aktual, bukan `new Date()` yang terpisah.
- **Rollback Procedure:** Restore `DriveBackupPanel.tsx` dan `googleDriveService.test.ts`.

---

#### Step 7: `DD-P0-STORAGE-01` — IndexedDB-Only Primary & Pre-Restore Snapshot (`localDb.ts`)
- **Root Cause Terverifikasi:** `src/storage/localDb.ts:96-140` menulis penuh `AppState` & `PreRestoreSnapshot` secara sinkron ke `window.localStorage` pada setiap perubahan state, berisiko `QuotaExceededError` (limit ~5MB) yang ditelan diam-diam.
- **Ketergantungan:** Selesaikan Step 6 (`DD-P0-SYNC-01`) lebih dulu agar snapshot pre-restore & save queue konsisten.
- **Estimasi Kompleksitas:** `M–L`.
- **Acceptance Criteria:**
  1. `loadAppState()` melakukan migrasi one-time dari `localStorage` ke IndexedDB bila IDB kosong, lalu membersihkan blob state berat dari `localStorage`.
  2. `saveAppState()` dan `savePreRestoreSnapshot()` tidak pernah menulis state finansial atau riwayat transaksi ke `localStorage`.
  3. Simulasi 5.000+ transaksi berhasil disimpan dan dimuat ulang tanpa `QuotaExceededError` dan tanpa out-of-order IDB write.
- **Rollback Procedure:** Restore `src/storage/localDb.ts`; data yang sudah berada di IndexedDB tetap dapat dibaca oleh implementasi sebelumnya.

---

#### Step 8: `DD-P0-OAUTH-01` — Google Drive OAuth Scope Narrowing & Progressive Consent
- **Root Cause Terverifikasi:** `src/firebase.ts:22-36` meminta 13 scope Google (termasuk `drive` penuh) saat sign-in, sedangkan `src/services/googleDriveService.ts:120, 151` saat ini menyimpan/membaca backup di My Drive root biasa (**bukan** `spaces=appDataFolder`).
- **Ketergantungan:** Keputusan produk sebelum eksekusi:
  - **Opsi 1 (Direkomendasikan untuk Review Google & Keamanan):** `drive.appdata` + update `googleDriveService.ts` memakai `spaces=appDataFolder` dan `parents: ['appDataFolder']` (selaras dengan `BackupSchemaValidator.MINIMUM_DRIVE_OAUTH_SCOPE` Android), disertai panduan/opsi ekspor-impor lokal bagi file legacy di My Drive root.
  - **Opsi 2:** `drive.file` bila user wajib tetap melihat file JSON di folder Drive mereka (memerlukan Picker bila harus mengakses file dari OAuth client/sesi lain).
- **Estimasi Kompleksitas:** `L` (Tinggi — melibatkan Firebase Auth, Drive API, dan AI Studio `set_up_oauth` / `remove_oauth`).
- **Acceptance Criteria:**
  1. Sign-in Google dasar tidak meminta akses Drive sampai user memicu koneksi Drive Backup.
  2. Scope yang diminta strictly minimal (`drive.appdata` atau `drive.file` sesuai keputusan) dan selaras antara `src/firebase.ts` dan konfigurasi OAuth AI Studio.
  3. Backup baru terunggah, terdaftar, terunduh, ter-overwrite, dan terhapus normal tanpa 403 scope error.
- **Rollback Procedure:** Restore `src/firebase.ts`, `FirebaseContext.tsx`, `googleDriveService.ts`, `DriveBackupPanel.tsx`, serta kembalikan scope OAuth melalui `set_up_oauth`.

---

#### Step 9: `DD-P0-SCHEMA-01` — Canonical Vault Schema v2 + Tombstones + Room `Migration(1, 2)`
- **Root Cause Terverifikasi:** Web & Android masih menggunakan format v1 yang tidak kompatibel silang (`app` berbeda, Android tanpa `missions` & `updatedAtIso`, Web tanpa `wallets[]`/`transfers[]`, keduanya tanpa `deletedAtIso` tombstone sehingga data terhapus hidup kembali saat sync).
- **Ketergantungan Wajib:** Step 2 (`createdAtIso`), Step 6 (`Sync Lock`), Step 7 (`IndexedDB Hardening`), dan Step 8 (`OAuth`).
- **Estimasi Kompleksitas:** `XL`.
- **Pre-Implementation Mandatory Backup:** Backup penuh SQLite Room (`dompet_detective_vault.db`) dan ekspor JSON v1 sebelum menjalankan aplikasi dengan `Migration(1, 2)`.
- **Acceptance Criteria:**
  1. Android Room naik ke `version = 2` dengan `Migration(1, 2)` eksplisit (`fallbackToDestructiveMigration` tetap **dilarang/tidak ada**) dan lulus `MigrationTest`.
  2. File JSON v1 Web & v1 Android tetap dapat direstore ke vault v2 tanpa error dan saldo 100% akurat.
  3. Record yang dihapus menulis tombstone `deletedAtIso` dan tidak muncul kembali setelah two-way sync.
  4. Backup Web ↔ Android saling kompatibel (`dompet-detective-vault`, `schemaVersion = 2`) termasuk multi-wallet, transfer, cicilan utang, dan misi.
- **Rollback Procedure:** Restore kode validator/DAO/DB; catatan penting: downgrade Room schema dari v2 ke v1 di perangkat uji membutuhkan reinstall/restore dari backup JSON v1 sebelum upgrade (itulah sebabnya backup JSON v1 wajib diambil sebelum migrasi).

---

#### Step 10: `DD-P0-CRYPTO-01` — Backup Encryption (`DDENC2` AES-256-GCM) & Canonical Digest
- **Root Cause Terverifikasi:** Kedua platform saat ini menyimpan backup JSON dalam bentuk plaintext, `BackupSchemaValidator.kt:169` menggunakan `payload.toString()` yang sensitif terhadap key ordering JSON, dan `values-id/strings.xml:414` sudah melabeli *"Cadangan Terenkripsi Google Drive"*.
- **Ketergantungan Wajib:** Step 9 (`DD-P0-SCHEMA-01`).
- **Estimasi Kompleksitas:** `XL`.
- **Acceptance Criteria:**
  1. Payload terenkripsi memakai `PBKDF2-HMAC-SHA256` (`310_000` iterasi, salt acak 16 byte) + `AES-256-GCM` (IV acak 12 byte + AAD header), tanpa teks nominal/catatan terbuka di file Drive.
  2. Cross-platform round-trip Web Crypto ↔ Android `Cipher` berhasil 100%.
  3. Passphrase salah atau tampering AAD/IV/ciphertext gagal bersih tanpa menyentuh DB lokal.
  4. Backup plaintext v1/v2 lama tetap dapat dibuka melalui jalur legacy dengan peringatan UI eksplisit, dan copy UI jujur membedakan backup plaintext vs terenkripsi.
- **Rollback Procedure:** Restore `vaultCrypto`, validator, dan UI modal passphrase; file terenkripsi tetap dapat didekripsi menggunakan versi dengan decoder `DDENC2` atau skrip pemulihan standar PBKDF2+AES-GCM.
