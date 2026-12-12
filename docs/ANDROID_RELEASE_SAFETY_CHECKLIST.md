# Android Release Safety Checklist — Dompet Detective

**Version Target:** `2.0.0` (`versionCode = 200`, `com.dompetdetective`)  
**Scope:** Automated CI (`android-verify.yml`) + Manual Local Signing / Device Release Verification (`DD-ANDROID-RELEASE-SAFETY-AUDIT-001`).

> Legend: **[AUTO]** = Checked automatically in CI / source scripts · **[MANUAL]** = Must be executed & verified manually by the developer before publishing any APK/AAB.

---

## 1. Manifest & Permission Audit
- [x] **[AUTO]** Verify `android:allowBackup="false"`, `android:dataExtractionRules="@xml/data_extraction_rules"`, and `android:fullBackupContent="@xml/backup_rules"`.
- [x] **[AUTO]** Verify `android:usesCleartextTraffic="false"` and `@xml/network_security_config` blocking `http://`.
- [x] **[AUTO]** Confirm zero high-risk permissions (`READ_SMS`, `RECEIVE_SMS`, `SEND_SMS`, Accessibility, Notification Listener, `SYSTEM_ALERT_WINDOW`, `MANAGE_EXTERNAL_STORAGE`, `QUERY_ALL_PACKAGES`).
- [ ] **[MANUAL]** Confirm distribution channel rule before release:
  - **GitHub Releases APK:** Keep `REQUEST_INSTALL_PACKAGES` (`UpdateChecker.kt` self-updater enabled).
  - **Google Play Store:** Remove `REQUEST_INSTALL_PACKAGES` via Play flavor / manifest overlay (`tools:node="remove"`), because Google Play rejects finance apps with self-install permission.

## 2. Dependency Vulnerability Audit
- [x] **[AUTO — Static Version Review]** Verify `gradle-wrapper.properties` enforces `distributionSha256Sum` (`gradle-8.11.1-bin.zip`), `ui-tooling` is `debugImplementation` only, and `org.json:json` is `testImplementation` only (not packaged in APK).
- [ ] **[MANUAL / CI]** Inspect `./gradlew :app:dependencies --configuration releaseRuntimeClasspath` on GitHub Actions or local JDK 17 for transitive vulnerabilities after Gradle sync.

## 3. Android 16 / API 36 Compatibility
- [x] **[AUTO — Config]** Confirm `compileSdk = 36`, `targetSdk = 36`, `minSdk = 26`, AGP `8.9.1`, Gradle `8.11.1`, Java/JVM `17`.
- [x] **[AUTO — Source]** Confirm `enableEdgeToEdge()` + `WindowInsets.safeDrawing` / `imePadding()` across standalone screens (`OnboardingScreen`, App Lock PIN screen) and `Scaffold` insets across tabs.
- [ ] **[MANUAL]** Visually test Onboarding, PIN Lock, Home, Wallet, Investigate, Missions, Profile, About, Support & fullscreen `QrisViewerDialog` on Android 16 (API 36) emulator/device with gesture navigation, Dark Mode, Soft Keyboard open, and Predictive Back gesture.

## 4. Android 17 / API 37 Compatibility
- [x] **[AUTO — Config]** Keep `compileSdk = 36` / `targetSdk = 36` (do not jump to `37` without migrating toolchain to AGP `9.1.1+`, Gradle `9.3.1+`, Kotlin `2.2.10+`).
- [ ] **[MANUAL]** Trigger `.github/workflows/android-verify.yml` via `workflow_dispatch` with `run_api37_emulator: true` (or test locally on Android 17 emulator) and verify zero crashes, responsive resizing (`sw600dp` tablet + portrait phone), and notification/permissions behavior.

## 5. Unit Test & Lint
- [x] **[AUTO — GitHub Actions]** `./gradlew testDebugUnitTest --no-daemon` (`verify-android-api36` in `.github/workflows/android-verify.yml` — **PASS**; also enforced before every release build in `.github/workflows/android-release.yml`).
- [x] **[AUTO — GitHub Actions]** `./gradlew lintDebug --no-daemon` with `0` errors (`verify-android-api36` — **PASS**; also enforced before every release build in `.github/workflows/android-release.yml`).

## 6. Release Signing Certificate Verification
- [x] **[AUTO — Config & CI Pipeline]** Configured fail-closed release signing in `android/app/build.gradle.kts` (env vars `DD_RELEASE_*`, zero debug fallback, `GradleException` guard) and automated `apksigner verify --verbose --print-certs` + keystore certificate parity check in both `.github/workflows/android-release.yml` (staging) and `.github/workflows/android-release-publish.yml` (publication; see [`ANDROID_RELEASE_WORKFLOW.md`](./ANDROID_RELEASE_WORKFLOW.md)).
- [ ] **[MANUAL — Staging Run]** Trigger `.github/workflows/android-release.yml` on GitHub `main` (staging only; never creates tags or releases), download the verified artifact, record `staging_run_id`, `staging_artifact_id`, and `apkSha256`, and confirm locally:
  ```bash
  apksigner verify --verbose --print-certs DompetDetective-v2.0.0-release.apk
  ```
