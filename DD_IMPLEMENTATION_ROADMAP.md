# DD_IMPLEMENTATION_ROADMAP — Dompet Detective (12–24 Months)

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Strategy:** Android-First, Web-Companion, Gradual Feature Parity, Rp0 Operational Cost.  
**Timeline Horizon:** 7 Fase berurutan (Fase 0 – Fase 6) dalam rentang **12–24 bulan** tanpa tanggal kalender fiktif; progres dipandu gerbang kualitas (*Quality & Test Gates*), bukan target waktu semu.

---

## Overview Sequence

```text
[Fase 0: Stabilisasi, Keamanan & Kontrak Data] (Minggu 1–4)
       │
       ▼
[Fase 1: Paritas Ledger Inti, Edit/Hapus & Encrypted Vault] (Bulan 2–4)
       │
       ▼
[Fase 2: Android Drive Sync & Debt Mastery Parity] (Bulan 5–7)
       │
       ▼
[Fase 3: Financial Detective Core Intelligence (A–E)] (Bulan 8–11)
       │
       ▼
[Fase 4: Coaching Perilaku (F–H) & Gamifikasi Lanjut] (Bulan 12–15)
       │
       ▼
[Fase 5: Otomasi Offline, OCR Lokal, CSV Importer & Widget] (Bulan 16–20)
       │
       ▼
[Fase 6: Ekosistem Berkelanjutan, PWA & Optional Zero-PII AI] (Bulan 21–24)
```

---

## Fase 0 — Stabilisasi, Keamanan Kritis & Canonical Vault Contract
- **Tujuan Utama:** Menutup seluruh celah keamanan/korupsi data nyata yang ditemukan pada audit kode sebelum membangun fitur baru.
- **Task ID:** `DD-P0-01` s.d. `DD-P0-06` (`DD-F083`, `DD-F084`, `DD-F085` spec, `DD-F111`, `DD-F112`, `DD-F113`, `DD-F114`).
- **Deliverables:**
  1. Penyempitan scope OAuth Web (`src/firebase.ts`) dari 13 scope ke `drive.appdata` / `drive.file` + progressive consent.
  2. Penghapusan bug klaim misi di Web (`src/utils/missionClaimGuard.ts`, `src/App.tsx`, `src/components/MissionsView.tsx` — **`DD-P0-FIX-01` DONE**) & ViewModel/DAO guard di Android (`MissionClaimGuard.kt`, `DompetDao.kt`, `DompetPreferencesDataStore.kt`, `DompetViewModel.kt`, `MissionsScreen.kt` — **`DD-P0-FIX-03` DONE, pending local Windows Gradle run**), perbaikan `streakDays` otomatis di Web (`src/utils/streakEngine.ts`, `src/App.tsx` — **`DD-P0-FIX-02` DONE**, Android streak parity — PENDING), dan penyelarasan konstanta level XP (`0/150/400/800/1400` — PENDING).
  3. Perbaikan bug `createdAtIso` overwritten saat edit transaksi di Android (`DompetViewModel.kt`).
  4. Pemindahan penyimpanan utama & pre-restore snapshot Web murni ke IndexedDB (bebas limit 5MB `localStorage`) + mutex action lock pada `DriveBackupPanel.tsx`.
  5. Spesifikasi & implementasi **Canonical Vault Schema v2** dengan `updatedAtIso` + `deletedAtIso` tombstones dan backward-compatibility loader v1 (`DOMPET_DETECTIVE_ANDROID` + `dompet-detective-backup`).
  6. Pembersihan dependensi unused (`@google/genai`, `express`, `@types/express`) di `package.json`, sinkronisasi aset QRIS, dan eksekusi build/test Android lokal Windows + checklist fisik Redmi Note 8 Pro.
