# DD_PRODUCT_FEATURE_CATALOG — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Scope:** Hasil Audit Validasi Kode Nyata (20 Subsistem), Evaluasi Ulang Katalog `DD-F001`–`DD-F110` + Fitur Baru (`DD-F111`–`DD-F126`), Spesifikasi Lengkap 8 Fitur Identitas Detektif (`A`–`H`), Top 30, Top 10, dan Daftar Anti-Build.

---

## Bagian 1 — Audit Validasi Kondisi Aktual Kode (20 Subsistem)

Legenda Status: **Fully working** | **Partially working** | **UI only** | **Stub / placeholder** | **Broken** | **Not implemented** | **Tidak dapat diverifikasi**

| # | Fitur / Subsistem | Web (`src/`) | Android (`android/`) | Kondisi Aktual (Terverifikasi di Kode) | Masalah Ditemukan | Rekomendasi |
|---|---|---|---|---|---|---|
| 1 | Onboarding & Experience Modes | **Fully working** | **Fully working** | Web `OnboardingView.tsx` & Android `OnboardingScreen.kt` memilih nickname, mode (`junior`/`teen`/`pro`), & bahasa sebelum masuk app. | Android APK belum bisa di-build/run di container (no JDK/SDK). | Pertahankan; tambahkan quick-start goal/wallet pilihan di Fase 4. |
| 2 | Multi-Wallet & Account Switcher | **Not implemented** | **Partially working** | Android punya `WalletAccountEntity`, filter dompet, tambah dompet, hapus dompet non-default (`WalletScreen.kt`). Web masih 1 saldo global (`calculateBalance`). | Android belum bisa **edit/rename dompet** atau ubah saldo awal. Web belum mendukung multi-wallet sama sekali. | Tambahkan edit wallet di Android & migrasi multi-wallet di Web (`P1`). |
| 3 | Wallet Transfers | **Not implemented** | **Partially working** | Android punya `WalletTransferEntity`, `transferBetweenWallets()`, dan riwayat transfer (`WalletScreen.kt`). | Tidak ada validasi saldo cukup, tidak ada edit/hapus transfer, belum mendukung biaya admin transfer (`feeIdr`). Web belum punya. | Lengkapi edit/hapus transfer + `feeIdr` + parity Web (`P1`). |
| 4 | Income & Expense Logging | **Fully working** | **Partially working** | Web `TransactionModal.tsx` & Android `TransactionDialog.kt` dukung nominal, kategori kanonik, tanggal, Need/Want, catatan. | Android `saveTransaction` menimpa `createdAtIso` saat edit; input tanggal pakai teks mentah (bukan DatePicker). | Pertahankan `createdAtIso` asli + pakai Material 3 `DatePickerDialog` (`P0`/`P1`). |
| 5 | Categories & Search Filter | **Fully working** | **Fully working** | 9 kategori expense + 7 kategori income kanonik; pencarian Web & Android mencocokkan catatan, key, dan label terjemahan aktif. | Belum mendukung sub-kategori atau custom user category. | Tambah custom tags/categories di `P2` tanpa merusak canonical keys. |
| 6 | Budgets & Spending Alerts | **Partially working** | **Partially working** | Web & Android bisa upsert budget per kategori & menghitung progress bar bulan berjalan. | Tidak ada UI **hapus budget** di Web maupun Android; belum ada alert threshold 80% / notifikasi real-time sebelum jebol; belum per-dompet. | Tambah delete budget, threshold alert (80%/100%), dan notifikasi (`P1`/`P2`). |
| 7 | Savings Goals & Dream Wishlist | **Partially working** | **Partially working** | Buat target, pilih 8 ikon impian, setor tabungan, hapus target, hitung saran harian/mingguan. | Setoran goal **tidak memotong saldo dompet** (risiko saldo ganda); tidak ada fitur edit target/nominal goal di kedua platform. | Hubungkan opsi "Potong dari Dompet" (creates `Savings Transfer` tx) + Edit Goal (`P1`). |
| 8 | Money Time Machine | **Fully working** | **Fully working** | Simulasi percepatan target tabungan (Gentle/Steady/Turbo + slider harian + estimasi tanggal selesai). | Belum memperhitungkan rasio arus kas bersih aktual pengguna sebagai rekomendasi default. | Integrasikan dengan Safe-to-Spend & What-If Simulator (`P2`). |
| 9 | Debt & Receivables + Payoff Simulator | **Fully working** | **Partially working** | Web punya catatan utang/piutang, cicilan parsial, progress bar, APR%, Min Payment, & `DebtInterestCalculator.tsx` (Snowball vs Avalanche + grafik SVG + XP). Android hanya punya tambah, toggle lunas, & hapus. | Android belum punya **APR%, Min Payment, cicilan parsial, edit utang, & Snowball/Avalanche Calculator**. | Porting `debtPayoffEngine` + UI cicilan parsial ke Android (`P1`/`P2`). |
| 10 | Money Mystery Engine | **Partially working** | **Partially working** | Menghasilkan hingga 5 kasus deterministik (*Largest Category, Frequent Category, Small Leaks <=Rp35rb, Spike >=2x median, Needs vs Wants*). | Ambang Rp35rb statis; belum ada deteksi duplikat transaksi, lonjakan langganan, atau laporan kasus periodik (*Case Report*). | Tingkatkan menjadi 8 Fitur Identitas Detektif (`P2`–`P3`). |
| 11 | Gamification (XP, Level, Streak, Missions, Badges) | **Partially working** | **Partially working** | Level, misi harian/mingguan/bulanan, kuis, Escape Room; Web punya juga Needs-vs-Wants game, Mini Business 5 hari, & Badges. | **Bug Web:** `handleClaimMission` bisa klaim misi yang belum `completed`! **Bug Web:** `streakDays` tidak pernah bertambah otomatis! **Bug Android:** `claimMission` tidak cek `mission.completed` di ViewModel; level threshold beda (`120` vs `150`); Android tidak punya Badges, Needs-vs-Wants game, & Mini Business. | Perbaiki guard misi & auto-streak (`P0`), samakan threshold XP, & parity mini-game di Android (`P3`). |
| 12 | Monthly Financial Calendar | **Fully working** | **Not implemented** | Web `ProfileView.tsx` merender kalender bulanan interaktif dengan net harian (`+50k`/`-20k`) & rincian transaksi per tanggal. | Android belum memiliki layar/kartu kalender finansial sama sekali. | Implementasikan `FinancialCalendarCard` di Android (`P1`). |
| 13 | Backup & Restore Lokal (JSON / CSV) | **Partially working** (CSV only) | **Partially working** | Web ekspor CSV lokal; Android ekspor/impor SAF JSON + checksum SHA-256 + ekspor CSV terlokalisasi. | Web tidak punya tombol ekspor/impor file JSON lokal langsung. Android restore bersifat **Replace-Only**, menghapus `isDemo`, mengabaikan `missions`, dan schema-nya tidak kompatibel dengan Web. | Satukan dalam Canonical Vault Schema v2 + AES-256-GCM + Merge & Local JSON export/import di Web (`P0`/`P1`). |
| 14 | Google Drive Backup & 2-Way Sync | **Partially working** | **Not implemented** | Web punya `googleDriveService.ts`, `driveSyncEngine.ts`, `DriveBackupPanel.tsx` (upload, list, restore replace/merge, conflict UI, pre-restore snapshot, rollback, sync history). | **Celah Keamanan:** Web minta 13 scope termasuk full `drive`; file JSON di Drive **plaintext**; tidak ada tombstones (risiko resurrection); race condition double `applyVaultMerge` di `DriveBackupPanel`; `localStorage` quota bloat. Android baru punya konstanta scope `drive.appdata`. | Fix P0 Web security/tombstones/storage; implementasi Google Drive AppData Sync di Android (`P2`). |
| 15 | Auth & Founder Governance (`firestore.rules`) | **Fully working** (Auth+Rules) | **Not implemented** | Web Firebase Auth Google Sign-In, `firestore.rules` anti-PII-finansial, RBAC ketat `kontakcuya@gmail.com`. | `auth/oauth` Google Sign-In hanya ada di Web; Android pure offline tanpa Auth saat ini. | Pertahankan zero-PII Firebase; gunakan Google Sign-In/Credential Manager Android khusus untuk Drive Sync (`P2`). |
| 16 | Founder Dashboard & Feedback Pipeline | **Partially working** / **Stub** | **Not implemented** | `AnnouncementsStubCard` live CRUD ke Firestore; `submitFeedbackReport()` sudah ada di `firestoreService.ts` + rules. `UserStatsStubCard` & `FeatureAnalyticsStubCard` hanya **Stub (`—`)**! | Pengguna **tidak punya UI form** untuk mengirim laporan bug/masukan (`submitFeedbackReport` yatim/unused); 2 kartu admin hanya placeholder. | Tambah form Feedback di Profile/About (`P1`) & perjelas status kartu statistik Founder (`P4`). |
| 17 | Lokalisasi 12 Bahasa & RTL | **Fully working** | **Fully working** (statis; runtime APK perlu tes fisik) | 12 bahasa (`en`, `id`, `ms`, `ar` RTL, dll.), `LocaleManager`, live switching tanpa restart & tanpa ubah data Room. | Android `MissionsScreen.kt:157` punya `"5"` hardcoded (minor angka). Eksekusi device Redmi Note 8 Pro belum diverifikasi ulang pasca `FIX-LOCALE-GLOBAL-004` di container ini. | Jalankan checklist Redmi Note 8 Pro pada Windows build (`P0`). |
| 18 | Voluntary QRIS Support & Social Channels | **Partially working** | **Partially working** | `AboutView`/`AboutDompetScreen`, `SupportDevelopmentScreen`, `QrisViewerDialog`, `SocialBrandIconsRow`, `SupportPromptEvaluator` lengkap. | File gambar `qris_papsky.jpg` **tidak ada di repo container ini** (hanya ada di lokal Windows; Web & Android jatuh ke mode fallback jika file absen). | Pastikan asset QRIS dibundel di build lokal & sinkronkan ke `public/qris/` (`P0` ops/build check). |
| 19 | Security & Privacy Controls | **Partially working** | **Partially working** | Zero financial data in Firestore; Wipe All Data; Clear Demo Data; token OAuth tidak disimpan ke disk. | Belum ada **PIN / Biometric App Lock**, mode privasi (*Hide Balances*), atau enkripsi AES-256-GCM pada database/ekspor. | Tambah Biometric/PIN App Lock & Privacy Masking (`P1`) + Encrypted Backup (`P0`/`P1`). |
| 20 | Automated Test Suite & Hygiene | **Partially working** | **Tidak dapat diverifikasi** | Web: `36/36` tes `tsx --test` lulus. Android: 6 class JUnit 4 ditulis. `package.json` masih menyimpan `@google/genai` & `express` tak terpakai. | Android JUnit & APK build terblokir container tanpa JDK/SDK; Web belum punya komponen/E2E UI test otomatis di repo. | Bersihkan unused deps (`P0`), tambah unit test pure-engine tiap fitur baru, & verifikasi Gradle di Windows. |

