# Official Android Release & Rollback Workflow — Dompet Detective

This runbook defines the **single official pipeline** for building, signing, verifying, gating, publishing, and rolling back **Dompet Detective Android** releases (`com.dompetdetective`) for **GitHub Public Releases**.

---

## 1. Release Invariants & Official Keystore Policy

| Property | Official Value | Enforcement Location |
|---|---|---|
| **Application ID** | `com.dompetdetective` | `android/app/build.gradle.kts` & `.github/workflows/android-release.yml` preflight |
| **Version Name / Code** | `2.0.0` / `200` | `android/app/build.gradle.kts` (explicit manual bump only; never auto-bumped) |
| **SDK Baseline** | `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36` | `android/app/build.gradle.kts` + `aapt2 dump badging` verification |
| **Toolchain** | JDK `17`, Gradle `8.11.1` (SHA-256 verified), AGP `8.9.1`, Kotlin `2.0.21` | `gradle-wrapper.properties` + `android-release.yml` |
| **Database Schema** | Room `2.6.1`, `version = 1` | `DompetDatabase.kt` (no destructive migrations) |
| **Release Signing** | Official upload/release keystore via `DD_RELEASE_*` env vars | `android/app/build.gradle.kts` (`gradle.taskGraph.whenReady` fail-closed guard; zero debug fallback) |
| **Primary Distribution** | **GitHub Public Releases** (`DompetDetective-v<version>-release.apk`) | `.github/workflows/android-release.yml` |

### Required GitHub Repository Secrets
The official keystore **must never** be committed to git, stored in `gradle.properties`, or placed inside AI Studio. Configure these four **GitHub Actions Secrets** in `Settings -> Secrets and variables -> Actions`:

- `DD_RELEASE_KEYSTORE_BASE64` — Base64-encoded official `.jks` / `.keystore` file
- `DD_RELEASE_KEY_ALIAS` — Signing key alias inside the official keystore
- `DD_RELEASE_KEY_PASSWORD` — Key password for that alias
- `DD_RELEASE_STORE_PASSWORD` — Keystore store password

> **Fail-Closed Rule:** Running `./gradlew assembleRelease` or `bundleRelease` without all four environment variables (`DD_RELEASE_KEYSTORE_PATH`, `DD_RELEASE_KEY_ALIAS`, `DD_RELEASE_KEY_PASSWORD`, `DD_RELEASE_STORE_PASSWORD`) pointing to a valid keystore file aborts immediately with a `GradleException`. Normal CI tasks (`testDebugUnitTest`, `lintDebug`) continue running cleanly without release secrets.

---

## 2. Two-Stage Release Gate (`Artifact QA` -> `Public Release`)

The workflow [`.github/workflows/android-release.yml`](../.github/workflows/android-release.yml) runs **only manually via `workflow_dispatch`** and enforces a strict two-stage safety gate:

1. **`device_qa_passed`** *(default: `false`)* — Must only be set to `true` after physical device testing passes on the verified Release APK.
2. **`publish_github_release`** *(default: `false`)* — Must only be set to `true` when ready to create the GitHub tag and public release.

If either toggle is `false`, the workflow **builds, signs, verifies, and uploads the release artifact**, then stops cleanly in job **`release-gate-wait`** with status **`WAITING FOR DEVICE QA`** (or **`ARTIFACT READY — PUBLIC RELEASE NOT ENABLED`**) without creating a tag or public GitHub Release.

---

## 3. Step-by-Step Release Procedure

### Stage 1 — Verify Baseline CI
1. Ensure all changes are synced to `main` and `.github/workflows/android-verify.yml` (`verify-android-api36`: `testDebugUnitTest` + `lintDebug`) is **PASS**.
2. Confirm `android/app/build.gradle.kts` holds the exact target `versionName` (`2.0.0`) and `versionCode` (`200`), and that `docs/RELEASE_NOTES_v2.0.0.md` is up to date.

### Stage 2 — Build & Verify Staging Release APK (Artifact Only)
1. In GitHub: **Actions -> Official Android Release (Signed APK & GitHub Release) -> Run workflow**.
2. Keep defaults:
   - `Branch`: `main`
   - `release_tag`: `v2.0.0` (must match `v${versionName}`)
   - `release_title`: `Dompet Detective v2.0.0 (Android)`
   - `device_qa_passed`: **`false`**
   - `publish_github_release`: **`false`**
