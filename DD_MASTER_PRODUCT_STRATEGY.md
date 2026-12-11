# DD_MASTER_PRODUCT_STRATEGY — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Status:** Approved Strategic Blueprint (`PLANNING ONLY — ZERO CODE CHANGES`)  
**Owner & Founder:** SURYA ALFARIZKY (`ITSME.CUYA`)  
**Product Vision:** **All-in-One Personal Finance Management + Financial Detective**  
**Tagline:** *"Misi Kecil, Keuangan Lebih Pintar!" / "Small Missions, Smarter Finance!"*

---

## 1. Executive Summary

**Dompet Detective** menggabungkan manajemen keuangan pribadi yang praktis (*multi-wallet ledger, budgeting, savings goals, debt payoff, calendar, export/backup*) dengan mesin analitik **Financial Detective** berbasis aturan deterministik (*offline-first*) dan gamifikasi ringan (*XP, detective rank, missions, academy, badges*).

Audit langsung terhadap source code Web (`src/`) dan Android (`android/`) menunjukkan fondasi UI, lokalisasi 12 bahasa (`id`, `en`, `ms`, `ar` RTL, `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`), dan arsitektur offline-first sudah kuat. Namun terdapat **kesenjangan paritas fitur, bug integritas data/sinkronisasi, celah keamanan backup cloud, dan beberapa fitur yang masih berstatus parsial atau stub**.

Dokumen ini menetapkan strategi produk, batas arsitektur Rp0, peta fitur lengkap, dan urutan eksekusi 12–24 bulan agar Dompet Detective berkembang secara aman, konsisten antara Android dan Web, dan bebas biaya operasional pribadi.

---

## 2. Strategic Pillars (Keputusan Produk yang Telah Ditetapkan)

1. **All-in-One Personal Finance + Financial Detective Identity**
   - Bukan sekadar pencatat transaksi pasif dan bukan sekadar game edukasi.
   - Setiap transaksi nyata langsung memberi *insight* detektif yang dapat ditindaklanjuti (*Money Leak Map, Daily Safe-to-Spend, Suspicious Transaction Detector, Financial Survival Mode, What-If Simulator, Financial DNA, Impulse Cooling Period, Detective Case Report*).
2. **Android-First, Web-Companion, Gradual Feature Parity**
   - **Android (`Kotlin / Jetpack Compose / Room v1`)** adalah aplikasi utama harian (*primary daily driver*) karena keunggulan notifikasi lokal, biometrik OS, SAF export, kinerja offline native, dan target perangkat pengguna Indonesia (termasuk kelas menengah seperti Redmi Note 8 Pro / Android 13).
   - **Web (`React / TypeScript / Vite / IndexedDB / Firebase Auth`)** berfungsi sebagai *companion workspace* (analisis layar lebar, simulator utang/What-If interaktif, Google Drive backup inspection, Founder Admin Console).
   - Keduanya wajib berbagi **Canonical Vault Contract v2** agar file cadangan JSON/terenkripsi dapat dipulihkan lintas platform tanpa kehilangan dompet, transfer, term utang, atau tombstone penghapusan.
3. **Zero Operational Cost Mandate (Rp0/Bulan)**
   - **Data finansial pengguna tidak pernah disimpan di server milik developer.**
   - Penyimpanan lokal 100% di perangkat (`Room SQLite` di Android, `IndexedDB` di Web).
   - Backup & sinkronisasi lintas perangkat memanfaatkan **Google Drive pribadi milik pengguna** (`drive.appdata` / `drive.file`) dengan kuota akun Google pengguna.
   - Analitik detektif dan simulasi finansial dijalankan **100% lokal secara deterministik di perangkat** (zero LLM token cost). AI opsional hanya boleh ditambahkan sebagai *add-on non-blocking* (mis. BYOK / on-device / quota-capped free proxy tanpa PII finansial mentah).
   - Firebase Spark (Free Tier) dibatasi **hanya** untuk autentikasi Google Sign-In Web, pengumuman publik non-finansial (`announcements`), metadata backup non-finansial (`driveBackupsMeta`), feedback terstruktur (`feedbackReports`), dan `founderAdmin` (`kontakcuya@gmail.com`).
4. **Privacy, Data Safety & Anti-Data-Loss Invariants**
   - Perubahan bahasa/tema/mode **tidak pernah** mengubah nominal, catatan, tanggal, kategori, atau record database yang sudah ada (menjaga hasil perbaikan `FIX-UI-LOCALE-003` & `FIX-LOCALE-GLOBAL-004`).
   - Restore atau sinkronisasi tidak boleh menimpa konflik secara diam-diam dan wajib menyimpan *Pre-Restore Rollback Snapshot*.
   - **SHA-256 hanyalah verifikasi integritas (checksum), bukan enkripsi.** Enkripsi cadangan sejati wajib memakai AEAD (`AES-256-GCM`) dengan derivasi kunci (`PBKDF2-HMAC-SHA256` / `Argon2id`).
