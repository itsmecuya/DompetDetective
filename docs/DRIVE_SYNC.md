# Google Drive Sync Architecture & Guide

Optional cloud sync uses **your own Google Drive** (`appDataFolder` / `drive.file`) so devices stay in sync without touching any developer database.

---

## 1. Least-Privilege OAuth Scopes

Dompet Detective requests ONLY:
- `https://www.googleapis.com/auth/drive.appdata` (hidden app data folder only readable by this app)
- `https://www.googleapis.com/auth/drive.file` (files explicitly created/opened by this app)

Dompet Detective **never** requests full `drive` read/write access across your personal Drive documents.

---

## 2. Two-Way Tombstone Merge (`src/services/driveSyncEngine.ts`)

1. **Single-Flight Lock:** Prevents overlapping uploads/downloads when tapping Sync rapidly.
2. **Pre-Merge Snapshot:** Captures a rollback snapshot locally before integrating remote Drive records.
3. **Deterministic Entity Merge:**
   - Wallets, transactions, transfers, budgets, goals, debts, recurring rules, and cooling vault items compare `updatedAtIso`.
   - Items deleted on one device emit `{ entityType, id, deletedAtIso }` tombstones so deleted entries are **not** resurrected on re-sync.
4. **Encryption Option:** Upload encrypted `DDENC2` envelopes into Drive so Google Drive hosts only ciphertext.

---

## 3. Disconnecting Safely

Disconnecting Google Drive in **Profile** clears only the browser access session token while keeping every record intact in your on-device **IndexedDB** / **Room** database.
