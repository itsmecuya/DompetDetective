# DD_TEST_AND_ACCEPTANCE_PLAN — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Scope:** Test Pyramid, Cross-Platform Parity Assertions, 10-Scenario Sync/Backup Failure Recovery Matrix, Localization/RTL QA, and Physical Device Checklist.

---

## 1. Current Verified Baseline (Per Audit)
- **Web (`npm` / `tsx --test`):** `npx tsx --test src/**/*.test.ts` -> **36/36 tests passing** (`founderConfig`, `founderDashboard`, `i18n`, `googleDriveService`, `debtPayoffEngine`, `financeMath`, `mysteryEngine`).
- **Android (`android/`):** 6 JUnit 4 test files exist on disk (`LocaleManagerTest`, `LocalizationResourcesTest`, `FinanceMathTest`, `DemoSeedFactoryDataSafetyTest`, `BackupSchemaValidatorTest`, `SupportPromptEvaluatorTest`), plus static XML/Kotlin parity checks (`545` keys in `values` & `values-id`, `518` in secondary 10 locales, `388` `R.string` refs resolved). **Gradle execution (`testDebugUnitTest`, `lintDebug`, `assembleDebug`) cannot run in this container (no JDK 17 / Android SDK)** and must be executed on local Windows before releasing any Android change.

---

## 2. Testing Pyramid & Mandatory Per-PR Gates

### Layer 1 — Pure Domain Unit Tests (Zero Framework Dependencies)
- **Web Runner:** `node --import tsx --test src/**/*.test.ts` (atau `npx tsx --test src/**/*.test.ts`).
- **Android Runner:** `./gradlew testDebugUnitTest`.
- **Parity Fixture Rule:** Every pure engine shared across Android & Web (`FinanceMath`, `DebtPayoffEngine`, `MysteryEngine`, `SafeToSpendEngine`, `AnomalyDetector`, `LeakMapEngine`, `FinancialDnaEngine`, `VaultDiffEngine`) MUST validate identical JSON test vectors across Kotlin & TypeScript with **0 Rupiah discrepancy**.

### Layer 2 — Persistence, Migration & Cryptography Tests
- **Android Room Migration Tests (`MigrationTestHelper`):**
  - Upgrade v1 -> v2 containing user-edited transactions, demo records, multiple wallets, transfers, budgets, goals, and debts: assert **0 rows lost**, `updatedAtIso` backfilled safely, `fallbackToDestructiveMigration()` verified **absent**.
- **Web IndexedDB Quota & Storage Tests:**
  - Seed 5,000 transactions (~3MB JSON) into `localDb`: verify `saveAppState()` and `savePreRestoreSnapshot()` succeed cleanly in IndexedDB without writing heavy payloads to `localStorage`.
- **Cryptography Round-Trip Tests (`AES-256-GCM` + `PBKDF2`):**
  - Encrypt payload -> verify ciphertext contains no plaintext transaction notes/amounts.
  - Decrypt with right passphrase -> exact deep equality.
  - Decrypt with wrong passphrase / bit-flipped IV / bit-flipped ciphertext / altered AAD -> throws `VaultDecryptionError`, local database untouched.

### Layer 3 — UI, Accessibility & Visual Verification
- **Web Playwright / `computer-use` Verification:** Verify on `http://localhost:3000` at Desktop (`1440×900`) and Mobile (`390×844`) for light/dark themes, Indonesian/English/Arabic (`dir="rtl"`), Conflict Modal, Debt Calculator chart, and zero `console.error`.
- **Android Compose & Device Verification:** Android Lint (`lintDebug`) + Physical **Redmi Note 8 Pro (Android 13)** verification.

---

## 3. Security, Sync & Backup Failure Recovery Matrix (10 Mandatory Scenarios)

