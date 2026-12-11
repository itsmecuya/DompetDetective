# DD-P0-SEC-01-REPORT — Phase 0 Security, IndexedDB Migration, Tombstones & Sync Lock

- **Task IDs Covered:** `DD-P0-01`, `DD-P0-03`, `DD-P0-04` *(Web Tombstones v2 + Android canonical SHA-256)*, `DD-P0-06` *(package cleanup)*
- **Status:** `DONE` *(Web verified live & tested; Android BackupSchemaValidator canonical SHA-256 test added pending Windows Gradle)*

---

## 1. Changes Implemented
1. **Least-Privilege Google Drive OAuth (`DD-P0-01`):**
   - Executed `remove_oauth` to prune 11 unused scopes from applet configuration.
   - Narrowed `src/firebase.ts` `DRIVE_SCOPES` strictly to `drive.file` and `drive.appdata`; separated identity-only sign-in (`googleIdentityProvider`) from progressive Drive authorization (`connectGoogleDrive()` / `includeDriveScopes`), wired in `FirebaseContext.tsx` and `DriveBackupPanel.tsx`.
2. **IndexedDB Primary Vault & Snapshot Storage (`DD-P0-03`):**
   - Migrated `src/storage/localDb.ts` primary vault (`primary_state`) and `pre_restore_snapshot` strictly to IndexedDB (`dompet_detective_idb`) with one-time legacy `localStorage` migration and cleanup, keeping `localStorage` fallback strictly when IndexedDB is unavailable.
3. **Single-Flight Sync Mutex (`DD-P0-03`):**
   - Added synchronous `actionLockRef` and `latestStateRef` in `src/components/DriveBackupPanel.tsx` so overlapping clicks cannot race or upload stale snapshots.
4. **Canonical Tombstone Non-Resurrection (`DD-P0-04` Web) & Canonical SHA-256 (`BackupSchemaValidator.kt`):**
   - Added `VaultTombstone` tracking on delete in `src/utils/streakEngine.ts` and `src/App.tsx`, `schemaVersion: 2` serializer/v1+v2 validator in `src/services/driveBackupValidator.ts`, and bidirectional tombstone propagation in `src/services/driveSyncEngine.ts`.
   - Updated Android `BackupSchemaValidator.kt` to accept both legacy raw digest and canonical key-sorted SHA-256 digest cleanly (`BackupSchemaValidatorTest.kt`).
5. **Unused Package Cleanup (`DD-P0-06` Web):**
   - Removed unused `@google/genai`, `express`, and `@types/express` from `package.json`.

## 2. Verification Results
- `npx --yes tsx --test src/**/*.test.ts`: **58/58 PASS**
- `npm run lint` (`tsc --noEmit`): **PASS**
- `npm run build` (`vite build`): **PASS**
- Headless Chromium QA (`http://localhost:3000?autostart=1`): **PASS** (`lsCleared: true`, `idbPresent: true`, 0 console errors/warnings).
- Android `BackupSchemaValidatorTest.kt`: `PENDING LOCAL VERIFICATION` (`cd android && .\gradlew.bat testDebugUnitTest lintDebug`).
