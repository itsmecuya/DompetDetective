# Android Native Verification Guide (Local Machine QA & GitHub Actions)

> **Environment Transparency:** The AI Studio Web container does not include JDK 17, Gradle daemon, Android SDK, or an Android emulator/device. Therefore, Android changes and GitHub Actions workflow updates exist cleanly on disk and remain **Pending Verification** until pushed to GitHub (`.github/workflows/android-verify.yml`) or run locally.

---

## 1. GitHub Actions CI Status (`DD-ANDROID-CI-FIX-002`)

- **Run #2 (`48845641944`) — Fixed:** Explicit `packages: platform-tools` on `android-actions/setup-android@v3` resolved missing legacy `tools` package. In Run #3, SDK initialization, manifest/security checks, and API 36 installation all **PASSED**.
- **Run #3 (`c62372ee283e26b80deeb18605d348f0aeddb510`) Failure:**
  - `testDebugUnitTest` failed compilation with 3 `Unresolved reference 'Locale'` errors in `android/app/src/test/java/com/dompetdetective/domain/FinanceMathTest.kt` (lines 155–157); `lintDebug` was skipped due to upstream failure.
  - Workflow audit also identified unsupported `gradle-root-directory` input on `gradle/actions/setup-gradle@v4` in `.github/workflows/android-verify.yml`.
- **Fixes Applied (`DD-ANDROID-CI-FIX-002`):**
  - Added `import java.util.Locale` to `FinanceMathTest.kt` without altering any test logic or assertions.
  - Removed unsupported `gradle-root-directory: android` input from both `gradle/actions/setup-gradle@v4` steps in `.github/workflows/android-verify.yml`, keeping `working-directory: android` on Gradle steps (`chmod +x gradlew`, `testDebugUnitTest`, `lintDebug`, and optional `workflow_dispatch` API 37 script) plus API 36 SDK, JDK 17, Gradle Wrapper `8.11.1` checksum, cache, concurrency, and no-APK/AAB/release policy intact.
- **Current CI Status:** **PENDING** — Static YAML & Kotlin import checks pass (no JDK/Gradle in container); live `testDebugUnitTest` and `lintDebug` execution awaits user Pull Changes + Sync/Push to GitHub `main`.

---

## 2. Local Prerequisites

- **JDK 17** + **Android Studio** (or Android SDK Command-Line Tools with `compileSdk 36`, AGP `8.9.1`, Gradle `8.11.1`)
- Physical Android test device (e.g., Redmi Note 8 Pro) with **USB Debugging** enabled, or Android API 26–37 Emulator
- Full security & release checklists: [`ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`](./ANDROID_PLAY_PROTECT_READINESS_AUDIT.md) and [`ANDROID_RELEASE_SAFETY_CHECKLIST.md`](./ANDROID_RELEASE_SAFETY_CHECKLIST.md)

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
