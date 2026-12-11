# Changelog — Dompet Detective

All notable changes across **Dompet Detective (Web PWA & Android Native)** are documented in this file following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) conventions.

> **Verification Scope Note:**
> - **Available & Verified (Web/PWA):** Automated unit/integration tests, strict TypeScript typecheck, Firestore Security Rules lint, and Vite Workbox PWA production builds pass cleanly in this container.
> - **Pending Local Verification (Android Native):** Updated Kotlin/Compose/Resource modules and adaptive launcher vectors are implemented on disk and require local `./gradlew` unit/lint checks plus physical device QA (no JDK/Android SDK in container).

---

## [Unreleased] — Final Branding, Docs, Update Checker & Visual Polish (`DD-FINAL-PRODUCT-POLISH-002`)

### Added
- **Brand Identity & Technical Illustrations (`assets/` + `public/`):**
  - Created `assets/branding/logo-mark.svg`, `assets/branding/logo-light.svg`, `assets/branding/logo-dark.svg`, `assets/branding/dompet-detective-mark.png`, and `assets/branding/hero-banner.png`.
  - Created Open Graph preview images (`assets/social-preview/dompet-detective-og.png`, `public/og-preview.png`) and `public/favicon-32x32.png` wired into `index.html` and `vite.config.ts`.
  - Added architectural SVG diagrams under `assets/illustrations/` (`architecture-data-flow.svg`, `detective-intelligence-hub.svg`, `privacy-security-layers.svg`).
  - Added [`assets/screenshots/README.md`](./assets/screenshots/README.md) documenting the 16-screen gallery checklist and reporting the container headless-browser blocker honestly.
- **Complete Documentation Suite (`CONTRIBUTING.md`, `docs/`):**
  - Added `CONTRIBUTING.md`, `docs/FEATURES.md`, `docs/SECURITY.md`, `docs/PRIVACY.md`, `docs/INSTALLATION.md`, `docs/BACKUP_RESTORE.md`, `docs/DRIVE_SYNC.md`, `docs/PWA_DEPLOYMENT.md`, `docs/ANDROID_VERIFICATION.md`, and `docs/DEPLOYMENT_REPORT.md`.
- **Update Checker Unit Tests (`src/services/updateChecker.test.ts`):**
  - Added automated test coverage for SemVer ordering, official GitHub release `.apk` URL verification, SHA-256 & `minSdk` parsing, and graceful `404` handling.

### Changed
- **Redesigned `README.md` & Revised `CHANGELOG.md`:**
  - Rebuilt `README.md` into an executive GitHub landing page embedding the new hero banner, dark/light logos, technical diagrams, Web vs. Android matrix, honest verification statuses, and transparent license note.
- **Developer Profile Brand Logos (`SocialBrandIcons.tsx` & `SocialBrandIconsRow.kt`):**
  - Web: Replaced generic lucide icons on **Saweria**, **Trakteer**, and **Website** with custom brand SVG badges matching GitHub, Instagram, TikTok, YouTube, and WhatsApp.
  - Android *(Pending Local Verification)*: Replaced plain text abbreviation chips (`GH`, `YT`, `WEB`, `SW`, `TR`) with custom Jetpack Compose `Canvas` brand emblems.
- **Android Adaptive Launcher Icon *(Pending Local Verification)*:**
  - Updated `ic_launcher_background.xml` and `ic_launcher_foreground.xml` to the cohesive Deep Navy (`#0B1528`/`#0F1E3D`), Gold Shield (`#FBBF24`), Wallet, and Cyan Magnifier (`#38BDF8`) identity.
- **Consolidated PWA Deployment Docs:**
  - Merged `docs/DEPLOYMENT_VERCEL.md` cleanly into [`docs/PWA_DEPLOYMENT.md`](./docs/PWA_DEPLOYMENT.md) to avoid duplicate guides.

### Fixed & Hardened
- **In-App Update Checker (`src/services/updateChecker.ts`, `AboutView.tsx`, `UpdateChecker.kt`, `AboutDompetScreen.kt`):**
  - Web: Enabled automatic 12-hour throttled checks on About mount alongside manual refresh, verified GitHub `.apk` origin URLs strictly, and surfaced APK size, publish date, Android minSdk, and SHA-256 snippet when published.
  - Android *(Pending Local Verification)*: Implemented streaming download progress with `AtomicBoolean` cancellation and retry, optional SHA-256 digest verification, **signing certificate fingerprint match** against installed package, Android 8+ `canRequestPackageInstalls()` check, and `FileProvider` `updates/` install prompt. Added `INTERNET` and `REQUEST_INSTALL_PACKAGES` declarations in `AndroidManifest.xml` and localized `about_updates_*` keys in `values/strings.xml` + `values-id/strings.xml`.