5. **Non-Intrusive Ethics & Monetization Guardrails**
   - Tanpa iklan pihak ketiga yang melacak pengguna, tanpa paywall agresif pada fitur pencatatan inti, tanpa dark pattern.
   - Dukungan sukarela melalui QRIS resmi (`PapSky` / `SURYA ALFARIZKY` / NMID `ID1022193763185`) hanya muncul secara sopan setelah pengguna menyelesaikan aksi bermakna dan dapat di-snooze 7 hari atau disembunyikan permanen.

---

## 3. Target Segments & Mode Experience Mapping

| Segmen & Mode | Target Pengguna | Fokus Fitur Utama | Nada & Kompleksitas UI |
|---|---|---|---|
| **Junior (`junior`)** | Anak & pra-remaja (belajar uang saku) | Uang saku, Needs vs Wants sorting, Dream Wishlist, Celengan streak, Academy quiz & cerita detektif | Visual ramah, istilah sederhana, edukasi kebiasaan dasar |
| **Teen (`teen`)** | Pelajar SMP/SMA/Mahasiswa | Multi-wallet (Tunai/E-Wallet), Safe-to-Spend harian, Leak Map jajan, Cooling Period impulsif, Mini Business sim | Seimbang antara kontrol uang jajan, target tabungan, & misi XP |
| **Pro (`pro`)** | Pekerja muda, freelancer, rumah tangga awal | Multi-wallet & transfer, Budget per kategori & alert, Debt Avalanche/Snowball + APR, Survival Mode, Case Report, Encrypted Drive Sync | Ringkas, metrik tabular presisi, kontrol penuh atas cashflow & utang |

---

## 4. Current State Reality Check (Verified Code Summary)

### A. Keunggulan Saat Ini
- **Lokalisasi 12 Bahasa Solid:** `LocalizationResourcesTest` & `i18n.test.ts` (36/36 tes Web lulus; 545 key EN/ID parity di Android tervalidasi statis).
- **Android Offline Persistence & Multi-Wallet:** Room v1 sudah memiliki `WalletAccountEntity` + `WalletTransferEntity` dengan perhitungan saldo per dompet dan total saldo yang akurat (`FinanceMath.kt`).
- **Web Debt Payoff Simulator & Drive Sync Engine:** `debtPayoffEngine.ts` (Snowball vs Avalanche, kurva SVG, unpayable warning, XP bonus) dan `driveSyncEngine.ts` (diff plan, conflict modal, pre-restore snapshot, rollback, sync history) sudah diuji dengan `node:test`.
- **Founder Governance & Security Foundation:** `firestore.rules` dan `FOUNDER_DASHBOARD_ARCHITECTURE.md` memblokir total penyimpanan transaksi/nominal finansial di Firestore dan membatasi admin RBAC ketat ke `kontakcuya@gmail.com`.

### B. Kesenjangan Kritis yang Harus Dibereskan Sebelum Ekspansi Fitur (`P0`)
1. **Android `BackupSchemaValidator` Tidak Kompatibel dengan Web & Menghilangkan Data:**
   - Signature berbeda (`DOMPET_DETECTIVE_ANDROID` vs `dompet-detective-backup`), tidak menyertakan `missions` progress, membuang record `isDemo = true` walau pengguna mungkin tetap mengandalkan saldo/referensi tertentu jika belum clear demo (atau butuh migrasi eksplisit), hanya mendukung mode *Replace All* (tanpa *Merge*, *Pre-Restore Snapshot*, atau *Google Drive*).
   - `DompetViewModel.saveTransaction()` menimpa `createdAtIso = Instant.now()` saat *edit* transaksi.
   - `DompetViewModel.claimMission()` hanya mengecek `!mission.claimed`, tidak memvalidasi `mission.completed` di layer ViewModel (Web `App.tsx` bahkan membuka tombol *"Complete & Claim"* untuk misi yang belum selesai).