- **Dependencies:** Tidak ada (fondasi).
- **Affected Files/Modules:** `src/firebase.ts`, `src/storage/localDb.ts`, `src/App.tsx`, `src/components/DriveBackupPanel.tsx`, `src/services/driveSyncEngine.ts`, `src/services/driveBackupValidator.ts`, `android/.../DompetViewModel.kt`, `android/.../DompetEntities.kt`, `android/.../DompetDatabase.kt`, `android/.../BackupSchemaValidator.kt`, `package.json`.
- **Mandatory Tests:**
  - `node:test`: `googleDriveService.test.ts` (tambah tes tombstone resurrection prevention & v1->v2 backward compat), `financeMath.test.ts` (XP levels + auto-streak).
  - JUnit 4 Android: `Migration1To2Test`, `BackupSchemaValidatorTest` (v1 & v2), `MissionClaimGuardTest` (`DD-P0-FIX-03` test written), `EditTransactionPreservesCreatedAtTest`.
  - Manual Device: Checklist `TEST_REPORT.md` di Redmi Note 8 Pro Android 13.
- **Acceptance Criteria:**
  - `git diff` bebas dari mutasi data finansial saat ganti bahasa.
  - Tidak ada misi uncompleted yang bisa diklaim.
  - Hapus item di Mock Device A lalu sync ke Device B tidak menghidupkan kembali item yang dihapus.
- **Risks & Mitigation:** Perubahan OAuth scope dapat meminta re-consent pengguna Web yang sudah login -> tangani gracefully dengan pesan `DriveAuthError` terlokalisasi & tombol re-connect.
- **Complexity:** Tinggi (`L`).
- **Definition of Done (DoD):** Seluruh Web tests & Android JUnit/Lint/AssembleDebug lulus; Redmi Note 8 Pro QA pass.

---

## Fase 1 — Paritas Ledger Inti, Kontrol Edit Lengkap & Encrypted Vault
- **Tujuan Utama:** Membuat pencatatan uang, anggaran, tabungan, kalender, dan ekspor/impor lokal lengkap di Android maupun Web.
- **Task ID:** `DD-P1-01` s.d. `DD-P1-09` (`DD-F001`–`DD-F007`, `DD-F019`, `DD-F022`, `DD-F023`, `DD-F056`, `DD-F085` impl, `DD-F086`, `DD-F087`, `DD-F096`, `DD-F106`).
- **Deliverables:**
  1. **Encrypted Backup Engine (`AES-256-GCM` + `PBKDF2`)** di Kotlin & TypeScript + UI Passphrase & Recovery Key Card (`DD-F085`, `DD-F091`).
  2. **Web Multi-Wallet & Wallet Transfers** + **Android Wallet Edit/Rename & Transfer Edit/Delete/Fee** (`DD-F001`, `DD-F002`, `DD-F003`).
  3. **Android Transaction `DatePickerDialog`**, Split Transaction, Refund link, Undo Delete Snackbar (`DD-F004`, `DD-F006`, `DD-F007`, `DD-F019`).
  4. **Budget Delete/Edit + Threshold 80%/100% Warnings** + **Goal Edit & Optional Wallet-Linked Deposit** (`DD-F022`, `DD-F023`, `DD-F056`).
  5. **Android Monthly Financial Calendar Screen/Section** (`DD-F096`).
  6. **Web Local JSON Export/Import & Android Merge Restore + Pre-Restore Rollback** (`DD-F086`).
  7. **Android Biometric/PIN App Lock (`BiometricPrompt`) + Balance Privacy Masking** (`DD-F087`).
  8. **In-App Feedback & Bug Report UI** memanggil `submitFeedbackReport()` (`DD-F106`).
- **Dependencies:** Fase 0 (`Schema v2` & `Room Migration v2`).
- **Affected Modules:** `FinanceMath`, `WalletScreen`/`WalletView`, `InvestigateScreen`/`InvestigateView`, `ProfileScreen`/`ProfileView`, `BackupSchemaValidator`/`driveBackupValidator`, `MainActivity` (`BiometricPrompt`), `TransactionDialog`/`TransactionModal`.
- **Mandatory Tests:** Round-trip AES-256-GCM (wrong passphrase vs valid passphrase), cross-platform Android->Web & Web->Android restore tests, multi-wallet fee & balance math unit tests, Room migration data retention test.
- **Acceptance Criteria:** Saldo akhir per dompet & total identik 0 selisih setelah transfer + split + refund + ekspor/impor Android↔Web.
- **Risks & Mitigation:** Lupa passphrase enkripsi -> beri mode ekspor SAF plaintext terpisah dengan konfirmasi risiko + kartu Recovery Key.
- **Complexity:** Tinggi (`XL`).
- **DoD:** Parity checklist inti Android vs Web tertutup; nol regresi lokalisasi 12 bahasa.

