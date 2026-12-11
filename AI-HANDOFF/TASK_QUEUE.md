# TASK_QUEUE — DOMPET DETECTIVE

| ID | Task | Platform | Status | Notes |
|---|---|---|---|---|
| 1 | Verify Phase 0–1 security and ledger parity | Both | **DONE** | Web tests pass; Room v1 & `DDENC2` parity intact |
| 2 | Build Detective engines and Drive sync | Both | **DONE** | Tombstone Schema v2, single-flight lock, Debt Snowball/Avalanche, Detective engines complete |
| 3 | Add Phase 3–6 simulators, Academy, Developer Profile, 12-locale parity & PWA | Web (+ Kotlin static parity) | **DONE** | All Phase 3–6 engines wired to real local ledger; `dist/manifest.webmanifest` & `dist/sw.js` verified |
| 4 | Harden Update Checker, capture 21/21 Web PWA screenshots, update docs & run RC-005 verification | Both | **DONE (Web RC)** | **91/91** `node:test`, `tsc --noEmit`, `eslint firestore.rules`, `vite build`, **21/21** responsive Web screenshots |
| 5 | Android Release Safety, Play Protect Readiness Audit, API 36 Baseline, API 37 Compat & Quota-Efficient CI | Android | **DONE (Static/Config) · PENDING CI & DEVICE QA** | AGP `8.9.1`, Gradle `8.11.1`, `compileSdk/targetSdk = 36`, Edge-to-Edge insets, `network_security_config.xml`, `data_extraction_rules.xml`, `UpdateChecker.kt` hardened, `.github/workflows/android-verify.yml`, `ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`, `ANDROID_RELEASE_SAFETY_CHECKLIST.md`; Gradle CI & Play Protect device install pending push/manual run |
