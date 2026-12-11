# DOMPET DETECTIVE — Founder Dashboard Architecture Foundation

**Founder & Creator:** SURYA ALFARIZKY (`ITSME.CUYA`)  
**Product:** DOMPET DETECTIVE — *"Misi Kecil, Keuangan Lebih Pintar!"*  
**Status:** Architecture & Contract Foundation Only (Offline-First Build Active; Backend Not Yet Provisioned)

---

## 1. Security Principles (Mandatory)
1. **Server-Side Authentication & Authorization (RBAC):**
   - Access to the separate Founder Dashboard must use signed, server-verified sessions (e.g., OIDC / Firebase Auth / short-lived JWT with `founder_admin` custom claim verified by backend middleware / security rules).
   - **Prohibited:** Client-side username checks (e.g., checking `"ITSME.CUYA"` or `"SURYA ALFARIZKY"`), hardcoded admin passwords, API master tokens, or private keys inside the Android APK or web bundle.
2. **Zero Personal Financial Data Collection:**
   - Wallet balances, transactions, savings goals, debt/receivable records, and transaction notes stay **100% on the user's device**.
   - Opt-in telemetry sanitizers (`sanitizeOptInAggregatePayload` on Web and `FounderAnalyticsSanitizer` on Android) explicitly strip financial fields before any future network transport.
3. **Consent & Transparency:**
   - Aggregate metrics require explicit user opt-in and adhere to child privacy protections (`under_13` accounts never send regional/telemetry events).
4. **Zero Fabricated Metrics:**
   - Until a real backend service is deployed, client contracts expose explicit `not_configured_offline_first` / `null` values rather than mock numbers.

---

## 2. Planned Founder Dashboard Capabilities
- **Total Users & Active Cohorts:** Aggregate anonymous install counts, DAU, MAU, and 30-day growth rate.
- **Language & Region Distribution:** Aggregate counts across the 12 supported locales (`id`, `en`, `ms`, `ar`, `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`) and coarse optional country/province tags (no GPS).
- **Feature Popularity & App Versions:** Aggregate event counters (`money_mystery`, `savings_wishlist`, `time_machine`, `financial_academy`, `debt_ledger`) grouped by `versionName` and `versionCode`.
- **Feedback & Bug Reports:** Structured opt-in user bug reports (`category`, `appVersion`, `language`, `mode`, `message`) queued for authenticated founder review.
- **App Announcements Management:** Server-published read-only announcements fetched optionally by clients when online.
- **Edition Adoption (Free & Pro):** Future aggregate breakdown between Free and Pro editions while keeping all core literacy & tracking tools free.
