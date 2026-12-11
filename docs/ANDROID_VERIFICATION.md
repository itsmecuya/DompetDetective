# Android Native Verification Guide (Local Machine QA & GitHub Actions)

> **Environment Transparency:** The AI Studio Web container does not include JDK 17, Gradle daemon, Android SDK, or an Android emulator/device. Therefore, Android changes and GitHub Actions workflow updates exist cleanly on disk and remain **Pending Verification** until pushed to GitHub (`.github/workflows/android-verify.yml`) or run locally.

---

## 1. GitHub Actions CI & Release Status (`DD-ANDROID-CI-FIX-004` -> `DD-OFFICIAL-ANDROID-RELEASE-001`)

- **Android CI API 36 Baseline:** **PASS** (`testDebugUnitTest`: **PASS**, `lintDebug`: **PASS**).
- **Web/PWA Regression Suite:** **PASS** (`91/91` unit tests, `tsc --noEmit`, `vite build`).
- **Official Release Pipeline (`.github/workflows/android-release.yml`):** **READY (NOT TRIGGERED)** — Configured with fail-closed `DD_RELEASE_*` signing in `android/app/build.gradle.kts`, `apksigner` + `aapt2` + `SHA256SUMS.txt` verification, and mandatory two-stage gate (`device_qa_passed` + `publish_github_release` default `false`). Full runbook: [`ANDROID_RELEASE_WORKFLOW.md`](./ANDROID_RELEASE_WORKFLOW.md) · Release notes template: [`RELEASE_NOTES_v2.0.0.md`](./RELEASE_NOTES_v2.0.0.md).
- **Real-Device Manual QA Status:** **PENDING** — Checklist lengkap tersedia di [`ANDROID_DEVICE_TEST_CHECKLIST.md`](./ANDROID_DEVICE_TEST_CHECKLIST.md) (`DEV-01` s.d. `DEV-43` + pemeriksaan `adb logcat` + prosedur bukti kegagalan `DD-FAIL-<ID>`). Belum ada pengujian perangkat fisik atau release build yang dijalankan dari AI Studio.

---

## 2. Local Prerequisites

- **JDK 17** + **Android Studio** (or Android SDK Command-Line Tools with `compileSdk 36`, AGP `8.9.1`, Gradle `8.11.1`)
- Physical Android test device (e.g., Redmi Note 8 Pro) with **USB Debugging** enabled, or Android API 26–37 Emulator
- Full checklists & runbook: [`ANDROID_RELEASE_WORKFLOW.md`](./ANDROID_RELEASE_WORKFLOW.md), [`ANDROID_DEVICE_TEST_CHECKLIST.md`](./ANDROID_DEVICE_TEST_CHECKLIST.md), [`ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`](./ANDROID_PLAY_PROTECT_READINESS_AUDIT.md), and [`ANDROID_RELEASE_SAFETY_CHECKLIST.md`](./ANDROID_RELEASE_SAFETY_CHECKLIST.md)

---

## 3. Unit Tests & Lint Checklist

Run from `/android` inside your local repository checkout:

```bash
cd android
./gradlew testDebugUnitTest
./gradlew lintDebug
```

Confirm specifically that all JVM tests pass, including:
- `LocalizationResourcesTest` (`values/` + `values-id/` parity & `MissingTranslation` guards)
- `FinanceMath` / `MysteryEngine` / `MissionClaimGuard` / `StreakEngine` / `BackupCrypto` tests
- Zero Lint errors (`lintDebug`)

---

## 3. Functional & Update Verification Checklist (No Release APK/AAB Claim Until Verified)

Verify manually on emulator or Redmi Note 8 Pro:

1. **Launcher & Theme Visual Check:**
   - Adaptive launcher icon renders crisp Navy `#0F1E3D` + Gold Shield + Wallet + Cyan Magnifier with zero safe-zone clipping (`circle`, `squircle`, `rounded square`).
2. **About Screen, Founder Portal Coming Soon & Brand Icons:**
   - Open **Profile -> About Dompet Detective**.
   - Verify Surya Alfarizky developer card, custom Canvas icons (`GitHub`, `Instagram`, `TikTok`, `YouTube`, `Website`, `Saweria`, `Trakteer`, `WhatsApp`), and QRIS dialog render cleanly in both **Light** and **Dark** mode + Indonesian/English/Arabic RTL.
   - Verify **Founder Portal** renders cleanly with `Status: Coming Soon` and opening **About Founder Portal** displays only the informational privacy-boundary dialog (zero RBAC claims, zero fake stats, zero admin controls).
3. **Update Checker Flow (`UpdateChecker.kt`):**
   - Tap **Check for Updates**: confirms `itsmecuya/DompetDetective` GitHub Releases endpoint responds (`NO_RELEASES` / `UP_TO_DATE` / `UPDATE_AVAILABLE`).
   - When testing with an actual signed release `.apk`, confirm download progress bar, **Cancel** button, **SHA-256 + signing certificate verification**, and **Install** prompt via `FileProvider` (`updates/`).
4. **Data Integrity & Privacy:**
   - Toggle **Eye Icon** balance masking, lock/unlock via `PIN`, export/restore `DDENC2` backup, and confirm `allowBackup="false"` remains intact.
