# DD_P0_BASELINE_TEST_PLAN — Dompet Detective

**Task ID:** `DD-P0-01`  
**Tujuan:** Menetapkan standar baseline pengujian pra-perubahan dan pasca-perubahan untuk seluruh task Fase 0, membedakan secara jujur antara pengujian yang dapat langsung dijalankan di container ini dan pengujian Android Gradle yang harus dijalankan di Windows lokal.

---

## 1. Baseline Terverifikasi Saat Ini (Pra-Implementasi)

Semua perintah di bawah sudah dieksekusi langsung pada kode tanpa modifikasi:

| Platform | Perintah Baseline | Hasil Terverifikasi | Lingkungan Eksekusi |
|---|---|---|---|
| **Web Typecheck** | `npm run lint` (`tsc --noEmit`) | **PASS** (`exit 0`, 0 errors) | Container Linux (Tersedia) |
| **Web Unit Tests** | `npx tsx --test src/**/*.test.ts` | **PASS — 36 / 36 tests passed** (`1440 ms`) | Container Linux (Tersedia) |
| **Web Production Build** | `npm run build` (`vite build`) | Tersedia untuk verifikasi per-PR | Container Linux (Tersedia) |
| **Android Unit Tests** | `gradlew.bat testDebugUnitTest` | **Belum dijalankan di container** (6 file JUnit 4 ada di disk: `FinanceMathTest`, `BackupSchemaValidatorTest`, `DemoSeedFactoryDataSafetyTest`, `LocaleManagerTest`, `LocalizationResourcesTest`, `SupportPromptEvaluatorTest`) | **Windows Lokal Only** (Butuh JDK 17 + Android SDK) |
| **Android Lint & APK** | `gradlew.bat lintDebug assembleDebug` | **Belum dijalankan di container** | **Windows Lokal Only** |

> **Catatan Kejujuran:** Selama bekerja di container tanpa JDK/Android SDK, perubahan Kotlin tidak boleh diklaim telah lulus compile/test sebelum diverifikasi oleh developer di Windows lokal.

---

## 2. Test Eksisting yang Menjadi Penjaga Regresi

### Web (`npx tsx --test src/**/*.test.ts` — 36 Tests)
1. `src/founder/founderConfig.test.ts` (3 tests): identitas founder, support prompt snooze/dismiss, dan RBAC Founder Dashboard.
2. `src/i18n/i18n.test.ts` (9 tests): deteksi 12 bahasa, `auto` mode listener, RTL hanya untuk `ar`, 100% key parity 12 dictionary, invarian kalkulasi finansial, semua view mengonsumsi `I18nProvider`.
3. `src/services/googleDriveService.test.ts` (12 tests): Scenarios 1–12 backup, listing, non-destructive merge, skip duplicates, corrupt JSON, network error, idempotent sync, conflict detection/resolution, 401/403 token error, cancel restore, legacy v1 compatibility, privacy-safe Firestore meta.
4. `src/utils/debtPayoffEngine.test.ts` (4 tests): Snowball vs Avalanche, extra payment acceleration, negative amortization flag, XP debt progress.
5. `src/utils/financeMath.test.ts` (6 tests): IDR format/parse, goal validation, balance/period summary, Money Time Machine, Detective XP levels (`0/150/400/800/1400`), Mascot mood controller.
6. `src/utils/mysteryEngine.test.ts` (2 tests): empty expense guard & anomaly clue generation.

### Android (`android/app/src/test/`)
1. `domain/FinanceMathTest.kt`: 7 test (termasuk `detectiveLevel_mapsThresholdsAndMaxRank` yang saat ini menguji `nextLevelXp == 120` — wajib ikut diperbarui saat `DD-P0-FIX-04`).
2. `data/backup/BackupSchemaValidatorTest.kt`: 4 test (`serializeAndValidate`, `rejectsTamperedChecksum`, `rejectsBlankAndMalformedJson`, `minimumDriveScope_isRestrictedToAppDataOnly`).
3. `data/local/DemoSeedFactoryDataSafetyTest.kt`: perlindungan data demo agar tidak tertimpa saat ganti bahasa.
4. `i18n/LocaleManagerTest.kt` & `LocalizationResourcesTest.kt`: kelengkapan resource 12 bahasa.
5. `founder/SupportPromptEvaluatorTest.kt`: evaluasi prompt dukungan sukarela.

---

## 3. Matriks Test Wajib Baru Per Task Fase 0