---

## Bagian 2 — Evaluasi Ulang Katalog 110 Fitur (`DD-F001`–`DD-F110`) + Fitur Baru (`DD-F111`–`DD-F126`)

> Catatan Penomoran: Seluruh ID `DD-F001`–`DD-F110` dipetakan secara konsisten tanpa duplikasi ke domain fungsionalnya. Fitur baru yang ditemukan dari audit gap kode nyata (`Multi-Wallet Web Parity`, `Android Debt Calculator`, `Vault Schema v2 Tombstones`, `AES-256-GCM Backup Encryption`, dll.) dan detail tambahan ditempatkan sebagai `DD-F111`–`DD-F126`.

### Ringkasan Matriks Klasifikasi (`P0`–`P4` & Drop/Defer)

#### A. `P0` — Kritis: Integritas Data, Keamanan, & Perbaikan Bug Nyata
- **`DD-F083`** *(Diperbarui)* **Least-Privilege Google OAuth Scopes (`drive.appdata` / `drive.file`)** — Hapus 11 scope Drive berlebih di `src/firebase.ts`.
- **`DD-F084`** *(Diperbarui)* **Vault Schema v2 & Deletion Tombstones (`deletedAtIso`)** — Kontrak portabel Android↔Web + pencegahan resurrection saat sync.
- **`DD-F085`** *(Diperbarui)* **AES-256-GCM Authenticated Backup Encryption** — Enkripsi nyata dengan PBKDF2-HMAC-SHA256 (mengganti anggapan salah bahwa SHA-256 = enkripsi).
- **`DD-F111`** *(Baru)* **Fix Gamification Exploits & Auto-Streak (`App.tsx` + `DompetViewModel.kt`)** — Tolak klaim misi jika `!completed`, aktifkan `streakDays` otomatis di Web, samakan XP threshold.
- **`DD-F112`** *(Baru)* **Fix Transaction Edit `createdAtIso` & Web `localStorage` Quota** — Pertahankan timestamp asli saat edit di Android; pindahkan primary & snapshot Web eksklusif ke IndexedDB; fix async lock `DriveBackupPanel`.
- **`DD-F113`** *(Baru)* **Dependency & Build Hygiene + QRIS Asset Verification** — Hapus `@google/genai`/`express` tak terpakai, jalankan Gradle & checklist Redmi Note 8 Pro.

#### B. `P1` — Pondasi Produk All-in-One & Paritas Android ↔ Web
- **`DD-F001`**: **Multi-Wallet Web Parity & Unified Wallet Types** (Cash, Bank, E-Wallet, Tabungan).
- **`DD-F002`**: **Edit/Rename Wallet & Edit Initial Balance** (Android & Web).
- **`DD-F003`**: **Wallet Transfer Lengkap (Edit, Hapus, Admin Fee, Guard Saldo)**.
- **`DD-F004`**: **Transaction DatePicker & Rich Search Filter (Rentang Tanggal, Nominal, Tag, Wallet)**.
- **`DD-F005`**: **Quick-Log Templates & Favorite Presets** (1-tap catat pengeluaran rutin seperti kopi/parkir/ojol).
- **`DD-F006`**: **Split Transaction** (1 struk belanja dibagi ke beberapa kategori/Need vs Want).
- **`DD-F007`**: **Refund / Cashback Reversal Link** (menautkan pengembalian dana ke pengeluaran asal agar laporan tidak bias).
- **`DD-F008`**: **Custom Categories & Icons** (di atas canonical key agar tetap aman lintas bahasa).
- **`DD-F022`**: **Budget CRUD Lengkap (Hapus/Edit Budget & Reset Periode Custom / Payday Cycle)**.
- **`DD-F023`**: **Proactive Budget Threshold Alerts (80% Kuning, 100% Merah)**.
- **`DD-F056`**: **Goal Edit & Optional Wallet-Linked Deposit** (potong saldo dompet otomatis via `Savings Transfer` atau manual tanpa double-count).
- **`DD-F057`**: **Android Partial Debt Payment, Debt Edit & Receivable Collection Tracking**.
- **`DD-F058`**: **Android Debt Interest Calculator Parity (Snowball vs Avalanche + SVG Chart)**.
- **`DD-F096`**: **Android Monthly Financial Calendar View** (paritas Web `ProfileView` kalender).
- **`DD-F086`**: **Web Local JSON Encrypted Export/Import + Android Merge Restore & Pre-Restore Rollback**.
- **`DD-F087`**: **Biometric / PIN App Lock & Balance Privacy Masking ("Eye Toggle")**.
- **`DD-F106`**: **In-App Feedback & Bug Report UI** (menghubungkan UI ke `submitFeedbackReport()` yang sudah ada).

