<div align="center">

<img src="./assets/branding/app-icon-512.png" alt="Dompet Detective App Icon" width="112" height="112" />

# DOMPET DETECTIVE

### *Misi Kecil, Keuangan Lebih Pintar!* · **Small Missions, Smarter Finance!**

![Official Repository](https://img.shields.io/badge/GitHub-itsmecuya%2FDompetDetective-0F1E3D?style=for-the-badge&logo=github)
![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite PWA](https://img.shields.io/badge/PWA-Workbox_Offline-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Android Kotlin](https://img.shields.io/badge/Android-Kotlin_%2B_Compose-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![12 Languages](https://img.shields.io/badge/i18n-12_Languages_%2B_RTL-F59E0B?style=for-the-badge)

<br />

<img src="./assets/branding/hero-banner.png" alt="Dompet Detective — Privacy-First Personal Finance & Financial Literacy Banner" width="100%" />

</div>

> **Real Application Preview:** All **21 live Web PWA screenshots** across **Mobile (`390×844`)**, **Tablet (`768×1024`)**, and **Desktop (`1440×900`)** below were captured directly from the running application using **non-PII synthetic demo data** (`?autostart=1`). Native Android hardware/emulator screenshots remain pending local Android SDK verification (see [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md)).

**Dompet Detective** is a privacy-first, offline-first personal finance ledger, behavioral **Financial Detective Intelligence Suite (`A–H`)**, adaptive financial literacy academy, and encrypted `DDENC2` backup companion — available as an installable **Web PWA (`React 19 + IndexedDB + Workbox`)** alongside **Android Native (`Kotlin + Jetpack Compose + Room`)**, engineered for **Rp0 developer backend cost** and **zero financial PII** on developer servers.

---

## Table of Contents

- [Overview](#overview)
- [Problem & Solution](#problem--solution)
- [Key Feature Highlights](#key-feature-highlights)
- [Financial Detective Intelligence Suite (A–H)](#financial-detective-intelligence-suite-ah)
- [Multi-Wallet, Budgets & Planning](#multi-wallet-budgets--planning)
- [Adaptive Academy & Gamification](#adaptive-academy--gamification)
- [Security, Privacy & Encrypted Vaults](#security-privacy--encrypted-vaults)
- [Web PWA vs. Android & Founder Portal Boundary](#web-pwa-vs-android--founder-portal-boundary)
- [Responsive Screenshot Gallery](#responsive-screenshot-gallery)
- [Architecture, Data Flow & Repository Structure](#architecture-data-flow--repository-structure)
- [Installation, Local Setup & Environment Variables](#installation-local-setup--environment-variables)
- [BYOK AI Coach & Automatic Update Checker](#byok-ai-coach--automatic-update-checker)
- [Backup, Restore & Google Drive Sync](#backup-restore--google-drive-sync)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [Roadmap, QA Matrix & Release Status](#roadmap-qa-matrix--release-status)
- [Contributing](#contributing)
- [License & Copyright](#license--copyright)
- [Developer Profile](#developer-profile)
- [Support & Voluntary Donations](#support--voluntary-donations)
- [Privacy Notes & Disclaimers](#privacy-notes--disclaimers)

---

## Overview

Most personal finance applications lock insightful analysis behind monthly subscriptions or upload sensitive banking habits to remote cloud databases. **Dompet Detective** runs every computation locally on your device — combining daily cashflow logging with playful investigative tools that expose hidden spending leaks, calculate real Safe-to-Spend runway, simulate debt payoff, and build durable money habits.

- **Web Companion (PWA):** Built with React 19, TypeScript, Tailwind CSS v4, Workbox Service Worker, and IndexedDB primary storage.
- **Android Native Companion:** Built with Kotlin, Jetpack Compose Material 3, Room SQLite (`version = 1`), and Preferences DataStore.
- **12 Languages + RTL Support:** `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, and `hi` — switching language never alters ledger amounts or canonical categories.

---

## Problem & Solution

| Everyday Challenge | How Dompet Detective Solves It |
|---|---|
| **Subscription Paywalls & Cloud Lock-In** | All features execute locally on-device with **Rp0 backend cost** and open portable `JSON` / `DDENC2` / CSV data ownership. |
| **Blind Daily Spending & Impulse Leaks** | **Safe-to-Spend**, **Money Leak Heatmap (`12x` annual cost)**, **5-Rule Anomaly Radar**, and **Impulse Cooling Vault (`24h/48h/72h`)** surface behavioral patterns early. |
| **Messy Shared Receipts & Multi-Account Balances** | Multi-wallet pockets (`Cash`, `Bank`, `E-Wallet`, `Savings`), inter-wallet transfers with admin fees, **Split Transactions**, and **Refund Linking** preserve net category accuracy. |
| **Broken Streaks & Overwhelming Gamification** | **Streak Freeze tokens (max 2)** forgive 1–2 missed days, while **Minimal Gamification Mode** lets Pro users hide XP bars cleanly. |

---

## Key Feature Highlights

| Domain | Capabilities | Verification Status |
|---|---|---|
| **Multi-Wallet Ledger** | `Cash`, `Bank`, `E-Wallet`, `Savings` pockets, atomic transfers with admin fee, delete protection | Web PWA: **Verified** · Android: **Kotlin Parity Written** |
| **Split & Refund Accounting** | Multi-category exact-sum splits + `linkedExpenseId` refunds for true net spend | Web PWA: **Verified** · Android: **Pending Local QA** |
| **Payday Cycle Budgets** | Custom cycle start (`1–28`), 80% early warning & 100%+ alerts, tombstone deletes, manual Recurring Rules | Web PWA: **Verified** · Android: **Pending Local QA** |
| **Detective Suite (`A–H`)** | Case Report (`A`), Anomaly Radar (`B`), Safe-to-Spend (`C`), Survival Mode (`D`), Leak Map (`E`), What-If (`F`), DNA (`G`), Cooling Vault (`H`) | Web PWA: **Verified** · Android: **Core Engines Verified** |
| **Adaptive Academy & Streaks** | Data-driven lesson recommendations, daily micro-tips, Streak Freeze (`2` tokens), Calm Mode | Web PWA: **Verified** · Android: **Core Engines Verified** |
| **Offline CSV & BYOK Coach** | Bank/e-wallet CSV importer + opt-in `sessionStorage` BYOK ratio-only coach | Web PWA: **Verified** |
| **Vault Security (`DDENC2`)** | `PBKDF2-HMAC-SHA256` + `AES-256-GCM`, pre-restore rollback snapshot, PIN lock (`ON_STOP`), Eye mask | Web PWA: **Verified** · Android: **Source Parity Written** |
| **Update Checker** | 12h throttled + manual GitHub Releases check, verified HTTPS `.apk` origin, SHA-256 + signing cert check | Web PWA: **Verified** · Android: **Source Parity Written** |

---

## Financial Detective Intelligence Suite (`A–H`)

![Financial Detective Intelligence Suite Modules A-H](./assets/illustrations/detective-intelligence-hub.svg)

| ID | Module | Purpose |
|---|---|---|
| **A** | **Case Report Dossier** | Weekly, Monthly, or Payday-Cycle cashflow audit with deterministic **A–D Verdict Grade**, top leak summary, private-note redaction toggle, `.md` export, and printable PDF layout. |
| **B** | **5-Rule Anomaly Radar** | Flags short-window duplicates, MAD statistical outlier spikes, late-night Wants habits, micro-transaction bursts, and recurring price hikes — with persistent per-clue dismissal. |
| **C** | **Daily Safe-to-Spend & Runway** | Computes liquid cash available per remaining day after committed budgets and goal reserves, plus **Emergency Fund Runway** (months). |
| **D** | **Financial Survival Mode** | Surfaces automatically when buffer drops critically (or manually) to reinforce Wants discipline without blocking essential Needs logging. |
| **E** | **Money Leak Map** | Interactive 7-day × 4-time-slot (`Morning`, `Afternoon`, `Evening`, `Night`) & category matrix showing `12x` annualized cost and exact receipt drilldown. |
| **F** | **Unified What-If Simulator** | Combines monthly leak reductions + extra income across a Goal vs. Snowball/Avalanche Debt split slider without mutating actual records. |
| **G** | **6-Axis Financial DNA** | Visualizes `Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, and `Consistency` alongside a Detective Archetype (guarded under `< 5` ledger items). |
| **H** | **Impulse Cooling Vault** | Quarantines impulsive purchases (`24h / 48h / 72h`); resisting a purchase converts its amount directly into a Dream Goal deposit + **+40 XP**. |

---

## Multi-Wallet, Budgets & Planning

- **Atomic Inter-Wallet Transfers:** Rebalance between `Cash`, `Bank`, `E-Wallet`, and `Savings` with optional admin fee tracking — never distorting monthly income or expense totals.
- **Payday Cycle Budgets (`1–28`):** Anchor budget periods to your real salary date with automatic **80% early warnings** and **100%+ exceeded** indicators.
- **Debt Payoff Mastery:** Compare **Snowball** vs. **Avalanche** repayment schedules with APR, minimum payments, and partial-payment tracking.
- **Offline Bank & E-Wallet CSV Importer (`src/utils/csvImporter.ts`):** Parses `,`, `;`, and `\t` files locally, strips UTF-8 BOM, supports Indonesian (`15.000,00`) and US (`15,000.00`) decimals, infers categories, and highlights duplicate rows before saving.

---

## Adaptive Academy & Gamification

- **Adaptive Academy Coach (`src/utils/academyCoach.ts`):** Recommends specific money literacy modules driven by your real budget strain, Wants ratio, goal pace, and debt APR burden.
- **Streak Freeze (`src/utils/streakEngine.ts`):** Earn up to **2 Streak Freeze tokens** automatically through consistent logging to shield streaks over 1–2 missed days.
- **Minimal Gamification Mode:** Toggle on inside **Profile** for a distraction-free ledger workspace.

---

## Security, Privacy & Encrypted Vaults

![4-Layer Privacy & Security Defense Model](./assets/illustrations/privacy-security-layers.svg)

| Layer | Security Guarantee |
|---|---|
| **On-Device Storage Only** | Balances, wallets, transactions, debts, goals, and notes remain exclusively in **IndexedDB** (Web) or **Room SQLite** (`allowBackup="false"`, Android). |
| **`DDENC2` Cryptography** | Authenticated `AES-256-GCM` encryption with `PBKDF2-HMAC-SHA256` key derivation, canonical key-sorted `SHA-256` integrity checks, and roundtrip self-test before download. |
| **Pre-Restore Safety Snapshot** | Every restore/sync writes an automatic local rollback snapshot so **Undo Last Restore** reverts cleanly in one tap. |
| **Zero-PII Developer Servers** | Firestore (`firestore.rules`, audited with `@firebase/eslint-plugin-security-rules`) serves only non-financial public announcements and opt-in bug feedback. |
| **Instant Privacy Controls** | Header **Eye Masking** hides monetary amounts everywhere; Android adds `PinLockEngine` re-lock on lifecycle `ON_STOP`. |

See [`docs/SECURITY.md`](./docs/SECURITY.md) and [`docs/PRIVACY.md`](./docs/PRIVACY.md).

---

## Web PWA vs. Android & Founder Portal Boundary

| Aspect | Web Companion (PWA) | Android Native |
|---|---|---|
| **UI & Rendering Stack** | React 19, Tailwind CSS v4, TypeScript | Kotlin, Jetpack Compose, Material 3 |
| **Primary Storage** | IndexedDB (`Schema v2` + Rollback Store) | Room SQLite (`v1`) + Preferences DataStore |
| **Offline Execution** | Workbox `sw.js` + `manifest.webmanifest` | Native APK (`minSdk 26`, `targetSdk 35`) |
| **Vault Parity** | WebCrypto `DDENC2` + `drive.appdata`/`drive.file` | JCA `DDENC2` byte-compatible (`BackupCrypto.kt`) |
| **Founder Portal** | **Informational `Coming Soon` entry only** — separate private web portal outside end-user app | **Informational `Coming Soon` dialog only** — excluded from APK; zero admin secrets/metrics embedded |

> **Architectural Separation of Founder Portal:** The administrative **Founder Portal** is planned strictly as a **separate private web application** (with server-side RBAC, MFA, and audit logging) and is **not** embedded inside the Android APK or end-user PWA. Both apps present only an informational **Coming Soon** notice guaranteeing zero financial data collection. See [`FOUNDER_DASHBOARD_ARCHITECTURE.md`](./FOUNDER_DASHBOARD_ARCHITECTURE.md).

---

## Responsive Screenshot Gallery

All screenshots below are real captures from the running Web PWA using built-in **non-PII synthetic demo data** (`assets/screenshots/README.md` tracks the full 21-screen inventory).

### Desktop (`1440×900`)
| Dashboard & Safe-to-Spend | Payday Budgets & Recurring Rules | Money Mystery & Anomaly Radar |
|---|---|---|
| ![Desktop Dashboard](./assets/screenshots/desktop/01-desktop-dashboard.png) | ![Desktop Budgets & Analytics](./assets/screenshots/desktop/02-desktop-analytics.png) | ![Desktop Detective A-H](./assets/screenshots/desktop/03-desktop-detective-a-h.png) |

| Unified What-If & Time Machine | Offline CSV Statement Importer | Adaptive Academy & Missions |
|---|---|---|
| ![Desktop What-If Simulator](./assets/screenshots/desktop/04-desktop-what-if.png) | ![Desktop CSV Importer](./assets/screenshots/desktop/05-desktop-csv-importer.png) | ![Desktop Academy](./assets/screenshots/desktop/06-desktop-academy.png) |

| Encrypted `DDENC2` Vault & Drive | Developer Identity & Update Checker |
|---|---|
| ![Desktop Settings & Backup](./assets/screenshots/desktop/07-desktop-settings-backup.png) | ![Desktop Developer & Updates](./assets/screenshots/desktop/08-desktop-developer-updates.png) |

### Tablet (`768×1024`)
| Adaptive Dashboard | Multi-Wallet & Ledger | Money Leak Heatmap (`12x`) |
|---|---|---|
| ![Tablet Dashboard](./assets/screenshots/tablet/01-tablet-dashboard.png) | ![Tablet Wallet](./assets/screenshots/tablet/02-tablet-wallet-transactions.png) | ![Tablet Leak Map](./assets/screenshots/tablet/03-tablet-detective-analytics.png) |

| Time Machine & What-If | Profile & Language Settings |
|---|---|
| ![Tablet What-If Simulator](./assets/screenshots/tablet/04-tablet-what-if-simulator.png) | ![Tablet Settings](./assets/screenshots/tablet/05-tablet-academy-settings.png) |

### Mobile (`390×844`)
| Dashboard | Safe-to-Spend Gauge | Multi-Wallet | Payday Budgets |
|---|---|---|---|
| ![Mobile Dashboard](./assets/screenshots/mobile/01-mobile-dashboard.png) | ![Mobile Safe-to-Spend](./assets/screenshots/mobile/06-mobile-safe-to-spend.png) | ![Mobile Wallet](./assets/screenshots/mobile/02-mobile-wallet-transactions.png) | ![Mobile Budget Payday](./assets/screenshots/mobile/03-mobile-budget-payday.png) |

| Case Report Dossier | 6-Axis Financial DNA | Adaptive Academy | Developer & Updates |
|---|---|---|---|
| ![Mobile Case Report](./assets/screenshots/mobile/04-mobile-case-report.png) | ![Mobile Financial DNA](./assets/screenshots/mobile/05-mobile-detective-intelligence.png) | ![Mobile Academy](./assets/screenshots/mobile/07-mobile-academy.png) | ![Mobile Developer & Updates](./assets/screenshots/mobile/08-mobile-settings-developer.png) |

Full index & Android local hardware capture steps: [`assets/screenshots/README.md`](./assets/screenshots/README.md).

---

## Architecture, Data Flow & Repository Structure

![Dompet Detective Local-First Architecture & Zero-PII Data Boundaries](./assets/illustrations/architecture-data-flow.svg)

```text
DompetDetective/
├── assets/
│   ├── branding/               # Unified square app-icon.svg, app-icon-512.png, logo-light/dark/horizontal, hero-banner.png
│   ├── illustrations/          # Technical SVG diagrams (Architecture, Detective A–H, Privacy Layers)
│   ├── screenshots/            # Responsive capture checklist + mobile/, tablet/, desktop/ folders
│   └── social-preview/         # Open Graph preview artwork (1280x640)
├── public/                     # PWA icons (192, 512, maskable 512, apple-touch 180, favicon 32), icon.svg, og-preview.png
├── src/
│   ├── components/             # Dashboard, Wallet, Investigate A–H, Missions, Profile, About, FounderPortalInfoView
│   ├── data/                   # Starter Demo Seed + structured Changelog & Privacy Audit
│   ├── founder/                # Official Developer Identity (Surya Alfarizky), QRIS config & separate portal architecture
│   ├── i18n/                   # LocaleManager + 12 full dictionaries + strict recursive key parity tests
│   ├── services/               # DDENC2 Crypto, Drive Sync Engine, CSV/AI Coach, Hardened GitHub Update Checker
│   ├── storage/                # IndexedDB primary store + pre-restore rollback snapshots
│   └── utils/                  # FinanceMath, WalletEngine, Detective A–H, Debt Snowball/Avalanche, Academy, Streak
├── android/                    # Kotlin + Compose app, Room DB, BackupCrypto, UpdateChecker, adaptive vector icons
├── docs/                       # Architecture, User Guide, Features, Security, Privacy, Backup, Drive, Deployment & QA
├── firebase-applet-config.json # Public client Firebase Web config (non-secret identifiers; secured by firestore.rules)
├── firestore.rules             # Audited least-privilege Firestore security rules (non-financial metadata only)
└── vercel.json                 # SPA rewrite + no-cache Service Worker headers for Vercel edge delivery
```

---

## Installation, Local Setup & Environment Variables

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

# 5. Build production Offline PWA (dist/manifest.webmanifest & dist/sw.js)
npm run build
```

For Desktop / Android Chrome / iOS Safari install steps and Android APK setup, see [`docs/INSTALLATION.md`](./docs/INSTALLATION.md).

### Environment Variables Audit

| Variable | Usage | Required in Vercel Production? | Notes |
|---|---|---|---|
| `DISABLE_HMR` | Checked in `vite.config.ts` (`process.env.DISABLE_HMR === 'true'`) to turn off Vite HMR inside hosted dev previews | **No (Dev-only)** | Unused in static `vite build` / Vercel production deployments |
| `FIREBASE_API_KEY` | Optional `.env.example` placeholder; **not referenced anywhere in `src/` or `vite.config.ts`** | **No** | Client Firebase identifiers load directly from [`firebase-applet-config.json`](./firebase-applet-config.json) (public client identifiers protected by `firestore.rules`) |

See [`.env.example`](./.env.example).

---

## BYOK AI Coach & Automatic Update Checker

### Optional Zero-PII BYOK AI Coach (`src/services/aiCoachService.ts`)
- **Disabled by default:** Core financial tracking and Detective `A–H` require zero AI keys.
- **Session-Only Credentials:** Enabling the optional AI narrative coach keeps your OpenAI-compatible API key strictly inside browser `sessionStorage` (cleared automatically on tab close).
- **Ratio-Only Payload:** Sends strictly anonymized percentages and health scores — **never** amounts, notes, merchant names, or account details.

### Automatic Update Checker (`src/services/updateChecker.ts` & `UpdateChecker.kt`)
- Checks official GitHub Releases (`https://api.github.com/repos/itsmecuya/DompetDetective/releases/latest`) every 12 hours on About mount + manual button tap.
- Rejects untrusted release asset URLs outside GitHub Releases hosts and shows an informative no-release status on `404`.
- On **Android Native**, performs streaming download with **Cancel (`AtomicBoolean`)**, **Retry**, **SHA-256 verification**, **signing certificate match**, Android 8+ permission routing, and `FileProvider` install handoff.

---

## Backup, Restore & Google Drive Sync

- **Offline `JSON` & `DDENC2` Vaults:** Generate a passphrase or `DDVK` recovery key, validate via roundtrip self-test, and restore cleanly in **Safe Merge** or **Full Replace** mode with automatic local rollback snapshots.
- **Google Drive Sync:** Requests strictly `drive.appdata` and `drive.file` OAuth scopes with single-flight locking and deterministic tombstone merging (`deletedAtIso`) so deleted records never resurrect across devices.

See [`docs/BACKUP_RESTORE.md`](./docs/BACKUP_RESTORE.md) and [`docs/DRIVE_SYNC.md`](./docs/DRIVE_SYNC.md).

---

## Troubleshooting & FAQ

- **PWA Update Not Appearing After Deploy?** Reload once or open DevTools -> Application -> Service Workers; `vercel.json` serves `sw.js` and `manifest.webmanifest` with `no-cache, no-store, must-revalidate`.
- **Financial DNA Shows "Collecting Clues"?** Log at least **5 real transactions** so the 6-axis behavioral radar has sufficient signal to stabilize accurately.
- **Forgot `DDENC2` Passphrase?** Dompet Detective is strictly zero-knowledge (`Rp0` server storage); passphrases are never recoverable without your saved `DDVK` recovery key or plaintext backup.
- **External Portfolio Release Feed (`itsmecuya.vercel.app`)?** The developer portfolio website lives in a separate repository outside `DompetDetective`; `DompetDetective` itself supplies verified square assets (`./assets/branding/app-icon-512.png`, `./assets/branding/app-icon.svg`) for clean fixed-aspect embedding.

---

## Roadmap, QA Matrix & Release Status

| Check / Target | Command / Scope | Current Status | Notes |
|---|---|---|---|
| **TypeScript Strict Check** | `npm run lint` (`tsc --noEmit`) | **PASS** | `0` compiler errors across `src/` |
| **Automated Web Suite** | `npx tsx --test src/**/*.test.ts` | **PASS** | Ledger, Multi-Wallet, Detective `A–H`, CSV Importer, `DDENC2`, Drive Sync, Streak Freeze, Update Checker, Founder config, and 12-locale parity |
| **Firestore Security Rules** | `npx eslint firestore.rules` | **PASS** | `@firebase/eslint-plugin-security-rules` clean |
| **Production PWA Build** | `npm run build` + `compile_applet` | **PASS** | Emits `dist/manifest.webmanifest`, `dist/sw.js`, PNG & SVG icons, `og-preview.png` |
| **Browser UI Screenshots** | Mobile / Tablet / Desktop capture | **PASS (21/21 Web PWA)** | Real headless Chromium captures (`390×844`, `768×1024`, `1440×900`) committed under [`assets/screenshots/`](./assets/screenshots/README.md) |
| **Vercel Live Deploy** | `vercel` CLI / token | **BLOCKED IN CONTAINER** | Lacks `vercel` CLI & auth token; `vercel.json` & `dist/` verified ready ([`docs/DEPLOYMENT_REPORT.md`](./docs/DEPLOYMENT_REPORT.md)) |
| **Android Gradle & Device QA** | `./gradlew testDebugUnitTest lintDebug` & Redmi Note 8 Pro | **PENDING LOCAL VERIFICATION** | Lacks JDK/Android SDK in container; Kotlin sources ready ([`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md)) |

Complete guides: [`docs/FEATURES.md`](./docs/FEATURES.md) · [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/USER_GUIDE.md`](./docs/USER_GUIDE.md) · [`docs/PWA_DEPLOYMENT.md`](./docs/PWA_DEPLOYMENT.md) · [`docs/DEPLOYMENT_REPORT.md`](./docs/DEPLOYMENT_REPORT.md) · [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md).

---

## Contributing

Contributions upholding **Rp0 developer cost**, **zero financial PII**, **12-language parity**, and **offline-first data safety** are welcome. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before opening a pull request.

---

## License & Copyright

**Proprietary License — All Rights Reserved** (`Copyright (c) 2026 Surya Alfarizky`) — see [`LICENSE`](./LICENSE).

1. **Public Reference Visibility Only:** This repository (`itsmecuya/DompetDetective`) is kept **public** solely so users, reviewers, and learners can inspect and study the source code and security architecture.
2. **All Rights Reserved:** Public visibility does **not** grant an open-source license or automatic permission to use the codebase. All rights not expressly granted in writing remain reserved by **Surya Alfarizky (`@itsmecuya`)**.
3. **Prohibited Without Prior Written Permission:** Without prior written authorization from the copyright holder, you may **not**:
   - Copy or reuse the source code or assets, in whole or in part;
   - Modify, adapt, or create derivative works;
   - Sell, monetize, or otherwise use the code or derivatives commercially;
   - Redistribute or republish the source code or derivative works; or
   - Incorporate any part of the codebase into another application or product.
4. **Licensing Inquiries:** If you require written permission for licensing, redistribution, or commercial use, contact the copyright holder strictly through the official channels listed in **[Developer Profile](#developer-profile)** below ([Website](https://itsmecuya.vercel.app/), [GitHub](https://github.com/itsmecuya), [WhatsApp](https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0), or [Instagram](https://www.instagram.com/itsme.cuya)).

---

## Developer Profile

Developed by **Surya Alfarizky** (`ITSME.CUYA`) · *Bandar Lampung, Indonesia*

- **GitHub Profile:** [github.com/itsmecuya](https://github.com/itsmecuya)
- **Official Repository:** [github.com/itsmecuya/DompetDetective](https://github.com/itsmecuya/DompetDetective)
- **Website:** [itsmecuya.vercel.app](https://itsmecuya.vercel.app/)
- **Instagram:** [@itsme.cuya](https://www.instagram.com/itsme.cuya)
- **TikTok:** [@itsme.cuya](https://www.tiktok.com/@itsme.cuya)
- **YouTube:** [@ITSME-CUYA](https://youtube.com/@ITSME-CUYA)
- **WhatsApp:** [+62 817-2300-004](https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0)

---

## Support & Voluntary Donations

All personal finance tracking, Detective Intelligence `A–H`, Academy coaching, and `DDENC2` backup tools remain **100% free forever**. If Dompet Detective helps your financial journey:

- **Saweria:** [saweria.co/halocuya](https://saweria.co/halocuya)
- **Trakteer:** [trakteer.id/itsme.cuya](https://trakteer.id/itsme.cuya)
- **Official QRIS:** **PapSky** · **SURYA ALFARIZKY** · NMID `ID1022193763185` *(built directly into the in-app Support & Profile QRIS viewer)*

---

## Privacy Notes & Disclaimers

- **Offline-First & Local Responsibility:** Your financial ledger lives strictly on your device. Keeping a local backup file (`DDENC2` or `.json`) or enabling optional personal Google Drive sync is strongly recommended before clearing browser site data or uninstalling Android.
- **Educational Guidance Only:** Detective `A–H`, Survival Mode, Snowball/Avalanche debt simulations, and Academy lessons provide personal financial literacy tools and do not constitute licensed investment or legal tax advice.
