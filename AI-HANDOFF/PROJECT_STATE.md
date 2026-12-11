# PROJECT_STATE — DOMPET DETECTIVE

Last Updated: 2026-12-11 (`DD-CI-LATEST-COMMIT-RECOVERY-001` — Fixed `.github/workflows/android-verify.yml` `push`/`pull_request` trigger `paths` filter so every `main` commit runs CI, and added `verify-web-pwa` job; awaiting Pull Changes + Sync/Push to `main` to verify CI `success` on new HEAD before Staging)
Repository: `https://github.com/itsmecuya/DompetDetective` (branch `main`)

---

## 1. Current Project Condition
- **Web Companion & Offline PWA (`/`):** **COMPLETE & RELEASE CANDIDATE READY**
  - Phase 0–6 ledger, Financial Detective A–H, Safe-to-Spend & Survival Mode, Case Report & Suspicious Detector, Adaptive Academy, CSV Importer, Optional Zero-PII BYOK AI Coach, Workbox Offline PWA, `92/92` tests passing, and `21/21` responsive screenshots in `README.md`.
- **Android Native Companion (`/android/`):** **CI GREEN (`testDebugUnitTest` & `lintDebug` PASS) + HARDENED STAGING-TO-PUBLICATION PIPELINE READY; PENDING STAGING RUN & REAL-DEVICE QA**
  - **Baseline & Invariants Preserved:** Package `com.dompetdetective`, `versionCode = 200`, `versionName = "2.0.0"`, `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36`, AGP `8.9.1`, Gradle `8.11.1` (SHA-256 verified), JDK `17`, Kotlin `2.0.21`, Room `2.6.1` (`version = 1`), and QRIS asset `qris_papsky.jpg` configuration intact.
  - **Hardened Official Release Gate (`DD-RELEASE-GATE-HARDENING-001`):**
    - `.github/workflows/android-release.yml` is now **strictly Staging-only** (`workflow_dispatch`, `contents: read` only, zero tag/release creation): builds and signs with `DD_RELEASE_*` secrets, runs `testDebugUnitTest` + `lintDebug`, verifies `apksigner` + `aapt2`, uploads `DompetDetective-v2.0.0-release.apk`, `SHA256SUMS.txt`, `release-metadata.json` (`runId`, `runAttempt`, `commitSha`, `apkSha256`, `signingCertSha256`, `versionName`, `versionCode`), and `RELEASE_NOTES_GENERATED.md`, shreds temporary keystore via `if: always()`, and prints copy-paste binding values (`staging_run_id`, `staging_artifact_id`, `qa_tested_apk_sha256`).
    - `.github/workflows/android-release-publish.yml` is a **separate zero-rebuild Publication workflow**: requires `staging_run_id`, **required** `staging_artifact_id` (no blank default), `qa_tested_apk_sha256`, `qa_evidence_summary`, plus `device_qa_passed=true` & `publish_github_release=true` (both default `false`). Validates via GitHub API that the staging run succeeded on `main` in this repository from `.github/workflows/android-release.yml` at the exact same commit SHA, enforces exact `artifact.id == staging_artifact_id` with zero name-only fallback, downloads strictly via `artifact-ids` + `merge-multiple: true` in both jobs, re-verifies checksum, signature, metadata, badging invariants, tag/release non-existence, and SemVer `--latest` safety, and scopes `contents: write` strictly to `publish-github-release`.
  - **CI Trigger & Coverage Recovery (`DD-CI-LATEST-COMMIT-RECOVERY-001`):**
    - Diagnosed why commit `16787c8` (and `ea238fc`) had no GitHub Actions CI run: `.github/workflows/android-verify.yml` previously restricted `push`/`pull_request` triggers via `paths: ['android/**', '.github/workflows/android-verify.yml']`, so commits touching release workflows/docs/web did not trigger CI (last recorded CI run `48853459437` `success` remained on `141d87e`).
    - Fixed `.github/workflows/android-verify.yml` minimally: removed `paths:` filter on `main` `push`/`pull_request` triggers and added `verify-web-pwa` job (`tsc --noEmit`, `eslint firestore.rules`, `tsx --test` 92/92, `vite build` + PWA manifest/SW check) alongside `verify-android-api36` (`testDebugUnitTest` + `lintDebug`).
    - Updated [`docs/ANDROID_RELEASE_WORKFLOW.md`](../docs/ANDROID_RELEASE_WORKFLOW.md) and [`docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`](../docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md).