| # | Skenario Kegagalan / Edge Case | Perilaku yang Diharapkan (Android & Web) | Bukti Pengujian / Assertions |
|---|---|---|---|
| **1** | **File Backup Korup / Non-JSON / Terpotong** | Parser gagal bersih dengan kode error spesifik (`INVALID_JSON` / `MISSING_PAYLOAD` / `CHECKSUM_FAILED`), menampilkan pesan terlokalisasi, dan **0 mutasi** terhadap database lokal maupun `PreRestoreSnapshot`. | Unit test mengirim `""`, `"{bad"`, dan JSON terpotong; assert `wallets/transactions/xp` lokal identik sebelum & sesudah. |
| **2** | **Koneksi Putus Saat Upload / Download / List Drive** | Network interceptor melempar `DriveNetworkError`; jika gagal di tengah 2-way sync sebelum upload selesai, state lokal **tidak** menandai `lastSyncAt` sukses dan tidak kehilangan data lokal (snapshot rollback tetap tersedia). | Mock `fetch` / OkHttp timeout atau offline state; assert retry aman & history mencatat status `failed`. |
| **3** | **Konflik Edit di 2 Perangkat (Lokal & Cloud Berubah)** | Engine mendeteksi kedua versi berubah sejak baseline (`!recordsEqual` & tidak ada baseline identik), **membekukan eksekusi otomatis**, membuka Conflict Resolution Modal per-item ("Pertahankan Lokal" vs "Gunakan Cloud" + diff detail). | Dual-edit `tx-1` di Device A & B; assert modal terbuka dengan 2 pilihan eksplisit dan hasil sesuai pilihan pengguna. |
| **4** | **Token Google OAuth Kedaluwarsa / Dicabut (`401` / `403`)** | Token in-memory dibersihkan (`invalidateDriveToken`), muncul `DriveAuthError` terlokalisasi dengan tombol 1-tap **"Hubungkan Ulang Google Drive"** tanpa menghapus data lokal atau merusak UI. | Mock HTTP `401` & `403` dari Drive API; assert token = `null` dan state lokal utuh 100%. |
| **5** | **File Backup Mengandung ID Duplikat** | Validator menormalisasi/mendeduplikasi record berdasarkan `id` (mempertahankan entri terbaru by `updatedAtIso` atau menolak duplikat kotor) sehingga tidak terjadi `PRIMARY KEY` crash di Room maupun duplikasi saldo. | Fixture JSON dengan 2 `tx-dup` identik ID; assert 1 record tersimpan dan saldo dihitung tepat 1x. |
| **6** | **Pengguna Membatalkan Restore di Tengah Preview** | Menutup preview/conflict modal mencatat entri `cancelled` di `syncHistory` (opsional non-destruktif) dan mengembalikan 0 perubahan pada `transactions`, `wallets`, `goals`, `debts`, `xp`. | Simulasi buka preview -> klik Cancel; assert hash snapshot sebelum & sesudah identik. |
| **7** | **Penghapusan di Perangkat A (Anti-Resurrection Tombstone)** | Delete `tx-1` menulis tombstone `deletedAtIso`. Saat 2-way sync/merge dengan Perangkat B yang masih punya `tx-1` lebih lama (`updatedAtIso < deletedAtIso`), Perangkat B ikut menghapus `tx-1` (tidak menghidupkan kembali `tx-1` ke Perangkat A!). | Test A delete `tx-1` at `T2`, B holds `tx-1` from `T1`, sync -> both A & B have `tx-1` deleted (`deletedAtIso` preserved). Edge case: B edited `tx-1` at `T3 > T2` -> surfaced as **Conflict**! |
| **8** | **File Backup Besar / Quota IndexedDB / Drive Penuh (`403 quotaExceeded`)** | Payload besar (>10k transaksi) tetap tersimpan di IndexedDB/Room tanpa menyentuh limit 5MB `localStorage`; jika Drive penuh, tampil error spesifik kuota penuh dan tawarkan ekspor SAF lokal. | Simulasi 5.000+ transaksi di Web IDB & mock `403 storageQuotaExceeded` dari Drive API. |
| **9** | **Restore File Backup Schema v1 Lama ke Aplikasi v2** | Loader v1 (`DOMPET_DETECTIVE_ANDROID` v1 & `dompet-detective-backup` v1) otomatis memigrasikan record ke Vault v2 (`walletId = "wallet-main"`, `updatedAtIso = createdAtIso`, default `wallets` jika absen). | Fixture JSON v1 minimal tanpa `wallets[]`, `updatedAt`, atau `isNeed`; assert restore sukses & saldo akurat. |
| **10** | **Cross-Platform Restore (Android Export -> Web Restore & Sebaliknya)** | File `DDENC2` / v2 JSON dari Android terbuka valid di Web dan mempertahankan multi-wallet, transfer, cicilan utang, missions, serta `realXp`; dan sebaliknya. | Cross-fixture round-trip test: serialize di TS -> parse & validate di Kotlin (dan sebaliknya) menghasilkan model identik. |

---

## 4. Redmi Note 8 Pro (Android 13) Mandatory Physical QA Checklist
Harus lulus pada setiap rilis Fase 0–5:
1. **Cold Launch & Locale Matrix:**
   - OS Bahasa Indonesia + App `Automatic` -> 100% Bahasa Indonesia (Onboarding, Home, Wallet, Investigate, Missions, Profile, About, Support, QRIS, Export CSV).
   - Ubah manual ke `English` -> UI langsung berbahasa Inggris tanpa restart app; kill & buka lagi -> tetap `English`; tekan `Otomatis` -> langsung kembali ke bahasa OS.
   - Uji `Arabic (ar)` -> layout `Rtl` terbalik sempurna termasuk ikon panah kembali & kartu saldo; nominal angka tetap terbaca jelas.
2. **Data Safety Under Locale & Theme Switch:**
   - Edit 1 transaksi demo, 1 target, dan 1 utang -> ganti `Automatic -> English -> Indonesia -> Dark Mode -> Automatic` -> verifikasi seluruh nominal, tanggal, dan catatan **tidak berubah 1 karakter pun**.
3. **QRIS & Founder Screen:**
   - QRIS `qris_papsky.jpg` tampil utuh (`ContentScale.Fit`, tanpa terpotong), `PapSky`, `SURYA ALFARIZKY`, `QRIS · ID1022193763185` jelas di atas/sekitar tanpa menutupi modul QR; zoom/pinch/double-tap, Simpan ke Galeri, dan Bagikan (`FileProvider`) berfungsi.
   - Kartu sosial Instagram/TikTok/WhatsApp membuka URL resmi dengan benar.
4. **Performance & Offline Resilience:**
   - Aktifkan Airplane Mode -> catat transaksi, transfer antar dompet, buka Money Leak Map, Safe-to-Spend, dan ekspor PDF/CSV -> 0 crash, 0 error network yang mengganggu.