#### C. `P2` — Identitas Utama "Financial Detective" & Cloud Sync Android
- **`DD-F036`**: **[Identitas A] Detective Case Report** — Dossier investigasi mingguan/bulanan + ekspor gambar/PDF ringkas.
- **`DD-F037`**: **[Identitas B] Suspicious Transaction Detector** — Deteksi lonjakan statistik (MAD/IQR), duplikat tak sengaja, transaksi larut malam, dan lonjakan frekuensi merchant.
- **`DD-F021`**: **[Identitas C] Daily Safe-to-Spend Gauge** — Batas belanja aman hari ini berbasis saldo likuid, tagihan tertunda, dan sisa hari gajian.
- **`DD-F038`**: **[Identitas D] Financial Survival Mode** — Mode darurat otomatis/manual saat runway tipis, membekukan kategori Wants & mengaktifkan jatah harian survival.
- **`DD-F039`**: **[Identitas E] Money Leak Map** — Peta kebocoran pengeluaran kecil berulang (berdasarkan kategori × hari × jam) + proyeksi kebocoran tahunan.
- **`DD-F088`**: **Android Google Drive (`drive.appdata`) Backup, Restore Merge & Conflict Resolution Parity**.
- **`DD-F024`**: **Recurring Transactions & Subscription/Bill Tracker** (tagihan bulanan/mingguan otomatis + pengingat H-3).
- **`DD-F025`**: **Custom Billing/Payday Cycle** (mis. tanggal 25 ke 24, bukan hanya tanggal 1–31).
- **`DD-F059`**: **Emergency Fund Runway Calculator** (berapa bulan dana darurat bertahan berdasarkan pengeluaran *Needs* rata-rata).

#### D. `P3` — Coaching Perilaku, Otomasi Offline & Gamifikasi Lanjut
- **`DD-F040`**: **[Identitas F] What-If Simulator** — Simulasi interaktif *"Bagaimana jika potong X atau tambah nabung Y?"* terhadap tanggal lunas utang & target impian.
- **`DD-F041`**: **[Identitas G] Financial DNA Profile** — Skor 6 dimensi perilaku keuangan + arketipe detektif + radar chart.
- **`DD-F042`**: **[Identitas H] Impulse Purchase Cooling Period Vault** — Brankas jeda 24/48/72 jam sebelum pembelian Wants; beri XP bila dibatalkan & dialihkan ke tabungan!
- **`DD-F043`**: **Smart CSV / Bank & E-Wallet Statement Importer (100% Lokal)** — Mapping kolom CSV mutasi bank/e-wallet + deteksi duplikat.
- **`DD-F044`**: **On-Device Receipt OCR Scanner** — Ekstrak total & tanggal struk memakai Google ML Kit Text Recognition offline (Rp0, nol gambar dikirim ke server).
- **`DD-F045`**: **Android Quick-Tile / Home Screen Widget (Saldo, Safe-to-Spend & Quick Add)**.
- **`DD-F046`**: **Local Scheduled Reminders & Notification Channels** — Pengingat catat harian & jatuh tempo utang via `WorkManager` tanpa push server berbayar.
- **`DD-F071`–`DD-F076`**: **Android Academy Parity** — Needs vs Wants Sorting Mini-Game, Mini-Business 5-Day Sim, Virtual Badges, Adaptive Quiz Bank per Mode (`junior`/`teen`/`pro`), Mystery Streak Multiplier, XP Milestones.
- **`DD-F009`–`DD-F020`, `DD-F026`–`DD-F035`, `DD-F047`–`DD-F055`, `DD-F060`–`DD-F070`, `DD-F077`–`DD-F082`, `DD-F089`–`DD-F105`, `DD-F107`–`DD-F110`, `DD-F114`–`DD-F126`**: Dipetakan lengkap sebagai ekstensi terukur pada tabel indeks di bawah dan spesifikasi detail untuk item prioritas.

---

### Indeks Pemetaan Utuh `DD-F001`–`DD-F126` (Zero Duplicate)

| Range ID | Domain | Daftar Ringkas & Prioritas |
|---|---|---|
| `DD-F001`–`DD-F020` | **Core Finance, Multi-Wallet & Transactions** | `F001` Multi-wallet Web parity (`P1`), `F002` Edit/rename wallet & saldo awal (`P1`), `F003` Transfer edit/delete/fee/guard (`P1`), `F004` DatePicker & advanced filter (`P1`), `F005` Quick templates (`P1`), `F006` Split tx (`P1`), `F007` Refund link (`P1`), `F008` Custom categories (`P2`), `F009` Tags/labels bebas `#liburan` (`P2`), `F010` Multi-tx batch entry (`P3`), `F011` Note auto-complete offline dari riwayat (`P3`), `F012` Arsip dompet non-aktif tanpa hapus histori (`P2`), `F013` Cash reconciliation / cek saldo fisik vs app (`P2`), `F014` Exclude-from-analytics flag untuk transfer/titipan (`P2`), `F015` Attachment foto struk lokal terkompresi *tanpa upload cloud* (`P3`), `F016` Multi-currency display converter offline statis/manual (`P4`), `F017` Voice quick-input via Android SpeechRecognizer (`P4`), `F018` Duplikasi transaksi sebagai template baru (`P2`), `F019` Undo snackbar setelah hapus transaksi (`P1`), `F020` Bulk categorize / bulk delete transaksi (`P3`). |
| `DD-F021`–`DD-F035` | **Budgeting, Cashflow & Bills** | `F021` **[Identity C] Daily Safe-to-Spend** (`P2`), `F022` Budget CRUD + Payday cycle (`P1`), `F023` Budget 80%/100% alerts (`P1`), `F024` Recurring tx & bill tracker (`P2`), `F025` Custom payday cycle (`P2`), `F026` Budget rollover bulan depan (`P3`), `F027` Envelope budgeting mode (`P3`), `F028` 50/30/20 Needs-Wants-Savings rule gauge (`P2`), `F029` Fixed vs Variable cost breakdown (`P2`), `F030` Weekend vs Weekday spending pattern (`P2`), `F031` Cashflow calendar heatmap warna (`P2`), `F032` Upcoming bills timeline 30 hari (`P2`), `DD-F033` No-Spend Day tracker (`P3`), `F034` Monthly variance vs 3-month average (`P2`), `F035` Paycheck allocation planner / bagi gaji otomatis ke pos (`P3`). |
| `DD-F036`–`DD-F055` | **Financial Detective Intelligence & Automation** | `F036` **[Identity A] Detective Case Report** (`P2`), `F037` **[Identity B] Suspicious Transaction Detector** (`P2`), `F038` **[Identity D] Financial Survival Mode** (`P2`), `F039` **[Identity E] Money Leak Map** (`P2`), `F040` **[Identity F] What-If Simulator** (`P3`), `F041` **[Identity G] Financial DNA** (`P3`), `F042` **[Identity H] Impulse Purchase Cooling Period** (`P3`), `F043` Local CSV Bank/E-Wallet Importer (`P3`), `F044` Offline ML Kit Receipt OCR (`P3`), `F045` Android Home Widget & Quick Tile (`P3`), `F046` WorkManager Offline Reminders (`P3`), `F047` Subscription Creep Detector (`P2`), `F048` Lifestyle Inflation Monitor (`P3`), `F049` Payday Spike Detector (`P2`), `F050` Category Drift Alert (`P3`), `F051` Late-Night Impulse Detector (`P2`), `F052` Duplicate Charge Detector (`P2`), `F053` Merchant/Note Frequency Leaderboard (`P2`), `F054` Financial Health Score 0–100 (`P2`), `F055` Custom User Detective Rules (threshold milik user sendiri) (`P4`). |
| `DD-F056`–`DD-F070` | **Savings Goals & Debt Management** | `F056` Goal Edit & Wallet-linked deposit (`P1`), `F057` Android Debt partial payment & edit (`P1`), `F058` Android Snowball/Avalanche Parity (`P1`), `F059` Emergency Fund Runway (`P2`), `F060` Goal Milestones (25%/50%/75%/100%) (`P2`), `F061` Round-up virtual savings suggestion (`P3`), `F062` Debt Payoff Notification & Calendar (`P2`), `F063` Receivable reminder WhatsApp/Copy message template (`P2`), `F064` Sinking Funds untuk acara tahunan/lebaran/kuliah (`P3`), `F065` Debt-to-Income (DTI) ratio warning (`P2`), `F066` Extra lump-sum bonus payoff test (`P3`), `F067` Goal prioritization / lock primary goal (`P2`), `F068` Visual "Debt Free Countdown" banner (`P2`), `F069` Split bill helper -> catat piutang otomatis (`P3`), `F070` Investment/Asset manual net-worth tracker sederhana (`P4`). |
| `DD-F071`–`DD-F082` | **Gamification & Financial Academy** | `F071` Android Needs vs Wants game parity (`P3`), `F072` Android Mini Business 5-day parity (`P3`), `F073` Android Badges parity + extended badges (`P3`), `F074` Mode-specific Quiz Packs (Junior/Teen/Pro) (`P3`), `F075` Streak Freeze token (1x/minggu agar tidak stres) (`P3`), `F076` Interactive Case Stories baru (3 kasus baru) (`P3`), `F077` Savings Streak Calendar (`P3`), `F078` Weekly Detective Challenge generator (`P3`), `F079` Daily Financial Micro-Tip card lokal (`P2`), `F080` Achievement Sound/Haptic feedback toggleable (`P3`), `F081` Season/Monthly Resetting Rank Badges (`P4`), `F082` Parent-Junior Review Summary mode tanpa akun (`P4`). |
| `DD-F083`–`DD-F095` | **Security, Backup & Sync** | `F083` Least-Privilege OAuth Scopes (`P0`), `F084` Schema v2 + Tombstones (`P0`), `F085` AES-256-GCM Encrypted Backup (`P0`), `F086` Local JSON Export/Import Web + Merge Android (`P1`), `F087` Biometric/PIN Lock + Balance Masking (`P1`), `F088` Android Drive `appDataFolder` Sync Parity (`P2`), `F089` Encrypted Room SQLCipher opt-in (`P3`), `F090` Automatic Local Scheduled Backup to SAF folder (`P2`), `F091` Recovery Key printable card generator (`P1`), `F092` Conflict Diff Inspector visual side-by-side (`P2`), `F093` Backup Integrity Self-Test diagnostic (`P1`), `F094` Device Sync Registry metadata non-PII (`P3`), `F095` Secure Clipboard Auto-Clear untuk ekspor/salin sensitif (`P3`). |
| `DD-F096`–`DD-F105` | **UX, Accessibility & Platform** | `F096` Android Monthly Financial Calendar (`P1`), `F097` Material 3 Responsive Tablet/Foldable Layout (`P3`), `F098` Pure OLED Dark Mode option (`P3`), `F099` Dynamic Font Scale & Screen Reader TalkBack audit (`P2`), `F100` High-Contrast Colorblind-safe chart patterns (`P3`), `F101` PWA Offline Installability Web (`P2`), `F102` Keyboard shortcuts Web untuk Quick Entry (`P3`), `F103` Multi-step Empty State Onboarding hints (`P1`), `F104` Fast Search History & Filter Chips (`P2`), `F105` RTL Layout Mirroring Polish (`ar`) (`P2`). |
| `DD-F106`–`DD-F110` | **Ecosystem & Founder** | `F106` In-App Feedback & Bug Report UI (`P1`), `F107` In-App Changelog / "What's New" sheet (`P2`), `F108` Founder Announcement Banner consumer di Android & Web (`P2`), `F109` Anonymous Opt-in Aggregate Telemetry untuk Founder Dashboard (`P4`), `F110` Open-Source Transparency & Privacy Audit Page (`P2`). |
| `DD-F111`–`DD-F126` | **Audit Extensions & Anti-Slop** | `F111` Fix Mission Claim Guard & Web Auto-Streak (`P0`), `F112` Fix Android `createdAtIso` Edit Bug & Web IDB Storage + Async Lock (`P0`), `F113` Package Cleanup & Android Build/Device QA (`P0`), `F114` Unify XP Level Thresholds & Rewards (`P0`), `F115` Shareable Case Report Image/PDF Generator offline (`P2`), `F116` Net Worth & Liquid vs Non-Liquid Summary (`P2`), `F117` Payday Countdown Widget (`P2`), `F118` Category-to-Goal Transfer Automation (`P3`), `F119` Debt-to-Transaction Ledger Link saat bayar cicilan (`P1`), `F120` Demo Mode Interactive Reset Sandbox (`P2`), `F121` Scheduled Export Reminder (`P3`), `F122` Optional Zero-PII BYOK AI Summary (`P4`), `F123`–`F126` Reserved / Anti-Build items (lihat Bagian 6). |

