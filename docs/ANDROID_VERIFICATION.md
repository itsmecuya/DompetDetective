# Android Native Verification Guide (Local Machine QA & GitHub Actions)

> **Environment Transparency:** The AI Studio Web container does not include JDK 17, Gradle daemon, Android SDK, or an Android emulator/device. Therefore, Android changes and GitHub Actions workflow updates exist cleanly on disk and remain **Pending Verification** until pushed to GitHub (`.github/workflows/android-verify.yml`) or run locally.

---

## 1. GitHub Actions CI Status (`DD-ANDROID-CI-FIX-004`)

- **Run #5 (`48848145178`, commit `3c00fc8e41c425ba79ba2c27c62a3448559443a0`):**
  - `testDebugUnitTest`: **PASS** (all unit tests including `ReceiptParserTest` passed).
  - `lintDebug`: **FAIL** (`2 errors, 247 warnings`) — both `MissingPermission` errors were on `NotificationManagerCompat.from(...).notify(...)` calls where the runtime permission check happened in an external helper function (`UpdateNotificationManager.hasNotificationPermission`) opaque to Android Lint's intraprocedural detector:
    1. `android/app/src/main/java/com/dompetdetective/reminders/DompetReminderWorker.kt` (`postNotification`)
    2. `android/app/src/main/java/com/dompetdetective/update/UpdateNotificationManager.kt` (`maybePostUpdateNotification`)
- **Fixes Applied (`DD-ANDROID-CI-FIX-004`):**
  - Kept runtime `POST_NOTIFICATIONS` (API 33+) and `areNotificationsEnabled()` checks intact, and placed direct inline `ContextCompat.checkSelfPermission(...)` + `areNotificationsEnabled()` + `try/catch(SecurityException)` guards immediately before `NotificationManagerCompat.from(...).notify(...)` in both `DompetReminderWorker.postNotification()` and `UpdateNotificationManager.dispatchUpdateNotification()`.
  - Applied scope-limited `@SuppressLint("MissingPermission")` strictly to those two guarded dispatch functions with technical comments documenting the runtime guards (no global lint suppression, no baseline).
  - Updated `DompetReminderWorker.postNotification()` to return `Boolean` and only mark Cooling Vault, debt, or daily reminders as notified when dispatch succeeds (`shouldRecordReminderDelivered`).
  - Added pure-JVM unit tests in `UpdateCheckerTest.kt` (`notificationPermissionAndEnabledGateRespectApiLevels`) and `ReminderEvaluatorTest.kt` (`reminderDispatchAndDeliveryMarkingRequirePermissionAndSuccessfulPost`).
- **Current CI Status:** **PENDING** — Static Kotlin & Web checks pass (no JDK/Gradle in container); live `testDebugUnitTest` and `lintDebug` verification awaits user Pull Changes + Sync/Push to GitHub `main`.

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