---

## Fase 2 — Android Google Drive Sync & Debt Mastery Parity
- **Tujuan Utama:** Menghadirkan sinkronisasi Google Drive yang aman ke Android serta kesetaraan fitur pelunasan utang Snowball/Avalanche.
- **Task ID:** `DD-P2-01` s.d. `DD-P2-05` (`DD-F088`, `DD-F057`, `DD-F058`, `DD-F119`, `DD-F024`, `DD-F025`, `DD-F059`, `DD-F090`).
- **Deliverables:**
  1. **Android Google Drive `appDataFolder` Sync Engine** (`DriveAppDataRepository.kt`, `VaultDiffEngine.kt`, `CloudBackupSheet.kt`, Conflict Diff UI, Pre-Restore Rollback, Sync History, Auto-Local SAF Backup schedule).
  2. **Android Partial Debt Payment, Edit Debt, APR/MinPayment, & Ledger Expense Link** (`DD-F057`, `DD-F119`).
  3. **Android Debt Interest Calculator (Snowball vs Avalanche)** paritas matematis 100% dengan `debtPayoffEngine.ts` (`DD-F058`).
  4. **Recurring Transactions, Subscriptions, Payday Cycle (`1..28`) & Emergency Runway** (`DD-F024`, `DD-F025`, `DD-F059`).
- **Dependencies:** Fase 0 & Fase 1.
- **Affected Modules:** `android/.../data/remote/`, `android/.../domain/DebtPayoffEngine.kt`, `android/.../ui/screens/WalletScreen.kt`, `android/.../ui/screens/ProfileScreen.kt`, `src/utils/debtPayoffEngine.ts` (sync baseline tests).
- **Mandatory Tests:** 10 Failure-Recovery Matrix tests di Android (`DriveSyncEngineTest`), Debt Snowball vs Avalanche cross-platform fixture parity tests (input sama = output bulan & bunga sama persis).
- **Acceptance Criteria:** Pengguna Android bisa backup terenkripsi ke Drive, restore di Web (dan sebaliknya), menyelesaikan konflik tanpa overwrite diam-diam, dan mensimulasikan Snowball vs Avalanche.
- **Risks & Mitigation:** Google OAuth Verification untuk Android `drive.appdata` -> gunakan `drive.appdata` (sensitive namun jauh lebih cepat diverifikasi daripada `drive` full) dan siapkan demo video verifikasi + privacy policy.
- **Complexity:** Tinggi (`XL`).
- **DoD:** Sync 2 perangkat Android ↔ Web lulus 10 skenario kegagalan; Debt parity tests hijau.

---

## Fase 3 — Financial Detective Core Intelligence (Identitas A–E)
- **Tujuan Utama:** Mengubah Dompet Detective dari pencatat keuangan menjadi *Financial Detective* sejati melalui 5 fitur identitas inti (`A–E`).
- **Task ID:** `DD-P3-01` s.d. `DD-P3-06` (`DD-F021` [C], `DD-F037` [B], `DD-F039` [E], `DD-F038` [D], `DD-F036` [A], `DD-F047`/`DD-F049`/`DD-F051`/`DD-F052`/`DD-F054`).
- **Deliverables:**
  1. **Daily Safe-to-Spend Gauge** (`SafeToSpendEngine`) di Home Dashboard Android & Web.
  2. **Suspicious Transaction Detector** (5 aturan: Duplikat, MAD Spike, Larut Malam, Micro-Burst, Price Hike) + Dismissal registry.
  3. **Money Leak Map** (Heatmap 7-hari × kategori/slot waktu + Proyeksi Tahunan + Konversi % Target Impian).
  4. **Financial Survival Mode** (Trigger otomatis/manual, jatah harian esensial, pembekuan Wants sementara, Survival XP).
  5. **Detective Case Report** (Dossier mingguan/bulanan + skor/vonis A–D + Ekspor PDF/Markdown offline lokal).
