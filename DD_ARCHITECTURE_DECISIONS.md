# DD_ARCHITECTURE_DECISIONS — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Scope:** Architecture Decision Records (ADR), Canonical Vault Schema v2, Security/Encryption Model, Google Drive Sync Protocol, and Rp0 Infrastructure Boundaries.

---

## ADR-001: Android-First, Web-Companion Shared Pure-Engine Pattern
- **Status:** Accepted
- **Context:** Aplikasi saat ini memiliki dua implementasi terpisah: Kotlin/Compose/Room (`android/`) dan React/TypeScript/IndexedDB (`src/`). Beberapa fitur (Debt Snowball/Avalanche, Drive Sync Engine) baru ada di Web, sedangkan Multi-Wallet & Wallet Transfers baru ada di Android.
- **Decision:**
  - Android adalah target utama pengalaman harian (*primary client*).
  - Seluruh logika finansial murni (*pure deterministic domain logic*) harus memiliki spesifikasi matematis tunggal dan diimplementasikan sebagai modul murni tanpa ketergantungan UI/Framework (`domain/*.kt` di Android, `utils/*.ts` di Web) agar 100% dapat diuji dengan JUnit 4 dan `node:test`.
  - Fitur baru di fase P0–P3 didefinisikan kontrak datanya lebih dulu sebelum penulisan kode platform mana pun.
- **Consequences:** Mencegah penyimpangan perhitungan (seperti perbedaan threshold level XP saat ini: Android `0/120/300/600/1000` vs Web `0/150/400/800/1400`, dan Escape Room `80 XP` vs `100 XP`) setelah diselaraskan pada ADR-002.

---

## ADR-002: Canonical Vault Schema v2 (Cross-Platform Portable & Tombstone-Safe)
- **Status:** Proposed (P0 Mandatory)
- **Problem in Existing Code:**
  - Android `BackupSchemaValidator.kt` menggunakan `APP_SIGNATURE = "DOMPET_DETECTIVE_ANDROID"` v1, tidak mengekspor `missions`, tidak memiliki `updatedAtIso`, tidak memiliki `deletedAtIso`, tidak memiliki field APR/minimumPayment utang, dan hanya mendukung *replace-all*.
  - Web `types/dompet.ts` & `driveBackupValidator.ts` menggunakan `app = "dompet-detective-backup"` v1, tidak memiliki `wallets[]` dan `transfers[]`, dan belum memiliki *tombstone* penghapusan sehingga item terhapus dapat hidup kembali saat sinkronisasi dua arah.
- **Decision:** Definisikan **Canonical Vault Schema v2** (`schemaVersion = 2`, `app = "dompet-detective-vault"`), sambil mempertahankan **backward-compatible reader** untuk v1 Android (`DOMPET_DETECTIVE_ANDROID`) dan v1 Web (`dompet-detective-backup`).
- **Canonical Data Contract (Integer Rupiah `amountIdr` everywhere, ISO-8601 UTC timestamps):**
  - `meta`: `{ schemaVersion: 2, app: "dompet-detective-vault", vaultId: UUID, exportedAtIso, sourcePlatform: "android" | "web", appVersion }`
  - `profile`: `{ nickname, mode: "junior"|"teen"|"pro", ageRange, country, province, city, activeCycleStartDay: 1..28, survivalModeActive: boolean }` *(Catatan: `languagePreference` & `darkTheme` tetap opsional lokal per perangkat agar ganti bahasa tidak memicu mutasi data finansial).*
  - `wallets[]`: `{ id, name, kind: "cash"|"bank"|"ewallet"|"savings", initialBalanceIdr, isDefault, createdAtIso, updatedAtIso, deletedAtIso? }`
  - `transfers[]`: `{ id, fromWalletId, toWalletId, amountIdr, feeIdr?, note, dateIso, createdAtIso, updatedAtIso, deletedAtIso? }`
  - `transactions[]`: `{ id, walletId, type: "income"|"expense", amountIdr, categoryKey, note, dateIso, isNeed: boolean?, coolingVaultId?: string, recurringRuleId?: string, createdAtIso, updatedAtIso, deletedAtIso? }`
  - `goals[]`: `{ id, name, targetAmountIdr, currentAmountIdr, linkedWalletId?, targetDateIso?, iconKey, createdAtIso, updatedAtIso, deletedAtIso? }`
  - `budgets[]`: `{ id, categoryKey, walletId?: string, limitAmountIdr, alertThresholdPct: number (default 80), updatedAtIso, deletedAtIso? }`
  - `debts[]`: `{ id, kind: "debt"|"receivable", personName, amountIdr, originalAmountIdr, annualInterestRatePct?, minimumPaymentIdr?, dueDateIso?, note, settled, createdAtIso, updatedAtIso, deletedAtIso? }`
  - `debtPayments[]` *(baru untuk histori cicilan parsial)*: `{ id, debtId, walletId, amountIdr, dateIso, note, createdAtIso, deletedAtIso? }`
  - `coolingItems[]` *(untuk Identity Feature H)*: `{ id, title, categoryKey, amountIdr, walletId, coolHours: 24|48|72, unlockAtIso, status: "cooling"|"bought"|"skipped", createdAtIso, updatedAtIso }`
  - `recurringRules[]`: `{ id, type, walletId, amountIdr, categoryKey, note, cadence: "weekly"|"monthly", dayOfPeriod, nextDueDateIso, active, updatedAtIso, deletedAtIso? }`
  - `gamification`: `{ xp, streakDays, lastActiveDateIso, solvedCaseIds[], completedQuizIds[], escapeRoomSolved, miniBusinessBestProfit, rewardedDebtIds[], debtStrategyBonusClaimed, debtPaymentsCount, missions[], badges[] }` *(Penyelarasan XP threshold tunggal: `[0, 150, 400, 800, 1400]`)*.
  - `tombstones[]` / inline `deletedAtIso`: Disimpan minimal 90 hari (atau max 2.000 tombstones tertua dipangkas hanya setelah tersinkron ke seluruh snapshot baseline) agar `DELETE` di perangkat A menyebar sebagai `DELETE` di perangkat B.