---

## Bagian 3 — Spesifikasi Lengkap Fitur Prioritas & 8 Fitur Identitas Detektif (`18 Field Wajib`)

> Di bawah ini disediakan spesifikasi mendalam 18 field untuk **seluruh 8 Fitur Identitas Detektif (`A`–`H`)** ditambah item **`P0`/`P1` paling krusial** sebagai kontrak siap implementasi.

### Identitas A (`DD-F036`) — Detective Case Report (Dossier Kasus Keuangan)
1. **ID Fitur:** `DD-F036`
2. **Nama Fitur:** Detective Case Report
3. **Kategori:** Financial Detective Intelligence
4. **Prioritas:** `P2`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Partially working (baru berupa daftar kartu 5 kasus statis di `MysteryEngine`, belum ada ringkasan dossier periodik, skor kasus, riwayat laporan, atau ekspor laporan rapi).
7. **Masalah yang Diselesaikan:** Pengguna sulit melihat gambaran menyeluruh kesehatan uang bulan/minggu tertentu dan tidak punya bukti laporan yang mudah dibaca atau disimpan.
8. **Deskripsi Lengkap:** Mesin laporan periodik (Mingguan & Bulanan) yang mengompilasi pemasukan, pengeluaran, rasio Needs/Wants, 3 kebocoran utama, anomali transaksi, status Safe-to-Spend rata-rata, progres tabungan/utang, serta 3 "Aksi Detektif Pekan Depan" menjadi Dossier Detektif terstruktur yang dapat diekspor sebagai PDF/Markdown/PNG tanpa mengirim data ke server.
9. **Alur Pengguna:** Buka tab Investigate -> Pilih "Case Report" -> Pilih periode (Minggu ini / Bulan ini / Custom Cycle) -> Lihat Executive Clue Summary, Verdict Badge (`A`–`D`), & Action Checklist -> Opsional tap "Simpan PDF / Share".
10. **Struktur Data / Schema:** Pure view-model computed dari `transactions`, `budgets`, `goals`, `debts`; opsional cache `case_reports(id, periodKey, score, verdictGrade, summaryJson, createdAtIso)` di Room/IDB.
11. **Aturan Bisnis & Edge Cases:** Minimal 1 transaksi pada periode untuk menghasilkan skor; jika 0 transaksi tampilkan state *Cold Case (Belum Ada Bukti)*; transfer antar dompet (`WalletTransferEntity`) dan refund dikecualikan agar tidak menggelembungkan pengeluaran.
12. **Keamanan & Privasi:** Pembuatan PDF (`android.graphics.pdf.PdfDocument` / Browser Print CSS) berjalan 100% lokal; saat ekspor/share, tampilkan toggle *"Sembunyikan catatan pribadi"*.
13. **Ketergantungan:** `DD-F037`, `DD-F039`, `DD-F021`, `DD-F003`.
14. **Dampak Produk & Bisnis:** Mengubah aplikasi dari pencatat pasif menjadi penasihat pribadi yang membuat pengguna kembali membuka app setiap akhir pekan/bulan.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Rendering teks RTL (`ar`) atau font CJK/Devanagari pada PDF Android (`StaticLayout` + Canvas perlu dukungan fallback font sistem).
17. **Kriteria Penerimaan:** Laporan bulan dengan data identik menghasilkan angka 100% konsisten di Android & Web; PDF terbuka valid di viewer Android; nol crash pada 0 transaksi.
18. **Strategi Pengujian:** Unit test generator skor & metrik untuk periode kosong, periode hanya pemasukan, periode defisit, dan periode dengan transfer antar dompet.

