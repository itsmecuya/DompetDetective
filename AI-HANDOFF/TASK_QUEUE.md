# TASK_QUEUE — DOMPET DETECTIVE

| ID | Task | Platform | Status | Notes |
|---|---|---|---|---|
| 1 | Verify Phase 0–1 security and ledger parity | Both | **DONE** | Web tests pass; Room v1 & `DDENC2` parity intact |
| 2 | Build Detective engines and Drive sync | Both | **DONE** | Tombstone Schema v2, single-flight lock, Debt Snowball/Avalanche, Detective engines complete |
| 3 | Add Phase 3–6 simulators, Academy, Developer Profile, 12-locale parity & PWA | Web (+ Kotlin static parity) | **DONE** | All Phase 3–6 engines wired to real local ledger; `dist/manifest.webmanifest` & `dist/sw.js` verified |
| 4 | Harden Update Checker, capture 21/21 Web PWA screenshots, update docs & run RC-005 verification | Both | **DONE (Web RC) / BLOCKED (Android Gradle)** | **91/91** `node:test`, `tsc --noEmit`, `eslint firestore.rules`, `vite build`, **21/21** responsive Web screenshots, Android static audit pass; Android Gradle/emulator & Vercel CLI unavailable in container |
