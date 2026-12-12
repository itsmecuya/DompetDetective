# Official Android Release & Rollback Workflow — Dompet Detective

This runbook defines the **single official two-workflow pipeline** for building, signing, verifying, gating, publishing, and rolling back **Dompet Detective Android** releases (`com.dompetdetective`) for **GitHub Public Releases**, guaranteeing that the published APK is **byte-for-byte identical** to the staged APK tested on a physical Android device.

---

## 1. Release Invariants & Official Keystore Policy

| Property | Official Value | Enforcement Location |
|---|---|---|
| **Application ID** | `com.dompetdetective` | `android/app/build.gradle.kts`, `android-release.yml` & `android-release-publish.yml` |
| **Version Name / Code** | `2.0.0` / `200` | `android/app/build.gradle.kts` (explicit manual bump only; never auto-bumped) |
| **SDK Baseline** | `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36` | `android/app/build.gradle.kts` + `aapt2 dump badging` verification in both Staging & Publication |
| **Toolchain** | JDK `17`, Gradle `8.11.1` (SHA-256 verified), AGP `8.9.1`, Kotlin `2.0.21` | `gradle-wrapper.properties` + `android-release.yml` |
| **Database Schema** | Room `2.6.1`, `version = 1` | `DompetDatabase.kt` (no destructive migrations) |
| **Release Signing** | Official upload/release keystore via `DD_RELEASE_*` env vars | `android/app/build.gradle.kts` (`gradle.taskGraph.whenReady` fail-closed guard; zero debug fallback) |
| **Primary Distribution** | **GitHub Public Releases** (`DompetDetective-v<version>-release.apk`) | `.github/workflows/android-release-publish.yml` (publishes exact staging artifact; zero rebuild) |

### Required GitHub Repository Secrets
The official keystore **must never** be committed to git, stored in `gradle.properties`, or shared in AI Studio / chat. Configure these four **GitHub Actions Secrets** in `Settings -> Secrets and variables -> Actions`:

- `DD_RELEASE_KEYSTORE_BASE64` — Base64-encoded official `.jks` / `.keystore` file
- `DD_RELEASE_KEY_ALIAS` — Signing key alias inside the official keystore
- `DD_RELEASE_KEY_PASSWORD` — Key password for that alias
- `DD_RELEASE_STORE_PASSWORD` — Keystore store password

> **Fail-Closed & Secret Hygiene Rule:** Running `./gradlew assembleRelease` or `bundleRelease` without all four `DD_RELEASE_*` environment variables aborts immediately with a `GradleException`. **Never send keystore files, Base64 strings, aliases, or passwords into AI Studio or chat.**

---

## 2. Architecture: Strict Separation Between Staging & Publication

The release process is split into **two separate `workflow_dispatch` workflows** so a public release **can never rebuild or re-sign** a new APK:

1. **Staging Workflow — [`.github/workflows/android-release.yml`](../.github/workflows/android-release.yml)**
   - **Permissions:** Strictly `contents: read` (cannot create tags or GitHub Releases).
   - **Responsibility:** Builds, signs with official `DD_RELEASE_*` secrets, runs `testDebugUnitTest` + `lintDebug`, verifies `apksigner` + `aapt2`, generates `SHA256SUMS.txt`, `release-metadata.json`, and `RELEASE_NOTES_GENERATED.md`, and uploads the staging artifact for 30 days.
   - **Output:** Stops in `staging-gate-status` (`WAITING FOR DEVICE QA`) and prints the exact `staging_run_id`, `staging_artifact_id`, and `qa_tested_apk_sha256` binding values.

2. **Publication Workflow — [`.github/workflows/android-release-publish.yml`](../.github/workflows/android-release-publish.yml)**
   - **Permissions:** Workflow-level `contents: read, actions: read`; `contents: write` is restricted **exclusively** to the final `publish-github-release` job.
   - **Zero Rebuild / Zero Signing:** Contains **no** Gradle build steps and **no** `DD_RELEASE_*` secrets.
   - **QA Evidence Binding:** Requires `staging_run_id`, **required** `staging_artifact_id` (no blank default), `qa_tested_apk_sha256`, `qa_evidence_summary` (must cite device model, Android OS, critical `PASS` scope, and `DEV-39` known limitation), plus `device_qa_passed=true`, `accept_dev39_locale_limitation=true`, and `publish_github_release=true` (all three boolean approvals default `false`).
   - **Anti-Tampering & Anti-Replay:** Verifies via GitHub API that `staging_run_id` succeeded on `main` in this repository from `.github/workflows/android-release.yml` at the exact same `commitSha`, verifies exact `artifact.id == staging_artifact_id` with zero name-only fallback, downloads strictly by `artifact-ids` in both jobs (`merge-multiple: true`), re-verifies `SHA256SUMS.txt`, `qa_tested_apk_sha256`, `release-metadata.json`, `apksigner`, `aapt2`, non-collision of tag/release, and SemVer `--latest` safety before creating the GitHub Release.