### Identitas B (`DD-F037`) — Suspicious Transaction Detector
1. **ID Fitur:** `DD-F037`
2. **Nama Fitur:** Suspicious Transaction Detector (Detektor Kejanggalan Transaksi)
3. **Kategori:** Financial Detective Intelligence
4. **Prioritas:** `P2`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Partially working (baru punya rule tunggal `>= 2x median` di `MysteryEngine`).
7. **Masalah yang Diselesaikan:** Kesalahan input (salah ketik nol berlebih), double-input, biaya siluman berulang, atau belanja impulsif larut malam sering lolos tanpa disadari pengguna.
8. **Deskripsi Lengkap:** Engine statistik murni offline dengan 5 detektor deterministik:
   - *(a) Duplicate Window:* Nominal & kategori identik dalam <= 15 menit / hari yang sama dengan catatan mirip.
   - *(b) Statistical Spike (MAD-based Robust Z-Score):* `amount > median + 3 * MAD` (lebih tahan outlier ekstrem daripada mean/stddev; fallback `>= 2.5 * median` bila `MAD == 0`), minimal 5 sampel di kategori tersebut.
   - *(c) Late-Night Impulse:* Pengeluaran `isNeed == false` pukul `22:00–04:59` (`createdAtIso` lokal).
   - *(d) Micro-Burst Frequency:* >= 4 pengeluaran pada kategori yang sama dalam 24 jam.
   - *(e) Silent Recurring Price Hike:* Transaksi catatan serupa antar bulan naik >= 15%.
9. **Alur Pengguna:** Setelah transaksi tersimpan (atau di tab Investigate), badge peringatan muncul lembut ("Klaim Bukti: Terdeteksi kemungkinan input ganda / lonjakan"). Pengguna bisa klik **"Tandai Wajar (Dismiss)"**, **"Edit/Hapus Duplikat"**, atau **"Konfirmasi Anomali"**.
10. **Struktur Data / Schema:** Tabel/array lokal `dismissed_alerts(alertFingerprint, dismissedAtIso)` di Room/IDB agar peringatan yang sudah dikonfirmasi wajar tidak muncul terus-menerus.
11. **Aturan Bisnis & Edge Cases:** Jangan menandai transaksi `isDemo = true` sebagai penipuan; minimal riwayat kategori sebelum trigger spike = 5 transaksi; jangan ganggu user saat sedang input cepat (tampilkan non-blocking card/badge).
12. **Keamanan & Privasi:** 100% lokal; tanpa ML cloud eksternal.
13. **Ketergantungan:** `createdAtIso` yang akurat (`DD-F112`), UI edit/delete transaksi.
14. **Dampak Produk & Bisnis:** Langsung mencegah kesalahan saldo akibat salah ketik dan meningkatkan kepercayaan terhadap "insting detektif" aplikasi.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** *False positive* pada hari gajian atau belanja bulanan besar -> dimitigasi dengan minimal sampel + fitur *Dismiss/Whitelist pattern*.
17. **Kriteria Penerimaan:** Input dua transaksi Rp50.000 pada kategori sama di hari sama memicu alert duplikat; klik "Wajar" menyembunyikan alert secara persisten.
18. **Strategi Pengujian:** Unit test deterministik untuk ke-5 detektor + edge case `MAD == 0` + whitelist persistence.

### Identitas C (`DD-F021`) — Daily Safe-to-Spend Gauge
1. **ID Fitur:** `DD-F021`
2. **Nama Fitur:** Daily Safe-to-Spend
3. **Kategori:** Budgeting & Cashflow
4. **Prioritas:** `P2`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Not implemented.
7. **Masalah yang Diselesaikan:** Melihat saldo total Rp2.000.000 terasa aman padahal ada tagihan kos Rp1.200.000 dan sisa bulan masih 15 hari.
8. **Deskripsi Lengkap:** Indikator utama di Home Dashboard yang menghitung jatah aman pengeluaran harian real-time:
   - `LiquidBalance = Sum(Saldo dompet aktif dengan kind != "savings" / tidak dikecualikan)`
   - `CommittedBills = Sum(Recurring bills/debts jatuh tempo sebelum akhir siklus saat ini & belum dibayar)`
   - `GoalReserve = Optional alokasi tabungan terkunci`
   - `SpendablePool = LiquidBalance - CommittedBills - GoalReserve`
   - `DaysRemaining = max(1, daysBetweenInclusive(today, cycleEndDate))`
   - `DailySafeToSpend = max(0, floor(SpendablePool / DaysRemaining))`
   - `TodayRemaining = DailySafeToSpend - TodayNonBillExpense`
9. **Alur Pengguna:** Tampil di kartu hero Home di bawah Total Saldo dengan bar progres hari ini (Hijau >= 30% tersisa, Kuning < 30%, Merah <= 0) + tooltip breakdown *"Saldo - Tagihan Tertunda ÷ Sisa Hari"*.
10. **Struktur Data / Schema:** Menggunakan `wallets.includeInSafeToSpend`, `profile.activeCycleStartDay`, dan `recurringRules` / `debts.dueDateIso`.
11. **Aturan Bisnis & Edge Cases:** Jika `SpendablePool <= 0`, tampilkan `Rp0` dan tawarkan tombol cepat aktivasi **Financial Survival Mode**; pastikan perubahan hari di tengah malam langsung me-recompute tanpa input baru.
12. **Keamanan & Privasi:** Terpengaruh tombol *Hide Balance* (*Privacy Masking*).
13. **Ketergantungan:** `DD-F001`, `DD-F024`, `DD-F025`.
14. **Dampak Produk & Bisnis:** Menjadi metrik harian #1 yang membuat pengguna membuka aplikasi sebelum memutuskan jajan/belanja.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Pengguna yang belum mengisi `recurringRules` akan mendapat estimasi tanpa tagihan — UI wajib menjelaskan komponen yang dihitung agar transparan.
17. **Kriteria Penerimaan:** Saldo Rp1.000.000, tagihan Rp400.000, sisa 10 hari -> `SafeToSpend = Rp60.000/hari`; jika hari ini sudah jajan Rp20.000 -> `TodayRemaining = Rp40.000` (rumus disepakati konsisten: pakai awal hari atau sisa pool hari ini secara eksplisit).
18. **Strategi Pengujian:** Unit test pembagian sisa hari, transisi akhir bulan, tanggal kabisat, saldo negatif, dan tagihan terbayar vs belum terbayar.

### Identitas D (`DD-F038`) — Financial Survival Mode
1. **ID Fitur:** `DD-F038`
2. **Nama Fitur:** Financial Survival Mode (Mode Bertahan Keuangan)
3. **Kategori:** Financial Detective Intelligence / Cashflow Crisis
4. **Prioritas:** `P2`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Not implemented.
7. **Masalah yang Diselesaikan:** Ketika dompet menipis di akhir bulan ("tanggal tua") atau pengeluaran jauh melampaui pemasukan, pengguna butuh panduan darurat yang tegas, bukan sekadar grafik merah.
8. **Deskripsi Lengkap:** Mode proteksi krisis yang aktif otomatis (dengan persetujuan user) atau manual ketika `DailySafeToSpend < ThresholdUser` atau `RunwayDays < 7` atau `Balance < MonthlyExpense * 0.2`. Saat aktif:
   - Banner *Survival Mode* mengganti aksen sekunder menjadi *Alert Amber/Navy*.
   - Membekukan batas kategori `Wants` menjadi Rp0 sementara dan memprioritaskan hanya `Needs` (`Food & Meals`, `Transport`, `Bills & Data`).
   - Menghitung **Survival Daily Ration** (`SpendablePool / DaysToNextIncome`) dan memberi misi bertahan harian (+25 XP/hari berhasil di bawah jatah).
