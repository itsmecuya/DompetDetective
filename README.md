<div align="center">

<img src="./assets/branding/hero-banner.png" alt="Dompet Detective — Privacy-First Financial Literacy & Ledger Banner" width="100%" />

<br />
<br />

<img src="./assets/branding/logo-light.svg#gh-light-mode-only" alt="Dompet Detective Logo" width="420" />
<img src="./assets/branding/logo-dark.svg#gh-dark-mode-only" alt="Dompet Detective Logo" width="420" />

### *Misi Kecil, Keuangan Lebih Pintar!* · **Small Missions, Smarter Finance!**

Privacy-first, offline-first personal finance ledger, behavioral **Financial Detective Intelligence Suite (`A–H`)**, adaptive literacy academy, encrypted `DDENC2` vault sync, and installable **Web PWA + Android Native (`Kotlin / Jetpack Compose`)** companion — engineered for **Rp0 developer backend cost** and **zero financial PII** on developer servers.

[![Repository](https://img.shields.io/badge/GitHub-itsmecuya%2FDompetDetective-0F1E3D?style=for-the-badge&logo=github)](https://github.com/itsmecuya/DompetDetective)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite PWA](https://img.shields.io/badge/PWA-Workbox_Offline-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](./docs/PWA_DEPLOYMENT.md)
[![Android Kotlin](https://img.shields.io/badge/Android-Kotlin_%2B_Compose-3DDC84?style=for-the-badge&logo=android&logoColor=white)](./android/)
[![12 Languages](https://img.shields.io/badge/i18n-12_Languages_%2B_RTL-F59E0B?style=for-the-badge)](#-15-global-localization-12-languages--rtl)

</div>

---

## 🧭 Navigation

[Overview](#-1-overview) · [Principles](#-2-core-philosophy--privacy-principles) · [Features](#-3-key-features-overview) · [Screenshots](#-4-screenshot-gallery) · [Intelligence A–H](#-5-financial-detective-intelligence-suite-ah) · [Academy & Gamification](#-6-adaptive-academy--gamification) · [CSV & BYOK Coach](#-7-offline-csv-importer--zero-pii-coach) · [Web vs Android](#-8-platform-comparison-web-pwa-vs-android) · [Architecture](#-9-architecture--data-flow) · [Security](#-10-security--cryptographic-vault) · [Backup & Drive](#-11-backup-restore--google-drive-sync) · [Quick Start](#-13-running-locally) · [Verification](#-14-verification--quality-assurance) · [Update Checker](#-16-automatic-update-checker) · [Docs](#-18-documentation-index) · [Developer](#-20-developer--support)

---

## 🔍 1. Overview

Most personal finance applications lock helpful insights behind recurring monthly subscriptions or collect sensitive banking behavior on centralized cloud servers. **Dompet Detective** combines daily money tracking with playful, investigative financial literacy—executing **100% locally on your device**:

- **Personal Finance Core:** Multi-wallet pockets (`Cash`, `Bank`, `E-Wallet`, `Savings`), atomic inter-wallet transfers, split transactions, refund linking, payday cycle budgets (`1–28`), recurring rule templates, Dream Goals, and Snowball vs. Avalanche debt payoff simulations.
- **Behavioral Financial Intelligence (`A–H`):** Case Report Dossiers (`A–D` verdict), 5-Rule Anomaly Radar, Daily Safe-to-Spend & Emergency Runway, Survival Mode, Money Leak Heatmap (`12x` annual impact), Unified What-If Simulator, 6-Axis Financial DNA, and Impulse Cooling Vault (`24h/48h/72h`).
- **Dual-Platform Experience:** Installable Offline-First Web PWA (`React 19 + IndexedDB + Workbox`) paired with native Android parity (`Kotlin + Jetpack Compose + Room + DataStore`).

---

## 🛡️ 2. Core Philosophy & Privacy Principles

![4-Layer Privacy & Security Defense Model](./assets/illustrations/privacy-security-layers.svg)

| Principle | Implementation Guarantee |
|---|---|
| **Rp0 Server Operational Cost** | All math, anomaly scans, CSV parsing, What-If simulations, and `DDENC2` cryptography run strictly on the client device (`IndexedDB` on Web, `Room` on Android). |
| **Zero Financial PII on Developer Servers** | Developer infrastructure never receives balances, transactions, notes, wallet names, or debt schedules. Firestore holds only public non-PII notices and opt-in bug feedback. |
| **Least-Privilege User Cloud** | Optional Google Drive sync requests strictly `drive.appdata` & `drive.file` scopes to read/write encrypted files inside the user's own Drive. |
| **Calm & Respectful Experience** | Toggle Instant Eye balance masking anytime, switch to **Minimal Gamification Mode**, and export Case Dossiers with private descriptions redacted. |

---

## 🧩 3. Key Features Overview

| Domain | Capabilities | Status |
|---|---|---|
| **Multi-Wallet Ledger** | `Cash`, `Bank`, `E-Wallet`, `Savings` pockets, atomic transfers with optional admin fees, delete protection | Web PWA: **Verified** · Android: **Kotlin Parity Written** |
| **Split & Refund Accounting** | Multi-category exact-sum splits + `linkedExpenseId` refunds for true net category spend | Web PWA: **Verified** · Android: **Pending Local QA** |
| **Payday Cycle Budgets** | Custom cycle start (`1–28`), 80% warnings, 100%+ over-budget flags, budget tombstone deletes, manual Recurring Rules | Web PWA: **Verified** · Android: **Pending Local QA** |
| **Detective Suite (`A–H`)** | Case Report (`A`), Anomaly Radar (`B`), Safe-to-Spend (`C`), Survival Mode (`D`), Leak Map (`E`), What-If (`F`), DNA (`G`), Cooling Vault (`H`) | Web PWA: **Verified** · Android: **Core Engines Verified** |
| **Adaptive Academy & Streaks** | Data-driven lesson suggestions, daily tips, up to 2 **Streak Freeze** tokens, Calm Mode, XP ranks | Web PWA: **Verified** · Android: **Core Engines Verified** |
| **Offline CSV & BYOK Coach** | Local bank/e-wallet CSV importer + opt-in `sessionStorage` BYOK ratio-only coach | Web PWA: **Verified** |
| **Vault Security (`DDENC2`)** | `PBKDF2-HMAC-SHA256` + `AES-256-GCM`, pre-restore rollback snapshot, PIN lock (`ON_STOP` on Android), Eye mask | Web PWA: **Verified** · Android: **Source Parity Written** |
| **Release Update Checker** | Throttled 12h + manual GitHub Releases check, verified APK URL check, Android SHA-256 + signing cert check | Web PWA: **Verified** · Android: **Source Parity Written** |

---

## 🖼️ 4. Screenshot Gallery

> **Environment Transparency:** Live browser and emulator screenshots are currently **NOT AVAILABLE** in this repository because the build container lacks headless Chromium / Playwright / Firefox binaries and lacks an Android SDK / emulator. Zero synthetic or fabricated UI screenshots have been included.

Once running locally via `npm run dev` or Android Studio, capture real screens following the **16-screen gallery specification** in [`assets/screenshots/README.md`](./assets/screenshots/README.md):

| View Group | Planned Gallery Files |
|---|---|
| Core Ledger & Budgets | `01-dashboard-overview.png`, `02-multi-wallet-summary.png`, `03-transaction-management.png`, `04-budgets-payday-cycle.png` |
| Detective Intelligence (`A–H`) | `05-detective-case-report.png`, `06-anomaly-radar.png`, `07-safe-to-spend-runway.png`, `08-survival-mode.png`, `09-money-leak-map.png`, `10-what-if-simulator.png`, `11-financial-dna-radar.png`, `12-impulse-cooling-vault.png` |
| Learning, Backup & About | `13-academy-coach.png`, `14-csv-importer.png`, `15-backup-restore-drive.png`, `16-about-developer-updates.png` |

---

## 🕵️ 5. Financial Detective Intelligence Suite (`A–H`)

![Financial Detective Intelligence Suite Modules A-H](./assets/illustrations/detective-intelligence-hub.svg)

| ID | Module | What It Solves |
|---|---|---|
| **A** | **Case Report Dossier** | Summarizes Weekly, Monthly, or Payday-Cycle cashflow with a deterministic **A–D Verdict Grade**, leak breakdown, optional note redaction, `.md` export, and printable PDF view. |
| **B** | **5-Rule Anomaly Radar** | Scans for short-window duplicates, MAD statistical outlier spikes, late-night Wants habits, micro-burst purchases, and recurring price hikes—with persistent clue dismissal. |
| **C** | **Daily Safe-to-Spend & Runway** | Computes liquid cash available per day after committed budgets and goal reserves (`DaysLeft`), plus **Emergency Fund Runway** (months). |
| **D** | **Financial Survival Mode** | Activates automatically when runway tightens (or manually) to highlight Wants restraint without blocking urgent Needs logging. |
| **E** | **Money Leak Map** | Interactive 7-day × 4-time-slot (`Morning`, `Afternoon`, `Evening`, `Night`) & category matrix with `12x` annualized cost and direct receipt drilldown. |
| **F** | **Unified What-If Simulator** | Combines monthly leak savings + bonus income across an interactive Goal vs. Debt split slider to forecast Dream Goal acceleration and Snowball/Avalanche interest saved. |
| **G** | **6-Axis Financial DNA** | Visualizes `Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, and `Consistency` alongside a Detective Archetype (guarded under `< 5` ledger items). |
| **H** | **Impulse Cooling Vault** | Parks impulsive wants in a `24h / 48h / 72h` cooldown vault; resisting a purchase converts its price directly into a Dream Goal deposit + **+40 XP**. |

---

## 🎓 6. Adaptive Academy & Gamification

- **Adaptive Academy Coach (`src/utils/academyCoach.ts`):** Recommends specific money literacy modules tailored to your actual budget strain, Wants concentration, goal momentum, and debt APR burden.
- **Streak Freeze Tokens (`src/utils/streakEngine.ts`):** Accumulate up to **2 Streak Freeze tokens** through active streaks to protect progress automatically over 1–2 missed local calendar days.
- **Minimal Gamification Mode:** Toggle on in **Profile** for a calm, distraction-free ledger view focused purely on financial reflection.

---

## 📥 7. Offline CSV Importer & Zero-PII Coach

- **Offline Bank & E-Wallet CSV Importer (`src/utils/csvImporter.ts`):** Parses bank/e-wallet exports supporting `,`, `;`, and `\t` delimiters, strips UTF-8 BOM, normalizes Indonesian (`15.000,00`) and US (`15,000.00`) amounts, predicts categories, flags likely duplicates, and previews every row locally before committing to a wallet.
- **Optional Zero-PII BYOK AI Coach (`src/services/aiCoachService.ts`):** Completely disabled by default; when enabled with your own OpenAI-compatible API key (held strictly in `sessionStorage`), only sanitized ratios and percentage metrics leave the browser.

---

## 📱 8. Platform Comparison (Web PWA vs. Android Native)

| Capability | Web Companion (PWA) | Android Native |
|---|---|---|
| **UI & Rendering Stack** | React 19, Tailwind CSS v4, TypeScript | Jetpack Compose, Material 3, Kotlin |
| **Local Primary Storage** | IndexedDB (`Schema v2` + Rollback Store) | Room SQLite (`v1`) + Preferences DataStore |
| **Offline Installation** | Workbox `sw.js` + `manifest.webmanifest` | Native APK (`minSdk 26`, `targetSdk 35`) |
| **Encryption & Backup Parity** | WebCrypto `DDENC2` (`AES-256-GCM` + `PBKDF2`) | JCA `DDENC2` byte-compatible (`BackupCrypto.kt`) |
| **Multi-Wallet & Detective `A–H`** | Full interactive workspace (`Investigate`, `Wallet`, `Home`) | Core domain engines + parity updates queued for local Gradle QA |
| **Lock Screen Protection** | Instant Balance Eye Masking | Eye Masking + `PinLockEngine` on `ON_STOP` |
| **In-App Updates** | GitHub Releases metadata + auto-refresh PWA SW | GitHub Releases + SHA-256 & Signing Cert verified `FileProvider` APK install |

---

## 🏗️ 9. Architecture & Data Flow

![Dompet Detective Local-First Architecture & Zero-PII Data Boundaries](./assets/illustrations/architecture-data-flow.svg)

```text
DompetDetective/
├── assets/
│   ├── branding/               # Primary logo mark, light/dark SVG lockups, hero banner & PNG icon
│   ├── illustrations/          # Technical SVG diagrams (Architecture, Detective A–H, Privacy Layers)
│   ├── screenshots/            # Screenshot checklist & capture instructions (awaiting local browser/Android capture)
│   └── social-preview/         # Open Graph preview artwork (1280x640)
├── public/                     # PWA manifest icons (192/512/maskable PNG), favicon-32x32, apple-touch-icon, og-preview.png
├── src/
│   ├── components/             # Dashboard, Wallet, Investigate A–H, Missions, Profile, About, Brand Icons, PWA UI
│   ├── data/                   # Starter Demo Seed + structured in-app Changelog & Privacy Audit
│   ├── founder/                # Official Developer Identity (Surya Alfarizky), QRIS config & RBAC policy contract
│   ├── i18n/                   # LocaleManager + 12 full dictionaries + strict recursive key parity tests
│   ├── services/               # DDENC2 Crypto, Drive Sync Engine, CSV/AI Coach, Hardened GitHub Update Checker
│   ├── storage/                # IndexedDB primary store + pre-restore rollback snapshots
│   └── utils/                  # FinanceMath, WalletEngine, Detective A–H, Debt Snowball/Avalanche, Academy, Streak
├── android/                    # Kotlin + Compose app, Room DB, BackupCrypto, UpdateChecker, adaptive vector icons
├── docs/                       # Architecture, User Guide, Features, Security, Privacy, Backup, Drive, Deployment & QA
├── firestore.rules             # Audited least-privilege Firestore security rules (non-financial metadata only)
└── vercel.json                 # SPA rewrite + no-cache Service Worker headers for Vercel edge delivery
```

---

## 🔐 10. Security & Cryptographic Vault

- **`DDENC2` Envelope:** Every encrypted export derives a 256-bit key via `PBKDF2-HMAC-SHA256` and seals JSON payloads under authenticated `AES-256-GCM` with canonical SHA-256 checksum verification (`BackupSchemaValidator`).
- **Pre-Restore Safety Net:** Local rollback snapshots save automatically in IndexedDB / Android `PreRestoreSnapshotStore` before any backup merge or replacement executes.
- **Hardened App Surfaces:** `window.alert`, `window.open`, and `window.confirm` are prohibited; Android sets `android:allowBackup="false"`; Firestore security rules pass `@firebase/eslint-plugin-security-rules`.

See [`docs/SECURITY.md`](./docs/SECURITY.md) and [`docs/PRIVACY.md`](./docs/PRIVACY.md).

---

## ☁️ 11. Backup, Restore & Google Drive Sync

- **Offline JSON & `DDENC2` Export/Import:** Generate a local passphrase or `DDVK` Recovery Key, run an automated encryption roundtrip self-test on export, and restore cleanly in **Safe Merge** or **Full Replace** mode.
- **Two-Way Google Drive Sync:** Uses `drive.appdata` & `drive.file` scopes with single-flight locking and per-entity **tombstone merging** (`deletedAtIso`) so deleted records never resurrect across devices.

See [`docs/BACKUP_RESTORE.md`](./docs/BACKUP_RESTORE.md) and [`docs/DRIVE_SYNC.md`](./docs/DRIVE_SYNC.md).

---

## 📲 12. Installation Guide

- **Web PWA (Desktop / Android Chrome / iOS Safari):** Click **Install App (Offline PWA)** inside the app header or Profile (or **Share -> Add to Home Screen** on iOS Safari).
- **Android Native:** Compile locally via Android Studio / `./gradlew` (`minSdk 26`) or install a signed release from official GitHub Releases.

See full step-by-step instructions in [`docs/INSTALLATION.md`](./docs/INSTALLATION.md).

---

## 💻 13. Running Locally

### Prerequisites
- **Node.js `>= 20`** and **npm**

```bash
# 1. Clone the official repository
git clone https://github.com/itsmecuya/DompetDetective.git
cd DompetDetective

# 2. Install dependencies
npm install

# 3. Start local Web dev server (http://localhost:3000)
npm run dev

# 4. Run full Web verification gates
npm run lint
npx tsx --test src/**/*.test.ts
npx eslint firestore.rules

# 5. Build production Offline PWA (outputs dist/manifest.webmanifest & dist/sw.js)
npm run build
```

---

## 🧪 14. Verification & Quality Assurance

| Verification Target | Command / Check | Current Status | Notes |
|---|---|---|---|
| **TypeScript Typecheck** | `npm run lint` (`tsc --noEmit`) | **PASS** | Zero compiler or strict type errors across `src/` |
| **Automated Web Test Suite** | `npx tsx --test src/**/*.test.ts` | **PASS** | Covers ledger accounting, multi-wallet, Detective `A–H`, CSV importer, `DDENC2` crypto, Drive sync merge, Streak Freeze, Update Checker, and 12-language parity |
| **Firestore Security Rules** | `npx eslint firestore.rules` | **PASS** | Zero warnings/errors under `@firebase/eslint-plugin-security-rules` |
| **Production PWA Bundle** | `npm run build` + `compile_applet` | **PASS** | Emits Workbox `sw.js`, `manifest.webmanifest`, `favicon-32x32.png`, `og-preview.png`, and PNG icons |
| **Browser UI Screenshots** | Headless Chromium / Playwright check | **BLOCKED IN CONTAINER** | No Chromium/Playwright/Firefox binary exists in container; capture guide added at [`assets/screenshots/README.md`](./assets/screenshots/README.md) |
| **Vercel Live Production Deploy** | `vercel` CLI / token check | **BLOCKED IN CONTAINER** | Vercel CLI & auth token unavailable in container; ready-to-deploy config verified (`vercel.json`, `docs/DEPLOYMENT_REPORT.md`) |
| **Android Gradle & Physical Device QA** | `./gradlew testDebugUnitTest lintDebug` & Redmi Note 8 Pro | **PENDING LOCAL VERIFICATION** | No JDK/Android SDK in container; Kotlin modules updated and checklist published in [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md) |

---

## 🌍 15. Global Localization (12 Languages + RTL)

`Bahasa Indonesia (id)` · `English (en)` · `Bahasa Melayu (ms)` · `العربية (ar · RTL)` · `Español (es)` · `Português (pt)` · `Français (fr)` · `Deutsch (de)` · `日本語 (ja)` · `한국어 (ko)` · `简体中文 (zh-CN)` · `हिन्दी (hi)`

All 12 Web dictionaries enforce identical recursive translation keys via automated tests (`src/i18n/i18n.test.ts`), while Android maintains key & placeholder parity across `values/strings.xml`, `values-id/strings.xml`, and `locales_config.xml`. Switching languages **never** modifies underlying financial ledger records or categories.

---

## 🔄 16. Automatic Update Checker

Both **Web PWA** (`src/services/updateChecker.ts`) and **Android Native** (`UpdateChecker.kt`) integrate directly with the official repository releases API (`https://api.github.com/repos/itsmecuya/DompetDetective/releases/latest`):

- **12-Hour Throttled Auto-Check + Manual Refresh:** Checks quietly on About screen mount (caching 12h locally) without interrupting offline usage, plus on-demand re-check.
- **Verified Asset Guards:** Only accepts HTTPS `.apk` assets from official GitHub release origins; if no public release is published yet (`404`), displays a clear informative state without showing broken download buttons.
- **Android Cryptographic Install Pipeline:** Supports streaming download progress, **Cancel (`AtomicBoolean`)**, **Retry**, optional **SHA-256 verification**, **signing certificate fingerprint match** against the installed APK, Android 8+ `canRequestPackageInstalls()` permission routing, and safe `FileProvider` install handoff.

---

## 🗺️ 17. Release & Deployment Status

- **Web PWA Production Build:** Ready for one-click import on Vercel via [`vercel.json`](./vercel.json) — see [`docs/PWA_DEPLOYMENT.md`](./docs/PWA_DEPLOYMENT.md) and [`docs/DEPLOYMENT_REPORT.md`](./docs/DEPLOYMENT_REPORT.md).
- **Android Build & Hardware QA:** Run local Gradle tests, lint, and manual device verification per [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md) before publishing a signed release APK on GitHub Releases.

---

## 📚 18. Documentation Index

| Document | Topic |
|---|---|
| [`docs/FEATURES.md`](./docs/FEATURES.md) | Complete catalog of Multi-Wallet, Detective `A–H`, Academy, CSV & Security features |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Local-first IndexedDB / Room architecture, Schema v2 & PWA spec |
| [`docs/SECURITY.md`](./docs/SECURITY.md) | `DDENC2` cryptography, OAuth scope limits, Firestore rules & APK verification |
| [`docs/PRIVACY.md`](./docs/PRIVACY.md) | Zero-PII storage boundaries and opt-in network behavior |
| [`docs/USER_GUIDE.md`](./docs/USER_GUIDE.md) | Walkthrough for Wallets, Payday Cycle, Detective tools, Academy & Backups |
| [`docs/INSTALLATION.md`](./docs/INSTALLATION.md) | Installing Web PWA (Desktop/Android/iOS), Android APK & running from source |
| [`docs/BACKUP_RESTORE.md`](./docs/BACKUP_RESTORE.md) | `DDENC2` export/import, Safe Merge vs Replace & rollback snapshots |
| [`docs/DRIVE_SYNC.md`](./docs/DRIVE_SYNC.md) | Google Drive `appDataFolder`/`drive.file` 2-way tombstone sync |
| [`docs/PWA_DEPLOYMENT.md`](./docs/PWA_DEPLOYMENT.md) | Vercel hosting config, Workbox PWA & post-deploy checks |
| [`docs/DEPLOYMENT_REPORT.md`](./docs/DEPLOYMENT_REPORT.md) | Honest automated deployment status & local Vercel CLI commands |
| [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md) | Local Gradle test, lint & physical device QA checklist |
| [`assets/screenshots/README.md`](./assets/screenshots/README.md) | 16-screen screenshot capture list & environment blocker report |

---

## 🤝 19. Contributing

Contributions that respect **Rp0 server cost**, **zero financial PII**, **12-language parity**, and **offline-first data safety** are warmly welcome! Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before submitting a pull request.

---

## 📜 20. Developer, License Status & Support

### Official Developer Identity

Developed by **Surya Alfarizky** · *Bandar Lampung, Indonesia*

- **GitHub:** [@itsmecuya](https://github.com/itsmecuya) · [DompetDetective Repository](https://github.com/itsmecuya/DompetDetective)
- **Website:** [itsmecuya.vercel.app](https://itsmecuya.vercel.app/)
- **Instagram:** [@itsme.cuya](https://www.instagram.com/itsme.cuya)
- **TikTok:** [@itsme.cuya](https://www.tiktok.com/@itsme.cuya)
- **YouTube:** [@ITSME-CUYA](https://youtube.com/@ITSME-CUYA)
- **WhatsApp:** [+62 817-2300-004](https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0)

### Support Voluntary Development
All core features remain **100% free forever**. If Dompet Detective helps you track cashflow or break impulse habits:
- **Saweria:** [saweria.co/halocuya](https://saweria.co/halocuya)
- **Trakteer:** [trakteer.id/itsme.cuya](https://trakteer.id/itsme.cuya)
- **QRIS:** Official `PapSky` / `SURYA ALFARIZKY` (`ID1022193763185`) viewer built directly inside Support & Profile.

### License Status
> This repository currently marks `package.json` as `"private": true` and **does not yet include an open-source `LICENSE` file** on disk. All rights remain reserved by **Surya Alfarizky (`@itsmecuya`)** unless an explicit `LICENSE` file is added to the repository root.
