# Changelog — Dompet Detective

All notable changes across **Dompet Detective (Web PWA & Android Native)** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) conventions.

> **Verification Scope Note:**
> - **Web Companion & Offline PWA:** Automated domain/i18n/crypto/sync/update tests, TypeScript check, Firestore Security Rules lint, and Vite Workbox PWA production builds pass cleanly in this environment.
> - **Android Native Companion:** Updated Kotlin, Jetpack Compose, and Android resource files exist cleanly on disk and remain **Pending Local Verification** via `./gradlew testDebugUnitTest lintDebug` and physical device testing (JDK/Android SDK unavailable in container).

---

## [Unreleased]

### Added
- **Android Offline Intelligence, Reminders & Home Widget *(Android Pending Local Gradle Verification)*:**
  - **Offline Receipt Scanner (ML Kit OCR):** On-device bundled Latin text recognition (`com.google.mlkit:text-recognition:16.0.1`) via Camera (`TakePicture`, no `CAMERA` manifest permission) or Gallery (`PickVisualMedia`) in `TransactionDialog` with Rupiah total, date, merchant, and expense category prefill (`ReceiptParser`).
  - **Impulse Cooling Vault & Offline WorkManager Reminders:** 24h–72h cooling timer tab in `InvestigateScreen` (with +40 XP skip reward and goal diversion), optional debt due dates in `WalletScreen`, and privacy-safe `WorkManager` local notifications (`DompetReminderWorker`) configurable in `ProfileScreen`.
  - **Jetpack Glance Home Widget & Launcher Shortcuts:** Home screen widget (`DompetGlanceWidget`, respecting `privacyMaskEnabled`) with 1-tap `+ Income` / `- Expense` launch and static launcher shortcuts (`shortcuts.xml`).
- **Unified Square 1:1 App Icon & Horizontal Brand Assets (`assets/branding/`, `public/`):**
  - Standardized `assets/branding/app-icon.svg` (`512x512`), `assets/branding/app-icon-512.png` (`512x512`), `assets/branding/dompet-detective-mark.png`, `assets/branding/logo-mark.svg`, `assets/branding/logo-light.svg`, `assets/branding/logo-dark.svg`, `assets/branding/logo-horizontal.svg`, and `assets/branding/hero-banner.png`.
  - Wired `public/icon.svg`, `public/favicon-32x32.png`, `public/apple-touch-icon.png`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, and Open Graph artwork (`assets/social-preview/dompet-detective-og.png`, `public/og-preview.png`) in `index.html` and `vite.config.ts`.
  - Added architectural SVG diagrams (`architecture-data-flow.svg`, `detective-intelligence-hub.svg`, `privacy-security-layers.svg`).
- **Responsive Screenshot Gallery (`assets/screenshots/`):**
  - Captured and verified **21 live Web PWA screenshots** across `assets/screenshots/mobile/` (`390×844`, 8 screens), `assets/screenshots/tablet/` (`768×1024`, 5 screens), and `assets/screenshots/desktop/` (`1440×900`, 8 screens) using non-PII synthetic demo data (`?autostart=1`), and embedded the full responsive gallery in `README.md` and [`assets/screenshots/README.md`](./assets/screenshots/README.md).
- **Informational Founder Portal Entry (`FounderPortalInfoView.tsx`, Android `AboutDompetScreen.kt`):**
  - Added clean `Founder Portal · Status: Coming Soon` informational views across Web and Android explaining the separate private web portal architecture and strict zero-PII boundary.
- **Documentation Suite & Environment Reference (`.env.example`, `CONTRIBUTING.md`, `docs/`):**
  - Added `docs/FEATURES.md`, `docs/SECURITY.md`, `docs/PRIVACY.md`, `docs/INSTALLATION.md`, `docs/BACKUP_RESTORE.md`, `docs/DRIVE_SYNC.md`, `docs/PWA_DEPLOYMENT.md`, `docs/ANDROID_VERIFICATION.md`, and `docs/DEPLOYMENT_REPORT.md`.
  - Audited `.env.example` accurately (`DISABLE_HMR` dev-only; client Firebase config loads from `firebase-applet-config.json`; `FIREBASE_API_KEY` not required).
- **Update Checker Unit Tests (`src/services/updateChecker.test.ts`):**
  - Added tests covering SemVer comparison, official GitHub release `.apk` origin checks, SHA-256 & `minSdk` parsing, and `404` no-release handling.

### Changed
- **Logo-First `README.md` & Keep-a-Changelog `CHANGELOG.md`:**
  - Redesigned `README.md` with the 1:1 square app icon (`112x112`) first, followed by title, tagline, truthful badges, hero banner, responsive screenshot tables, environment variable audit table, Troubleshooting/FAQ, and explicit license status (`"private": true` without an OSS `LICENSE` file).
  - Separated internal verification/checkpoint notes from published release headers in `CHANGELOG.md`.
- **Separated Founder Portal from End-User Applications:**
  - Updated Web `AboutView.tsx`, `AboutDompetView.tsx`, `ProfileView.tsx`, and Android `AboutDompetScreen.kt` to remove RBAC claims, capabilities dumps, and unauthenticated admin metrics from user-facing screens; documented the dedicated private Founder Portal architecture in `FOUNDER_DASHBOARD_ARCHITECTURE.md`.