- **Migration Rules:**
  - Android Room naik dari `version = 1` ke `version = 2` dengan `Migration(1, 2)` eksplisit (`ALTER TABLE ... ADD COLUMN updatedAtIso ...`, `CREATE TABLE debt_payments ...`, dll.) — **tanpa pernah mengaktifkan `fallbackToDestructiveMigration()`**.
  - Web `localDb.ts` migrasi otomatis transaksi lama tanpa `walletId` ke `"wallet-main"` (`Dompet Utama`).

---

## ADR-003: Real Encryption Envelope (`AES-256-GCM`) & Least-Privilege Google Drive Scopes
- **Status:** Proposed (P0 Mandatory Security Fix)
- **Problem in Existing Code:**
  1. `src/firebase.ts` meminta 13 scope Google termasuk `https://www.googleapis.com/auth/drive` (terlalu luas; berisiko ditolak Google OAuth App Verification dan melanggar prinsip *least privilege*).
  2. Backup saat ini berformat **plaintext JSON** (`sha256` hanya membuktikan file tidak korup/dimodifikasi, tidak menyembunyikan isi transaksi jika perangkat/akun Drive diakses pihak lain).
  3. Di `BackupSchemaValidator.kt`, `sha256Hex(payload.toString())` sensitif terhadap re-serialization key ordering JSON.
- **Decision:**
  - **OAuth Scope:**
    - Google Drive Backup/Sync hanya meminta `openid`, `email`, `profile` (dari Firebase Google Sign-In) + **`https://www.googleapis.com/auth/drive.appdata`** (folder tersembunyi khusus aplikasi; paling aman & cepat lolos review Google) atau **`https://www.googleapis.com/auth/drive.file`** (khusus jika pengguna ingin melihat file cadangan di Drive mereka sendiri dengan picker). Hapus total scope `drive`, `drive.readonly`, `drive.scripts`, `drive.activity`, `drive.metadata`, `userinfo.*` duplikat.
    - Pisahkan *progressive consent*: login Firebase standar tidak wajib meminta scope Drive sampai pengguna menekan "Hubungkan Google Drive Backup".
  - **Encryption Envelope v2 (`DDENC2`):**
    - Format terenkripsi standar menggunakan Web Crypto API (`crypto.subtle`) di browser dan `javax.crypto.Cipher` / `SecretKeyFactory` di Android:
      - Key Derivation: `PBKDF2-HMAC-SHA256`, `310_000` iterasi (atau Argon2id di Android jika library ringan ditambahkan), salt acak `16 byte` (`crypto.getRandomValues` / `SecureRandom`).
      - Cipher: `AES-256-GCM`, IV acak `12 byte` per enkripsi, tag autentikasi `128-bit`.
      - Additional Authenticated Data (AAD): string metadata `{app, schemaVersion, kdf, iterations}` agar header tidak bisa dimanipulasi.
      - File envelope JSON luar: `{ format: "dd-encrypted-vault", version: 2, kdf: "PBKDF2-SHA256", iterations: 310000, saltB64, ivB64, ciphertextB64, plaintextSha256 }` (atau checksum terintegrasi dalam GCM auth tag + AAD).
    - **Passphrase Recovery Policy (Rp0 Zero-Knowledge):** Karena tidak ada server penyimpan password, UI wajib menyediakan opsi:
      1. *Mode Terenkripsi Passphrase* (direkomendasikan untuk cloud Drive; pengguna diberi *Recovery Key 24-kata / kode darurat* untuk disimpan offline), atau
      2. *Mode Plaintext JSON Lokal Terverifikasi SHA-256* (ekspor SAF cepat dengan peringatan jelas bahwa file tidak terenkripsi).
    - Jika pengguna lupa passphrase cadangan terenkripsi, data lokal tidak terhapus, namun file cloud tersebut tidak dapat didekripsi (*zero-knowledge guarantee*).

---

