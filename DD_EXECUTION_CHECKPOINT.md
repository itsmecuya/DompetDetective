# DD_EXECUTION_CHECKPOINT — Dompet Detective

**Execution Stream:** `DD-MASTER-EXECUTION-002`  
**Last Completed Task:** `DD-P0-SEC-01` (Phase 0 Stabilization, OAuth Narrowing, IndexedDB Migration, Web Tombstones, Single-Flight Sync Lock, Canonical SHA-256, Package Cleanup)  
**Next Task:** `DD-P0-05` / Phase 1 Encryption (`AES-256-GCM` + `PBKDF2-HMAC-SHA256`, `DDENC2`) & Phase 1 Core Parity (`DD-P1-*`)  
**Sync Protocol:** Commit & push are NOT executed automatically by AI Studio; user pulls changes cleanly between checkpoints.  
**APK Policy:** NEVER run `assembleDebug` / `assembleRelease` or trigger APK build workflows inside AI Studio.

---

## 1. Completed Checkpoints

| Task ID | Scope | Status | Verification Summary | Report |
|---|---|---|---|---|
| `DD-P0-FIX-01` | Web Mission Claim Guard | `DONE` | 44/44 `node:test`, `npm run lint`, `npm run build`, live Chromium E2E pass | `DD-P0-FIX-01-REPORT.md` |
| `DD-P0-FIX-02` | Web Auto-Streak | `DONE` | 56/56 `node:test`, `npm run lint`, `npm run build`, live Chromium E2E pass | `DD-P0-FIX-02-REPORT.md` |
| `DD-P0-FIX-03` | Android Mission Claim Guard (hardened with Room rollback) | `DONE` *(Android test run pending on Windows)* | 10 JUnit 4 tests in `MissionClaimGuardTest.kt` | `DD-P0-FIX-03-REPORT.md` |
| `DD-P0-FIX-04` | Android Auto-Streak | `DONE` *(Android test run pending on Windows)* | 7 JUnit 4 tests in `StreakEngineTest.kt` | `DD-P0-FIX-04-REPORT.md` |
| `DD-P0-FIX-05` | Android `createdAtIso` Preservation on Tx Edit | `DONE` *(Android test run pending on Windows)* | 3 JUnit 4 tests in `EditTransactionPreservesCreatedAtTest.kt` | `DD-P0-FIX-05-REPORT.md` |
| `DD-P0-FIX-06` | Cross-Platform XP, Level Thresholds (`0/150/400/800/1400`) & Escape Room XP Parity | `DONE` *(Web pass; Android pending on Windows)* | Web `financeMath.test.ts` PASS + Android `FinanceMathTest.kt` updated | `DD-P0-FIX-06-REPORT.md` |
| `DD-P0-SEC-01` | OAuth Scope Narrowing (`drive.file` + `drive.appdata`), IndexedDB Primary Storage, Single-Flight Sync Lock, Web Tombstones (v2), Android Canonical SHA-256, Unused Deps Cleanup | `DONE` *(Web verified live; Android test pending)* | **58/58 `node:test` PASS**, `npm run lint` PASS, `npm run build` PASS, Headless Chromium E2E (`idbPresent: true`, `lsCleared: true`, 0 console errors) | `DD-P0-SEC-01-REPORT.md` |

---

## 2. Guardrails Locked In

- **Room Schema (`version = 1`):** Deliberately preserved untouched without schema bump/migration until explicit migration design & user approval if/when Android Room schema v2 is needed.
- **v1 Backup Backward Compatibility:** Maintained 100% across both Web (`schemaVersion: 1 | 2`) and Android (`BackupSchemaValidator` accepts legacy raw digest and canonical key-sorted SHA-256).
- **Zero Financial PII on Developer Servers & Cost Rp0:** Firebase/Firestore only receives anonymized metadata counts and non-PII profile fields.
- **Windows Gradle Command (Non-APK):**
  ```powershell
  cd android
  .\gradlew.bat testDebugUnitTest lintDebug
  ```