- [ ] **[MANUAL]** Confirm the signing certificate SHA-256 matches any previously installed Dompet Detective release certificate so `AndroidUpdateChecker.verifyApkIntegrityAndSignature()` succeeds cleanly during updates.

## 7. APK Integrity & SHA-256 Verification
- [x] **[AUTO — Pipeline Template]** `.github/workflows/android-release.yml` generates `SHA256SUMS.txt`, `release-metadata.json` (with `runId`, `runAttempt`, `commitSha`, `apkSha256`, `signingCertSha256`), and `RELEASE_NOTES_GENERATED.md` from [`RELEASE_NOTES_v2.0.0.md`](./RELEASE_NOTES_v2.0.0.md) containing `minSdk: 26` and `sha256: <64-hex>` for both Web and Android update checkers.
- [ ] **[MANUAL]** Verify the downloaded release APK against `SHA256SUMS.txt` before physical device QA, and save the exact 64-hex SHA-256 for `qa_tested_apk_sha256`:
  ```bash
  sha256sum -c SHA256SUMS.txt
  ```
  *(Windows PowerShell: `(Get-FileHash .\DompetDetective-v2.0.0-release.apk -Algorithm SHA256).Hash.ToLower()`)*

## 8. Google Play Protect Real-Device Installation Test
- [ ] **[MANUAL]** Install the **signed release APK** from the staging artifact onto a physical Google-certified device (e.g., Redmi Note 8 Pro / Android 13–16 device) **via normal APK sideload (not only `adb`)** with Google Play Protect active.
- [ ] **[MANUAL]** Verify Play Protect scan result, launch every screen, verify QRIS `qris_papsky.jpg` displays `PapSky` / `SURYA ALFARIZKY` / `ID1022193763185` accurately, and test the `About -> Check for Updates` flow.

## 9. Android Developer Verification & Distribution Requirements
- [ ] **[MANUAL]** Register developer identity and signing certificate keys in **Android Developer Console** / **Google Play Console** (mandatory enforcement active in **Indonesia, Brazil, Singapore, and Thailand** since **September 30, 2026** for Android 8+ devices installing non-ADB APKs).
- [ ] **[MANUAL]** Confirm `.github/workflows/android-release-publish.yml` publishes to `https://github.com/itsmecuya/DompetDetective/releases` **only after** physical device QA passes all critical checks and **all** required inputs (`staging_run_id`, `staging_artifact_id`, `qa_tested_apk_sha256`, `qa_evidence_summary`, `device_qa_passed=true`, `accept_dev39_locale_limitation=true`, and `publish_github_release=true`) are supplied for the exact tested staging artifact (downloaded strictly by `artifact-ids` in both jobs; zero rebuild, zero re-signing).

## 10. Release Rollback & Backup Safety
- [ ] **[MANUAL]** Verify upgrading an existing v2.0.0 user install retains all Room SQLite data (`dompet_detective_vault.db`, schema `version = 1`), DataStore settings, and App Lock PIN.
- [ ] **[MANUAL]** Export an encrypted `DDENC2` backup before release upgrade QA, restore on a clean test install, verify transaction balances match 100%, and confirm 1-tap `PreRestoreSnapshotStore` rollback works cleanly.

## 11. Known Limitation & Exception Policy (`v2.0.0` — `DEV-39`)
- [x] **[POLICY — Founder Approved]** Distinct QA outcomes are enforced across release checklists and CI gates: **`PASS`**, **`FAIL`**, **`BLOCKED`**, and **`ACCEPTED NON-BLOCKING LIMITATION`**.
- [x] **[POLICY — Scope Limit]** For `v2.0.0`, **`DEV-39`** (selecting Bahasa Indonesia does not switch UI from English) is the **sole** `ACCEPTED NON-BLOCKING LIMITATION`. English is the accepted UI language for `v2.0.0`, with Indonesian localization scheduled post-release (no promised date). **`DEV-39` MUST NEVER be marked `PASS`.**
- [x] **[AUTO — Publication Gate]** `.github/workflows/android-release-publish.yml` defaults `accept_dev39_locale_limitation` to `false`, rejects publication unless explicitly set to `true`, and validates that `qa_evidence_summary` records the device model, Android OS version, critical QA `PASS` scope, and explicit `DEV-39` known-limitation acknowledgment.
- [ ] **[MANUAL — Zero Relaxation of Critical Gates]** Confirm every non-DEV-39 critical check (`apksigner`, `SHA-256`, Play Protect install, QRIS display, Room `v1` data integrity, `DDENC2` backup/restore/rollback, `UpdateChecker`, and clean `logcat`) actually **`PASS`**es on the target staging APK; any other critical `FAIL` strictly blocks publication.