3. Monitor `build-and-verify-release`. It automatically performs:
   - Branch (`main`), clean checkout, SDK/Room/manifest/wrapper checksum preflight, tag/release collision checks, and secret presence checks.
   - Temporary keystore decode inside `${{ runner.temp }}` + `keytool -list -v -storepass:env` verification (extracting expected cert SHA-256 without putting passwords on the CLI).
   - `./gradlew testDebugUnitTest` and `./gradlew lintDebug`.
   - `./gradlew assembleRelease` (signed strictly with the official keystore).
   - `apksigner verify --verbose --print-certs` confirming non-debug signing and **100% certificate SHA-256 parity** against the official keystore.
   - `aapt2 dump badging` confirming `com.dompetdetective`, `versionCode='200'`, `versionName='2.0.0'`, `sdkVersion:'26'`, `targetSdkVersion:'36'`.
   - Generation of `DompetDetective-v2.0.0-release.apk`, `SHA256SUMS.txt`, `release-metadata.json`, and `RELEASE_NOTES_GENERATED.md`.
   - `if: always()` secure deletion (`shred -u` / `rm -f`) of the temporary keystore file.
   - Upload of artifact `dompet-detective-android-release-v2.0.0-run<N>` (30-day retention).

### Stage 3 — Download, Cryptographic Check & Physical Device QA
1. Download the workflow artifact `dompet-detective-android-release-v2.0.0-run<N>` to your trusted local workstation and unzip it.
2. Verify checksum & signing certificate locally:
   ```bash
   sha256sum -c SHA256SUMS.txt
   apksigner verify --verbose --print-certs DompetDetective-v2.0.0-release.apk
   ```
   *(Windows PowerShell checksum: `Get-FileHash .\DompetDetective-v2.0.0-release.apk -Algorithm SHA256`)*
3. Sideload `DompetDetective-v2.0.0-release.apk` onto a physical Google-certified Android device (e.g., Redmi Note 8 Pro) **via normal APK installation** (with Play Protect active) as well as upgrade-over-previous-version if testing upgrades.
4. Execute **all** items in:
   - [`docs/ANDROID_DEVICE_TEST_CHECKLIST.md`](./ANDROID_DEVICE_TEST_CHECKLIST.md) (`DEV-01` .. `DEV-43` + `adb logcat` crash inspection)
   - [`docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`](./ANDROID_RELEASE_SAFETY_CHECKLIST.md) (Play Protect sideload scan, `DDENC2` backup/restore/rollback, `UpdateChecker` SHA-256 + cert parity check)

### Stage 4 — Publish Official Public GitHub Release
1. Only after **100% of critical real-device QA checks PASS**, re-open **Actions -> Official Android Release (Signed APK & GitHub Release) -> Run workflow** on `main`:
   - `release_tag`: `v2.0.0`
   - `release_title`: `Dompet Detective v2.0.0 (Android)`
   - `device_qa_passed`: **`true`**
   - `publish_github_release`: **`true`**
2. Job `publish-github-release` runs with minimal `permissions: contents: write`, re-verifies `SHA256SUMS.txt`, ensures the tag/release does not collide, and creates the public GitHub Release attaching:
   - `DompetDetective-v2.0.0-release.apk`
   - `SHA256SUMS.txt`
   - `release-metadata.json`
   - Rendered `RELEASE_NOTES_GENERATED.md` (containing `minSdk: 26`, `sha256: <hex>`, and `CERT_SHA256_COLON`).
3. Post-publish verification: Open **About -> Check for Updates** on an installed device (if testing against an older `versionCode`/`versionName`) or inspect `https://github.com/itsmecuya/DompetDetective/releases/latest` to confirm `APK_NAME`, `SHA256SUMS.txt`, and `minSdk: 26` / `sha256:` render accurately.

---

## 4. Trusted Local Release Build (Optional Local Verification)

If you ever need to build a signed release APK on your trusted local machine (never commit keystores or export secrets into git):

