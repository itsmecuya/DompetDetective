# PROJECT_STATE — DOMPET DETECTIVE

Last Updated: 2026-12-11 (`DD-OFFICIAL-ANDROID-RELEASE-001` — Official keystore release signing, gated `.github/workflows/android-release.yml`, `docs/RELEASE_NOTES_v2.0.0.md`, and `docs/ANDROID_RELEASE_WORKFLOW.md` ready; no workflow triggered and no APK/tag/public release created)
Repository: `https://github.com/itsmecuya/DompetDetective` (branch `main`)

---

## 1. Current Project Condition
- **Web Companion & Offline PWA (`/`):** **COMPLETE & RELEASE CANDIDATE READY**
  - Phase 0–6 ledger, Financial Detective A–H, Safe-to-Spend & Survival Mode, Case Report & Suspicious Detector, Adaptive Academy, CSV Importer, Optional Zero-PII BYOK AI Coach, Workbox Offline PWA, `91/91` tests passing, and `21/21` responsive screenshots in `README.md`.
- **Android Native Companion (`/android/`):** **CI GREEN (`testDebugUnitTest` & `lintDebug` PASS) + OFFICIAL RELEASE PIPELINE READY; PENDING STAGING RUN & REAL-DEVICE QA**
  - **Baseline & Invariants Preserved:** Package `com.dompetdetective`, `versionCode = 200`, `versionName = "2.0.0"`, `minSdk = 26`, `compileSdk = 36`, `targetSdk = 36`, AGP `8.9.1`, Gradle `8.11.1` (SHA-256 verified), JDK `17`, Kotlin `2.0.21`, Room `2.6.1` (`version = 1`), and QRIS asset `qris_papsky.jpg` configuration intact.
  - **Official Release Signing & Pipeline (`DD-OFFICIAL-ANDROID-RELEASE-001`):**
    - `android/app/build.gradle.kts` configured with fail-closed `DD_RELEASE_KEYSTORE_PATH`, `DD_RELEASE_KEY_ALIAS`, `DD_RELEASE_KEY_PASSWORD`, and `DD_RELEASE_STORE_PASSWORD` env-var signing + `gradle.taskGraph.whenReady` `GradleException` guard (zero debug fallback on release, CI debug tests/lint unaffected).
    - `.github/workflows/android-release.yml` added as manual `workflow_dispatch` pipeline with preflight checks, temporary keystore decode & `if: always()` secure cleanup, `testDebugUnitTest` + `lintDebug` + `assembleRelease`, `apksigner verify` + cert parity check + `aapt2 dump badging`, `SHA256SUMS.txt` + `release-metadata.json` + rendered release notes, 30-day artifact upload, `WAITING FOR DEVICE QA` gate job, and `publish-github-release` job (`publish_github_release` default `false`, `device_qa_passed` default `false`).
    - Created [`docs/RELEASE_NOTES_v2.0.0.md`](../docs/RELEASE_NOTES_v2.0.0.md) and [`docs/ANDROID_RELEASE_WORKFLOW.md`](../docs/ANDROID_RELEASE_WORKFLOW.md).
- **GitHub Sync Status:** Uncommitted/unpushed intentionally per workspace rules (user pulls changes from AI Studio).

---

## 2. Lifecycle Status (`DONE` / `PENDING` / `BLOCKED` / `NEXT`)

### DONE
- Web/PWA implementation, `npx tsx --test src/**/*.test.ts` (**91/91 PASS**), `tsc --noEmit` (**PASS**), `vite build` (**PASS**), `eslint firestore.rules` (**PASS**), and `21/21` browser screenshots.
- Android Security & Play Protect static audit (`ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`, `ANDROID_RELEASE_SAFETY_CHECKLIST.md`).
- Android CI API 36 pipeline fixes (`DD-ANDROID-CI-FIX-001` .. `004`): `testDebugUnitTest` (**PASS**) and `lintDebug` (**PASS**).
- Manual real-device test preparation (`DD-ANDROID-DEVICE-TEST-PREP-001`): `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` (`DEV-01` .. `DEV-43` + `adb logcat` + failure evidence procedure).
- Official release signing & GitHub Release pipeline preparation (`DD-OFFICIAL-ANDROID-RELEASE-001`): `android/app/build.gradle.kts`, `.github/workflows/android-release.yml`, `docs/RELEASE_NOTES_v2.0.0.md`, `docs/ANDROID_RELEASE_WORKFLOW.md`.

### PENDING
- **Sync & Staging Release Run:** Pulling changes to GitHub `main` and triggering `.github/workflows/android-release.yml` manually with `device_qa_passed=false` & `publish_github_release=false` to build & verify the staged `DompetDetective-v2.0.0-release.apk` artifact using the GitHub Secrets keystore.
- **Physical Android Device & Play Protect QA:** Downloading the staged signed APK, verifying `SHA256SUMS.txt` + `apksigner verify`, sideloading onto a real Android device, and completing `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` + `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`.
- **Public GitHub Release Publish:** Re-running `.github/workflows/android-release.yml` with `device_qa_passed=true` & `publish_github_release=true` ONLY after real-device QA passes.

### BLOCKED
- **Release Signing, APK Generation & Device Testing inside AI Studio:** Container has no JDK 17, Android SDK, Gradle daemon, GitHub `DD_RELEASE_*` secrets, or physical Android device; signing and public release execution can occur only on GitHub Actions / trusted local workstation.

### NEXT
1. **User:** Pull Changes from AI Studio and push/sync to GitHub `main`.
2. **User (GitHub Actions — Staging Artifact):** Run `.github/workflows/android-release.yml` on `main` with `device_qa_passed=false` and `publish_github_release=false` (confirm `WAITING FOR DEVICE QA` artifact is produced).
3. **User (Trusted Workstation + Physical Android Device):** Download the artifact, verify `sha256sum -c SHA256SUMS.txt` and `apksigner verify --verbose --print-certs DompetDetective-v2.0.0-release.apk`, and execute `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` + `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md` with `adb logcat`.
4. **User (GitHub Actions — Public Release):** Only after all critical QA checks PASS, re-run `.github/workflows/android-release.yml` with `device_qa_passed=true` and `publish_github_release=true`.