- **Dependencies:** Fase 1 & 2 (membutuhkan `Recurring Bills`, `Payday Cycle`, `Wallets`, `Timestamp createdAtIso` akurat).
- **Affected Modules:** `domain/SafeToSpendEngine.kt`, `domain/AnomalyDetector.kt`, `domain/LeakMapEngine.kt`, `domain/CaseReportGenerator.kt`, plus padanan `src/utils/*.ts`, UI di `HomeDashboard` & `Investigate`.
- **Mandatory Tests:** Unit test deterministik ke-5 engine termasuk dataset kosong, outlier ekstrem, payday shift, dan performa 5.000 transaksi < 100ms.
- **Acceptance Criteria:** Ke-5 fitur berjalan 100% offline tanpa network call, terlokalisasi penuh di 12 bahasa (khususnya `id` & `en`), dan tidak memodifikasi record transaksi historis.
- **Risks & Mitigation:** False positive alarm pada transaksi normal -> wajib minimum sampel + tombol "Tandai Wajar" persisten.
- **Complexity:** Tinggi (`XL`).
- **DoD:** Seluruh unit test pure-engine lulus; UI heatmap & gauge lolos uji responsivitas layar sempit (~360dp) dan mode gelap.

---

## Fase 4 — Behavioral Coaching (Identitas F–H) & Gamifikasi Lanjut
- **Tujuan Utama:** Menyatukan edukasi, pencegahan impulsif, dan simulasi masa depan secara personal.
- **Task ID:** `DD-P4-01` s.d. `DD-P4-05` (`DD-F040` [F], `DD-F041` [G], `DD-F042` [H], `DD-F071`–`DD-F076`, `DD-F046`).
- **Deliverables:**
  1. **What-If Simulator Terpadu** (menghubungkan potongan pengeluaran/leak langsung ke percepatan `DebtPayoffEngine` & `MoneyTimeMachine`).
  2. **Financial DNA 6-Sumbu & Radar Chart** + *Collecting Clues* state untuk pengguna baru.
  3. **Impulse Purchase Cooling Period Vault** (Timer 24/48/72j + WorkManager notifikasi lokal + +40 XP & 1-tap alih ke Goal saat dibatalkan).
  4. **Android Gamification Parity**: Needs vs Wants sorting game, Mini Business 5-day sim, Badges system, Mode-specific Quiz Packs (`junior`/`teen`/`pro`), Streak Freeze.
  5. **Local Notification Reminders (`WorkManager`)** untuk Cooling timer, tagihan H-3, dan pengingat harian opsional.
- **Dependencies:** Fase 2 & Fase 3.
- **Affected Modules:** `CoolingVaultEngine`, `FinancialDnaEngine`, `WhatIfEngine`, `MissionsScreen`, `WorkManager` workers Android (`POST_NOTIFICATIONS` Android 13 runtime permission handling).
- **Mandatory Tests:** Unit test state machine Cooling Vault (`cooling -> skipped/bought`), skor Financial DNA 5 arketipe, dan permission denial graceful handling pada Android 13.
- **Acceptance Criteria:** Penolakan izin notifikasi Android 13 tidak menyebabkan crash; timer Cooling Vault akurat walau app dimatikan.
- **Risks & Mitigation:** Over-gamification membuat user Pro jengah -> sediakan toggle *"Tampilan Ringkas / Minimalkan Gamifikasi"* di mode `pro`.
- **Complexity:** Sedang-Tinggi (`L`).
- **DoD:** Paritas Web & Android untuk academy + F–H tercapai.

---

## Fase 5 — Otomasi Offline, OCR Struk Lokal, CSV Importer & Aksesibilitas
- **Tujuan Utama:** Memangkas friksi input manual dengan teknologi on-device yang tetap gratis (Rp0) dan menjaga privasi.
- **Task ID:** `DD-P5-01` s.d. `DD-P5-05` (`DD-F043`, `DD-F044`, `DD-F045`, `DD-F097`–`DD-F100`, `DD-F105`).
- **Deliverables:**
  1. **Local CSV Bank & E-Wallet Statement Importer** (mapping kolom interaktif, preview diff, deteksi duplikat otomatis sebelum masuk ledger).
  2. **On-Device Receipt OCR Scanner (Android ML Kit Text Recognition unbundled/bundled offline)** untuk membaca tanggal & total rupiah dari foto struk tanpa mengunggah gambar ke server mana pun.
  3. **Android Home Screen Widget & Quick Settings Tile** (Glance/RemoteViews: Saldo + Safe-to-Spend + Shortcut Quick Add).
  4. **Tablet/Foldable Adaptive Layout, OLED Dark Theme, TalkBack & High-Contrast Pattern Polish**.
