# Privacy Policy & Data Handling — Dompet Detective

**TL;DR:** *Your money data belongs exclusively on your device. Developer servers collect Rp0 worth of user financial records—zero transactions, zero balances, zero bank credentials.*

---

## 1. What Data Stays Strictly On-Device

The following records are stored solely in your device's **IndexedDB** (Web PWA) or **Room SQLite + Preferences DataStore** (Android Native):
- Wallets, account names, starting balances, and inter-wallet transfers
- Income, expenses, split items, refund links, categories, and notes
- Payday cycles, budgets, and recurring rule templates
- Dream Goals, Debt Payoff terms, and Impulse Cooling Vault entries
- XP, mission progress, streak calendar, Streak Freeze tokens, and app lock PIN hash

No automatic background telemetry uploads any of these items anywhere.

---

## 2. Optional Network Features (Explicit User Opt-In Only)

Internet permissions (`android.permission.INTERNET` / browser `fetch`) are used solely when you trigger or enable:

| Feature | Trigger | Data Sent Externally | Destination |
|---|---|---|---|
| **Google Drive Sync** | Explicit Google Sign-In + Sync toggle | AES-256-GCM encrypted backup blob (`DDENC2`) or schema JSON | Your own private Google Drive (`appDataFolder` / `drive.file`) |
| **Update Checker** | Throttled check on About screen / manual tap | Public HTTP `GET` request (no user identifiers) | `api.github.com/repos/itsmecuya/DompetDetective/releases/latest` |
| **Zero-PII AI Coach** | Explicit opt-in with user's own API key (`BYOK`) | Anonymized percentage ratios & savings score only (zero Rupiah figures, names, or notes) | User-configured OpenAI-compatible endpoint |
| **App Feedback / Notices** | Signed-in bug report or public announcement fetch | Feedback category + message you write | Firebase Firestore (`firestore.rules` enforced) |

---

## 3. Case Report Redaction & Balance Masking

- **Eye Toggle:** Immediately masks monetary figures across every dashboard card and list view to guard against shoulder surfing.
- **Case Report Note Redaction:** Toggle *Hide private notes* inside Investigate -> Case Dossier before exporting Markdown or Printable PDF reports so personal descriptions never leak when sharing financial health audits.
