# Dompet Detective {{RELEASE_TAG}} — Official Android Release

**Dompet Detective** is a privacy-first, offline-first personal finance & financial-detective Android companion designed to help you track balances across wallets, uncover spending leaks, resist impulse purchases, and keep full local ownership of your data.

---

## Release Integrity & Verification Metadata

```text
applicationId: com.dompetdetective
versionName: 2.0.0
versionCode: 200
minSdk: 26
compileSdk: 36
targetSdk: 36
sha256: {{APK_SHA256}}
```

- **Release Tag:** `{{RELEASE_TAG}}`
- **APK File:** `{{APK_NAME}}` (`{{APK_SIZE_BYTES}}` bytes)
- **APK SHA-256:** `{{APK_SHA256}}`
- **Signing Certificate SHA-256:** `{{CERT_SHA256_COLON}}`
- **Source Commit:** `{{COMMIT_SHA}}`
- **Database Schema:** Room `2.6.1`, `version = 1` (non-destructive local vault)

---

## Highlights & Features (Android Native)

- **Offline-First Local Vault (`Room` + `DataStore`):**
  - All transactions, wallets, budgets, detective missions, and preferences stay on-device with `android:allowBackup="false"`, Android 12+ data extraction restrictions, and `android:usesCleartextTraffic="false"`.
- **Multi-Wallet Ledger, Budgets & Recurring Control:**
  - Track **Cash**, **Bank**, **E-Wallet**, and **Savings** wallets, record transfers and debt due dates, monitor category/monthly budgets, and toggle instant **Eye-Icon Balance Masking**.
- **On-Device Receipt Scanner (ML Kit OCR — 100% Offline):**
  - Scan receipts from Camera (`TakePicture`, no `CAMERA` manifest permission required) or Photo Picker (`PickVisualMedia`) to prefill merchant, Rupiah total, date, and category without uploading receipt images.
- **Financial Detective & Impulse Protection:**
  - **Cases (`MysteryEngine`)**: Track anomalies, missions, streaks, and detective rank progression.
  - **Impulse Cooling Vault**: Cool down impulsive "Want" purchases (`24h` / `48h` / `72h`), earn XP when skipped, or divert funds toward savings goals.
  - **Time Machine Simulator**: Model how curbing recurring leaks accelerates goals over time.
- **Offline Reminders & Jetpack Glance Home Widget:**
  - Opt-in `WorkManager` local reminders protected by Android 13+ `POST_NOTIFICATIONS` permission checks, plus a Home Screen Widget (`DompetGlanceWidget`) that respects balance masking and provides 1-tap `+ Income` / `- Expense` shortcuts.
- **Security, Encrypted Vault Backup (`DDENC2`) & 1-Tap Rollback:**
  - App Lock PIN (`PBKDF2WithHmacSHA256`, constant-time check) on background lock (`ON_STOP`).
  - Export/restore cross-platform encrypted `DDENC2` backups (`AES-256-GCM`, byte-compatible with the Web/PWA Companion) backed by automatic local `PreRestoreSnapshotStore` rollback.
- **Verified In-App Updater & Support Transparency:**
  - `About -> Check for Updates` validates official GitHub HTTPS release origins, `minSdk`, **APK SHA-256**, and **signing certificate parity** before opening Android's package installer.
  - Includes Developer Info & QRIS (`PapSky` / `SURYA ALFARIZKY` / `ID1022193763185`) plus the informational `Founder Portal (Coming Soon)` notice.

> **Web/PWA Companion Note:** Extended analytics such as **Safe-to-Spend & Emergency Runway**, **Financial Survival Mode**, **Case Report Dossier**, and the **5-Rule Suspicious Detector (MAD)** are available in the **Dompet Detective Web/PWA Companion** and remain compatible via `DDENC2` encrypted backups.

---

## Installation & Upgrade Instructions

1. **Back Up Existing Data First (Upgrading Users):**
   - Before installing an update, open **Profile -> Backup & Restore** and export an encrypted `DDENC2` backup file to safe storage.
2. **Download Only Official Assets:**
   - Download `{{APK_NAME}}` and `SHA256SUMS.txt` directly from this official GitHub Release (`https://github.com/itsmecuya/DompetDetective/releases`).
3. **Verify Integrity Before Sideloading:**
   - **Linux / macOS:** `sha256sum -c SHA256SUMS.txt`
   - **Windows PowerShell:** `Get-FileHash .\{{APK_NAME}} -Algorithm SHA256`
   - **APK Signature Check (Android Build Tools):**
     ```bash
     apksigner verify --verbose --print-certs {{APK_NAME}}
     ```
   - Confirm the output `Signer #1 certificate SHA-256 digest` matches `{{CERT_SHA256_COLON}}` (case-insensitive, without/with colons).
4. **Install on Android 8.0+ (`minSdk 26`..`targetSdk 36`):**
   - Open `{{APK_NAME}}` on your Android device and allow **Install unknown apps** if prompted by Android.
   - *Sideload Notice:* Because this APK is distributed directly via GitHub Releases (not Google Play), **Google Play Protect** or **Android Developer Verification** may ask for confirmation on certified Android devices before installation. Always verify the SHA-256 checksum above before proceeding.

---

## Known Limitations

- **Interface Language (`DEV-39` — English UI in `v2.0.0`):**
  - **English** is the active and accepted interface language for Dompet Detective `v2.0.0`.
  - While the **Bahasa Indonesia** option is visible in Settings/Onboarding, selecting Bahasa Indonesia does not currently switch the user interface away from English in `v2.0.0` (`DEV-39`, accepted non-blocking known limitation).
  - Full Indonesian UI localization improvements are scheduled for a future update after `v2.0.0` (no specific release date is promised).

## Channel Scope

- Distributed exclusively via **GitHub Public Releases** (`REQUEST_INSTALL_PACKAGES` is included solely for verified GitHub APK updates and will be stripped in any future Google Play flavor).
- Google Drive sync (`drive.appdata` / `drive.file`) and full Detective Suite `A–H` modules live in the Web/PWA Companion; Android stays 100% offline except when checking GitHub Releases for app updates.