9. **Alur Pengguna:** Trigger banner -> Tap "Aktifkan Survival Mode" -> Tinjau daftar kategori esensial vs dibekukan -> Pantau sisa jatah harian hingga tanggal gajian/target terpenuhi -> Nonaktifkan manual atau otomatis saat siklus baru + saldo pulih.
10. **Struktur Data / Schema:** `profile.survivalModeActive`, `profile.survivalDailyLimitIdr`, `profile.survivalUntilDateIso`.
11. **Aturan Bisnis & Edge Cases:** Tidak memblokir user mencatat pengeluaran nyata (uang tetap boleh dicatat jika terlanjur keluar, hanya memberi peringatan konfirmasi sebelum simpan Wants); langsung keluar saat pemasukan baru memulihkan `SpendablePool` jika user setuju.
12. **Keamanan & Privasi:** 100% lokal; nol stigma/judgmental copywriting (bahasa suportif dan solutif).
13. **Ketergantungan:** `DD-F021`, `DD-F025`.
14. **Dampak Produk & Bisnis:** Fitur penyelamat "tanggal tua" yang sangat relevan secara kultural bagi pelajar dan pekerja di Indonesia.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Tidak boleh menyembunyikan saldo atau mencegah pencatatan darurat.
17. **Kriteria Penerimaan:** Ketika `SafeToSpend` < Rp15.000/hari, saran Survival Mode muncul; mengaktifkannya menghitung jatah esensial dan tidak mengubah catatan historis apa pun.
18. **Strategi Pengujian:** Unit test trigger condition, survival daily ration, dan non-destructive deactivation.

### Identitas E (`DD-F039`) — Money Leak Map
1. **ID Fitur:** `DD-F039`
2. **Nama Fitur:** Money Leak Map (Peta Kebocoran Uang)
3. **Kategori:** Financial Detective Intelligence / Visualization
4. **Prioritas:** `P2`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Partially working (`case-small-leaks` hanya menjumlahkan `amount <= 35_000`).
7. **Masalah yang Diselesaikan:** Pengeluaran receh berulang ("bocor halus") tidak terasa per transaksi namun menghabiskan ratusan ribu per bulan.
8. **Deskripsi Lengkap:** Visualisasi **Matrix / Heatmap Kebocoran** yang memetakan tiga sumber kebocoran nyata:
   - *(1) Kategori × Hari dalam Seminggu* (mis. Jumat–Minggu *Snacks & Drinks*),
   - *(2) Slot Waktu Rawan* (Pagi/Siang/Sore/Malam jika timestamp valid),
   - *(3) Proyeksi Kebocoran Tahunan:* `MonthlyLeakTotal * 12` disandingkan dengan berapa % target impian pengguna yang bisa dibeli dengan dana tersebut!
9. **Alur Pengguna:** Tab Investigate -> Bagian "Money Leak Map" -> Filter rentang (30 hari / 90 hari) & ambang nominal kecil (default Rp50.000, dapat digeser user) -> Ketuk sel heatmap untuk melihat daftar transaksi penyebabnya.
10. **Struktur Data / Schema:** Pure aggregation engine di `LeakMapEngine` atas `transactions` (`type == "expense"`).
11. **Aturan Bisnis & Edge Cases:** Transaksi `isNeed == true` dengan kategori pokok (seperti `Bills & Data`) dapat difilter keluar dengan toggle *"Hanya Wants / Non-Pokok"*; hindari grafik berat berbasis WebView (gunakan Jetpack Compose `Canvas` di Android & SVG/Grid di Web).
12. **Keamanan & Privasi:** Offline total.
13. **Ketergantungan:** `DD-F004`, `DD-F112`.
14. **Dampak Produk & Bisnis:** Memberi "Aha! moment" visual terbaik untuk pemasaran organik maupun retensi pengguna.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Perhitungan pada 10.000+ transaksi bisa lambat jika dihitung di UI thread -> wajib `Dispatchers.Default` di Android & `useMemo` teroptimasi di Web.
17. **Kriteria Penerimaan:** Tap sel grid menampilkan transaksi persis milik hari & kategori tersebut; proyeksi tahunan akurat `monthlyAvg * 12`.
18. **Strategi Pengujian:** Unit test agregasi matrix 7×N kategori, toggle Needs/Wants filter, dan benchmark 5.000 transaksi < 50ms.

### Identitas F (`DD-F040`) — What-If Simulator
1. **ID Fitur:** `DD-F040`
2. **Nama Fitur:** What-If Financial Simulator
3. **Kategori:** Behavioral Coaching & Simulation
4. **Prioritas:** `P3`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Partially working (baru terpecah sebagai `Money Time Machine` untuk goal saja, dan `DebtInterestCalculator` untuk utang saja).
7. **Masalah yang Diselesaikan:** Pengguna tidak mengerti hubungan langsung antara kebiasaan kecil (mis. mengurangi jajan Rp25.000 3x/minggu) dengan percepatan lunas utang atau tercapainya target impian.
8. **Deskripsi Lengkap:** Simulator terpadu berbasis skenario nyata dari data dompet pengguna:
   - Memilih *kebiasaan sumber* (mis. kurangi `Snacks & Drinks` 30%, atau tambah penghasilan sampingan RpX/bulan),
   - Memilih *tujuan alokasi dana* (`Target Tabungan A` atau `Lunasi Utang dengan Avalanche/Snowball`),
   - Menampilkan hasil instan dalam bentuk selisih hari/bulan, penghematan bunga Rp, dan tombol **"Jadikan Misi / Rencana Aktif"**.
9. **Alur Pengguna:** Tab Investigate -> "What-If Simulator" -> Pilih preset dari data real (mis. top leak category) atau atur slider Rp -> Pilih target (Goal vs Debt) -> Bandingkan Baseline vs Simulasi What-If.
10. **Struktur Data / Schema:** Pure domain engine yang menyatukan `simulateMoneyTimeMachine()` + `compareDebtStrategies()`; nol mutasi ke saldo atau transaksi asli.
11. **Aturan Bisnis & Edge Cases:** Jika pengguna belum punya utang dan belum punya goal, tampilkan mode proyeksi saldo tabungan 3/6/12 bulan; dilarang memodifikasi data DB asli selama simulasi.
12. **Keamanan & Privasi:** 100% simulasi lokal di memori.
13. **Ketergantungan:** `DD-F058`, `DD-F039`.
14. **Dampak Produk & Bisnis:** Menghubungkan insight masa lalu dengan keputusan masa depan secara konkret.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Duplikasi kalkulator jika tidak memanggil `DebtPayoffEngine` & `FinanceMath` yang sama -> wajib reuse single pure module.
17. **Kriteria Penerimaan:** Mengurangi Rp300rb/bulan ke `Debt` menurunkan bulan lunas & bunga persis sesuai `DebtPayoffEngine`; data Room/IDB tetap tidak berubah.
18. **Strategi Pengujian:** Unit test kombinasi `Leak Savings -> Goal ETA` dan `Leak Savings -> Debt Avalanche Interest Saved`.

### Identitas G (`DD-F041`) — Financial DNA
1. **ID Fitur:** `DD-F041`
2. **Nama Fitur:** Financial DNA Profile
3. **Kategori:** Behavioral Analytics & Gamification
4. **Prioritas:** `P3`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Not implemented.
7. **Masalah yang Diselesaikan:** Skor XP hanya mengukur seberapa sering pengguna mengklik aplikasi, bukan seberapa sehat perilaku finansial mereka sebenarnya.
8. **Deskripsi Lengkap:** Profil DNA Keuangan 6-sumbu (masing-masing skor `0–100`) dihitung dari data real minimal 14 hari:
   1. **Discipline (Budget Adherence):** % kategori yang di bawah batas anggaran.
   2. **Resilience (Savings & Buffer):** Rasio saldo bersih terhadap pengeluaran bulanan.
   3. **Leak Resistance:** Rendahnya porsi micro-Wants berulang.
   4. **Goal Velocity:** Konsistensi setoran & progres target tabungan.
   5. **Debt Health:** Tren penurunan pokok utang & ketepatan cicilan.
   6. **Consistency:** Rasio hari aktif mencatat transaksi dalam 30 hari terakhir.
   Menghasilkan salah satu arketipe detektif (*The Iron Vault, The Strategist, The Steady Builder, The Impulse Hunter, The Rising Rookie*) + grafik Radar 6-sumbu + saran peningkatan skor terendah.