- **GitHub Sync Status:** Uncommitted/unpushed intentionally per workspace rules (user pulls changes from AI Studio and pushes to `main`).

---

## 2. Lifecycle Status (`DONE` / `PENDING` / `BLOCKED` / `NEXT`)

### DONE
- Web/PWA implementation, `npx tsx --test src/**/*.test.ts src/**/**/*.test.ts` (**92/92 PASS**), `tsc --noEmit` (**PASS**), `vite build` (**PASS**), `eslint firestore.rules` (**PASS**), and `21/21` browser screenshots.
- Android Security & Play Protect static audit (`ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`, `ANDROID_RELEASE_SAFETY_CHECKLIST.md`).
- Android CI API 36 pipeline fixes (`DD-ANDROID-CI-FIX-001` .. `004`): `testDebugUnitTest` (**PASS**) and `lintDebug` (**PASS**).
- Manual real-device test preparation (`DD-ANDROID-DEVICE-TEST-PREP-001`): `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` (`DEV-01` .. `DEV-43` + `adb logcat` + failure evidence procedure).
- Official release signing & hardened two-workflow gate (`DD-OFFICIAL-ANDROID-RELEASE-001` -> `DD-RELEASE-GATE-HARDENING-001` -> `DD-ARTIFACT-ID-PINNING-FIX-001`): `android/app/build.gradle.kts`, `.github/workflows/android-release.yml`, `.github/workflows/android-release-publish.yml`, `docs/RELEASE_NOTES_v2.0.0.md`, `docs/ANDROID_RELEASE_WORKFLOW.md`, `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`.
- CI trigger & Web/PWA coverage recovery (`DD-CI-LATEST-COMMIT-RECOVERY-001`): `.github/workflows/android-verify.yml` (pending push to `main` for live GitHub Actions execution on HEAD).

### PENDING
- **Sync & Latest-Commit CI Verification:** Pulling changes to GitHub `main` so `Android Verify (Quota-Efficient)` (`verify-android-api36` + `verify-web-pwa`) triggers automatically on the new HEAD and reaches `success`.
- **Staging Release Run:** Triggering `.github/workflows/android-release.yml` manually on `main` ONLY after CI on HEAD is `success`, to build, sign, and stage `DompetDetective-v2.0.0-release.apk` (no tag or release created) and recording `staging_run_id`, `staging_artifact_id`, and `qa_tested_apk_sha256`.
- **Physical Android Device & Play Protect QA:** Downloading the staged signed APK, verifying `SHA256SUMS.txt` + `apksigner verify`, sideloading onto a real Android device, and completing `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` + `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`.
- **Public GitHub Release Publish:** Triggering `.github/workflows/android-release-publish.yml` on `main` with `staging_run_id`, `staging_artifact_id`, `qa_tested_apk_sha256`, `qa_evidence_summary`, `device_qa_passed=true`, and `publish_github_release=true` ONLY after real-device QA passes (without pushing intervening commits to `main`).

### BLOCKED
- **Live GitHub Actions Execution & Release Signing inside AI Studio:** Container has no GitHub push access, JDK 17, Android SDK, Gradle daemon, GitHub `DD_RELEASE_*` secrets, or physical Android device; CI on the new HEAD requires user Pull Changes + Sync/Push to `main`, and staging/signing/public release execution can occur only on GitHub Actions / trusted local workstation.

### NEXT
1. **User:** Pull Changes from AI Studio and Sync/Push to GitHub `main` (this triggers `.github/workflows/android-verify.yml` automatically on the new HEAD).
2. **User:** Confirm `Android Verify (Quota-Efficient)` (`verify-android-api36` + `verify-web-pwa`) completes with status **`success`** on the new HEAD before starting Staging.
3. **User (GitHub Actions — Staging Artifact):** Run `.github/workflows/android-release.yml` on `main` and copy `staging_run_id`, `staging_artifact_id`, and `qa_tested_apk_sha256` from the `WAITING FOR DEVICE QA` summary.
4. **User (Trusted Workstation + Physical Android Device):** Download the artifact, verify `sha256sum -c SHA256SUMS.txt` and `apksigner verify --verbose --print-certs DompetDetective-v2.0.0-release.apk`, and execute `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` + `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md` with `adb logcat`.
5. **User (GitHub Actions — Public Release):** Only after all critical QA checks PASS (and without pushing new commits to `main`), run `.github/workflows/android-release-publish.yml` with `staging_run_id`, `staging_artifact_id`, `qa_tested_apk_sha256`, `qa_evidence_summary`, `device_qa_passed=true`, and `publish_github_release=true`.
