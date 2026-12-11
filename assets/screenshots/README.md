# Dompet Detective — Responsive Screenshot Gallery & Capture Checklist

> **Capture Status:**
> - **Web Companion & Offline PWA (`21 / 21` Captured):** Real live browser screenshots across **Mobile (`390×844`)**, **Tablet (`768×1024`)**, and **Desktop (`1440×900`)** viewports have been captured against the running Vite application using **built-in non-PII synthetic demo data** (`?autostart=1`).
> - **Android Native Hardware / Emulator:** Still **Pending Local Verification** (JDK 17, Gradle daemon, and Android SDK/`ANDROID_HOME` are not installed in this container).

---

## Directory Structure

- [`mobile/`](./mobile/) — Smartphone portrait captures (`390×844`, `8 / 8` captured)
- [`tablet/`](./tablet/) — Adaptive tablet layout captures (`768×1024`, `5 / 5` captured)
- [`desktop/`](./desktop/) — Desktop Web PWA layout captures (`1440×900`, `8 / 8` captured)

---

## Capture Inventory (Synthetic Demo Data Only — Zero Real Financial PII)

### A. Mobile (`assets/screenshots/mobile/`) — `8 / 8` Captured
| # | Filename | Screen / Feature | Viewport | Status |
|---|---|---|---|---|
| M1 | [`01-mobile-dashboard.png`](./mobile/01-mobile-dashboard.png) | Main Dashboard (mascot, Survival prompt & quick actions) | `390×844` | **Captured (Web PWA)** |
| M2 | [`02-mobile-wallet-transactions.png`](./mobile/02-mobile-wallet-transactions.png) | Multi-Wallet pockets, transfers & period summary | `390×844` | **Captured (Web PWA)** |
| M3 | [`03-mobile-budget-payday.png`](./mobile/03-mobile-budget-payday.png) | Payday Cycle (`1–28`) & category budget limits | `390×844` | **Captured (Web PWA)** |
| M4 | [`04-mobile-case-report.png`](./mobile/04-mobile-case-report.png) | Case Report Dossier (`A–D` verdict & action plan) | `390×844` | **Captured (Web PWA)** |
| M5 | [`05-mobile-detective-intelligence.png`](./mobile/05-mobile-detective-intelligence.png) | 6-Axis Financial DNA radar & Detective Archetype | `390×844` | **Captured (Web PWA)** |
| M6 | [`06-mobile-safe-to-spend.png`](./mobile/06-mobile-safe-to-spend.png) | Daily Safe-to-Spend gauge, Emergency Runway & today totals | `390×844` | **Captured (Web PWA)** |
| M7 | [`07-mobile-academy.png`](./mobile/07-mobile-academy.png) | Adaptive Academy Coach, Rank XP & Streak Freeze | `390×844` | **Captured (Web PWA)** |
| M8 | [`08-mobile-settings-developer.png`](./mobile/08-mobile-settings-developer.png) | Surya Alfarizky Developer Identity & Official Channels | `390×844` | **Captured (Web PWA)** |

### B. Tablet (`assets/screenshots/tablet/`) — `5 / 5` Captured
| # | Filename | Adaptive Layout | Viewport | Status |
|---|---|---|---|---|
| T1 | [`01-tablet-dashboard.png`](./tablet/01-tablet-dashboard.png) | Adaptive Tablet Dashboard cards & Safe-to-Spend | `768×1024` | **Captured (Web PWA)** |
| T2 | [`02-tablet-wallet-transactions.png`](./tablet/02-tablet-wallet-transactions.png) | Multi-column Wallet pockets & Transaction ledger | `768×1024` | **Captured (Web PWA)** |
| T3 | [`03-tablet-detective-analytics.png`](./tablet/03-tablet-detective-analytics.png) | Money Leak Heatmap (`12x` annualized projection) | `768×1024` | **Captured (Web PWA)** |
| T4 | [`04-tablet-what-if-simulator.png`](./tablet/04-tablet-what-if-simulator.png) | Money Time Machine & Unified What-If Simulator | `768×1024` | **Captured (Web PWA)** |
| T5 | [`05-tablet-academy-settings.png`](./tablet/05-tablet-academy-settings.png) | Profile Preferences, Language & Region settings | `768×1024` | **Captured (Web PWA)** |

### C. Desktop / Web PWA (`assets/screenshots/desktop/`) — `8 / 8` Captured
| # | Filename | Screen / Feature | Viewport | Status |
|---|---|---|---|---|
| D1 | [`01-desktop-dashboard.png`](./desktop/01-desktop-dashboard.png) | Wide Desktop Dashboard & top navigation bar | `1440×900` | **Captured (Web PWA)** |
| D2 | [`02-desktop-analytics.png`](./desktop/02-desktop-analytics.png) | Payday Category Budgets & Recurring Rules | `1440×900` | **Captured (Web PWA)** |
| D3 | [`03-desktop-detective-a-h.png`](./desktop/03-desktop-detective-a-h.png) | Money Mystery Investigations & 5-Rule Anomaly Radar | `1440×900` | **Captured (Web PWA)** |
| D4 | [`04-desktop-what-if.png`](./desktop/04-desktop-what-if.png) | Unified Goal + Snowball/Avalanche What-If Simulator | `1440×900` | **Captured (Web PWA)** |
| D5 | [`05-desktop-csv-importer.png`](./desktop/05-desktop-csv-importer.png) | Offline Bank & E-Wallet CSV Importer modal | `1440×900` | **Captured (Web PWA)** |
| D6 | [`06-desktop-academy.png`](./desktop/06-desktop-academy.png) | Adaptive Academy Coach, Rank & Daily Missions | `1440×900` | **Captured (Web PWA)** |
| D7 | [`07-desktop-settings-backup.png`](./desktop/07-desktop-settings-backup.png) | Encrypted `DDENC2` Vault, Google Drive & Support cards | `1440×900` | **Captured (Web PWA)** |
| D8 | [`08-desktop-developer-updates.png`](./desktop/08-desktop-developer-updates.png) | Developer Profile, Custom Platform Logos & Update Checker | `1440×900` | **Captured (Web PWA)** |

---

## Local Android & Re-Capture Instructions

1. Start the app locally (`npm install && npm run dev` on `http://localhost:3000`, or run the Android build on emulator/Redmi Note 8 Pro).
2. Keep the built-in **Demo Seed** enabled (never photograph private bank balances or API credentials).
3. Capture additional Android native screenshots via Android Studio / `adb exec-out screencap -p` into `assets/screenshots/mobile/` when verifying locally.