9. **Alur Pengguna:** Buka tab Missions atau Profile -> Kartu "Financial DNA" -> Lihat Radar Chart, Arketipe saat ini, kekuatan terbesar, dan 1 kelemahan utama -> Klik "Lihat Tips Perbaikan".
10. **Struktur Data / Schema:** Pure computation function `computeFinancialDna(vault, windowDays = 30)` + optional snapshot bulanan `dna_history(monthKey, scoresJson, archetypeKey)`.
11. **Aturan Bisnis & Edge Cases:** Jika data < 7 hari atau < 5 transaksi, tampilkan status **"Collecting Clues (X/5 transaksi)"** alih-alih memberi skor buruk palsu. Jika user tidak punya utang, sumbu `Debt Health` bernilai `100` (atau `N/A` berbobot netral agar adil).
12. **Keamanan & Privasi:** 100% deterministik lokal; tanpa AI/cloud profiling.
13. **Ketergantungan:** `DD-F022`, `DD-F039`, `DD-F057`, `DD-F111`.
14. **Dampak Produk & Bisnis:** Menciptakan diferensiasi kuat dan elemen refleksi diri yang tinggi.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Radar chart di layar kecil & RTL -> gunakan Compose Canvas kustom berlabel jelas + fallback list skor numerik aksesibel untuk TalkBack.
17. **Kriteria Penerimaan:** Semua 6 skor selalu ter-clamp `0..100`; pengguna dengan 0 utang tidak dihukum skor; data < 5 tx menampilkan state *Collecting Clues*.
18. **Strategi Pengujian:** Unit test untuk 5 profil pengguna sintetis (boros, disiplin, bebas utang, pemula kosong, high-saver) memverifikasi skor & arketipe.

### Identitas H (`DD-F042`) — Impulse Purchase Cooling Period
1. **ID Fitur:** `DD-F042`
2. **Nama Fitur:** Impulse Purchase Cooling Period Vault
3. **Kategori:** Behavioral Coaching & Habit Protection
4. **Prioritas:** `P3`
5. **Platform Target:** Android-first + Web-companion
6. **Status Saat Ini:** Not implemented.
7. **Masalah yang Diselesaikan:** Pembelian impulsif (*flash sale*, jajan ikut-ikutan) terjadi dalam hitungan detik sebelum otak rasional sempat mengevaluasi dampaknya terhadap tabungan atau Safe-to-Spend.
8. **Deskripsi Lengkap:** Pengguna dapat memasukkan barang/keinginan ("Cooling Vault") dengan jeda pendinginan **24 jam, 48 jam, atau 72 jam** (atau terpicu sebagai opsi lembut saat mencatat `Want` bernilai > 2x rata-rata transaksi Wants). Selama masa pendinginan:
   - Saldo dompet asli **tidak berkurang**, namun tampil *"Potensi Dampak pada Goal / Safe-to-Spend"* secara jelas.
   - Setelah timer habis, notifikasi lokal menanyakan: *"Masih benar-benar butuh?"*
   - Jika **"Batalkan Pembelian & Selamatkan Uang"**, pengguna mendapat **+40 XP**, badge progres *Impulse Shield*, dan opsi 1-tap memindahkan nominal tersebut ke Goal Tabungan!
   - Jika **"Tetap Beli"**, item tercatat menjadi transaksi expense nyata tanpa hukuman.
9. **Alur Pengguna:** Tekan "+ Tahan Keinginan (Cooling)" -> Isi nama barang, perkiraan harga, kategori, & durasi (24/48/72j) -> Lihat dampak ke target tabungan -> Tunggu timer selesai -> Pilih "Batalkan (Dapat XP & Tabung)" atau "Catat Sebagai Pengeluaran".
10. **Struktur Data / Schema:** Entity/Collection `cooling_items(id, title, categoryKey, amountIdr, walletId, coolHours, unlockAtIso, status: "cooling"|"bought"|"skipped", createdAtIso, updatedAtIso)`.
11. **Aturan Bisnis & Edge Cases:** Tidak memblokir pengguna yang benar-benar ingin membeli sekarang (tombol "Beli Sekarang" tetap ada). Timer berbasis `unlockAtIso` (waktu dinding perangkat/UTC) sehingga bekerja meski aplikasi ditutup, dan WorkManager mengirim notifikasi lokal saat `now >= unlockAtIso`.
12. **Keamanan & Privasi:** Offline total; sinkron dalam Vault Schema v2.
13. **Ketergantungan:** `DD-F046`, `DD-F056`, `DD-F084`.
14. **Dampak Produk & Bisnis:** Fitur intervensi perilaku paling unik yang langsung menghemat uang pengguna secara nyata.
15. **Estimasi Kompleksitas:** Sedang (M).
16. **Risiko Teknis:** Jam sistem pengguna berubah -> validasi `max(0, unlock - now)` agar UI tidak negatif atau crash.
17. **Kriteria Penerimaan:** Item masuk `cooling` tidak mengubah saldo dompet; saat dipilih `skipped`, saldo tetap dan XP bertambah; saat dipilih `bought`, terbuat transaksi `expense` dengan timestamp baru.
18. **Strategi Pengujian:** Unit test transisi state (`cooling -> skipped`, `cooling -> bought`, `cooling -> early_buy`), perhitungan dampak goal, dan validasi timer kedaluwarsa.

---

### Contoh Spesifikasi 18-Field untuk Item `P0` & `P1` Kritis Lainnya

#### `DD-F083` + `DD-F084` + `DD-F085` — Security & Canonical Sync Foundation (`P0`)
- **ID & Nama:** `DD-F083` (Least-Privilege OAuth Scopes), `DD-F084` (Canonical Schema v2 + Tombstones), `DD-F085` (AES-256-GCM Encrypted Backup).
- **Prioritas & Platform:** `P0` | Web + Android.
- **Masalah:** 13 scope berlebih di `src/firebase.ts`, plaintext backup, ketiadaan tombstones menyebabkan item terhapus hidup kembali saat sync, dan format backup Android vs Web tidak kompatibel.
- **Alur & Schema:** Lihat **ADR-002** & **ADR-003** di `DD_ARCHITECTURE_DECISIONS.md`.
- **Kriteria Penerimaan:** Scope Google Drive hanya `drive.appdata` (atau `drive.file`); file cadangan terenkripsi tidak memuat teks transaksi apa pun bila dibuka di text editor; hapus transaksi di Perangkat A lalu sync dengan Perangkat B tetap menghapus transaksi di Perangkat B; backup v1 lama tetap bisa di-restore.
- **Pengujian:** Unit test round-trip AES-256-GCM (kunci benar sukses, kunci salah gagal bersih tanpa merusak DB), test 3-way tombstone merge, dan test backward compatibility v1 -> v2.

#### `DD-F001` & `DD-F002` & `DD-F003` — Multi-Wallet Parity & Full Wallet Management (`P1`)
- **Prioritas & Platform:** `P1` | Web (new) + Android (edit/fee/guard).
- **Masalah:** Web hanya punya saldo tunggal datar tanpa `wallets[]`/`transfers[]`; Android belum bisa rename wallet, edit transfer, hapus transfer, atau cek saldo cukup saat transfer.
- **Aturan Bisnis:** Total balance = `Sum(wallet.initialBalanceIdr) + Sum(income) - Sum(expense)` (transfer antar dompet bersifat zero-sum secara global kecuali `feeIdr` yang dicatat sebagai `expense` kategori `Bills & Data` / `Other Expense`). Tidak boleh menghapus `isDefault == true` atau dompet yang masih memiliki transaksi tanpa memindahkan transaksi ke dompet lain.
- **Kriteria Penerimaan:** Buat 2 dompet (Tunai & E-Wallet) -> transfer Rp100.000 dengan biaya admin Rp2.500 -> saldo pengirim turun Rp102.500, penerima naik Rp100.000, total saldo global turun Rp2.500.