## ADR-004: Web Storage Quota Hardening & Atomic Backup Operations
- **Status:** Proposed (P0 Mandatory)
- **Problem:** `src/storage/localDb.ts` menulis duplikat JSON penuh ke `localStorage` untuk state utama **dan** pre-restore snapshot. Selain itu `DriveBackupPanel.tsx` menghitung `applyVaultMerge` sebelum `await updateDriveBackup(...)` lalu menghitung ulang terhadap `prev` setelah await selesai.
- **Decision:**
  - **IndexedDB Primary Only:** Simpan state utama dan `PreRestoreSnapshot` secara eksklusif di **IndexedDB** (`dompet-detective-db`), dan hanya simpan metadata kecil (< 5KB: `languagePreference`, `theme`, `lastSyncAt`) di `localStorage` (dengan fallback IDB gagal yang aman).
  - **Mutex / Action Lock pada Sync:** Selama proses `executeTwoWaySync` atau `executeRestore` berjalan, bekukan mutasi vault lokal atau tangkap `baseSnapshot` yang sama persis dengan payload yang diunggah ke Drive dalam transaksi tunggal (*single-source commit*), lalu jalankan `commitState` memakai hasil merge deterministik yang identik dengan yang diunggah.

---

## ADR-005: Google Drive Sync & Conflict Engine (Android Parity)
- **Status:** Proposed (P2)
- **Decision:**
  - Porting algoritma `driveSyncEngine.ts` + `driveBackupValidator.ts` menjadi module murni Kotlin (`VaultDiffEngine.kt` & `DriveAppDataRepository.kt`).
  - **Autentikasi Android tanpa biaya server:** Gunakan **Credential Manager / Google Identity Services + Google AuthorizationClient** (`drive.appdata`), bukan hardcoded client secret di APK.
  - **State Machine Sync:**
    1. Ambil metadata & file cadangan terbaru (`appDataFolder`).
    2. Jika terenkripsi, minta passphrase/biometric-unlocked key dari Android Keystore sebelum parsing.
    3. Validasi schema & integritas AEAD/checksum.
    4. Buat `PreRestoreSnapshot` lokal di cache internal Room/file sebelum menulis apa pun.
    5. Jalankan `computeVaultDiffPlan` berbasis `lastSyncedVaultSnapshot` (baseline 3-way merge jika ada; jika tidak ada baseline, anggap record identik aman dan record berbeda ID sebagai penambahan, sedangkan record sama ID tetapi isi & timestamp berbeda sebagai **Conflict**).
    6. Jika ada konflik (`conflicts.isNotEmpty()`), **hentikan otomatis** dan tampilkan UI perbandingan *Lokal vs Cloud* per item.
    7. Terapkan perubahan dalam satu Room `@Transaction`, lalu unggah ke Drive jika `needsCloudUpload` bernilai `true`.
    8. Catat ringkasan ke tabel/log `sync_history` lokal.

---

## ADR-006: Zero-PII Boundary for Firebase & Optional AI
- **Status:** Accepted & Enforced
- **Decision:**
  - **Firebase Firestore (`firestore.rules`):** DILARANG keras menyimpan `transactions`, `wallets`, `debts`, `goals`, `budgets`, `notes`, atau nominal uang pengguna. Hanya koleksi non-finansial:
    - `users/{uid}` (role & metadata non-sensitif)
    - `announcements/{id}` (read-only publik, write hanya `founder_admin` `kontakcuya@gmail.com`)
    - `feedbackReports/{id}` (create oleh user terautentikasi tanpa PII finansial, read/update hanya `founder_admin`)
    - `driveBackupsMeta/{uid}/backups/{backupId}` (hanya `fileName`, `exportedAtIso`, `recordCounts`, `checksum` — **nol** nominal/isi catatan).
    - `appAnalyticsAggregates/{period}` (agregat anonim terhitung jika suatu saat diaktifkan secara opt-in, atau dihapus dari UI stub sampai backend agregator tersedia).
  - **Optional AI (Masa Depan / Fase 6):** Tidak ada kunci API di client APK/Web. Jika AI ditambahkan, hanya membaca *ringkasan rasio teragregasi anonim* (mis. `"food_share_pct": 42, "savings_rate_pct": 12`) melalui proxy serverless gratis/BYOK tanpa nama merchant, catatan, atau nama orang.
  - **Dependency Hygiene:** Hapus `@google/genai`, `express`, dan `@types/express` yang tidak terpakai dari `package.json` pada task cleanup `P0` untuk memperkecil *attack surface* dan ukuran bundle.

---

## ADR-007: Non-Destructive UI Localization Architecture
- **Status:** Accepted (Implemented in `FIX-UI-LOCALE-003` & `FIX-LOCALE-GLOBAL-004`)
- **Invariant:** Seluruh entity ID dan kunci kategori di database (`"Snacks & Drinks"`, `"Allowance"`, `"wallet-main"`, dll.) wajib menggunakan **canonical English keys** yang tidak berubah saat bahasa diganti. Label terjemahan hanya di-resolve di layer UI/Export menggunakan `LocaleManager` + `strings.xml` / `src/i18n/translations/*`.