```bash
export DD_RELEASE_KEYSTORE_PATH="/secure/path/to/official-release.keystore"
export DD_RELEASE_KEY_ALIAS="your-alias"
export DD_RELEASE_STORE_PASSWORD="..."
export DD_RELEASE_KEY_PASSWORD="..."

cd android
./gradlew clean testDebugUnitTest lintDebug assembleRelease --no-daemon
```

Output APK: `android/app/build/outputs/apk/release/app-release.apk`. Verify with `apksigner verify --verbose --print-certs` and `sha256sum` before testing.

---

## 5. Failure Triage Guide

| Failing Step | Likely Cause | Action |
|---|---|---|
| `Preflight Validation` (tag/version mismatch) | `inputs.release_tag` != `v${versionName}` or tag/release already exists | Bump `versionName` & `versionCode` explicitly for a new release, or match the exact `v<versionName>` tag. Never overwrite a published tag. |
| `Preflight Validation` (missing secret) | One or more `DD_RELEASE_*` GitHub Secrets unset | Configure all 4 secrets in GitHub Repository Settings -> Actions. |
| `Decode & Validate Official Release Keystore` | Corrupted Base64 or wrong alias/store password | Re-encode keystore cleanly (`base64 -w 0` / PowerShell `[Convert]::ToBase64String`) and verify `DD_RELEASE_KEY_ALIAS` and `DD_RELEASE_STORE_PASSWORD`. |
| `Automated Verification` (`testDebugUnitTest` / `lintDebug`) | Regression in code/tests/lint | Fix the failing test or lint issue on `main` before re-running release. |
| `Build Signed Release APK` (`GradleException`) | Missing/unreadable `DD_RELEASE_*` env vars | Ensure keystore path & passwords reach Gradle environment properly. |
| `Verify Signed Release APK` (cert mismatch or Debug cert) | Wrong keystore/key alias used or cert extraction failed | Verify alias matches the official certificate; never distribute a debug-signed APK. |

---

## 6. Rollback & User Data Safety Policy

1. **Never Force-Downgrade `versionCode`:** Android rejects installing an APK with a lower `versionCode` over a higher one, and `UpdateChecker.kt` blocks mismatched signing certificates or older SemVer tags.
2. **If a Bad Public Release Is Discovered Post-Publish:**
   - **Immediate Containment:** Mark the faulty GitHub Release as a **Pre-release** (or delete the release/tag via GitHub UI / `gh release delete vX.Y.Z` *only* before widespread rollout) so `releases/latest` reverts to the prior stable release for `UpdateChecker.kt`.
   - **Recommended Forward Fix:** Issue a hotfix commit on `main`, bump `versionName` (e.g., `2.0.1`) and `versionCode` (`201`), add `docs/RELEASE_NOTES_v2.0.1.md`, complete real-device QA on the staged artifact, and publish `v2.0.1` so affected users upgrade cleanly forward.
3. **User Data Protection During Upgrades or Rollbacks:**
   - Room `version = 1` (`dompet_detective_vault.db`) has zero destructive migrations.
   - Advise users to export an encrypted `DDENC2` backup before reinstalling/rolling back (especially if uninstalling a broken build is required, since `android:allowBackup="false"` blocks Android OS cloud restore).
   - Within the app, restoring a `DDENC2` backup automatically saves a `PreRestoreSnapshotStore` snapshot for 1-tap rollback.

---

## 7. Google Play vs. GitHub Releases Channel Separation

- **GitHub Public Releases (Current Official Channel):** Retains `REQUEST_INSTALL_PACKAGES` in `AndroidManifest.xml` so `UpdateChecker.kt` can install verified GitHub Release APK updates in-app.
- **Google Play Store (Future Channel):** Google Play prohibits finance apps from declaring `REQUEST_INSTALL_PACKAGES`. Before generating an AAB for Google Play, add a dedicated `play` productFlavor (manifest overlay with `<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" tools:node="remove" />`) rather than modifying the GitHub release flavor.
- **Android Developer Verification Notice:** Direct APK sideloads on Google-certified Android 8+ devices in Indonesia, Brazil, Singapore, and Thailand are subject to Google's Android Developer Verification checks (active since Sept 30, 2026); ensure the official release signing certificate fingerprint is registered in Android Developer Console / Google Play Console.
