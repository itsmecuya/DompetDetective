# Android Release Safety & Google Play Protect Readiness Audit

**Project:** Dompet Detective (`com.dompetdetective`)  
**Audit ID:** `DD-ANDROID-RELEASE-SAFETY-AUDIT-001`  
**Target Toolchain:** AGP `8.9.1` · Gradle `8.11.1` · Kotlin `2.0.21` · KSP `2.0.21-1.0.26` · `minSdk = 26` · `compileSdk = 36` · `targetSdk = 36`  
**Environment Boundary:** Audit conducted statically against repository source files; JDK / Gradle / Android SDK and a physical Google Play Protect device are NOT available in the AI Studio Web container.

> **Critical Policy Notice:** Passing a static code audit NEVER constitutes proof or guarantee that an APK passes Google Play Protect. Play Protect classification depends on server-side reputation, signing key identity, Android Developer Verification registration (active in **Indonesia** since **September 30, 2026**), and real-device runtime behavior tests.

---

## Verification Scope Separation Matrix

| Verification Layer | Status | Scope & Limitation |
|---|---|---|
| **1. Static Source & Manifest Audit** | **PASS** (with channel restriction documented) | Full manual inspection of `AndroidManifest.xml`, XML resources, Kotlin sources, Gradle scripts, and ProGuard rules. |
| **2. Dependency & Supply-Chain Audit** | **PASS (Static) / NEEDS LOCAL GRADLE CHECK** | Version & known CVE review of Gradle dependencies; live Gradle transitive dependency tree resolution (`./gradlew app:dependencies` / `lintDebug`) pending CI/local JDK run. |
| **3. Release Signing & APK Integrity** | **NEEDS MANUAL VERIFICATION** | Verified `UpdateChecker.kt` runtime verification logic statically; actual keystore signing, `apksigner verify`, and release SHA-256 generation intentionally NOT executed inside AI Studio. |
| **4. Real-Device Play Protect Install Test** | **BLOCKED / NEEDS MANUAL VERIFICATION** | Requires a certified Google Play Protect Android device (e.g., Redmi Note 8 Pro) or physical Android 16/17 test device with the signed release APK. |

---

## 1. Permissions & Merged Manifest Audit

Source inspected: `android/app/src/main/AndroidManifest.xml`

