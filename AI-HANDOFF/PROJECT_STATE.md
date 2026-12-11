# PROJECT_STATE — DOMPET DETECTIVE

Last Updated: 2026-12-11 (`DD-ANDROID-CI-FIX-004` — Resolved both `MissingPermission` Lint errors in `DompetReminderWorker.kt` & `UpdateNotificationManager.kt` after Run #5 `48848145178`; CI `testDebugUnitTest` & `lintDebug` pending push)
Repository: `https://github.com/itsmecuya/DompetDetective` (branch `main`)

---

## 1. Current Project Condition
- **Web Companion & Offline PWA (`/`):** **COMPLETE & RELEASE CANDIDATE READY**
  - Phase 0–6 ledger, Financial Detective A–H, Adaptive Academy, CSV Importer, Optional Zero-PII BYOK AI Coach, Workbox Offline PWA, `91/91` tests passing, and `21/21` responsive screenshots in `README.md`.
- **Android Native Companion (`/android/`):** **RELEASE-SAFETY HARDENED ON DISK; PENDING GRADLE CI / DEVICE QA**
  - **Android 16 Baseline:** Upgraded to AGP `8.9.1`, Gradle `8.11.1` (SHA-256 verified), `compileSdk = 36`, `targetSdk = 36`, while preserving `minSdk = 26`, `applicationId`, `versionCode = 200`, `versionName = "2.0.0"`, Kotlin `2.0.21`, KSP `2.0.21-1.0.26`, Room `2.6.1` (`version = 1`), and Compose BOM `2024.10.01`.
  - **Edge-to-Edge Compatibility:** Added `enableEdgeToEdge()` in `MainActivity.onCreate` and `WindowInsets.safeDrawing` + `imePadding()` to standalone screens outside `Scaffold` (`OnboardingScreen.kt` and the App Lock PIN overlay in `MainActivity.kt`).
  - **Security & Play Protect Readiness:** Added `usesCleartextTraffic="false"`, `res/xml/network_security_config.xml`, `res/xml/data_extraction_rules.xml`, and `res/xml/backup_rules.xml`; hardened `UpdateChecker.kt`, `UpdateBannerComponents.kt`, and `AboutDompetScreen.kt` (post-redirect HTTPS check, non-empty cert enforcement, GitHub `html_url` prefix verification, HTTPS-only external intents); traced `REQUEST_INSTALL_PACKAGES` strictly to GitHub APK self-updates (must be stripped in a Play flavor for Play Store distribution) and documented **Indonesia Android Developer Verification** (Sept 30, 2026).
  - **GitHub Actions CI:** `.github/workflows/android-verify.yml` runs `testDebugUnitTest` + `lintDebug` in `working-directory: android` (API 36, JDK 17) on Android path changes only. Run #5 (`48848145178`) passed `testDebugUnitTest` (`ReceiptParserTest` green) and hit 2 `MissingPermission` Lint errors (`DompetReminderWorker.kt:250` & `UpdateNotificationManager.kt:135`); both call sites now have inline permission/enabled guards, delivery-marking protection, scope-limited `@SuppressLint`, and unit tests (`DD-ANDROID-CI-FIX-004`), pending push to re-verify CI.
- **GitHub Sync Status:** Uncommitted/unpushed intentionally per workspace rules (user pulls changes from AI Studio).

---

## 2. Verification Summary
- `npx tsx --test src/**/*.test.ts`: **91 / 91 PASS**
- `npm run lint` (`tsc --noEmit`) & `lint_applet`: **PASS (0 errors)**
- `npm run build` & `compile_applet`: **PASS** (`dist/manifest.webmanifest`, `dist/sw.js`)
- `npx eslint firestore.rules`: **PASS**
- **Screenshots / Browser QA (Web PWA):** **21 / 21 PASS**
- **Android Static Security, Manifest, Config & CI YAML Audit:** **PASS** (`docs/ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`, `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`)
- **Android Gradle Unit Tests / Lint / Play Protect Device Install:** **BLOCKED IN CONTAINER** (awaiting user pull + push to trigger `.github/workflows/android-verify.yml` and local device QA)
