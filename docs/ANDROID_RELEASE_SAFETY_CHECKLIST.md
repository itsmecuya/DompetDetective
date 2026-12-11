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
- [ ] **[AUTO — GitHub Actions]** Run `./gradlew testDebugUnitTest --no-daemon` (`verify-android-api36` job — **PENDING FIRST GITHUB PUSH**).
- [ ] **[AUTO — GitHub Actions]** Run `./gradlew lintDebug --no-daemon` and confirm `0` errors (`verify-android-api36` job — **PENDING FIRST GITHUB PUSH**).

## 6. Release Signing Certificate Verification
- [ ] **[MANUAL]** Build release locally on trusted machine (never upload keystore/passwords to AI Studio or git).
- [ ] **[MANUAL]** Verify release APK signature and certificate SHA-256 fingerprint using Android Build Tools:
  ```bash
  apksigner verify --verbose --print-certs DompetDetective-vX.Y.Z-release.apk
  ```
- [ ] **[MANUAL]** Confirm signing certificate matches previously installed Dompet Detective release certificate so `AndroidUpdateChecker.verifyApkIntegrityAndSignature()` succeeds cleanly during updates.

## 7. APK Integrity & SHA-256 Verification
- [ ] **[MANUAL]** Compute canonical release APK SHA-256 hash:
  ```bash
  sha256sum DompetDetective-vX.Y.Z-release.apk
  ```
  *(Windows PowerShell: `Get-FileHash .\DompetDetective-vX.Y.Z-release.apk -Algorithm SHA256`)*
- [ ] **[MANUAL]** Include `minSdk: 26` and `SHA-256: <64-hex>` verbatim inside GitHub Release notes when publishing so both Web and Android update checkers verify the exact binary hash.

## 8. Google Play Protect Real-Device Installation Test
- [ ] **[MANUAL]** Install the **signed release APK** onto a physical Google-certified device (e.g., Redmi Note 8 Pro / Android 13–16 device) **via normal APK sideload (not only `adb`)** with Google Play Protect active.
- [ ] **[MANUAL]** Verify Play Protect scan result, launch every screen, verify QRIS `qris_papsky.jpg` displays `PapSky` / `SURYA ALFARIZKY` / `ID1022193763185` accurately, and test the `About -> Check for Updates` flow.

## 9. Android Developer Verification & Distribution Requirements
- [ ] **[MANUAL]** Register developer identity and signing certificate keys in **Android Developer Console** / **Google Play Console** (mandatory enforcement active in **Indonesia, Brazil, Singapore, and Thailand** since **September 30, 2026** for Android 8+ devices installing non-ADB APKs).
- [ ] **[MANUAL]** Confirm GitHub Releases repository (`https://github.com/itsmecuya/DompetDetective/releases`) does not publish draft/unsigned APKs as latest stable release.

## 10. Release Rollback & Backup Safety
- [ ] **[MANUAL]** Verify upgrading an existing v2.0.0 user install retains all Room SQLite data (`dompet_detective_vault.db`, schema `version = 1`), DataStore settings, and App Lock PIN.
- [ ] **[MANUAL]** Export an encrypted `DDENC2` backup before release upgrade QA, restore on a clean test install, verify transaction balances match 100%, and confirm 1-tap `PreRestoreSnapshotStore` rollback works cleanly.
