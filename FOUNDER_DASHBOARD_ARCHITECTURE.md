# DOMPET DETECTIVE — Separate Private Founder Portal Architecture

**Founder & Creator:** SURYA ALFARIZKY (`ITSME.CUYA`)  
**Product:** DOMPET DETECTIVE — *"Misi Kecil, Keuangan Lebih Pintar!"*  
**Status:** `Coming Soon` — Planned Separate Private Web Application *(Excluded from End-User Android APK & Public PWA UI)*

---

## 1. Architectural Separation Principle

The **Founder Portal** is strictly a **separate private administrative web service** (hosted independently from the user-facing Dompet Detective PWA and Android APK):

- **Excluded from End-User Clients:** Neither the Android APK nor the user-facing Web PWA embeds founder authentication screens, administrative routes in production navigation, RBAC secret flags, or fake `--` telemetry cards. End-user **About / Profile** screens display only an informational **`Status: Coming Soon`** overview explaining our zero-financial-PII boundary.
- **Zero Financial PII Boundary:** Personal wallet balances, transactions, categories, goals, debts, and transaction notes stay **100% on the user's device** (`IndexedDB` / `Room`) and are never transmitted to or stored by the Founder Portal.

---

## 2. Security & Access Control Requirements (Separate Web Service)

1. **Dedicated Authentication + MFA + Server RBAC (`founder_admin`):**
   - Access to the future separate Founder Portal requires authenticated OIDC/Firebase sessions with **multi-factor authentication (MFA)** and server-enforced `founder_admin` RBAC authorization + audit trail logging.
   - **Prohibited:** Client-side username checks, hardcoded admin passwords, API master tokens, or private keys inside any client bundle or Android APK.
2. **Opt-In Aggregate Telemetry Only:**
   - Optional aggregate counters (`sanitizeOptInAggregatePayload` / `FounderAnalyticsSanitizer`) strip all financial fields and honor child safety rules (`under_13` accounts never send regional/telemetry events).
3. **Zero Fabricated Metrics:**
   - Client informational contracts remain strictly `Status: Coming Soon` with zero simulated DAU/MAU numbers until an authenticated backend service is launched.

---

## 3. Planned Founder Portal Capabilities (Separate Service)

- **Aggregate User & Cohort Health:** Anonymous opt-in install totals, DAU, MAU, and 30-day cohort retention.
- **Language & Coarse Region Distribution:** Aggregate breakdown across the 12 supported locales (`id`, `en`, `ms`, `ar`, `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`) without GPS or device PII.
- **Feature & App Version Adoption:** Aggregate event counts (`money_mystery`, `savings_wishlist`, `time_machine`, `financial_academy`, `debt_ledger`) by `versionName` and `versionCode`.
- **Feedback, Bug Triage & Announcements:** Management console for signed-in non-financial bug reports (`firestore.rules` validated) and read-only public release announcements.
- **Free vs. Pro Edition Breakdown:** Future aggregate edition metrics while keeping core personal finance & literacy tools **100% free**.
