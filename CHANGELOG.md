# CHANGELOG — Dompet Detective

All notable changes across Web PWA & Android Native parity releases are documented in this file.

---

## [2.0.0] — Financial Detective Intelligence (A–H), Multi-Wallet Ledger & Offline PWA

### Added
- **Multi-Wallet Ledger & Transfers (`src/utils/walletEngine.ts`):**
  - Manage Cash, Bank, E-Wallet, and Savings accounts with atomic inter-wallet transfers, optional admin fees, and safe deletion protection for wallets with linked transactions.
  - Added **Split Transactions** across multiple categories with exact-sum enforcement and optional **Refund / Cashback** linking (`linkedExpenseId`) for accurate net category spend.
- **Payday Cycle Budgets & Recurring Rules:**
  - Configurable Payday Cycle start day (`1–28`) driving rolling budget windows and Safe-to-Spend calculations.
  - Added budget deletion with sync tombstones (`budget` entity) plus **80% warning** and **100%+ exceeded** indicators.
  - Added **Recurring Rules** (`weekly` / `monthly`) with explicit user-initiated due-posting (zero silent background ledger writes).
- **Dream Goal Editing & Linked Wallet Deposits:**
  - Edit Dream Goals (`name`, `targetAmount`, `deadline`, `icon`) and optionally deduct goal deposits directly from a chosen wallet ledger (`Savings Transfer`).
- **Financial Detective Intelligence Suite A–H (`src/utils/detectiveIntelligence.ts`):**
  - **A — Case Report Dossier:** Weekly, monthly, and payday-cycle summary with deterministic `A–D` verdict grade, optional private-note masking, Markdown copy/download, and clean printable HTML view (`window.open` avoided).
  - **B — 5-Rule Anomaly Radar:** Duplicate window, MAD spike, late-night Wants impulse, micro-burst frequency, and recurring price hike detection with persistent dismissal registry.
  - **C — Daily Safe-to-Spend & Emergency Runway:** Live daily spending ration gauge (`Liquid - Committed Bills - Reserves / DaysLeft`) and liquid emergency buffer months.
  - **D — Financial Survival Mode:** Automatic low-buffer suggestion banner & toggle offering gentle Wants guardrails without blocking ledger writes.
  - **E — Money Leak Heatmap:** 7-day × time-slot & category matrix with `Wants Only` / `All Expenses` filtering, annualized `12x` projection, and click-through evidence drilldown.
  - **F — Unified What-If Simulator:** Connects monthly leak reductions and bonus income directly to Goal Time Machine speedup and Snowball/Avalanche debt payoff acceleration.
  - **G — 6-Axis Financial DNA:** Computes `Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, and `Consistency`, assigns a detective archetype, and renders an SVG radar chart with `< 5` transaction *Collecting Clues* protection.
  - **H — Impulse Cooling Vault:** 24h / 48h / 72h cooling timer vault allowing users to freeze tempting purchases and convert resisted temptations into Dream Goal deposits + XP.
- **Adaptive Academy Coach, Streak Freeze & Calm Mode (`src/utils/academyCoach.ts`):**
  - Behavioral lesson recommendations, daily micro-tips, **Streak Freeze** token protection (up to 2 tokens), and **Minimal Gamification Mode** toggle.
- **Offline CSV Importer & Optional Zero-PII BYOK AI Coach:**
  - On-device CSV statement parser (`src/utils/csvImporter.ts`) supporting `,` / `;` / `\t`, BOM stripping, localized Indonesian/US number formats, category inference, and duplicate checks.
  - Opt-in BYOK OpenAI-compatible AI Coach (`src/services/aiCoachService.ts`) using volatile `sessionStorage` keys and sanitized ratio-only summaries.
- **Installable Offline PWA (`vite-plugin-pwa`, `public/`, `vercel.json`):**
  - Full Web App Manifest, Workbox precache service worker (`sw.js`), crisp PNG + maskable icons, `PWAInstallButton`, and `OfflineIndicator`.
- **Developer Profile, Update Checker & Android Static Source Parity:**
  - Updated **Surya Alfarizky — Bandar Lampung, Indonesia** profile with categorized Social, Website, Support (`Saweria`, `Trakteer`, official `QRIS`), WhatsApp contact, live GitHub Releases checker (`itsmecuya/DompetDetective`), in-app changelog, and privacy audit.
  - Synced matching static Kotlin contracts in `android/.../founder/FounderDashboardContract.kt`, `SocialBrandIconsRow.kt`, `AboutDompetScreen.kt`, and `UpdateChecker.kt`.
- **12-Language Localization Parity:**
  - Populated full `ext` dictionary across all 12 supported languages (`id`, `en`, `ms`, `ar`, `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`) verified by `src/i18n/i18n.test.ts`.

---

## [1.2.0] — Encrypted Vault (`DDENC2`), App Lock & Debt Payoff Mastery

### Added
- **AES-256-GCM + PBKDF2-HMAC-SHA256 (`DDENC2`):** Cross-platform byte-compatible backup encryption across WebCrypto and Android `BackupCrypto.kt`, with canonical key-sorted SHA-256 checksums.
- **Debt Mastery:** Snowball vs. Avalanche debt payoff engine, partial payments, APR & minimum payment terms, debt XP bonuses, and local encrypted vault export/import + pre-restore rollback snapshot.
- **Privacy & Security Hardening:** Balance privacy masking toggle across all views and Android `PinLockEngine` overlay on `ON_STOP`.

---

## [1.0.0] — Phase 0 Stabilization, Google Drive Sync & Core Ledger

### Added
- Narrowed Google OAuth permissions strictly to `drive.appdata` + `drive.file` with progressive consent.
- Migrated Web primary storage and pre-restore snapshots from `localStorage` into IndexedDB (`src/storage/localDb.ts`).
- Implemented Canonical Vault Schema v2 tombstones (`updatedAtIso`, `deletedAtIso`) with full v1 backward compatibility and single-flight sync lock.
- Fixed mission claim validation guard (`src/utils/missionClaimGuard.ts`), local calendar streak engine (`src/utils/streakEngine.ts`), and canonical XP rank thresholds (`0 / 150 / 400 / 800 / 1400`).