---

## [2.0.0] — Financial Detective Intelligence (`A–H`), Multi-Wallet Ledger & Offline PWA

### Added
- **Multi-Wallet Ledger & Transfers (`src/utils/walletEngine.ts`):**
  - Manage `Cash`, `Bank`, `E-Wallet`, and `Savings` pockets, perform atomic inter-wallet transfers with optional admin fees, and protect wallets referenced by ledger entries from accidental deletion.
  - Added exact-sum **Split Transactions** and **Refund / Cashback** linking (`linkedExpenseId`).
- **Payday Cycle Budgets & Recurring Rules:**
  - Configurable Payday Cycle start day (`1–28`), 80% early warning & 100%+ over-budget indicators, tombstone budget deletes, and manual-confirm **Recurring Rules** (`weekly` / `monthly`).
- **Financial Detective Intelligence Suite `A–H` (`src/utils/detectiveIntelligence.ts`):**
  - **A — Case Report Dossier** (`A–D` verdict, note redaction, Markdown copy/download, printable HTML view)
  - **B — 5-Rule Anomaly Radar** (duplicate timing, MAD spikes, night Wants, micro-bursts, price hikes, persistent dismissal)
  - **C — Daily Safe-to-Spend & Emergency Runway**
  - **D — Financial Survival Mode**
  - **E — Money Leak Heatmap** (7-day × time-slot matrix, `12x` annualized cost, receipt drilldown)
  - **F — Unified What-If Simulator** (monthly leak cut + bonus income across Goal & Snowball/Avalanche debt split)
  - **G — 6-Axis Financial DNA** (radar chart + detective archetype + `< 5` entry guard)
  - **H — Impulse Cooling Vault** (`24h/48h/72h` cooldowns converting resisted items into Dream Goal deposits + XP)
- **Adaptive Academy Coach, Streak Freeze & Calm Mode (`src/utils/academyCoach.ts`):**
  - Contextual literacy recommendations, up to **2 Streak Freeze tokens**, and **Minimal Gamification Mode**.
- **Offline CSV Importer & Zero-PII BYOK Coach (`src/utils/csvImporter.ts`, `src/services/aiCoachService.ts`):**
  - Local CSV statement parsing with localized number formats and duplicate detection; optional `sessionStorage` BYOK ratio-only coaching.
- **Installable Offline PWA (`vite-plugin-pwa`, `public/`, `vercel.json`):**
  - Generated `manifest.webmanifest`, Workbox `sw.js`, PNG + maskable icons, `PWAInstallButton`, and `OfflineIndicator`.
- **12-Language Localization Parity:**
  - Complete `ext` translations across `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, and `hi` verified by `src/i18n/i18n.test.ts`.

---

## [1.2.0] — Encrypted Vault (`DDENC2`), App Lock & Debt Payoff Mastery

### Added
- **AES-256-GCM + PBKDF2-HMAC-SHA256 (`DDENC2`):** Cross-platform byte-compatible encryption across WebCrypto and Android `BackupCrypto.kt` with canonical key-sorted SHA-256 verification.
- **Debt Mastery:** Snowball vs. Avalanche payoff engine, partial payments, APR & minimum payment terms, debt XP bonuses, and local pre-restore rollback snapshots.
- **Privacy & Security Hardening:** Balance masking Eye toggle across views and Android `PinLockEngine` on `ON_STOP`.

---

## [1.0.0] — Phase 0 Stabilization, Google Drive Sync & Core Ledger

### Security
- Narrowed Google OAuth scopes strictly to `drive.appdata` and `drive.file`.
- Enforced `android:allowBackup="false"` on Android builds.

### Fixed
- Migrated Web primary storage and rollback snapshots from `localStorage` into IndexedDB (`src/storage/localDb.ts`).
- Implemented Schema v2 delete tombstones (`updatedAtIso`, `deletedAtIso`) with v1 backward compatibility and single-flight sync lock.
- Fixed mission claim validation guard (`src/utils/missionClaimGuard.ts`), local calendar streak engine (`src/utils/streakEngine.ts`), and canonical XP rank thresholds (`0 / 150 / 400 / 800 / 1400`).