---

## 3. Step-by-Step Release Procedure (`Staging -> QA -> Approval -> Publication`)

### Stage 1 — Verify Baseline CI
1. Ensure all changes are synced to `main` and `.github/workflows/android-verify.yml` (`verify-android-api36`: `testDebugUnitTest` + `lintDebug`) is **PASS**.
2. Confirm `android/app/build.gradle.kts` holds the exact target `versionName` (`2.0.0`) and `versionCode` (`200`), and that `docs/RELEASE_NOTES_v2.0.0.md` is up to date.
3. **Important:** Do **not** push new commits to `main` between Stage 2 (Staging) and Stage 5 (Publication); `android-release-publish.yml` enforces `staging_run.head_sha == GITHUB_SHA`.

### Stage 2 — Run Staging Build & Sign (Artifact Only)
1. In GitHub: **Actions -> Official Android Staging Release (Build & Sign APK Only) -> Run workflow**.
2. Select branch **`main`** and confirm inputs:
   - `release_tag`: `v2.0.0` (must match `v${versionName}`)
   - `release_title`: `Dompet Detective v2.0.0 (Android)`
   - `release_notes_extra`: optional notes (or leave empty)
3. Monitor `build-and-verify-release`. It automatically performs:
   - Branch (`main`), clean checkout, SDK/Room/manifest/wrapper checksum preflight, tag/release non-collision checks, and `DD_RELEASE_*` secret presence checks.
   - Temporary keystore decode inside `${{ runner.temp }}` + `keytool -list -v -storepass:env` verification (extracting expected cert SHA-256 without putting passwords on the CLI).
   - `./gradlew testDebugUnitTest` and `./gradlew lintDebug`.
   - `./gradlew assembleRelease` (signed strictly with the official keystore).
   - `apksigner verify --verbose --print-certs` confirming non-debug signing and **100% certificate SHA-256 parity** against the official keystore.
   - `aapt2 dump badging` confirming `com.dompetdetective`, `versionCode='200'`, `versionName='2.0.0'`, `sdkVersion:'26'`, `targetSdkVersion:'36'`.
   - Generation of `DompetDetective-v2.0.0-release.apk`, `SHA256SUMS.txt`, `release-metadata.json` (recording `runId`, `runAttempt`, `commitSha`, `apkSha256`, `signingCertSha256`, `versionName`, `versionCode`), and `RELEASE_NOTES_GENERATED.md`.
   - `if: always()` secure deletion (`shred -u` / `rm -f`) of the temporary keystore file.
   - Upload of artifact `dompet-detective-android-release-v2.0.0-run<RUN_ID>-a<ATTEMPT>` (30-day retention).
4. Confirm `staging-gate-status` ends with **`WAITING FOR DEVICE QA`** and **no tag or GitHub Release was created**.

### Stage 3 — Record Staging Run ID, Artifact ID & APK SHA-256
Collect the binding values from **either** the GitHub Actions Staging run page or the downloaded artifact:

- **From GitHub Actions UI:**
  1. Open the completed Staging workflow run.
  2. Copy **`staging_run_id`** from the run URL (`https://github.com/itsmecuya/DompetDetective/actions/runs/<STAGING_RUN_ID>`) **or** from the **`Copy-Paste QA & Publication Binding Values`** table in the workflow summary.
  3. Copy **`staging_artifact_id`** and **`qa_tested_apk_sha256`** from that same summary table.
- **From the Downloaded Staging Artifact ZIP:**
  1. Download `dompet-detective-android-release-v2.0.0-run<RUN_ID>-a<ATTEMPT>` from the run's **Artifacts** section and extract it.
  2. Read `release-metadata.json` (`runId`, `runAttempt`, `commitSha`, `apkSha256`, `signingCertSha256Colon`) and `SHA256SUMS.txt` (64-hex APK SHA-256).

