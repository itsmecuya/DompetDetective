# Android Native Verification Guide (Local Machine QA & GitHub Actions)

> **Environment Transparency:** The AI Studio Web container does not include JDK 17, Gradle daemon, Android SDK, or an Android emulator/device. Therefore, Android changes and GitHub Actions workflow updates exist cleanly on disk and remain **Pending Verification** until pushed to GitHub (`.github/workflows/android-verify.yml`) or run locally.

---

## 1. GitHub Actions CI Status (`DD-ANDROID-CI-FIX-003`)

- **Run #2 (`48845641944`) & Run #3 (`c62372ee`) — Fixed:** SDK initialization, JDK 17 + Gradle setup, manifest/security/static checks, Gradle wrapper execution, and Kotlin test compilation all **PASSED** in Run #4 (`48847187561`, commit `8de0880ef23ad0db080fdf60f7ddf7468b5089a3`).
- **Run #4 (`48847187561`) Failure:** `86 tests completed, 1 failed` — `ReceiptParserTest > parsesIndomaretReceiptTotalDateMerchantAndCategory` (`ReceiptParserTest.kt:31`) failed because `ReceiptParser.inferCategoryAndNeed()` matched food/snack item keyword `roti` (`Snacks & Drinks`) before retail merchant keyword `indomaret` (`Shopping`).
- **Fix Applied (`DD-ANDROID-CI-FIX-003`):**
  - Updated `ReceiptParser.inferCategoryAndNeed()` in `android/app/src/main/java/com/dompetdetective/domain/ReceiptParser.kt` so extracted merchant identity (`merchant`) and retail store keywords (`alfamart`, `alfamidi`, `indomaret`, `indomarco`, `superindo`, `hypermart`, `transmart`, `minimarket`, `familymart`, `lawson`, `circle k`, `apotek`, `kimia farma`, `guardian`, `watsons`, `uniqlo`) take priority over item keywords (`roti`, `kopi`, `snack`, `nasi`, etc.), while preserving all existing keywords, offline deterministic behavior, and manual review flow before saving.
  - Added regression tests in `ReceiptParserTest.kt` for Indomaret with bread & coffee (`Shopping`), Alfamart/Superindo with food items (`Shopping`), Coffee shop/Bakery (`Snacks & Drinks`), and Warteg with drink item (`Food & Meals`).
- **Current CI Status:** **PENDING** — Static Kotlin/workflow/Web checks pass (no JDK/Gradle in container); live `testDebugUnitTest` and `lintDebug` execution awaits user Pull Changes + Sync/Push to GitHub `main`.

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