- **Dependencies:** Fase 1–3.
- **Affected Modules:** `data/importer/CsvStatementParser.kt` & `src/utils/csvImporter.ts`, `ocr/ReceiptParser.kt`, `widget/DompetGlanceWidget.kt`.
- **Mandatory Tests:** Parser test untuk berbagai format angka CSV Indonesia (`15.000,00` vs `15,000.00` vs `-25000`) dan variasi regex total struk minimarket Indonesia.
- **Acceptance Criteria:** Impor CSV 500 baris menolak duplikat dengan akurat; OCR berjalan dalam mode pesawat (*Airplane Mode*).
- **Risks & Mitigation:** Variasi format struk termal buram -> OCR selalu membuka layar konfirmasi `TransactionDialog` (tidak pernah auto-save tanpa review user).
- **Complexity:** Tinggi (`XL`).
- **DoD:** Uji mode pesawat lulus untuk OCR & CSV import; APK size dipantau tetap wajar (model ML Kit unbundled via Play Services atau opsi modular).

---

## Fase 6 — Ekosistem Berkelanjutan, PWA & Optional Zero-PII AI
- **Tujuan Utama:** Menyempurnakan distribusi Web PWA offline, transparansi komunitas, Founder Console non-stub, dan opsi AI hemat biaya tanpa melanggar privasi.
- **Task ID:** `DD-P6-01` s.d. `DD-P6-04` (`DD-F101`, `DD-F107`, `DD-F108`, `DD-F109`, `DD-F110`, `DD-F122`).
- **Deliverables:**
  1. **Web PWA Offline-First (`manifest.webmanifest` + Service Worker Workbox/Vite PWA)** sehingga Web Companion bisa di-install dan berjalan offline.
  2. **Announcement Consumer & In-App Changelog** di Android & Web membaca koleksi `announcements` publik.
  3. **Founder Dashboard Live Aggregate Hardening** (`UserStats` & `FeatureAnalytics` hanya diaktifkan jika menggunakan agregat anonim opt-in atau Cloud Function Spark/GitHub Actions terjadwal; atau dibersihkan dari tampilan stub jika tetap pure client).
  4. **Optional Zero-PII AI Narrative Coach** (BYOK / Gemini Nano / AICore on-device di Android terbaru jika tersedia, atau opt-in Web summary hanya mengirim rasio persentase anonim—tidak pernah menjadi syarat fitur inti).
- **Dependencies:** Fase 0–5.
- **Acceptance Criteria:** Lighthouse PWA offline pass; nol PII dikirim dalam payload jaringan apa pun.
- **Complexity:** Sedang (`M`).
- **DoD:** Audit privasi & keamanan end-to-end lulus; biaya infrastruktur developer tetap Rp0/bulan.

---

## Release Candidate Checkpoint (`DD-FINAL-RELEASE-CANDIDATE-005`)

- **Web Companion & Offline PWA:** **RELEASE CANDIDATE READY** — **91 / 91** `node:test` PASS (termasuk **12 / 12** `updateChecker.test.ts`), `tsc --noEmit` PASS, `eslint firestore.rules` PASS, `vite build` + Workbox PWA PASS, **21 / 21** screenshot responsif nyata (`mobile/` 8, `tablet/` 5, `desktop/` 8) terintegrasi di `README.md`, dan bug stabilitas callback `AboutView.tsx` / `App.tsx` diperbaiki.
- **Android Native Companion:** Audit statis source Kotlin & XML **PASS** (`UpdateChecker.kt`, `UpdateNotificationManager.kt`, `UpdateBannerComponents.kt`, `MainActivity.kt`, `AboutDompetScreen.kt`, `AndroidManifest.xml`, `file_paths.xml`, paritas `values*/strings.xml`), namun eksekusi `./gradlew testDebugUnitTest lintDebug` serta screenshot emulator/perangkat fisik tetap **BLOCKED IN CONTAINER** (JDK/Gradle/Android SDK tidak tersedia).

