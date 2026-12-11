# Dompet Detective — Responsive Screenshot Gallery & Capture Checklist

> **Honest Blocker Status (`BLOCKED IN CONTAINER`):** Genuine live screenshots across Mobile, Tablet, and Desktop viewports have **not** been captured yet inside this container because:
> 1. No headless browser binary (`chromium`, `google-chrome`, `firefox`, `playwright`, `puppeteer`) is installed in the AI Studio container.
> 2. No JDK 17, Gradle daemon, or Android Emulator/device (`ANDROID_HOME`) is installed in this Web container.
>
> Per screenshot integrity rules, **zero synthetic mockups, illustrative placeholders, or fabricated screenshots have been committed** into `mobile/`, `tablet/`, or `desktop/`.

---

## Directory Structure

- [`mobile/`](./mobile/) — Smartphone portrait captures (`390×844` / Redmi Note 8 Pro)
- [`tablet/`](./tablet/) — Adaptive tablet layout captures (`768×1024` / `1024×768`)
- [`desktop/`](./desktop/) — Desktop Web PWA layout captures (`1440×900`)

---

## Mandatory Capture Checklist (Synthetic Demo Data Only — Zero Real Financial PII)

### A. Mobile (`assets/screenshots/mobile/`)
| # | Filename | Screen / Feature to Capture | Viewport |
|---|---|---|---|
| M1 | `01-mobile-dashboard.png` | Main Dashboard (balances, Safe-to-Spend & quick actions) | `390×844` |
| M2 | `02-mobile-wallet-transactions.png` | Multi-Wallet pockets, transfers & transaction list | `390×844` |
| M3 | `03-mobile-budget-payday.png` | Payday Cycle (`1–28`) & 80%/100% budget bars | `390×844` |
| M4 | `04-mobile-case-report.png` | Case Report Dossier (`A–D` verdict & printable summary) | `390×844` |
| M5 | `05-mobile-detective-intelligence.png` | Anomaly Radar + Money Leak Map + Financial DNA | `390×844` |
| M6 | `06-mobile-safe-to-spend.png` | Daily Safe-to-Spend gauge, Runway & Survival Mode | `390×844` |
| M7 | `07-mobile-academy.png` | Adaptive Academy Coach, Missions & Streak Freeze | `390×844` |
| M8 | `08-mobile-settings-developer.png` | Profile Settings + Surya Alfarizky Developer & Updates | `390×844` |

### B. Tablet (`assets/screenshots/tablet/`)
| # | Filename | Adaptive Layout to Capture | Viewport |
|---|---|---|---|
| T1 | `01-tablet-dashboard.png` | Adaptive split Dashboard cards | `768×1024` |
| T2 | `02-tablet-wallet-transactions.png` | Multi-column Wallet, Budget & Debt layout | `768×1024` |
| T3 | `03-tablet-detective-analytics.png` | Detective Leak Map & Financial DNA radar grid | `768×1024` |
| T4 | `04-tablet-what-if-simulator.png` | Unified What-If Goal & Debt payoff simulator | `768×1024` |
| T5 | `05-tablet-academy-settings.png` | Adaptive Academy Coach or Profile & Backup settings | `768×1024` |

### C. Desktop / Web PWA (`assets/screenshots/desktop/`)
| # | Filename | Screen / Feature to Capture | Viewport |
|---|---|---|---|
| D1 | `01-desktop-dashboard.png` | Wide Desktop Dashboard & top navigation bar | `1440×900` |
| D2 | `02-desktop-analytics.png` | Wallet analytics, Payday budgets & Cashflow breakdown | `1440×900` |
| D3 | `03-desktop-detective-a-h.png` | Detective Intelligence A–H workspace tabs | `1440×900` |
| D4 | `04-desktop-what-if.png` | Unified What-If Time Machine simulator | `1440×900` |
| D5 | `05-desktop-csv-importer.png` | Offline Bank & E-Wallet CSV Importer preview modal | `1440×900` |
| D6 | `06-desktop-academy.png` | Adaptive Academy, Quiz Packs & Streak Freeze | `1440×900` |
| D7 | `07-desktop-settings-backup.png` | Encrypted `DDENC2` Backup, Google Drive & PIN settings | `1440×900` |
| D8 | `08-desktop-developer-updates.png` | Developer Profile, Custom Platform Logos & Update Checker | `1440×900` |

---

## Local Capture Instructions

1. Start the app locally (`npm install && npm run dev` on `http://localhost:3000`, or run the Android build on emulator/Redmi Note 8 Pro).
2. Keep the built-in **Demo Seed** enabled (never photograph private bank balances or API credentials).
3. Capture PNG screenshots in Chrome DevTools Device Mode (`390×844`, `768×1024`, `1440×900`) and Android ADB/Studio.
4. Save screenshots inside `assets/screenshots/{mobile,tablet,desktop}/` matching the filenames above, then embed them in `README.md`.
