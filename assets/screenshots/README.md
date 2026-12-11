# Dompet Detective — Application Screenshot Gallery & Capture Guide

> **Transparency Status:** No genuine application screenshots are committed in this folder yet because the AI Studio execution environment lacks a headless browser binary (`chromium`, `google-chrome`, `firefox`, `playwright`, `puppeteer`) and lacks an Android Emulator/device (`./gradlew`). No synthetic mockups or fabricated UI screenshots have been added.

Once running locally (`npm run dev` or the Android Studio Emulator / physical Redmi Note 8 Pro QA device), capture real screenshots using the exact filenames below so [`README.md`](../../README.md) automatically displays the visual gallery cleanly.

---

## Required 16 Screenshots

| # | Filename | View / Feature to Capture | Recommended Viewport |
|---|---|---|---|
| 01 | `01-dashboard-overview.png` | Home Dashboard with balances, rank badge & quick actions | `1440×900` / `390×844` |
| 02 | `02-multi-wallet-summary.png` | Multi-Wallet drawer / accounts & wallet transfer modal | `1440×900` / `390×844` |
| 03 | `03-transaction-management.png` | Ledger list + Split Transaction / Refund linking dialog | `1440×900` |
| 04 | `04-budgets-payday-cycle.png` | Payday Cycle selector (`1–28`) + 80%/100% budget bars | `1440×900` |
| 05 | `05-detective-case-report.png` | Detective Intelligence hub + A–D Case Report dossier | `1440×900` |
| 06 | `06-anomaly-radar.png` | 5-Rule Anomaly Radar alerts & clue dismissal | `1440×900` |
| 07 | `07-safe-to-spend-runway.png` | Daily Safe-to-Spend gauge + Emergency Runway months | `1440×900` |
| 08 | `08-survival-mode.png` | Financial Survival Mode low-buffer banner & active state | `1440×900` |
| 09 | `09-money-leak-map.png` | 7-Day × Time Slot Money Leak heatmap + drilldown | `1440×900` |
| 10 | `10-what-if-simulator.png` | Unified What-If Simulator (leak cut + goal/debt split) | `1440×900` |
| 11 | `11-financial-dna-radar.png` | 6-Axis Financial DNA SVG radar & detective archetype | `1440×900` |
| 12 | `12-impulse-cooling-vault.png` | Impulse Cooling Vault 24h/48h/72h timer & goal conversion | `1440×900` |
| 13 | `13-academy-coach.png` | Adaptive Academy Coach lessons, Streak Freeze & Calm Mode | `1440×900` |
| 14 | `14-csv-importer.png` | Offline Bank/E-Wallet CSV Importer mapping preview | `1440×900` |
| 15 | `15-backup-restore-drive.png` | DDENC2 AES-256-GCM Export/Import & Google Drive sync card | `1440×900` |
| 16 | `16-about-developer-updates.png` | About Surya Alfarizky, Platform Logos, QRIS & Update Checker | `1440×900` |

---

## Local Capture Quick Steps

1. Run `npm install && npm run dev` (or open Android app in Android Studio).
2. Capture screenshots cleanly in **English or Indonesian**, ensuring no personal real-world sensitive banking data appears (use the built-in Demo Mode seed).
3. Save PNG files directly under `assets/screenshots/<filename>` matching the table above.
4. Update the Screenshots section in `README.md` to embed the captured PNG paths.