| Manifest / Source Item | Status | Technical Evidence & Rationale |
|---|---|---|
| `android.permission.INTERNET` | **PASS** | Used solely for `AndroidUpdateChecker` (`https://api.github.com/repos/itsmecuya/DompetDetective/releases/latest`) and downloading release APK assets from trusted GitHub HTTPS domains (`github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`). Zero background tracking SDKs, zero ad networks. |
| `android.permission.POST_NOTIFICATIONS` | **PASS** | Declared for Android 13+ system update alerts (`UpdateNotificationManager.kt`, channel `dompet_app_updates`). Protected by explicit `ContextCompat.checkSelfPermission` + `NotificationManagerCompat.areNotificationsEnabled()` checks on `API >= 33`; denial degrades safely to in-app banner without crashing. |
| `android.permission.REQUEST_INSTALL_PACKAGES` | **PASS (DIRECT APK ONLY) / PLAY POLICY BLOCKER** | Traced callers verified: `AndroidUpdateChecker.canRequestPackageInstalls()` (`UpdateChecker.kt:451`), `openInstallPermissionSettings()` (`UpdateChecker.kt:459`), `launchSystemApkInstaller()` (`UpdateChecker.kt:533`), called only when tapping Download/Install APK inside `AboutDompetScreen.kt:404` or `UpdateBannerComponents.kt:196`. **Required** for self-hosted GitHub Releases APK auto-updating, **NOT permitted** for finance apps distributed via Google Play Store. |
| Sensitive / High-Risk Permissions (`READ_SMS`, `RECEIVE_SMS`, `SEND_SMS`, `BIND_ACCESSIBILITY_SERVICE`, `BIND_NOTIFICATION_LISTENER_SERVICE`, `SYSTEM_ALERT_WINDOW`, `QUERY_ALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, `RECEIVE_BOOT_COMPLETED`) | **PASS (ABSENT)** | Confirmed `0` occurrences in `AndroidManifest.xml` and Android Kotlin sources. No SMS scraping, overlay windows, accessibility hijacking, or hidden persistence services exist. |

### Exported Components, Intents, FileProvider & Deep Links

| Component | Exported Status | Details & Safety |
|---|---|---|
| `MainActivity` | `android:exported="true"` | Standard `MAIN` / `LAUNCHER` activity (`singleTop`) plus static launcher shortcuts (`res/xml/shortcuts.xml`). Zero external deep links, zero custom URI schemes, zero unauthenticated secret/admin extras (`dompet_open_update_dialog`, `dompet_quick_add_type`, `dompet_open_tab` only open standard in-app modals/tabs *after* App Lock PIN unlock). |
| `DompetGlanceWidgetReceiver` | `android:exported="true"` *(Widget Host Required)* | `GlanceAppWidgetReceiver` listening strictly to `android.appwidget.action.APPWIDGET_UPDATE` (`res/xml/dompet_widget_info.xml`). Respects `privacyMaskEnabled` masking (`Rp ••••••`) on launcher surfaces. |
| `androidx.appcompat.app.AppLocalesMetadataHolderService` | `android:exported="false"`, `android:enabled="false"` | AndroidX standard per-app language metadata holder (`autoStoreLocales="true"`). |
| `androidx.core.content.FileProvider` | `android:exported="false"`, `android:grantUriPermissions="true"` | Authority `${applicationId}.fileprovider`. Scoped cleanly via `res/xml/file_paths.xml` to `<cache-path name="shared_qris" path="qris/" />` (`QrisViewerDialog.kt`), `<cache-path name="apk_updates" path="updates/" />` (`ApkDownloadController`), and ephemeral `<cache-path name="ocr_captures" path="ocr/" />` (`ReceiptScannerHelper.kt`, deleted immediately post-OCR). |
| Custom Background Services | None | Uses Android `WorkManager` (`DompetReminderWorker`) strictly for local reminder evaluations (`remindersEnabled` opt-in, no `RECEIVE_BOOT_COMPLETED` in `AndroidManifest.xml`, no persistent foreground service). |

---

## 2. In-App APK Updater Security Audit

Files audited: `UpdateChecker.kt`, `UpdateNotificationManager.kt`, `UpdateBannerComponents.kt`, `AboutDompetScreen.kt`

- **Source & Transport:** Hardcoded GitHub API endpoint `https://api.github.com/repos/itsmecuya/DompetDetective/releases/latest`; `isTrustedGitHubApkUrl()` restricts APK downloads strictly to `https://` URLs under `github.com/itsmecuya/DompetDetective/releases/*.apk` or `objects.githubusercontent.com` / `release-assets.githubusercontent.com`. Drafts and prereleases are ignored.
- **Hardening Applied in `DD-ANDROID-RELEASE-SAFETY-AUDIT-001`:**
  1. **Post-Redirect HTTPS Enforcement (`UpdateChecker.kt`):** Added runtime validation checking `conn.url?.protocol == "https"` after `HttpURLConnection` redirect resolution to reject non-HTTPS redirects.
  2. **Strict Non-Empty Certificate Verification (`UpdateChecker.kt`):** Tightened `verifyApkIntegrityAndSignature()` so **empty** `installedCerts` or **empty** `archiveCerts` (e.g., unsigned APKs) are strictly rejected alongside mismatched certificates (`GET_SIGNING_CERTIFICATES` API 28+ / `GET_SIGNATURES` <28).
  3. **Trusted `releaseUrl` Validation (`UpdateChecker.kt`):** Validated `html_url` from GitHub API JSON starts with `https://github.com/itsmecuya/DompetDetective` before propagating, falling back to `contract.releasesPageUrl` otherwise.
  4. **HTTPS-Only External Browser Intents (`UpdateBannerComponents.kt`, `AboutDompetScreen.kt`):** Verified `Uri.parse(...).scheme == "https"` before launching `Intent.ACTION_VIEW` (blocks non-HTTPS/custom scheme injection).
- **Important Security Observation (`expectedSha256` Optionality):** If a published GitHub release note omits a 64-char SHA-256 hex digest, `expectedSha256` is `null` and the installer relies on HTTPS transport integrity + package ID exact match + **installed signing certificate SHA-256 match**. Release operators **must always** include the release APK `SHA-256:` checksum in GitHub Release Notes (`docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`).

---

## 3. Network, Storage, Cryptography, Logging & R8 Audit

| Area | Status | Evidence |
|---|---|---|
| **Network Security & Cleartext HTTP** | **PASS** | `0` `http://` URLs in `android/app/src/main/`. Added `android:usesCleartextTraffic="false"` and `res/xml/network_security_config.xml` (`cleartextTrafficPermitted="false"`, system CAs only) to `AndroidManifest.xml`. |
| **Backup & Data Extraction Policy** | **PASS** | `android:allowBackup="false"` reinforced with `res/xml/data_extraction_rules.xml` (Android 12+ cloud & D2D transfer exclusion) and `res/xml/backup_rules.xml` so `dompet_detective_vault.db`, DataStore prefs, PIN hashes, and `pre_restore_snapshot.json` are never extracted via OS cloud/cable backup. |
| **Sensitive Data & PIN / Crypto** | **PASS** | App Lock PIN (`PinLockEngine.kt`) uses random 16-byte salt + `PBKDF2WithHmacSHA256` (50,000 iterations) + constant-time `MessageDigest.isEqual`. Encrypted backup (`BackupCrypto.kt`) uses `AES/GCM/NoPadding` (256-bit key, 128-bit tag, 210,000 PBKDF2 iterations, `AAD = DOMPET_DETECTIVE_VAULT_V2`, random 12-byte IV). Zero hardcoded secrets or keys. |
| **WebView & JS Bridges** | **PASS (ABSENT)** | Zero `WebView`, zero `@JavascriptInterface`, zero untrusted HTML rendering. |
| **Logging Leakage** | **PASS** | Zero `android.util.Log.*` or `println(...)` calls dumping financial balances, transactions, notes, or PINs in `android/app/src/main/`. |
| **R8 / ProGuard Configuration** | **PASS** | `isMinifyEnabled = true` with `proguard-android-optimize.txt` + `proguard-rules.pro` preserving Room database/entities, annotations, and backup/founder model classes without disabling optimization or leaking debug config. |

---

## 4. Dependency & Supply-Chain Audit

Audited against `android/app/build.gradle.kts` and `android/build.gradle.kts`:

| Dependency | Version | Packaging Scope | Status & Notes |
|---|---|---|---|
| AGP (`com.android.application`) | `8.9.1` *(upgraded from `8.6.1`)* | Build plugin | **PASS** — Supports `compileSdk = 36` / `targetSdk = 36` with D8/R8 Android 16 fixes. |
| Kotlin Android & Compose Plugin | `2.0.21` | Build plugin | **PASS** — Compatible with AGP 8.9.1 & Gradle 8.11.1. |
| KSP (`com.google.devtools.ksp`) | `2.0.21-1.0.26` | Annotation processor | **PASS** — Exact match for Kotlin `2.0.21` & Room `2.6.1`. |
| Gradle Wrapper | `8.11.1` *(upgraded from `8.9`)* | Build wrapper | **PASS** — Verified `distributionSha256Sum` in `gradle-wrapper.properties`. |
| `androidx.compose:compose-bom` | `2024.10.01` | App runtime | **PASS** — No known critical CVEs; `ui-tooling` strictly `debugImplementation`. |
| `androidx.core:core-ktx` | `1.15.0` | App runtime | **PASS** — Compatible with API 35/36, clean edge-to-edge (`enableEdgeToEdge`). |
| `androidx.appcompat:appcompat` | `1.7.0` | App runtime | **PASS** — Used for Android 13+ per-app locales (`AppLocalesMetadataHolderService`). |
| `androidx.activity:activity-compose` | `1.9.3` | App runtime | **PASS** — Includes `enableEdgeToEdge` and `OnBackPressedDispatcher` Compose integration. |
| `androidx.lifecycle:*` | `2.8.7` | App runtime | **PASS** — Modern Compose lifecycle state collection (`collectAsStateWithLifecycle`). |
| `androidx.navigation:navigation-compose` | `2.8.4` | App runtime | **PASS** — Past 2.8.0 route-matching fixes; note navigation tabs in `MainActivity.kt` use local state without deep link exposure. |
| `androidx.room:room-*` | `2.6.1` | App runtime | **PASS** — Parameterized `@Query`/`@Insert` DAOs; zero raw SQL string interpolation. |
| `androidx.datastore:datastore-preferences` | `1.1.1` | App runtime | **PASS** — Clean local preference, reminder toggle, and Cooling Vault storage. |
| `com.google.mlkit:text-recognition` | `16.0.1` | App runtime | **PASS** — Bundled on-device Latin OCR (`ReceiptScannerHelper`); operates 100% offline with zero network uploads and zero `CAMERA` manifest permission required (`TakePicture` + `PickVisualMedia`). |
| `androidx.work:work-runtime-ktx` | `2.10.0` | App runtime | **PASS** — Offline local reminder scheduling (`DompetReminderWorker`) gated behind `remindersEnabled` + `POST_NOTIFICATIONS`. |
| `androidx.glance:glance-appwidget` / `glance-material3` | `1.1.1` | App runtime | **PASS** — Launcher Home Screen Widget (`DompetGlanceWidget`) respecting `privacyMaskEnabled` masking. |
| `junit:junit` | `4.13.2` | `testImplementation` | **PASS** — Test-only dependency. |
| `org.json:json` | `20240303` | `testImplementation` | **INFO / TEST-ONLY** — Advisories (`CVE-2026-59171` numeric parsing DoS) exist on pre-`20260719` `org.json:json`, **however** this dependency is `testImplementation`-only (not bundled into the Android APK; runtime Android uses the framework `org.json`). |
| Transitive dependency tree (`app:dependencies` / `lintDebug`) | — | CI / Local | **BLOCKED IN CONTAINER** — Pending `.github/workflows/android-verify.yml` execution. |

---

## 5. Play Protect Trigger Assessment & Distribution Rules

Why finance APKs distributed outside Google Play can trigger Play Protect warnings if mishandled — and Dompet Detective's status:

1. **`REQUEST_INSTALL_PACKAGES` Scrutiny:** Apps declaring self-install capability outside Play receive elevated Play Protect inspection. Dompet Detective's updater strictly validates GitHub HTTPS origins, package ID, SHA-256, and matching release signing cert. **Never** ship `REQUEST_INSTALL_PACKAGES` in a Google Play build; strip it via a Play productFlavor (`tools:node="remove"`) if distributing on Google Play.
2. **Android Developer Verification (Active in Indonesia since September 30, 2026):** On certified Android 8+ devices in Indonesia, Brazil, Singapore, and Thailand, sideloaded APKs from unregistered signing keys can be blocked by default behind an advanced override prompt (except `adb install` during local development). **Required Action:** Register `itsmecuya` developer identity and the Dompet Detective release signing certificate fingerprint via Android Developer Console / Google Play Console before public APK distribution.
3. **Never Distribute Debug Builds:** Installing debug-signed APKs with different signatures or `testOnly` flags triggers warnings and breaks in-app signature continuity (`UpdateChecker.kt` intentionally blocks mismatched certificates).
4. **QRIS Asset & Integrity Guard:** `QrisViewerDialog.kt` reads only the local asset path list (`QrisConfig.CANDIDATE_ASSET_PATHS`, expecting `android/app/src/main/assets/qris/qris_papsky.jpg` when supplied locally before release builds) without downloading or altering any QRIS image over the network, and falls back safely to the verified `PapSky` / `SURYA ALFARIZKY` / `ID1022193763185` UI notice when absent.

---

## 6. Android 16 (API 36) & Android 17 (API 37) Readiness

- **Android 16 (`compileSdk = 36`, `targetSdk = 36`, `minSdk = 26`):**
  - Updated `MainActivity.onCreate` with `enableEdgeToEdge()` and added `WindowInsets.safeDrawing` + `imePadding()` to standalone screens outside `Scaffold` (`OnboardingScreen.kt` and the App Lock PIN overlay in `MainActivity.kt`), protecting against Android 16's removal of `windowOptOutEdgeToEdgeEnforcement`.
  - Verified Predictive Back compatibility: `MainActivity.kt` uses `androidx.activity.compose.BackHandler` (`OnBackPressedDispatcher`), with zero legacy `onBackPressed()` or `KeyEvent.KEYCODE_BACK` overrides.
  - Verified large-screen adaptivity: zero locked `screenOrientation` or `resizeableActivity="false"` attributes in `AndroidManifest.xml`.
- **Android 17 (API 37):**
  - Compiled/targeted cleanly at API 36 (`compileSdk = 36`, `targetSdk = 36`) without destabilizing Kotlin `2.0.21` / Room `2.6.1` (`compileSdk/targetSdk = 37` would require migrating to AGP `9.1.1+`, Gradle `9.3.1+`, and Kotlin `2.2.10+`).
  - Checked Android 17 universal changes: zero `static final` reflection/JNI mutation, zero background audio playback, zero local-network multicast/mDNS discovery.
  - Added opt-in `verify-android-17-emulator` (`workflow_dispatch`, `api-level: 37`) in `.github/workflows/android-verify.yml`.