- **Developer Profile Brand Icons & Android Adaptive Launcher *(Android Pending Local Verification)*:**
  - Web: Added crisp brand SVG emblems for **Saweria**, **Trakteer**, and **Website** in `SocialBrandIcons.tsx` matching GitHub, Instagram, TikTok, YouTube, and WhatsApp.
  - Android: Updated `SocialBrandIconsRow.kt` with Jetpack Compose `Canvas` brand badges and `ic_launcher_background.xml` / `ic_launcher_foreground.xml` with the unified Navy + Gold Shield + Wallet + Cyan Magnifier identity.
- **Consolidated PWA Deployment Documentation:**
  - Merged standalone Vercel deployment instructions cleanly into [`docs/PWA_DEPLOYMENT.md`](./docs/PWA_DEPLOYMENT.md).

### Fixed & Security
- **Hardened GitHub Releases Update Checker (`src/services/updateChecker.ts`, `src/components/AboutView.tsx`, `src/App.tsx`, `UpdateChecker.kt`, `AndroidManifest.xml`, `file_paths.xml`):**
  - Enforced 12-hour throttled checks + manual trigger and restricted download URLs strictly to verified GitHub Release HTTPS origins.
  - Stabilized `handleUpdateChecked` in `App.tsx` (`useCallback`) and decoupled the mount effect dependency in `AboutView.tsx` (`useRef`) so opening **About** executes the cached background update check strictly once without re-triggering parent updates.
  - Android *(Pending Local Verification)*: Added streaming APK download with `AtomicBoolean` cancellation, retry, SHA-256 checksum verification, signing certificate fingerprint comparison against the installed build, Android 8+ `canRequestPackageInstalls()` check, and scoped `FileProvider` install handoff.

---

## [2.0.0] — Financial Detective Intelligence (`A–H`), Multi-Wallet Ledger & Offline PWA

### Added
- **Multi-Wallet Ledger & Transfers (`src/utils/walletEngine.ts`):**
  - Manage `Cash`, `Bank`, `E-Wallet`, and `Savings` accounts, execute atomic transfers with optional admin fees, and protect linked wallets from deletion.
  - Added exact-sum **Split Transactions** and **Refund / Cashback** linking (`linkedExpenseId`).
- **Payday Cycle Budgets & Recurring Rules:**
  - Configurable Payday Cycle start day (`1–28`), 80% early warning & 100%+ exceeded alerts, tombstone budget deletes, and manual-confirm **Recurring Rules** (`weekly` / `monthly`).
- **Financial Detective Intelligence Suite `A–H` (`src/utils/detectiveIntelligence.ts`):**
  - **A — Case Report Dossier** (`A–D` verdict, note redaction, Markdown export, printable PDF view)
  - **B — 5-Rule Anomaly Radar** (duplicate timing, MAD spikes, late-night Wants, micro-bursts, recurring price hikes, persistent dismissal)
  - **C — Daily Safe-to-Spend & Emergency Runway**
  - **D — Financial Survival Mode**
  - **E — Money Leak Heatmap** (7-day × 4-time-slot matrix, `12x` annualized projection, receipt drilldown)
  - **F — Unified What-If Simulator** (monthly leak reduction + extra income across Goal & Snowball/Avalanche debt split)
  - **G — 6-Axis Financial DNA** (radar chart + detective archetype + `< 5` entry guard)
  - **H — Impulse Cooling Vault** (`24h/48h/72h` cooldowns converting resisted items into Dream Goal deposits + XP)
- **Adaptive Academy Coach, Streak Freeze & Calm Mode (`src/utils/academyCoach.ts`):**
  - Context-aware literacy suggestions, up to **2 Streak Freeze tokens**, and **Minimal Gamification Mode**.
- **Offline CSV Importer & Optional Zero-PII BYOK Coach (`src/utils/csvImporter.ts`, `src/services/aiCoachService.ts`):**
  - Local CSV parsing with Indonesian/US decimal formats and duplicate detection; optional `sessionStorage` BYOK ratio-only coach.
- **Installable Offline PWA (`vite-plugin-pwa`, `public/`, `vercel.json`):**
  - Workbox `sw.js`, `manifest.webmanifest`, `PWAInstallButton`, and `OfflineIndicator`.
- **12-Language Localization Parity:**
  - Complete dictionaries across `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, and `hi` verified by `src/i18n/i18n.test.ts`.

---

## [1.2.0] — Encrypted Vault (`DDENC2`), App Lock & Debt Payoff Mastery

### Added
- **AES-256-GCM + PBKDF2-HMAC-SHA256 (`DDENC2`):** Cross-platform byte-compatible encryption across WebCrypto and Android `BackupCrypto.kt` with canonical key-sorted SHA-256 verification.
- **Debt Mastery:** Snowball vs. Avalanche payoff simulation, partial payments, APR & minimum payment terms, debt XP bonuses, and local pre-restore rollback snapshots.
- **Privacy & Security Hardening:** Instant balance Eye toggle across Web & Android plus Android `PinLockEngine` on `ON_STOP`.

---

## [1.0.0] — Core Stabilization, Google Drive Sync & Ledger Foundations

### Security
- Narrowed Google OAuth scopes strictly to `drive.appdata` and `drive.file`.
- Enforced `android:allowBackup="false"` on Android builds.

### Fixed
- Migrated Web primary storage and pre-restore snapshots from `localStorage` into IndexedDB (`src/storage/localDb.ts`).
- Implemented Schema v2 delete tombstones (`updatedAtIso`, `deletedAtIso`) with v1 backward compatibility and single-flight sync lock.
- Hardened mission claim validation (`src/utils/missionClaimGuard.ts`), local calendar streak progression (`src/utils/streakEngine.ts`), and canonical XP ranks (`0 / 150 / 400 / 800 / 1400`).