2. **Keamanan Backup & OAuth Web Perlu Pengencangan Segera:**
   - `src/firebase.ts` meminta **13 scope Google** termasuk full `https://www.googleapis.com/auth/drive` (akses penuh seluruh file Drive pengguna). Harus dipersempit ke `drive.appdata` / `drive.file`.
   - Backup JSON di Google Drive saat ini **plaintext** (belum terenkripsi AES-256-GCM meski dokumen audit menyebut cadangan aman).
   - Tidak ada **`deletedAt` tombstones** di Web maupun Android: penghapusan item pada Perangkat A dapat hidup kembali (*resurrection*) saat *2-way sync* atau *merge* dengan Perangkat B.
   - `DriveBackupPanel.tsx` melakukan double-invocation `applyVaultMerge` sebelum dan sesudah `await updateDriveBackup(...)` yang berisiko *race condition* bila state lokal berubah saat upload.
   - `src/storage/localDb.ts` menulis ulang payload besar ke `localStorage` di setiap mutasi state (`STORAGE_KEY` + `SNAPSHOT_STORAGE_KEY`), berisiko menabrak batas ~5MB `QuotaExceededError`.
3. **Paritas & Konsistensi Gamifikasi/Ledger:**
   - Web tidak memiliki Multi-Wallet (`wallets` & `transfers`) dan streak harian (`streakDays`) di `App.tsx` tidak pernah bertambah otomatis.
   - Android belum memiliki Debt Interest Calculator (Snowball/Avalanche), pembayaran cicilan parsial utang, edit goal/utang/wallet, hapus budget, Monthly Financial Calendar, UI untuk `submitFeedbackReport`, serta mini-game `Needs vs Wants` & `Mini Business`.
   - `UserStatsStubCard` & `FeatureAnalyticsStubCard` di Founder Dashboard masih stub (`—`), dan dependensi unused (`@google/genai`, `express`) masih ada di `package.json`.
   - Asset resmi `qris_papsky.jpg` tidak tersedia di direktori workspace kontainer ini (ada di mesin lokal Windows; Web/Android fallback aktif saat aset tidak ada).

---

## 5. Strategic Direction Summary (24-Month Horizon)

| Fase | Fokus Strategis | Outcome Utama |
|---|---|---|
| **Fase 0** | Stabilization, Security & Canonical Contract | Scope OAuth minimal, Schema v2 + Tombstones, perbaikan bug mission/streak/edit timestamp, cleanup dead code & storage quota safety |
| **Fase 1** | Core Ledger & Backup Parity (Android ↔ Web) | Multi-wallet di Web, Edit/Hapus lengkap di Android, Monthly Calendar Android, AES-256-GCM Encrypted Backup & Cross-Platform Restore |
| **Fase 2** | Android Google Drive Sync & Debt Mastery | Google Drive `drive.appdata` Sync Engine di Android + Snowball/Avalanche Calculator + cicilan parsial utang + Pengingat lokal offline |
| **Fase 3** | Financial Detective Core Intelligence (Identity A–E) | Daily Safe-to-Spend, Suspicious Transaction Detector, Money Leak Map, Financial Survival Mode, Detective Case Report |
| **Fase 4** | Behavioral Coaching & Simulation (Identity F–H + Academy) | What-If Simulator, Financial DNA Radar, Impulse Cooling Period Vault, Paritas Mini-Game & Onboarding interaktif |
| **Fase 5** | Smart Automation Offline & Accessibility | Recurring transactions, OCR struk on-device (ML Kit), Import mutasi CSV bank/e-wallet lokal, Widget Android, WCAG/RTL polish |
| **Fase 6** | Sustainable Ecosystem & Optional AI Insights | Privacy-preserving opt-in telemetry/feedback UI, Founder Dashboard live aggregates, Optional zero-PII AI Coach |

---

## 6. Success Metrics (Rp0 & Privacy-Safe)

Karena aplikasi berprinsip offline-first tanpa tracker komersial, keberhasilan diukur melalui metrik kualitas teknik & sinyal opt-in:
- **Zero Financial Data Loss Incidents:** 100% tes migrasi Room & restore lintas versi lulus tanpa kehilangan saldo atau record editan pengguna.
- **Cross-Platform Vault Portability:** File backup dari Android v2 dapat di-restore/merge di Web dan sebaliknya dengan diff 0-selisih saldo.
- **Test Coverage Gate:** >= 95% aturan bisnis murni (`FinanceMath`, `MysteryEngine`, `DebtPayoffEngine`, `SafeToSpend`, `AnomalyDetector`, `BackupSchemaValidator`, `VaultSyncEngine`) tercakup oleh unit test otomatis (`node:test` + JUnit 4).
- **Device Readiness (Redmi Note 8 Pro / Android 13):** Startup dingin < 1.5 detik, switching bahasa real-time 0 mutasi DB, 12 bahasa valid tanpa hardcoded literal.