### Stage 4 — Local Cryptographic Verification & Physical Device QA
1. On your trusted workstation, verify the downloaded APK checksum and signing certificate **before** installing:
   ```bash
   sha256sum -c SHA256SUMS.txt
   apksigner verify --verbose --print-certs DompetDetective-v2.0.0-release.apk
   ```
   *(Windows PowerShell SHA-256 check: `(Get-FileHash .\DompetDetective-v2.0.0-release.apk -Algorithm SHA256).Hash.ToLower()` — confirm it matches `SHA256SUMS.txt` and `release-metadata.json` `apkSha256`.)*
2. Sideload this exact `DompetDetective-v2.0.0-release.apk` onto a physical Google-certified Android device (e.g., Redmi Note 8 Pro) **via normal APK installation** (with Play Protect active) as well as upgrade-over-previous-version if testing upgrades.
3. Execute **all** items in:
   - [`docs/ANDROID_DEVICE_TEST_CHECKLIST.md`](./ANDROID_DEVICE_TEST_CHECKLIST.md) (`DEV-01` .. `DEV-43` + `adb logcat` crash inspection; record `DEV-39` as **`ACCEPTED NON-BLOCKING LIMITATION`** rather than `PASS`; any other `FAIL` still blocks publication)
   - [`docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`](./ANDROID_RELEASE_SAFETY_CHECKLIST.md) (Play Protect sideload scan, `DDENC2` backup/restore/rollback, `UpdateChecker` SHA-256 + cert parity check)
4. Record your test evidence string including device model, Android OS version, critical QA scope, and `DEV-39` known limitation acknowledgment (e.g., `Redmi Note 8 Pro Android 11 DEV-01..43 PASS except DEV-39 accepted known limitation`).

### Stage 5 — Approve & Publish the Exact Verified Staging Artifact
1. Only after **100% of critical real-device QA checks PASS** (with only Founder-approved `DEV-39` recorded as `ACCEPTED NON-BLOCKING LIMITATION`), open **Actions -> Publish Verified Android Release (From Staging Artifact Only) -> Run workflow** on branch **`main`**:
   - `staging_run_id`: `<STAGING_RUN_ID>` *(required, from Stage 3)*
   - `staging_artifact_id`: `<STAGING_ARTIFACT_ID>` *(required, from Stage 3 `Copy-Paste QA & Publication Binding Values` table — no blank default)*
   - `qa_tested_apk_sha256`: `<64-hex APK SHA-256>` *(verified in Stage 4)*
   - `qa_evidence_summary`: e.g. `Redmi Note 8 Pro Android 11 DEV-01..43 PASS except DEV-39 accepted known limitation`
   - `release_tag`: `v2.0.0`
   - `release_title`: `Dompet Detective v2.0.0 (Android)`
   - `device_qa_passed`: **`true`** *(default `false`)*
   - `accept_dev39_locale_limitation`: **`true`** *(default `false` — explicitly confirms Founder acceptance of `DEV-39` Indonesian UI known limitation for `v2.0.0`)*
   - `publish_github_release`: **`true`** *(default `false`)*
2. Job `verify-staging-and-qa` (`permissions: contents: read, actions: read`) verifies:
   - All three boolean approval toggles (`device_qa_passed`, `accept_dev39_locale_limitation`, `publish_github_release`) are `true`, `staging_run_id` and `staging_artifact_id` are numeric, `qa_tested_apk_sha256` is 64-hex, and `qa_evidence_summary` cites the tested device, Android OS, critical `PASS` result, and `DEV-39` known limitation.
   - Via GitHub API: `staging_run_id` belongs to `itsmecuya/DompetDetective` (non-fork), ran from `.github/workflows/android-release.yml` via `workflow_dispatch` on `main`, finished `success`, and built the exact same `commitSha` as `GITHUB_SHA`.
   - Resolves the unique non-expired staging artifact for that run & attempt, enforces exact `artifact.id == staging_artifact_id` (no name-only fallback), and downloads strictly via `actions/download-artifact@v4` using `artifact-ids` + `merge-multiple: true` into `release-dist`.
   - Verifies `SHA256SUMS.txt`, matches `apkSha256 == qa_tested_apk_sha256`, verifies `apksigner` non-debug signature + `release-metadata.json` parity + `aapt2 dump badging` invariants (`com.dompetdetective`, `2.0.0`, `200`, `minSdk 26`, `targetSdk 36`) + `RELEASE_NOTES_GENERATED.md` integrity fields.
   - Verifies tag/release do not already exist and computes `--latest=false` if any higher SemVer stable release already exists.
