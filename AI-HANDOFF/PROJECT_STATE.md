# PROJECT_STATE — DOMPET DETECTIVE

Last Updated: 2026-12-11 (`DD-ANDROID-DEVICE-TEST-PREP-001` — Real-device manual test checklist `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` prepared; Android CI API 36 `testDebugUnitTest` & `lintDebug` PASS; Web/PWA 91/91 PASS; physical device QA pending user execution)
Repository: `https://github.com/itsmecuya/DompetDetective` (branch `main`)

---

## 1. Current Project Condition
- **Web Companion & Offline PWA (`/`):** **COMPLETE & RELEASE CANDIDATE READY**
  - Phase 0–6 ledger, Financial Detective A–H, Safe-to-Spend & Survival Mode, Case Report & Suspicious Detector, Adaptive Academy, CSV Importer, Optional Zero-PII BYOK AI Coach, Workbox Offline PWA, `91/91` tests passing, and `21/21` responsive screenshots in `README.md`.
- **Android Native Companion (`/android/`):** **CI GREEN (`testDebugUnitTest` & `lintDebug` PASS); PENDING REAL-DEVICE MANUAL QA**
  - **Baseline & Invariants Preserved:** Package `com.dompetdetective`, `versionCode = 200`, `versionName = "2.0.0"`, `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36`, AGP `8.9.1`, Gradle `8.11.1` (SHA-256 verified), JDK `17`, Kotlin `2.0.21`, Room `2.6.1` (`version = 1`), and QRIS asset `qris_papsky.jpg` intact.
  - **GitHub Actions CI (`.github/workflows/android-verify.yml`):** API 36 baseline **PASS** (`testDebugUnitTest`: **PASS**, `lintDebug`: **PASS**).
  - **Device Test Preparation:** Created [`docs/ANDROID_DEVICE_TEST_CHECKLIST.md`](../docs/ANDROID_DEVICE_TEST_CHECKLIST.md) (`DEV-01` .. `DEV-43` covering install, onboarding, App Lock, CRUD + offline Receipt OCR, multi-wallet/budgets/categories, Cooling Vault/Time Machine + Web/PWA Safe-to-Spend/Survival Mode, `MysteryEngine` + Web Case Report/Suspicious Detector, encrypted/plain backup & restore/rollback, offline recovery, reminders/notifications, permission denial handling, responsive/RTL/widget/QRIS UI, `adb logcat` crash checks, and failure evidence capture).
- **GitHub Sync Status:** Uncommitted/unpushed intentionally per workspace rules (user pulls changes from AI Studio).

---

## 2. Lifecycle Status (`DONE` / `PENDING` / `BLOCKED` / `NEXT`)

### DONE
- Web/PWA implementation, `npx tsx --test src/**/*.test.ts` (**91/91 PASS**), `tsc --noEmit` (**PASS**), `vite build` (**PASS**), `eslint firestore.rules` (**PASS**), and `21/21` browser screenshots.
- Android Security & Play Protect static audit (`ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`, `ANDROID_RELEASE_SAFETY_CHECKLIST.md`).
- Android CI API 36 pipeline fixes (`DD-ANDROID-CI-FIX-001` .. `004`): `testDebugUnitTest` (**PASS**) and `lintDebug` (**PASS**).
- Manual real-device test preparation (`DD-ANDROID-DEVICE-TEST-PREP-001`): `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` (`43` structured test cases + evidence procedure).

### PENDING
- **Physical Android Device Testing:** Executing `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` (`DEV-01` .. `DEV-43`) on a real Android device with `adb logcat` monitoring.
- **Play Protect Real-Device Sideload & Signing QA:** Completing local release build/signing, `apksigner verify`, SHA-256 verification, and normal APK sideload verification per `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`.
- **Optional Android 17 (API 37) Emulator Check:** Manual `workflow_dispatch` trigger with `run_api37_emulator = true` if API 37 emulator validation is desired.

### BLOCKED
- **Local Android Build, Signing & Device Execution inside AI Studio:** Container has no JDK, Android SDK, Gradle daemon, release keystore, or USB/physical Android device (`assembleDebug`/`assembleRelease`, release signing, and live `adb logcat` testing cannot run inside AI Studio).

### NEXT
1. **User:** Pull Changes from AI Studio and Sync/Push documentation updates to GitHub `main` (no Android source modified, so no unnecessary Android CI re-run needed).
2. **User (Trusted Local Machine + Physical Android Device):** Build debug/signed release APK locally, install onto a physical Android device (e.g., Redmi Note 8 Pro), execute `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` with `adb logcat` attached, and record `PASS`/`FAIL`/`BLOCKED` outcomes.
3. **Follow-up (Only if `FAIL` Found):** Collect `DD-FAIL-<ID>` evidence (`logcat`, screenshot, reproduction steps) per Section 13 of `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` and resolve before release.
