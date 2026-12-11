# DD-P0-FIX-06-REPORT — Cross-Platform XP, Level Thresholds & Escape Room Parity

- **Task ID:** `DD-P0-FIX-06`
- **Priority:** `P0`
- **Scope:** Both (Android + Web)
- **Status:** `DONE` *(Web verified via node:test + tsc + vite build; Android JUnit 4 tests updated, pending local Windows Gradle verification)*

---

## 1. Changes
1. Aligned Android `FinanceMath.levelThresholds` cleanly to **`0 / 150 / 400 / 800 / 1400`** matching Web `DETECTIVE_LEVELS`, guarded `xp.coerceAtLeast(0)`, and centralized `DetectiveXpRules` (`TRANSACTION_XP = 15`, `GOAL_CREATE_XP = 25`, `GOAL_DEPOSIT_XP = 20`, `GOAL_HIT_XP = 60`, `CASE_SOLVED_XP = 30`, `ESCAPE_ROOM_FIRST_XP = 100`).
2. Updated `DompetViewModel.kt` to use `DetectiveXpRules` across transaction, goal, case, and escape room actions without mutating or reducing any stored user `realXp`.
3. Updated `FinanceMathTest.kt` (Android) and `src/utils/financeMath.test.ts` (Web).

## 2. Verification Status
- Web (`npx tsx --test src/**/*.test.ts`, `npm run lint`, `npm run build`): `PASS`
- Android (`FinanceMathTest.kt`): `PENDING LOCAL VERIFICATION` (`cd android && .\gradlew.bat testDebugUnitTest lintDebug`).
- Git Status: `No commit / No push` · APK Status: `No APK generated`.
