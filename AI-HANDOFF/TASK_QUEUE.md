# TASK_QUEUE — DOMPET DETECTIVE

| ID | Task | Platform | Status | Notes |
|---|---|---|---|---|
| 1 | Verify Phase 0–1 security and ledger parity | Both | **DONE** | Web tests pass; Room v1 & `DDENC2` parity intact |
| 2 | Build Detective engines and Drive sync | Both | **DONE** | Tombstone Schema v2, single-flight lock, Debt Snowball/Avalanche, Detective engines complete |
| 3 | Add Phase 3–6 simulators, Academy, Developer Profile, 12-locale parity & PWA | Web (+ Kotlin static parity) | **DONE** | All Phase 3–6 engines wired to real local ledger; `dist/manifest.webmanifest` & `dist/sw.js` verified |
| 4 | Harden Update Checker, capture 21/21 Web PWA screenshots, update docs & run RC-005 verification | Both | **DONE (Web RC)** | **91/91** `node:test`, `tsc --noEmit`, `eslint firestore.rules`, `vite build`, **21/21** responsive Web screenshots |
| 5 | Android Release Safety, Play Protect Readiness Audit, API 36 Baseline & Quota-Efficient CI (`DD-ANDROID-CI-FIX-001`..`004`) | Android | **DONE (CI PASS)** | API 36 `testDebugUnitTest` **PASS**, `lintDebug` **PASS**, AGP `8.9.1`, Gradle `8.11.1`, Edge-to-Edge, `network_security_config.xml`, `UpdateChecker` hardened |
| 6 | Final Real-Device Manual Test Preparation (`DD-ANDROID-DEVICE-TEST-PREP-001`) | Android (+ Web/PWA cross-check) | **DONE (Docs Ready) · PENDING DEVICE QA** | Created `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` (`DEV-01`..`DEV-43` + `logcat` + failure evidence procedure); physical device execution pending user |
| 7 | Official Keystore Signing & Public GitHub Release Pipeline (`DD-OFFICIAL-ANDROID-RELEASE-001`) | Android | **DONE (Pipeline & Docs Ready) · PENDING RELEASE RUN & DEVICE QA** | Fail-closed `DD_RELEASE_*` Gradle signing (`android/app/build.gradle.kts`), gated `.github/workflows/android-release.yml`, `docs/RELEASE_NOTES_v2.0.0.md`, `docs/ANDROID_RELEASE_WORKFLOW.md`; not triggered yet |
