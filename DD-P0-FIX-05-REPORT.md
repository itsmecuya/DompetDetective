# DD-P0-FIX-05-REPORT — Android Transaction `createdAtIso` Preservation

- **Task ID:** `DD-P0-FIX-05`
- **Priority:** `P0`
- **Scope:** Android Only
- **Status:** `DONE` *(Code & 3 JUnit 4 unit tests complete; local Windows Gradle verification pending)*

---

## 1. Changes
1. Extracted pure save planner `android/app/src/main/java/com/dompetdetective/domain/TransactionSavePlanner.kt` which validates inputs (`amountIdr > 0`, `type`, `categoryKey`, `walletId`) and strictly preserves `existingTx.createdAtIso` when updating an existing transaction ID.
2. Wired `DompetViewModel.saveTransaction` to load `existingTx` and execute via `TransactionSavePlanner.planSave(...)`.
3. Added 3 JUnit 4 tests in `android/app/src/test/java/com/dompetdetective/domain/EditTransactionPreservesCreatedAtTest.kt`.

## 2. Verification Status
- Android JUnit 4 (`EditTransactionPreservesCreatedAtTest.kt`, 3 tests): `PENDING LOCAL VERIFICATION` (`cd android && .\gradlew.bat testDebugUnitTest lintDebug`).
- Git Status: `No commit / No push` · APK Status: `No APK generated`.