| Task ID | Pengujian Pra-Perubahan | Test Baru yang Wajib Ditulis & Lulus Pasca-Perubahan | Gate Akhir Per Task |
|---|---|---|---|
| **`DD-P0-FIX-01`** (Web Mission Guard) | Jalankan `npm run lint` + `npx tsx --test src/**/*.test.ts` (36/36) | 1. Pure unit test: `claimCompletedMission` menolak misi `completed: false` (XP tidak bertambah, `claimed` tetap `false`).<br>2. Menolak klaim ganda jika `claimed: true`.<br>3. Mengizinkan klaim jika `completed: true && !claimed` dan menambah `xpReward` tepat 1x.<br>4. Verifikasi UI browser (`http://localhost:3000`): tombol misi yang belum selesai non-interaktif / tidak menambah XP. | `tsc --noEmit` + `tsx --test` (>36 pass) + `vite build` + cek DOM browser |
| **`DD-P0-FIX-02`** (Android `createdAtIso` + VM Guard) | Catat baseline file & cek kode Kotlin | 1. Unit test Kotlin: edit transaksi existing mempertahankan `createdAtIso` asli 100%, hanya mengubah nominal/catatan/tanggal/kategori dan `isDemo = false`.<br>2. Unit test Kotlin: `claimMission` pada misi `completed == false` adalah no-op (`xp` & `claimed` tidak berubah). | Windows: `gradlew.bat testDebugUnitTest lintDebug` |
| **`DD-P0-FIX-03`** (Web Auto-Streak) | `npm run lint` + `npx tsx --test` | 1. Unit test pure `applyRealActivityStreak`:<br>   - `lastActiveDate == ""` -> `streakDays = 1, lastActiveDate = today`<br>   - `lastActiveDate == today` -> tidak double increment<br>   - `lastActiveDate == yesterday` -> `streakDays + 1, lastActiveDate = today`<br>   - `lastActiveDate < yesterday` -> reset `streakDays = 1`<br>2. Edit transaksi lama tidak menaikkan streak jika logika ditetapkan khusus transaksi baru/aktivitas nyata. | `tsc --noEmit` + `tsx --test` + `vite build` |
| **`DD-P0-FIX-04`** (XP & Level Parity) | Jalankan `tsx --test` + verifikasi vektor threshold | 1. Parity JSON fixture di Web `financeMath.test.ts` & Android `FinanceMathTest.kt`: XP `0, 149, 150, 399, 400, 799, 800, 1399, 1400` menghasilkan level `1..5` identik di kedua platform.<br>2. Test reward Escape Room, Quiz (`45/50/55`), Goal Create (`+25`), Goal Deposit (`+20/+60`) konsisten. | Web `tsx --test` + `tsc --noEmit` + Windows `testDebugUnitTest` |
| **`DD-P0-FIX-05`** (Unused Deps Cleanup) | `npm run lint` + `npm run build` + `npx eslint firestore.rules` | 1. Verifikasi `npm run lint`, `npx tsx --test src/**/*.test.ts`, `npm run build`, dan `npx eslint firestore.rules` tetap 100% PASS setelah penghapusan `@google/genai`, `express`, `@types/express`, `dotenv`, `autoprefixer`. | `npm run lint` + `tsx --test` + `npm run build` + `eslint` |
| **`DD-P0-SYNC-01`** (Sync Lock & Merge Atomicity) | `npx tsx --test src/services/googleDriveService.test.ts` (12 pass) | 1. Test lock single-flight memblokir pemanggilan sync/backup paralel kedua saat request pertama masih pending.<br>2. Test skenario mutasi state lokal saat `updateDriveBackup` sedang in-flight memastikan payload Drive identik dengan hasil commit lokal (tanpa split-brain). | `tsc --noEmit` + `tsx --test` + Playwright modal sync mock |
| **`DD-P0-STORAGE-01`** (IndexedDB Primary & Migration) | `npx tsx --test src/**/*.test.ts` | 1. Test migrasi one-time: IDB kosong + `localStorage` berisi state valid -> `loadAppState()` memigrasikan ke IDB dan menghapus blob besar dari `localStorage`.<br>2. Test scale: 5.000 transaksi tersimpan bersih via `saveAppState()` & `savePreRestoreSnapshot()` dengan `0 byte` state finansial ditulis ke `localStorage`. | `tsc --noEmit` + `tsx --test` + `vite build` |
| **`DD-P0-OAUTH-01`** (Drive OAuth Scope & Progressive Consent) | `npx tsx --test src/services/googleDriveService.test.ts` | 1. Test assert `DRIVE_SCOPES` tidak lagi mengandung `drive`, `drive.readonly`, `drive.scripts`, dll.<br>2. Test mock fetch `listDompetBackups` & `createDriveBackup` memverifikasi parameter `spaces=appDataFolder` / `parents` (atau alur `drive.file` yang disepakati).<br>3. Manual live QA: login Google dasar tanpa scope Drive, lalu tekan Connect Drive untuk consent bertahap. | `tsc --noEmit` + `tsx --test` + OAuth popup live QA |
| **`DD-P0-SCHEMA-01`** (Vault v2 + Tombstones + Room v1->v2) | Seluruh test Web & Android baseline | 1. Web + Android round-trip fixture v2 (`wallets`, `transfers`, `missions`, `deletedAtIso`).<br>2. Anti-resurrection test: Device A delete `tx-1` at `T2`, Device B holds `tx-1` from `T1` -> setelah 2-way sync `tx-1` tetap terhapus.<br>3. Backward compatibility: restore file JSON v1 Web & v1 Android ke engine v2.<br>4. Android `Migration(1, 2)` test tanpa kehilangan 1 baris pun. | Web `tsx --test` + Windows `testDebugUnitTest` (termasuk `MigrationTest`) |
| **`DD-P0-CRYPTO-01`** (AES-256-GCM Encryption `DDENC2`) | Seluruh test `DD-P0-SCHEMA-01` | 1. Ciphertext tidak mengandung string plaintext (`Martabak`, nominal, nama orang).<br>2. Cross-platform vector: encrypt di Web Crypto -> decrypt di Kotlin `Cipher` (dan sebaliknya).<br>3. Wrong passphrase, bit-flipped IV, bit-flipped ciphertext, atau modified AAD gagal bersih dengan 0 mutasi DB lokal.<br>4. File plaintext v1/v2 lama tetap bisa diimpor dengan peringatan status jelas. | Web `tsx --test` + Windows `testDebugUnitTest` + UI manual test |
