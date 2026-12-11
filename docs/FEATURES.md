# Dompet Detective — Complete Feature Catalog

This document details all implemented capabilities across the Web PWA companion and Android Kotlin/Compose client.

---

## 1. Multi-Wallet Core Ledger & Payday Cycle (`src/utils/walletEngine.ts`, `src/utils/financeMath.ts`)

- **Multi-Wallet Accounts:** Track `Cash`, `Bank`, `E-Wallet`, and `Savings` accounts separately, assign a default quick-entry wallet, and block accidental deletion of wallets linked to active ledger records.
- **Atomic Inter-Wallet Transfers:** Move money between pockets with optional admin fee tracking without distorting income or expense statistics.
- **Split Transactions:** Split a single transaction receipt across multiple categories with strict exact-sum validation.
- **Refund & Cashback Linking (`linkedExpenseId`):** Associate refund income back to an original expense so net category spend and anomaly reports stay accurate without rewriting historical entries.
- **Payday Cycle Budgets (`1–28`) & Alerts:** Align monthly budgeting periods to your actual payday date, inspect **80% early warnings** and **100%+ over-budget indicators**, delete budgets safely with sync tombstones, and manually post **Recurring Rules** (`weekly` / `monthly`) only on explicit confirmation.

---

## 2. Financial Detective Intelligence Suite `A–H` (`src/utils/detectiveIntelligence.ts`)

![Detective Intelligence Suite A-H](../assets/illustrations/detective-intelligence-hub.svg)

| Module | Name | Functional Behavior |
|---|---|---|
| **A** | **Case Report Dossier** | Generates Weekly, Monthly, or Payday-Cycle audits with deterministic **A–D Verdict Grade**, top leak breakdowns, action steps, private-note redaction toggle, Markdown copy/export, and printable PDF layout (`window.print`). |
| **B** | **5-Rule Anomaly Radar** | Flags tight duplicate windows, MAD statistical outlier spikes, late-night Wants habits, micro-transaction bursts, and recurring price hikes — with persistent per-clue dismissal. |
| **C** | **Daily Safe-to-Spend & Runway** | Computes `(LiquidBalance - CommittedBudgets - Reserves) / RemainingDaysInCycle` alongside **Emergency Fund Runway** (months of essential spending covered). |
| **D** | **Financial Survival Mode** | Surfaces an automatic banner when buffer drops critically (or via manual toggle) to highlight non-essential Wants cuts without locking core ledger logging. |
| **E** | **Money Leak Map** | Renders an interactive 7-day × 4-time-slot & category heatmap (`Wants Only` or `All Expenses`), projects `12x` annualized cost, and drills down into exact receipts per cell. |
| **F** | **Unified What-If Simulator** | Combines monthly leak reductions + extra income across a customizable Goal vs. Debt split slider to forecast Dream Goal acceleration (days saved) and Snowball/Avalanche debt interest/months saved. |
| **G** | **6-Axis Financial DNA** | Scores `Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, and `Consistency`, assigns a behavioral archetype, and shows a *Collecting Clues* notice when `< 5` ledger records exist. |
| **H** | **Impulse Cooling Vault** | Quarantines tempting purchases (`24h / 48h / 72h` countdown) so resisted temptations convert straight into Dream Goal savings + **+40 XP**. |

---

## 3. Adaptive Academy, Gamification & Automation

- **Adaptive Academy Coach (`src/utils/academyCoach.ts`):** Analyzes live budget ratios, Wants leaks, goal velocity, and debt APR to suggest targeted behavioral lessons alongside daily financial micro-tips.
- **Streak Protection & Calm Mode (`src/utils/streakEngine.ts`, `src/utils/missionClaimGuard.ts`):** Local-calendar streak tracking protected by up to **2 Streak Freeze tokens**, validated mission XP claims, canonical XP rank thresholds (`0 / 150 / 400 / 800 / 1400`), and **Minimal Gamification Mode** in Profile.
- **Offline CSV Statement Importer (`src/utils/csvImporter.ts`):** Parses bank & e-wallet `.csv` files (`,`, `;`, `\t`, UTF-8 BOM safe, Indonesian `15.000,00` & US `15,000.00` formatting) with automatic category inference and duplicate flagging purely inside the browser.
- **Optional Zero-PII BYOK AI Coach (`src/services/aiCoachService.ts`):** Opt-in OpenAI-compatible reflection assistant storing keys strictly in ephemeral `sessionStorage` and sharing only anonymized percentages.

---

## 4. Security, Backups, Localization & About

- **AES-256-GCM (`DDENC2`) Vaults & Drive Sync:** Password-protected local JSON backup export/import + private Google Drive `appDataFolder` / `drive.file` 2-way tombstone merge with IndexedDB pre-restore rollback snapshots.
- **Balance Privacy Masking & App Lock:** Instant Eye toggle masks balances across Web & Android screens; Android adds `PinLockEngine` on `ON_STOP`.
- **12 Languages + RTL:** `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi` with strict unit-tested key parity (`src/i18n/i18n.test.ts`).
- **GitHub Releases Update Checker & Developer Profile:** Throttled 12h + manual check against `itsmecuya/DompetDetective` releases, verified `.apk` download metadata/SHA-256 + signing cert check on Android, and custom platform brand logos for Surya Alfarizky.