3. Job `publish-github-release` (`permissions: contents: write, actions: read`) re-downloads the exact same verified `artifact-ids` (`needs.verify-staging-and-qa.outputs.artifact_id`) with `merge-multiple: true` into `release-dist`, re-verifies `SHA256SUMS.txt` and tag/release non-existence, and publishes the public GitHub Release attaching the exact staging `DompetDetective-v2.0.0-release.apk`, `SHA256SUMS.txt`, `release-metadata.json`, and `RELEASE_NOTES_GENERATED.md`.
4. Post-publish verification: Inspect `https://github.com/itsmecuya/DompetDetective/releases` (and test **About -> Check for Updates** when upgrading from an older version) to confirm the published APK SHA-256 matches `qa_tested_apk_sha256`.

---

## 4. Trusted Local Release Build (Optional Local Verification)

If you ever need to build a signed release APK on your trusted local machine (never commit keystores or export secrets into git or chat):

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
| `Validate Publication Approval & QA Evidence` | Any of `device_qa_passed`/`accept_dev39_locale_limitation`/`publish_github_release` is `false`, invalid/missing `staging_run_id` or `staging_artifact_id`, malformed SHA-256, or `qa_evidence_summary` missing device/Android OS/`PASS`/`DEV-39` limitation note | Provide the exact numeric `staging_run_id`, numeric `staging_artifact_id`, 64-hex `qa_tested_apk_sha256`, complete device QA evidence citing `DEV-39` known limitation, and set all three confirmation toggles to `true`. |
| `Verify Staging Workflow Run & Artifact Identity` | `staging_run_id` / `staging_artifact_id` belongs to another workflow/branch/repo, mismatched artifact ID, failed, expired (>30 days), or `main` received a newer commit after staging | Re-run `.github/workflows/android-release.yml` on the current `main` commit, test the new APK on a physical device, and approve with the new run ID, artifact ID & SHA-256. |
| `Verify Downloaded APK Checksum, Metadata, Signature` | `qa_tested_apk_sha256` does not match the staged APK, or metadata/badging mismatch | Confirm you copied the exact `apkSha256` from the tested staging artifact and did not mix artifacts across runs. |
| `Anti-Replay & Latest Release Policy Check` | Tag or GitHub Release already exists on `origin` | Never overwrite existing releases; bump `versionName`/`versionCode` for a new release. Older SemVer releases automatically get `--latest=false`. |

---

## 6. Rollback & User Data Safety Policy

1. **Never Force-Downgrade `versionCode`:** Android rejects installing an APK with a lower `versionCode` over a higher one, and `UpdateChecker.kt` blocks mismatched signing certificates or older SemVer tags.
2. **If a Bad Public Release Is Discovered Post-Publish:**
   - **Immediate Containment:** Mark the faulty GitHub Release as a **Pre-release** (or delete the release/tag via GitHub UI / `gh release delete vX.Y.Z` *only* before widespread rollout) so `releases/latest` reverts to the prior stable release for `UpdateChecker.kt`.
   - **Recommended Forward Fix:** Issue a hotfix commit on `main`, bump `versionName` (e.g., `2.0.1`) and `versionCode` (`201`), add `docs/RELEASE_NOTES_v2.0.1.md`, run Staging (`android-release.yml`), complete real-device QA on the staged APK, and publish via `android-release-publish.yml`.
3. **User Data Protection During Upgrades or Rollbacks:**
   - Room `version = 1` (`dompet_detective_vault.db`) has zero destructive migrations.
   - Advise users to export an encrypted `DDENC2` backup before reinstalling/rolling back (especially if uninstalling a broken build is required, since `android:allowBackup="false"` blocks Android OS cloud restore).
   - Within the app, restoring a `DDENC2` backup automatically saves a `PreRestoreSnapshotStore` snapshot for 1-tap rollback.

---

## 7. Google Play vs. GitHub Releases Channel Separation

- **GitHub Public Releases (Current Official Channel):** Retains `REQUEST_INSTALL_PACKAGES` in `AndroidManifest.xml` so `UpdateChecker.kt` can install verified GitHub Release APK updates in-app.
- **Google Play Store (Future Channel):** Google Play prohibits finance apps from declaring `REQUEST_INSTALL_PACKAGES`. Before generating an AAB for Google Play, add a dedicated `play` productFlavor (manifest overlay with `<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" tools:node="remove" />`) rather than modifying the GitHub release flavor.
- **Android Developer Verification Notice:** Direct APK sideloads on Google-certified Android 8+ devices in Indonesia, Brazil, Singapore, and Thailand are subject to Google's Android Developer Verification checks (active since Sept 30, 2026); ensure the official release signing certificate fingerprint is registered in Android Developer Console / Google Play Console.
