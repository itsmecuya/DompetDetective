# DD_P0_FILE_IMPACT_MAP — Dompet Detective

**Task ID:** `DD-P0-01`  
**Tujuan:** Peta dampak file yang tepat untuk setiap task Fase 0 agar tiap perubahan terisolasi, tidak saling bertabrakan (*merge conflict*), dan melindungi modul sensitif dari modifikasi tidak sengaja.

---

## 1. Peta Dampak File Per Task

### `DD-P0-FIX-01` — Web Mission Claim Guard
- **Files to Modify:**
  - `src/App.tsx` (`handleClaimMission`, baris `537-558`)
  - `src/components/MissionsView.tsx` (tombol claim baris `247-264`)
  - `src/utils/gamificationEngine.ts` *(file baru opsional untuk fungsi murni `claimCompletedMission` agar teruji di Node)* + `src/utils/gamificationEngine.test.ts` *(file test baru)*
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/i18n/types.ts`, `src/i18n/translations/*.ts` (tetap pertahankan semua key i18n termasuk `completeAndClaim` agar test parity 12 bahasa tetap utuh; gunakan `claimXp` / badge status progres pada UI)
  - `src/storage/localDb.ts`, `src/services/*`, `src/firebase.ts`, `android/*`, `package.json`, `firestore.rules`
- **Shared Contract / Coupling:** Memengaruhi handler `onClaimMission` antara `App.tsx` dan `MissionsView.tsx`. Tidak bersinggungan dengan task Android mana pun.

---

### `DD-P0-FIX-02` — Android `createdAtIso` Edit Preservation + ViewModel Claim Guard
- **Files to Modify:**
  - `android/app/src/main/java/com/dompetdetective/data/local/DompetDao.kt` (tambahkan `@Query("SELECT * FROM transactions WHERE id = :id LIMIT 1") suspend fun getTransactionByIdOnce(id: String): TransactionEntity?`)
  - `android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt` (`saveTransaction` baris `269-316` untuk mempertahankan `existing?.createdAtIso`; `claimMission` baris `467-480` untuk guard `if (!mission.completed || mission.claimed) return@launch`)
  - `android/app/src/test/java/com/dompetdetective/...` *(unit test helper/ViewModel baru bila pure helper diekstrak)*
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `android/app/src/main/java/com/dompetdetective/data/local/DompetEntities.kt` (jangan ubah struktur tabel Room di task ini!)
  - `android/app/src/main/java/com/dompetdetective/data/local/DompetDatabase.kt` (tetap `version = 1`)
  - `android/app/src/main/java/com/dompetdetective/data/local/DemoSeedFactory.kt` (jangan ubah proteksi data demo)
  - `android/app/src/main/java/com/dompetdetective/ui/components/TransactionDialog.kt` (tidak perlu ubah signature callback jika DAO lookup dipakai)
  - Seluruh folder `src/` Web
- **Shared Contract / Coupling:** Memperbaiki perilaku penyimpanan `TransactionEntity` dan `MissionEntity` di ViewModel tanpa mengubah skema DB.

---

### `DD-P0-FIX-03` — Web Auto-Streak Engine (Pure Logic + App Integration)
- **Files to Modify:**
  - `src/utils/gamificationEngine.ts` (fungsi murni `applyRealActivityStreak(gamification, todayIso, yesterdayIso)` — menangani hari pertama, hari sama, kemarin berurutan, jeda >1 hari)
  - `src/utils/gamificationEngine.test.ts` (skenario test unit streak)
  - `src/App.tsx` (panggil `applyRealActivityStreak` pada `handleSaveTransaction` khusus `tx` baru `!data.id`, `handleSolveCase`, `handleCreateGoal`, `handleDepositGoal`, `handleClaimMission`, `handleCompleteQuiz`, `handleSolveEscapeRoom`, `handleFinishMiniBusiness`, `handlePayDebt`)
  - *(Opsional terpisah/catat di Android)*: `android/app/src/main/java/com/dompetdetective/data/local/DompetPreferencesDataStore.kt` (`markQuizCompleted` & `markEscapeRoomSolved` baris `180-197` agar juga update streak bila disepakati dalam task Android terpisah)
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/data/seedData.ts` (jangan ubah seed demo `streakDays: 3`)
  - `src/storage/localDb.ts`, `src/services/driveSyncEngine.ts`, `src/firebase.ts`
- **Shared Contract / Coupling:** Berbagi `src/App.tsx` dengan `DD-P0-FIX-01` & `DD-P0-FIX-04`, sehingga harus dijalankan berurutan (bukan paralel di branch yang sama).

---

### `DD-P0-FIX-04` — XP & Level Parity Alignment (Web + Android)
- **Files to Modify:**
  - **Android:**
    - `android/app/src/main/java/com/dompetdetective/domain/FinanceMath.kt` (baris `49-55`: selaraskan `levelThresholds` ke `0 / 150 / 400 / 800 / 1400`)
    - `android/app/src/main/java/com/dompetdetective/ui/screens/MissionsScreen.kt` (baris `157` hapus `"5"` hardcoded -> jumlah level dinamis; baris `319` samakan XP quiz `45/50/55`)
    - `android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt` (`createGoal`, `depositGoal`, `completeEscapeRoom` baris `422-493` diselaraskan ke `+25`, `+20/+60`, `+100`)
    - `android/app/src/test/java/com/dompetdetective/domain/FinanceMathTest.kt` (update ekspektasi test `nextLevelXp = 150`)
  - **Web:**
    - `src/App.tsx` (`handleSolveEscapeRoom` baris `583-600`: hapus XP farm `+15` saat replay agar selaras "+100 sekali saja" jika diputuskan satu kali)
    - `src/utils/financeMath.test.ts` (pastikan vektor test selaras dengan `FinanceMathTest.kt`)
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/data/education.ts` (kecuali angka `xpReward` perlu penyesuaian), `src/storage/localDb.ts`, `BackupSchemaValidator.kt`, `DompetEntities.kt`.

---

### `DD-P0-FIX-05` — Unused Dependencies Cleanup (`package.json`)
- **Files to Modify:**
  - `package.json` (hapus hanya `@google/genai`, `express`, `@types/express`, `dotenv`, `autoprefixer` — **pertahankan** `eslint`, `@firebase/eslint-plugin-security-rules`, dan `motion`)
  - Lockfile proyek (`bun.lock` / `package-lock.json` jika diperbarui via package manager)
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `eslint.config.js` (memakai `@firebase/eslint-plugin-security-rules`)
  - `src/components/MascotStage.tsx` (memakai `motion/react`)
  - `metadata.json` & `.env.example` (jangan ubah konfigurasi runtime AI Studio tanpa instruksi eksplisit)
  - Semua file di `src/` dan `android/`

---

### `DD-P0-SYNC-01` — Sync Lock & Deterministic Merge Snapshot (`DriveBackupPanel.tsx`)
- **Files to Modify:**
  - `src/components/DriveBackupPanel.tsx` (tambahkan `useRef<boolean>` single-flight lock; pastikan `executeTwoWaySync`, `executeRestoreApply`, dan `overwrite` memakai snapshot `AppState` & `VaultDiffPlan` yang konsisten antara payload upload Drive dan commit lokal, serta perbaikan `cloudExportedAtIso` menggunakan timestamp dari payload/server)
  - `src/services/driveSyncEngine.ts` *(hanya jika perlu helper re-validasi/reconciliation hash atau revision check; jaga signature publik kompatibel)*
  - `src/services/googleDriveService.test.ts` (tambahkan skenario test concurrency/single-flight atau snapshot-deterministic merge)
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/services/driveBackupValidator.ts` (jangan ubah `schemaVersion: 1` pada task ini!)
  - `src/storage/localDb.ts`, `src/firebase.ts`, `android/*`

---

### `DD-P0-STORAGE-01` — IndexedDB Primary & Snapshot + One-Time `localStorage` Migration
- **Files to Modify:**
  - `src/storage/localDb.ts` (`loadAppState`, `saveAppState`, `savePreRestoreSnapshot`, `loadPreRestoreSnapshot`, `clearPreRestoreSnapshot`, `wipeAllLocalData` — jadikan IndexedDB satu-satunya penyimpan state besar & snapshot, tambahkan migrasi satu-kali dari `localStorage` jika IDB masih kosong lalu bersihkan key berat dari `localStorage`, serta serialize antrean write IDB)
  - `src/storage/localDb.test.ts` *(file test baru dengan mock IDB/storage untuk verifikasi migrasi & tidak ditulisnya blob besar ke `localStorage`)*
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/App.tsx` (kecuali sangat dibutuhkan debounce minimal, lebih aman handle serialized write queue di dalam `localDb.ts` sehingga `App.tsx` tidak perlu berubah)
  - `src/services/*`, `src/firebase.ts`, `android/*`

---

### `DD-P0-OAUTH-01` — Google Drive OAuth Scope Narrowing & Progressive Consent
- **Files to Modify:**
  - `src/firebase.ts` (ubah `DRIVE_SCOPES` & pisahkan `googleSignIn` dasar vs `connectGoogleDrive()` progressive scope request)
  - `src/contexts/FirebaseContext.tsx` (ekspos action `connectGoogleDrive` / status scope secara eksplisit)
  - `src/services/googleDriveService.ts` (sesuaikan endpoint `spaces=appDataFolder` + `parents: ['appDataFolder']` jika menggunakan `drive.appdata`, **atau** mekanisme Google Picker jika memilih `drive.file`, serta deteksi/migrasi backup lama)
  - `src/components/DriveBackupPanel.tsx` (UI progressive consent & info migrasi jika pindah ke `appDataFolder`)
  - `src/services/googleDriveService.test.ts` (update test URL/query/headers bila memakai `appDataFolder`)
  - Konfigurasi AI Studio OAuth (via tool `set_up_oauth` / `remove_oauth`)
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `firestore.rules`, `src/services/firestoreService.ts`, `src/storage/localDb.ts`, `android/*`

---

### `DD-P0-SCHEMA-01` — Canonical Vault Schema v2 + Tombstones + Room `Migration(1,2)`
- **Files to Modify:**
  - **Web:**
    - `src/types/dompet.ts` (tambahkan `WalletAccount`, `WalletTransfer`, `DebtPayment`, `TombstoneRecord` / `deletedAt?`, `walletId` pada `Transaction`/`Budget`)
    - `src/services/driveBackupValidator.ts` (reader v1 backward-compatible + serializer/validator v2 `app = 'dompet-detective-vault'`, `schemaVersion = 2`)
    - `src/services/driveSyncEngine.ts` (tombstone propagation & anti-resurrection + merge `wallets` & `transfers`)
    - `src/storage/localDb.ts` (backfill `wallet-main` untuk transaksi lama tanpa `walletId`)
    - `src/services/googleDriveService.test.ts` (tambah test tombstone anti-resurrection & v1->v2 compatibility)
  - **Android:**
    - `android/app/src/main/java/com/dompetdetective/data/local/DompetEntities.kt` (tambah `updatedAtIso`, `deletedAtIso?`, field APR/minPayment, tabel `debt_payments` / `tombstones`)
    - `android/app/src/main/java/com/dompetdetective/data/local/DompetDatabase.kt` (naik `version = 2`, `exportSchema = true` jika schema JSON diaktifkan, tambah `MIGRATION_1_2`)
    - `android/app/src/main/java/com/dompetdetective/data/local/DompetDao.kt` (query filter `deletedAtIso IS NULL` & tombstone cleanup)
    - `android/app/src/main/java/com/dompetdetective/data/local/DompetPreferencesDataStore.kt` (simpan `lastRealActivityDateIso` pada `applyRestoredMetadata`)
    - `android/app/src/main/java/com/dompetdetective/data/backup/BackupSchemaValidator.kt` (v2 writer + v1 Android & v1 Web reader + ekspor `missions`)
    - `android/app/src/test/java/com/dompetdetective/data/backup/BackupSchemaValidatorTest.kt` + `Migration1To2Test.kt` *(baru)*
- **Files Strictly Off-Limits (Do NOT Touch):**
  - `src/firebase.ts`, `firestore.rules`, `src/i18n/*` (kecuali copy error v2 jika diperlukan)

---

### `DD-P0-CRYPTO-01` — Backup Encryption (`DDENC2`) & Canonical Digest + Copy Fix
- **Files to Modify:**
  - **Web:**
    - `src/services/vaultCrypto.ts` *(baru — Web Crypto `SubtleCrypto` PBKDF2-HMAC-SHA256 `310_000` iter + AES-256-GCM + AAD)*
    - `src/services/driveBackupValidator.ts` (integrasi `dd-encrypted-vault` envelope & deteksi plaintext v1/v2)
    - `src/services/googleDriveService.ts` (parameter passphrase/encrypt pada upload & decrypt pada download)
    - `src/components/DriveBackupPanel.tsx` (modal passphrase & Recovery Key UI)
    - `src/services/vaultCrypto.test.ts` *(baru)*
  - **Android:**
    - `android/app/src/main/java/com/dompetdetective/data/backup/VaultCrypto.kt` *(baru — `PBKDF2WithHmacSHA256` + `AES/GCM/NoPadding` + AAD)*
    - `android/app/src/main/java/com/dompetdetective/data/backup/BackupSchemaValidator.kt` (perbaiki canonical SHA-256 wrapper + integrasi envelope `DDENC2`)
    - `android/app/src/main/res/values*/strings.xml` (pastikan label *"Cadangan Terenkripsi Google Drive"* akurat hanya jika enkripsi aktif, atau tampilkan status plaintext vs terenkripsi dengan jujur)
    - `android/app/src/test/java/com/dompetdetective/data/backup/VaultCryptoTest.kt` *(baru)*

---

## 2. Matriks Konflik & Coupling Antar File

| File Kritis | Task yang Menyentuh | Aturan Eksekusi Aman |
|---|---|---|
| `src/App.tsx` | `DD-P0-FIX-01`, `DD-P0-FIX-03`, `DD-P0-FIX-04` | **Harus berurutan (serial)**, jangan edit paralel. |
| `src/storage/localDb.ts` | `DD-P0-STORAGE-01`, `DD-P0-SCHEMA-01` | Selesaikan `STORAGE-01` lebih dulu sebelum `SCHEMA-01`. |
| `src/components/DriveBackupPanel.tsx` | `DD-P0-SYNC-01`, `DD-P0-OAUTH-01`, `DD-P0-CRYPTO-01` | **Harus berurutan:** `SYNC-01` -> `OAUTH-01` -> `CRYPTO-01`. |
| `src/services/driveBackupValidator.ts` | `DD-P0-SCHEMA-01`, `DD-P0-CRYPTO-01` | `SCHEMA-01` harus lulus penuh sebelum `CRYPTO-01`. |
| `DompetViewModel.kt` | `DD-P0-FIX-02`, `DD-P0-FIX-04`, `DD-P0-SCHEMA-01` | **Harus berurutan:** `FIX-02` -> `FIX-04` -> `SCHEMA-01`. |
| `BackupSchemaValidator.kt` | `DD-P0-SCHEMA-01`, `DD-P0-CRYPTO-01` | `SCHEMA-01` -> `CRYPTO-01`. |
