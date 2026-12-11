# Security Architecture — Dompet Detective

Dompet Detective is built around a strict **local-first, zero-custody security model**. Even when optional cloud sync or AI reflection features are enabled, developer-operated servers never hold financial PII or decryption keys.

![Privacy & Security Defense Layers](../assets/illustrations/privacy-security-layers.svg)

---

## 1. Encryption & Vault Integrity (`DDENC2`)

- **Cipher:** `AES-256-GCM` with authenticated associated verification and randomized per-export IV/salt.
- **Key Derivation:** `PBKDF2-HMAC-SHA256` deriving 256-bit keys directly inside Web Crypto API (`src/services/backupCrypto.ts`) and Java Cryptography Architecture (`BackupCrypto.kt`) for cross-platform byte compatibility.
- **Checksum Verification:** Canonical key-sorted JSON serialization hashed with `SHA-256` detects truncation, bit flips, or tampering before vault restoration (`src/services/driveBackupValidator.ts` & `BackupSchemaValidator.kt`).
- **Pre-Restore Safety Snapshot:** Before applying any backup restore (JSON or Drive), the existing ledger state is snapshotted locally (`PreRestoreSnapshotStore.kt` / IndexedDB) enabling immediate one-tap rollback.

---

## 2. Authentication, OAuth & Firestore Boundaries

- **Least-Privilege Google Drive Scopes:** Sync uses strictly `drive.appdata` and `drive.file` via progressive consent—never full `drive` root access.
- **Single-Flight Locking:** Concurrent sync invocations serialize cleanly so parallel uploads cannot corrupt remote vault manifests.
- **Firestore Security Rules (`firestore.rules`):** Audited with `@firebase/eslint-plugin-security-rules`. Used solely for non-financial announcements and opt-in bug feedback (`ownerUid`-scoped with strict payload validation). Zero balances, wallets, transactions, or debts touch Firestore.
- **BYOK AI Coach Key Hygiene:** If enabled, third-party API keys remain inside `window.sessionStorage` (cleared automatically when the tab closes) and requests never include transaction descriptions, notes, names, or currency totals.

---

## 3. Android Native Hardening

- **`android:allowBackup="false"`:** Prevents unencrypted ADB or OS auto-backup extraction of Room SQLite data (`AndroidManifest.xml`).
- **PIN Lock Overlay (`PinLockEngine.kt`):** Re-locks the Android vault automatically on lifecycle `ON_STOP`.
- **In-App APK Update Trust (`UpdateChecker.kt`):**
  - Accepts `.apk` release URLs strictly from official `https://github.com/itsmecuya/DompetDetective/releases/...` or GitHub release object hosts.
  - Verifies published **SHA-256 digest** (when provided in release metadata) and enforces **APK signing certificate match** (`GET_SIGNING_CERTIFICATES` / `GET_SIGNATURES`) against the currently installed package before launching the system installer via scoped `FileProvider` (`updates/`).
  - Never attempts silent background installation; respects Android 8+ `canRequestPackageInstalls()`.

---

- **Founder Portal Isolation:** Administrative analytics and moderation belong exclusively to a separate private web service (`Status: Coming Soon`, see [`FOUNDER_DASHBOARD_ARCHITECTURE.md`](../FOUNDER_DASHBOARD_ARCHITECTURE.md)); neither the Android APK nor user PWA embeds admin credentials or RBAC bypass controls.

## 4. Reporting Security Issues

If you discover a security concern, please contact the developer privately via official channels listed in [`README.md`](../README.md#developer-profile) before public disclosure.