#### `DD-F057` & `DD-F058` — Android Debt Partial Payment & Snowball/Avalanche Parity (`P1`)
- **Prioritas & Platform:** `P1` | Android (Web sudah Fully Working).
- **Masalah:** Pengguna Android hanya bisa tambah utang dan centang lunas seluruhnya; tidak bisa bayar cicilan sebagian, mencatat APR%, atau membandingkan Snowball vs Avalanche.
- **Alur & Schema:** Porting `DebtPayoffEngine.kt` identik dengan `debtPayoffEngine.ts`, tambah field `originalAmountIdr`, `annualInterestRatePct`, `minimumPaymentIdr`, tabel `debt_payments`, serta opsi *"Catat pembayaran ini sebagai pengeluaran di Dompet"* (`DD-F119`).
- **Kriteria Penerimaan:** Hasil simulasi bulan lunas dan total bunga untuk input identik sama persis (toleransi 0 Rupiah) antara Web & Android.

#### `DD-F088` — Android Google Drive (`drive.appdata`) Sync Parity (`P2`)
- **Prioritas & Platform:** `P2` | Android.
- **Masalah:** Pengguna Android saat ini hanya bisa ekspor/impor file lokal manual via SAF.
- **Alur & Schema:** Login Google via Credential Manager / AuthorizationClient scope `drive.appdata` -> List cadangan -> Upload terenkripsi v2 -> Restore Merge / Replace dengan Conflict Modal & Pre-Restore Rollback Snapshot (`VaultDiffEngine.kt`).
- **Kriteria Penerimaan:** Lulus seluruh 10 skenario kegagalan & pemulihan (offline, token 401, file korup, konflik dua arah, cancel di tengah jalan, duplikat ID, tombstone).

---

## Bagian 4 — Top 30 Prioritized Features (`P0`–`P3`)

1. `DD-F083` Least-Privilege Google OAuth Scopes (`P0`)
2. `DD-F084` Canonical Vault Schema v2 + Tombstones (`P0`)
3. `DD-F085` AES-256-GCM Authenticated Backup Encryption (`P0`)
4. `DD-F111` Fix Mission Claim Guard & Web Auto-Streak + XP Alignment (`P0`)
5. `DD-F112` Fix Android `createdAtIso` Edit Bug & Web IndexedDB Quota/Lock (`P0`)
6. `DD-F113` Unused Dependency Cleanup & Android Build/Device Verification (`P0`)
7. `DD-F001` Multi-Wallet Web Parity (`P1`)
8. `DD-F002` Edit/Rename Wallet & Initial Balance (`P1`)
9. `DD-F003` Complete Wallet Transfer Flow (Edit/Delete/Fee/Guard) (`P1`)
10. `DD-F096` Android Monthly Financial Calendar Parity (`P1`)
11. `DD-F057` Android Partial Debt Payment & Edit Debt (`P1`)
12. `DD-F058` Android Debt Interest Calculator (Snowball/Avalanche) Parity (`P1`)
13. `DD-F056` Goal Edit & Optional Wallet-Linked Deposit (`P1`)
14. `DD-F022` Budget Delete/Edit & Custom Payday Cycle (`P1`)
15. `DD-F023` Proactive Budget Alerts (80% / 100%) (`P1`)
16. `DD-F086` Web Local JSON Export/Import & Android Merge Restore + Rollback (`P1`)
17. `DD-F087` Biometric / PIN App Lock & Privacy Balance Masking (`P1`)
18. `DD-F106` In-App Feedback & Bug Report UI (`submitFeedbackReport`) (`P1`)
19. `DD-F004` Transaction Material DatePicker & Advanced Filters (`P1`)
20. `DD-F005` Quick-Log Favorite Templates & Undo Delete Snackbar (`P1`)
21. `DD-F021` **[Identity C]** Daily Safe-to-Spend Gauge (`P2`)
22. `DD-F037` **[Identity B]** Suspicious Transaction Detector (5-Rule Engine) (`P2`)
23. `DD-F038` **[Identity D]** Financial Survival Mode (`P2`)
24. `DD-F039` **[Identity E]** Money Leak Map + Annualized Goal Equivalent (`P2`)
25. `DD-F036` **[Identity A]** Detective Case Report + Offline PDF/Share (`P2`)
26. `DD-F088` Android Google Drive (`drive.appdata`) Sync & Conflict Resolution (`P2`)
27. `DD-F024` Recurring Transactions & Bill Tracker (`P2`)
28. `DD-F040` **[Identity F]** What-If Simulator (Leak -> Goal / Debt) (`P3`)
29. `DD-F041` **[Identity G]** Financial DNA 6-Axis Radar & Archetype (`P3`)
30. `DD-F042` **[Identity H]** Impulse Purchase Cooling Period Vault (`P3`)

---

## Bagian 5 — Top 10 Product-Defining Identity Features

1. **Daily Safe-to-Spend (`DD-F021`)** — Jawaban 1-detik atas pertanyaan *"Hari ini boleh jajan berapa tanpa merusak tagihan?"*
2. **Suspicious Transaction Detector (`DD-F037`)** — Insting detektif otomatis menangkap duplikat, salah ketik nol, dan lonjakan tak wajar.
3. **Money Leak Map (`DD-F039`)** — Peta panas kebocoran receh berulang beserta konversinya menjadi % target impian.
4. **Financial Survival Mode (`DD-F038`)** — Mode darurat "tanggal tua" yang suportif, membekukan Wants & memandu jatah harian esensial.
5. **Impulse Purchase Cooling Period (`DD-F042`)** — Brankas jeda 24–72 jam yang memberi XP & menyalurkan uang batal beli ke Goal.
6. **Detective Case Report (`DD-F036`)** — Dossier investigasi mingguan/bulanan dengan vonis A–D dan rencana aksi konkret.
7. **What-If Simulator (`DD-F040`)** — Menghubungkan penghematan kebiasaan kecil langsung ke pelunasan utang Avalanche/Snowball & Money Time Machine.
8. **Financial DNA (`DD-F041`)** — Skor perilaku 6-sumbu yang memetakan karakter finansial nyata, bukan sekadar hitung transaksi.
9. **Debt Freedom Strategy + XP (`DD-F058`)** — Edukasi matematika bunga utang visual tanpa jargon membingungkan.
10. **Zero-Trust Offline + Encrypted Portable Vault (`DD-F084`/`DD-F085`)** — Kepercayaan mutlak bahwa data keuangan pribadi hanya milik pengguna, bukan server mana pun.

---

## Bagian 6 — Daftar Fitur yang TIDAK Akan Dibangun (Anti-Blunder Scope Control)

| Kode | Fitur Ditolak | Alasan Produk, Biaya Rp0 & Keamanan |
|---|---|---|
| `DD-F123` | **Auto-Scraping Bank / Open Banking API Berbayar (Brick/Plaid/dll.)** | Melanggar mandat Rp0/bulan, menimbulkan risiko kepatuhan/regulasi izin OJK/BI serta kebocoran kredensial perbankan. Digantikan **Local CSV Statement Importer** (`DD-F043`). |
| `DD-F124` | **Pembacaan SMS/Notifikasi Bank Otomatis Tanpa Isolasi Ketat (Play Store Policy Risk)** | Google Play Store membatasi ketat izin `READ_SMS` untuk app keuangan non-bank/non-default SMS handler; berisiko penolakan/penghapusan app. Jika suatu saat dieksplorasi, harus via `NotificationListenerService` opt-in lokal yang hanya menyaring keyword opt-in pengguna—tidak dibangun di fase P0–P4. |
| `DD-F125` | **Social Feed / Public Leaderboard Saldo & Transaksi** | Melanggar privasi finansial, memicu kecemasan sosial/flexing, dan membutuhkan server moderasi/biaya cloud besar. |
| `DD-F126` | **Crypto/Stock Trading Signals, Pinjaman Online Marketplace, & Iklan Pihak Ketiga** | Merusak kepercayaan merek sebagai pelindung keuangan pribadi yang netral, berisiko hukum investasi, dan menyalahi etika *Non-Intrusive Voluntary Support*. |
| `NO-AI-1` | **Chatbot AI Wajib Online untuk Mencatat atau Membaca Semua Transaksi** | Biaya token API mahal jika pengguna banyak, melanggar privasi bila catatan mentah dikirim ke LLM, dan gagal ketika offline. |
