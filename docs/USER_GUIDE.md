# Dompet Detective — User Guide

Welcome to **Dompet Detective**, your offline-first personal finance tracker, behavioral leak detector, and financial literacy companion.

---

## 1. Quick Start & Modes
During onboarding (or anytime in **Profile**), pick your experience level:
- **Junior (`7–12`):** Pocket money & savings basics with friendly explanations.
- **Teen (`13–17`):** Balance allowances, hangouts, and short-term goals.
- **Pro (`18+`):** Multi-wallet cashflow, Payday Cycle budgeting, Debt Snowball/Avalanche, Safe-to-Spend, and optional Minimal Gamification Mode.

Toggle the **Eye Icon** in the header anytime to mask all balances privately when opening the app in public.

---

## 2. Managing Wallets, Transactions & Budgets (`Wallet` Tab)
1. **Multi-Wallet Pockets:** Add `Cash`, `Bank`, `E-Wallet`, or `Savings` wallets. Set a default wallet for quick logging.
2. **Inter-Wallet Transfers:** Tap **Transfer** to move funds between wallets (with optional admin fee) without inflating expenses or income.
3. **Recording Transactions (`+` Button):**
   - Choose Income or Expense and select the target Wallet.
   - **Split Transaction:** Toggle *Split across multiple categories* to divide one receipt (e.g., grocery + household supplies) cleanly; the modal verifies split rows match the total amount.
   - **Refund / Cashback Link:** When logging an income refund, optionally link the original expense so reports show true net spending.
4. **Importing Bank / E-Wallet CSVs:** Open **Import CSV** in Wallet, upload or paste `.csv` rows, review auto-detected categories and duplicate highlights, choose your target wallet, and import locally with zero cloud upload.
5. **Payday Cycle Budgets & Recurring Rules:**
   - Set your **Payday Cycle Start Day (`1–28`)** in **Profile** or **Wallet** so monthly budgets align with your actual payday.
   - Watch **80%+ Alert** and **Over Budget** badges automatically.
   - Add **Recurring Rules** (`weekly` / `monthly`) and tap **Post Due Now** whenever a scheduled bill arrives—nothing posts silently without your confirmation.

---

## 3. Detective Intelligence Suite (`Investigate` Tab)
Switch seamlessly across 6 detective workspaces:
- **Mysteries & Anomalies:** Reviews Money Mysteries alongside the **5-Rule Anomaly Radar** (duplicate timing, statistical MAD spikes, late-night Wants, micro-bursts, price hikes). Dismiss false positives permanently with one tap.
- **Leak Map:** Visualizes day-of-week & time-of-day (`Morning / Afternoon / Evening / Night`) leaks, annualizes spending (`12x`), and lets you click any category/time cell to inspect exact receipts.
- **Case Dossier:** Generates a Weekly, Monthly, or Payday-Cycle audit dossier (`A–D` grade). Toggle *Hide private notes* before copying Markdown, downloading `.md`, or opening Printable PDF view.
- **Dream Goals & Cooling Vault:**
  - Create or edit Dream Goals and optionally deduct deposits straight from a wallet balance.
  - Freeze tempting purchases in the **Impulse Cooling Vault** (`24h / 48h / 72h`). Resisting a purchase after cooling transfers its price directly toward a Dream Goal + rewards **+40 XP**!
- **Unified What-If Time Machine:** Combine monthly leak cuts + extra income and choose how much goes to Debt vs. Dream Goals to forecast payoff dates and interest saved under Snowball or Avalanche.
- **Financial DNA:** Inspect your 6-axis behavioral radar (`Discipline`, `Resilience`, `Leak Defense`, `Goal Velocity`, `Debt Health`, `Consistency`) and Detective Archetype. *(Requires 5+ real transactions to stabilize.)*

---

## 4. Home Safe-to-Spend, Survival Mode & Academy
- **Safe-to-Spend Today:** Calculates how much liquid cash remains per day after subtracting committed budgets and goal reserves through your current payday cycle.
- **Emergency Runway & Survival Mode:** Estimates months of essential expenses covered by liquid cash. If your buffer gets tight, enable **Survival Mode** to surface gentle cooling prompts before impulse spending.
- **Academy & Streak Freeze:** Earn up to **2 Streak Freeze tokens** via consistent logging to protect streaks across 1–2 missed days, follow Adaptive Coach recommendations tailored to your ledger, or enable **Minimal Gamification Mode** in Profile for a calm interface.

---

## 5. Backups, Privacy & Installing Offline (PWA)
- **Local Encrypted Vault (`.json`):** Export and import AES-256-GCM passphrase-encrypted backups anytime from **Profile**. Pre-restore rollback snapshots protect against accidental overwrites.
- **Optional Google Drive Sync:** Connects strictly to your personal Google Drive (`appDataFolder` / `drive.file`) using single-flight locking and tombstone merge so deleted items never reappear.
- **Install as Offline App:** Click **Install App (Offline PWA)** in the header or Profile (on iOS Safari, tap **Share -> Add to Home Screen**) to launch and log transactions completely offline.
