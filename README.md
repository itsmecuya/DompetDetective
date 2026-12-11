<div align="center">

# 🕵️‍♂️ Dompet Detective

**Misi Kecil, Keuangan Lebih Pintar!** · *Small Missions, Smarter Finance!*

Privacy-first, offline-first personal finance ledger, behavioral financial intelligence suite (`A–H`), interactive literacy academy, and installable Web PWA + Android Native (`Kotlin / Jetpack Compose`) companion — engineered for **Rp0 server cost** and **zero financial PII** on developer infrastructure.

[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2F7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite PWA](https://img.shields.io/badge/PWA-Offline--First-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Android Kotlin](https://img.shields.io/badge/Android-Kotlin_%2B_Compose-3DDC84?style=for-the-badge&logo=android&logoColor=white)](./android/)
[![12 Languages](https://img.shields.io/badge/i18n-12_Languages_%2B_RTL-F59E0B?style=for-the-badge)](#-global-localization-12-languages--rtl)

</div>

---

## ✨ Why Dompet Detective?

Most finance apps either lock insights behind monthly subscriptions or upload bank transactions to third-party analytics servers. **Dompet Detective** runs 100% locally on your device:

- **Rp0 Developer Backend Cost:** Every ledger calculation, anomaly scan, What-If projection, Financial DNA score, CSV parser, and AES-256-GCM backup runs purely client-side inside IndexedDB (Web) or Room (Android).
- **Zero Financial PII on Developer Servers:** Optional Firebase/Firestore metadata never stores balances, transactions, notes, or debt entries. Optional Google Drive cloud sync writes encrypted backups strictly into the user's private `appDataFolder` / `drive.file`.
- **12 Languages + RTL Native Parity:** Full translation key & runtime parity across `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, and `hi` without ever mutating financial records on locale switch.

---

## 🧩 Implemented Feature Suite (Phase 0 – Phase 6)

### 1. Multi-Wallet Core Ledger & Payday Cycle Budgeting
- **Multi-Wallet Accounts & Transfers:** Manage `Cash`, `Bank`, `E-Wallet`, and `Savings` pockets (`src/utils/walletEngine.ts`), perform atomic inter-wallet transfers with optional admin fees, and protect wallets linked to active ledger history from accidental deletion.
- **Split Transactions & Refund Linking:** Allocate single receipts across multiple categories with exact-sum validation, and link refunds/cashback (`linkedExpenseId`) to compute accurate net category spend without hiding historical records.
- **Payday Cycle Budgets & Alerts:** Configure custom payday cycle start days (`1–28`), track category budgets with non-blocking **80% warning** and **100%+ over-budget** indicators, delete budgets cleanly with sync tombstones, and manage **Recurring Rules** (`weekly` / `monthly`) via explicit user posting.
- **Goals & Debt Payoff Mastery:** Edit dream goals (`name`, `targetAmount`, `deadline`, `icon`), deposit directly from a chosen wallet ledger (`Savings Transfer`), and model **Snowball vs. Avalanche** debt repayment schedules with partial payments, APR%, minimum payment terms, and milestone XP.

### 2. Financial Detective Intelligence (`A–H`)
All 8 behavioral detective engines operate purely over local records (`src/utils/detectiveIntelligence.ts`):

| Identity | Module | Capability |
|---|---|---|
| **A** | **Case Report Dossier** | Weekly, Monthly, or Payday-Cycle audit dossier with deterministic **A–D Verdict Grade**, top leaks, actionable plan, optional private-note redaction, Markdown copy/download, and clean printable HTML/PDF view |
| **B** | **5-Rule Anomaly Radar** | Detects duplicate windows, MAD statistical spikes, late-night Wants impulses, micro-bursts, and recurring price hikes — with persistent clue dismissal |
| **C** | **Daily Safe-to-Spend & Runway** | Live daily spending ration (`(Liquid - CommittedBills - Reserves) / DaysLeft`) paired with **Emergency Fund Runway** (months) |
| **D** | **Financial Survival Mode** | Automatic low-buffer suggestion + manual toggle that trims Wants guidance cleanly without blocking essential ledger logging |
| **E** | **Money Leak Map** | Interactive 7-day × time-slot & category heatmap (`Wants Only` / `All Expenses`), annualized `12x` impact, and click-through transaction evidence drilldown |
| **F** | **Unified What-If Simulator** | Combines monthly leak reductions + extra income with customizable goal vs. debt allocation split to preview goal speedup (days faster) and debt interest/months saved |
| **G** | **6-Axis Financial DNA** | Evaluates `Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, and `Consistency`, assigns an archetype, and guards new profiles (`< 5` transactions) with a *Collecting Clues* banner |
| **H** | **Impulse Cooling Vault** | Freeze tempting purchases (`24h / 48h / 72h`), track countdowns, convert resisted items straight into Dream Goal savings + XP, or record as purchased |

### 3. Adaptive Academy, Gamification & Offline Automation
- **Adaptive Academy Coach (`src/utils/academyCoach.ts`):** Recommends targeted financial literacy lessons dynamically based on leak concentration, goal momentum, debt APR burden, and daily micro-lessons.
- **Streak Protection & Minimal Mode:** Automatic local-calendar streak updates (`src/utils/streakEngine.ts`), up to **2 Streak Freeze tokens** protecting 1–2 missed days, mission completion guards (`src/utils/missionClaimGuard.ts`), and **Minimal Gamification Mode** in Profile for distraction-free reflection.
- **Offline Bank & E-Wallet CSV Importer (`src/utils/csvImporter.ts`):** Parses `.csv` exports (`,` / `;` / `\t`, BOM-safe, localized Indonesian `15.000,00` and US `15,000.00` amounts, auto-category inference, duplicate detection) strictly on-device with full preview before commit.
- **Optional Zero-PII BYOK AI Coach (`src/services/aiCoachService.ts`):** Opt-in OpenAI-compatible AI coaching storing API keys strictly in volatile `sessionStorage` and sending only sanitized ratio summaries (never names, notes, or raw IDR figures).

### 4. Security, Vault Backup & Progressive Web App (PWA)
- **AES-256-GCM + PBKDF2-HMAC-SHA256 (`DDENC2`):** Passphrase-protected local JSON backup export/import & Google Drive `appDataFolder`/`drive.file` 2-way tombstone merge sync (`Schema v2` with full `v1` backward compatibility), single-flight sync lock, and pre-restore rollback snapshots inside IndexedDB.
- **Balance Privacy Masking:** Instant eye-toggle hides monetary balances across Dashboard, Wallet, Investigate, Mascot, and Mystery cards.
- **Installable Offline-First PWA:** Generated `manifest.webmanifest`, Workbox `sw.js` precaching, custom crisp PNG + maskable icons, `PWAInstallButton` (Chromium + localized iOS Safari guide), `OfflineIndicator`, and ready-to-deploy `vercel.json`.

---

## 🌍 Global Localization (12 Languages + RTL)

`Bahasa Indonesia` · `English` · `Bahasa Melayu` · `العربية (RTL)` · `Español` · `Português` · `Français` · `Deutsch` · `日本語` · `한국어` · `简体中文` · `हिन्दी`

All 12 translation dictionaries share identical recursive key parity enforced by `src/i18n/i18n.test.ts` (79 total automated unit/integration tests pass).

---

## 🏗️ Architecture & Repository Layout

```text
DompetDetective/
├── public/                     # PWA SVG, 192/512/maskable PNG & Apple touch icons
├── src/
│   ├── components/             # Core screens (Home, Wallet, Investigate, Missions, Profile, About)
│   │                           # & Intelligence modules (LeakMap, CaseReport, DNA, CoolingVault, CSV, PWA)
│   ├── data/                   # Starter demo vault & versioned changelog (v2.0.0 -> v1.0.0)
│   ├── founder/                # Official Developer Profile, QRIS config & founder admin contract
│   ├── hooks/                  # PWA install & online-status reactive hooks
│   ├── i18n/                   # LocaleManager + 12 full dictionaries + strict parity tests
│   ├── services/               # Drive sync engine, DDENC2 validator, Zero-PII AI coach, GitHub release checker
│   ├── storage/                # IndexedDB primary vault & rollback snapshot store
│   ├── types/                  # Canonical v2 AppState, Multi-Wallet, Intelligence & Split types
│   └── utils/                  # Pure accounting, Debt Snowball/Avalanche, Streak, Academy & Detective A–H engines
├── android/                    # Kotlin + Jetpack Compose + Room v1 + DataStore + SAF/Drive modules
├── docs/                       # User Guide, Architecture & Privacy Reference, Vercel Deployment Guide
├── vercel.json                 # SPA rewrites + no-cache Service Worker headers
└── vite.config.ts              # Vite + Tailwind v4 + VitePWA Workbox configuration
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), [docs/USER_GUIDE.md](./docs/USER_GUIDE.md), and [docs/DEPLOYMENT_VERCEL.md](./docs/DEPLOYMENT_VERCEL.md) for deep-dive guides.

---

## 🚀 Getting Started (Web Companion / PWA)

### Prerequisites
- Node.js `>= 20` and npm

### Local Development & Production Build

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (http://localhost:3000)
npm run dev

# 3. Run TypeScript check, automated unit tests & ESLint rules check
npm run lint
npx tsx --test src/**/*.test.ts
npx eslint firestore.rules

# 4. Build installable production PWA (outputs dist/manifest.webmanifest & dist/sw.js)
npm run build
```

Deploy directly to **Vercel** via [`vercel.json`](./vercel.json) — see [docs/DEPLOYMENT_VERCEL.md](./docs/DEPLOYMENT_VERCEL.md).

---

## 🧪 Honest Verification & Screenshot Limitation

| Target / Environment | Verification Performed | Result |
|---|---|---|
| **Web Automated Test Suite** (`npx tsx --test src/**/*.test.ts`) | Ledger math, multi-wallet, transfers, split tx, refunds, payday cycle, anomaly rules, DNA, Cooling Vault, What-If, CSV importer, Streak Freeze, DDENC2 backup, 12-language parity | **79 / 79 PASS** |
| **TypeScript Typecheck** (`npm run lint` / `tsc --noEmit`) | Strict whole-project compilation | **PASS (0 errors)** |
| **Production Web + PWA Build** (`npm run build` + `compile_applet`) | Vite bundle + Workbox `sw.js` + `manifest.webmanifest` + PNG/maskable assets | **PASS** |
| **Firestore Security Rules** (`npx eslint firestore.rules`) | `@firebase/eslint-plugin-security-rules` | **PASS (0 issues)** |
| **Live Browser Screenshots** | Headless Chromium / Playwright availability check | **NOT AVAILABLE IN CONTAINER** — No Chromium/Playwright binary exists in the AI Studio container, so application screenshots were intentionally omitted rather than faked. |
| **Android Gradle / Physical Device** | `./gradlew testDebugUnitTest lintDebug` & Redmi Note 8 Pro QA | **PENDING LOCAL VERIFICATION** — No JDK, Gradle daemon, or Android SDK is installed in this Web container. |

---

## 👨‍💻 Developer & Official Channels

Built with precision by **Surya Alfarizky** · *Bandar Lampung, Indonesia*

- **GitHub:** [@itsmecuya](https://github.com/itsmecuya) · [DompetDetective Repository](https://github.com/itsmecuya/DompetDetective)
- **Website & Portfolio:** [itsmecuya.vercel.app](https://itsmecuya.vercel.app/)
- **Instagram:** [@itsme.cuya](https://www.instagram.com/itsme.cuya)
- **TikTok:** [@itsme.cuya](https://www.tiktok.com/@itsme.cuya)
- **YouTube:** [@ITSME-CUYA](https://youtube.com/@ITSME-CUYA)
- **Direct Contact (WhatsApp):** [wa.me/628172300004](https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0)

### Support Development
If Dompet Detective helps you track cashflow or break impulse habits:
- **Saweria:** [saweria.co/halocuya](https://saweria.co/halocuya)
- **Trakteer:** [trakteer.id/itsme.cuya](https://trakteer.id/itsme.cuya)
- **QRIS:** Official `PapSky` / `SURYA ALFARIZKY` (`ID1022193763185`) viewer built directly inside Support & Profile.
