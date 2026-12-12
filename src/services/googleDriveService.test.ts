import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData';
import { AppState, DebtRecord, SavingsGoal, Transaction } from '../types/dompet';
import {
  BackupValidationError,
  buildDriveBackupFileName,
  buildPrivacySafeBackupMetadata,
  parseBackupJsonText,
  sanitizeFirestoreDocId,
  serializeBackupPayload,
  validateAndNormalizeBackupPayload,
} from './driveBackupValidator';
import {
  createDriveBackup,
  downloadDriveBackup,
  DriveAuthError,
  DriveNetworkError,
  listDompetBackups,
  updateDriveBackup,
} from './googleDriveService';
import {
  appendSyncHistory,
  applyVaultMerge,
  computeVaultDiffPlan,
  previewRestoreFromBackup,
} from './driveSyncEngine';

function cloneState(s: AppState): AppState {
  return JSON.parse(JSON.stringify(s)) as AppState;
}

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-100',
    type: 'expense',
    amount: 25_000,
    category: 'Snacks & Drinks',
    note: 'Iced tea',
    date: '2026-12-01',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    isDemo: false,
    ...overrides,
  };
}

function makeGoal(overrides: Partial<SavingsGoal> = {}): SavingsGoal {
  return {
    id: 'goal-100',
    name: 'Laptop',
    targetAmount: 6_000_000,
    currentAmount: 1_500_000,
    icon: 'laptop',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
    isDemo: false,
    ...overrides,
  };
}

function makeDebt(overrides: Partial<DebtRecord> = {}): DebtRecord {
  return {
    id: 'debt-100',
    kind: 'debt',
    personName: 'Budi',
    amount: 100_000,
    originalAmount: 100_000,
    note: 'Shared dinner',
    settled: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    isDemo: false,
    ...overrides,
  };
}

test('Scenario 1: Creating a new backup serializes cleanly and uploads via Google Drive API', async () => {
  const seed = createDemoSeedState('teen');
  seed.driveSync = {
    lastBackupAtIso: '2026-11-29T00:00:00.000Z',
    history: [
      {
        id: 'h1',
        timestampIso: '2026-11-29T00:00:00.000Z',
        action: 'backup_create',
        status: 'success',
        addedCount: 1,
        updatedCount: 0,
        skippedCount: 0,
        conflictCount: 0,
        uploadedAfterSync: true,
        message: 'Earlier log',
      },
    ],
  };

  let capturedMethod = '';
  let capturedBody = '';
  const created = await createDriveBackup(
    'token-ok',
    seed,
    '1.0.0',
    'dompet-detective-backup-20261202-0800.json',
    {
      fetchFn: async (_url, init) => {
        capturedMethod = init?.method ?? '';
        capturedBody = String(init?.body ?? '');
        return new Response(
          JSON.stringify({
            id: 'file-new-1',
            name: 'dompet-detective-backup-20261202-0800.json',
            mimeType: 'application/json',
            modifiedTime: '2026-12-02T08:00:00.000Z',
            size: '4096',
          }),
          { status: 200 }
        );
      },
    }
  );

  assert.equal(capturedMethod, 'POST');
  assert.equal(created.id, 'file-new-1');
  assert.ok(capturedBody.includes('"format": "dompet-detective-backup"'));
  // Ensure transient local driveSync log history is not bloated inside cloud payload
  assert.equal(capturedBody.includes('Earlier log'), false);
});

test('Scenario 2: Listing Google Drive backups returns ordered metadata list', async () => {
  const files = await listDompetBackups('token-ok', {
    fetchFn: async (url, init) => {
      assert.ok(String(url).includes('drive/v3/files'));
      assert.equal((init?.headers as Record<string, string>)?.Authorization, 'Bearer token-ok');
      return new Response(
        JSON.stringify({
          files: [
            {
              id: 'f-2',
              name: 'dompet-detective-backup-20261202-0900.json',
              mimeType: 'application/json',
              modifiedTime: '2026-12-02T09:00:00.000Z',
              size: '5120',
            },
            {
              id: 'f-1',
              name: 'dompet-detective-backup-20261201-0900.json',
              mimeType: 'application/json',
              modifiedTime: '2026-12-01T09:00:00.000Z',
              size: '4096',
            },
          ],
        }),
        { status: 200 }
      );
    },
  });

  assert.equal(files.length, 2);
  assert.equal(files[0].id, 'f-2');
});

test('Scenario 3 & 11: Restoring a valid backup merges records non-destructively and preserves unrelated local records', async () => {
  const localState = createDemoSeedState('teen');
  localState.transactions = [
    makeTx({ id: 'tx-local-only', note: 'Local coffee', amount: 22_000 }),
  ];
  localState.goals = [makeGoal({ id: 'goal-local-only', name: 'Local Emergency' })];
  localState.debts = [makeDebt({ id: 'debt-local-only', personName: 'Siti' })];

  const cloudState = cloneState(localState);
  cloudState.transactions = [
    makeTx({ id: 'tx-cloud-1', note: 'Bookshop', amount: 85_000 }),
  ];
  cloudState.goals = [makeGoal({ id: 'goal-cloud-1', name: 'Camera' })];
  cloudState.debts = [];
  cloudState.gamification.xp = 420;

  const cloudPayloadText = JSON.stringify(
    serializeBackupPayload(cloudState, '1.0.0', '2026-12-02T07:00:00.000Z')
  );

  const downloaded = await downloadDriveBackup('token-ok', 'f-valid', {
    fetchFn: async () => new Response(cloudPayloadText, { status: 200 }),
  });

  const preview = previewRestoreFromBackup({
    localState,
    cloudState: downloaded.appState,
    cloudExportedAtIso: downloaded.exportedAtIso,
    mode: 'merge',
  });

  assert.equal(preview.toAddCount, 2); // tx-cloud-1 + goal-cloud-1
  assert.equal(preview.preservedLocalCount, 3); // tx-local-only + goal-local-only + debt-local-only
  assert.equal(preview.conflictCount, 0);

  const merged = applyVaultMerge({
    localState,
    cloudState: downloaded.appState,
    plan: preview.plan,
    mode: 'merge',
  });

  assert.equal(merged.nextState.transactions.length, 2);
  assert.ok(merged.nextState.transactions.some((t) => t.id === 'tx-local-only'));
  assert.ok(merged.nextState.transactions.some((t) => t.id === 'tx-cloud-1'));
  assert.equal(merged.nextState.goals.length, 2);
  assert.equal(merged.nextState.debts.length, 1);
  assert.equal(merged.nextState.debts[0].id, 'debt-local-only');
  assert.equal(merged.nextState.gamification.xp, 420);
});

test('Scenario 4: Restoring a backup containing duplicate record IDs skips duplicates without creating copies', () => {
  const localState = createDemoSeedState('pro');
  const sharedTx = makeTx({ id: 'tx-shared', amount: 40_000, note: 'Train pass' });
  const sharedGoal = makeGoal({ id: 'goal-shared', name: 'Headphones' });
  localState.transactions = [sharedTx];
  localState.goals = [sharedGoal];
  localState.debts = [];

  const cloudState = cloneState(localState);
  cloudState.transactions = [
    { ...sharedTx },
    makeTx({ id: 'tx-new-2', amount: 15_000, note: 'Snack' }),
  ];

  const preview = previewRestoreFromBackup({
    localState,
    cloudState,
    mode: 'merge',
  });

  // sharedTx + sharedGoal + 3 default budgets all match identically -> skipped duplicates
  assert.equal(preview.toAddCount, 1);
  assert.ok(preview.skippedDuplicateCount >= 2);
  assert.equal(preview.conflictCount, 0);

  const result = applyVaultMerge({
    localState,
    cloudState,
    plan: preview.plan,
    mode: 'merge',
  });

  assert.equal(
    result.nextState.transactions.filter((t) => t.id === 'tx-shared').length,
    1
  );
  assert.equal(result.nextState.transactions.length, 2);
});

test('Scenario 5: Restoring corrupt, non-JSON, or tampered record files aborts cleanly without mutating local data', async () => {
  assert.throws(() => parseBackupJsonText(''), BackupValidationError);
  assert.throws(() => parseBackupJsonText('{corrupt-json'), BackupValidationError);

  await assert.rejects(
    () =>
      downloadDriveBackup('token-ok', 'corrupt-id', {
        fetchFn: async () => new Response('<html>502 Bad Gateway</html>', { status: 200 }),
      }),
    BackupValidationError
  );

  assert.throws(
    () =>
      validateAndNormalizeBackupPayload({
        format: 'dompet-detective-backup',
        schemaVersion: 1,
        appState: {
          profile: { nickname: 'Detective', mode: 'teen' },
          transactions: [
            { id: 'bad-tx', type: 'expense', amount: -5000, category: 'Shopping', date: '2026-12-01' },
          ],
          goals: [],
          budgets: [],
          debts: [],
          gamification: {},
        },
      }),
    BackupValidationError
  );
});

test('Scenario 6: Network disconnect during list/download/upload fails cleanly with DriveNetworkError', async () => {
  await assert.rejects(
    () =>
      downloadDriveBackup('token-ok', 'f-1', {
        fetchFn: async () => {
          throw new TypeError('Failed to fetch');
        },
      }),
    DriveNetworkError
  );

  await assert.rejects(
    () =>
      listDompetBackups('token-ok', {
        fetchFn: async () => {
          throw new TypeError('NetworkError when attempting to fetch resource.');
        },
      }),
    DriveNetworkError
  );
});

test('Scenario 7: Repeated manual sync is strictly idempotent and never duplicates records', async () => {
  const localState = createDemoSeedState('teen');
  localState.transactions = [makeTx({ id: 'tx-1', amount: 30_000 })];
  localState.goals = [makeGoal({ id: 'goal-1' })];
  localState.debts = [makeDebt({ id: 'debt-1' })];
  localState.driveSync = {
    lastSyncAtIso: '2026-12-02T01:00:00.000Z',
    history: [],
  };

  const cloudState = cloneState(localState);

  // Sync round 1
  const plan1 = computeVaultDiffPlan({
    localState,
    cloudState,
    lastSyncAtIso: localState.driveSync.lastSyncAtIso,
    purpose: 'sync',
  });
  assert.equal(plan1.conflicts.length, 0);
  assert.equal(plan1.localChanged, false);
  assert.equal(plan1.needsCloudUpload, false);

  const res1 = applyVaultMerge({ localState, cloudState, plan: plan1, mode: 'merge' });

  // Sync round 2 on result
  const plan2 = computeVaultDiffPlan({
    localState: res1.nextState,
    cloudState,
    lastSyncAtIso: '2026-12-02T02:00:00.000Z',
    purpose: 'sync',
  });
  assert.equal(plan2.conflicts.length, 0);
  assert.equal(plan2.localChanged, false);
  assert.equal(plan2.needsCloudUpload, false);

  const res2 = applyVaultMerge({
    localState: res1.nextState,
    cloudState,
    plan: plan2,
    mode: 'merge',
  });
  assert.equal(res2.nextState.transactions.length, 1);
  assert.equal(res2.nextState.goals.length, 1);
  assert.equal(res2.nextState.debts.length, 1);
});

test('Scenario 8: Local vs Cloud conflict detection prevents silent overwrite and applies explicit user choice', async () => {
  const lastSyncIso = '2026-12-02T05:00:00.000Z';

  const localState = createDemoSeedState('pro');
  localState.transactions = [
    makeTx({
      id: 'tx-conflict-1',
      amount: 75_000,
      note: 'Edited on phone',
      updatedAt: '2026-12-02T06:10:00.000Z',
    }),
  ];
  localState.goals = [];
  localState.debts = [];
  localState.driveSync = { lastSyncAtIso: lastSyncIso, history: [] };

  const cloudState = cloneState(localState);
  cloudState.transactions = [
    makeTx({
      id: 'tx-conflict-1',
      amount: 92_000,
      note: 'Edited on laptop',
      updatedAt: '2026-12-02T06:20:00.000Z',
    }),
  ];

  const plan = computeVaultDiffPlan({
    localState,
    cloudState,
    lastSyncAtIso: lastSyncIso,
    purpose: 'sync',
  });

  // Both edited after lastSyncIso -> MUST surface conflict, never silently overwrite!
  assert.equal(plan.conflicts.length, 1);
  assert.equal(plan.conflicts[0].conflictKey, 'transaction:tx-conflict-1');

  // Case A: User chooses Cloud version
  const cloudWin = applyVaultMerge({
    localState,
    cloudState,
    plan,
    resolutions: { 'transaction:tx-conflict-1': 'cloud' },
  });
  assert.equal(cloudWin.nextState.transactions[0].amount, 92_000);
  assert.equal(cloudWin.nextState.transactions[0].note, 'Edited on laptop');

  // Case B: User chooses Local version -> flags needsCloudUpload so Drive gets updated
  const localWin = applyVaultMerge({
    localState,
    cloudState,
    plan,
    resolutions: { 'transaction:tx-conflict-1': 'local' },
  });
  assert.equal(localWin.nextState.transactions[0].amount, 75_000);
  assert.equal(localWin.nextState.transactions[0].note, 'Edited on phone');
  assert.equal(localWin.needsCloudUpload, true);

  let patchCalled = false;
  await updateDriveBackup('token-ok', 'f-conflict', localWin.nextState, '1.0.0', 'sync.json', {
    fetchFn: async (_url, init) => {
      patchCalled = init?.method === 'PATCH';
      return new Response(
        JSON.stringify({
          id: 'f-conflict',
          name: 'sync.json',
          mimeType: 'application/json',
          modifiedTime: '2026-12-02T06:25:00.000Z',
        }),
        { status: 200 }
      );
    },
  });
  assert.equal(patchCalled, true);
});

test('Scenario 9: Expired or revoked Google token (401/403) throws DriveAuthError cleanly', async () => {
  await assert.rejects(
    () =>
      listDompetBackups('expired-token', {
        fetchFn: async () => new Response('Unauthorized', { status: 401 }),
      }),
    DriveAuthError
  );

  await assert.rejects(
    () =>
      downloadDriveBackup('revoked-token', 'f-1', {
        fetchFn: async () => new Response('Forbidden', { status: 403 }),
      }),
    DriveAuthError
  );
});

test('Scenario 10: Cancelling restore before confirmation records audit history without modifying financial records', () => {
  const localState = createDemoSeedState('teen');
  localState.transactions = [makeTx({ id: 'tx-keep-me', amount: 55_000 })];

  // Simulating cancellation path before applyVaultMerge is ever invoked
  const nextHistoryState = appendSyncHistory(localState.driveSync, {
    action: 'restore_merge',
    status: 'cancelled',
    fileId: 'f-99',
    fileName: 'backup.json',
    message: 'Cancelled',
  });

  assert.equal(localState.transactions.length, 1);
  assert.equal(localState.transactions[0].id, 'tx-keep-me');
  assert.equal(nextHistoryState.history[0].status, 'cancelled');
});

test('Scenario 12: Legacy v1 backup omitting newer optional fields restores cleanly', () => {
  const legacyPayload = {
    format: 'dompet-detective-backup',
    schemaVersion: 1,
    exportedAtIso: '2025-10-01T10:00:00.000Z',
    appVersion: '0.9.0',
    appState: {
      profile: {
        nickname: 'Legacy Detective',
        mode: 'junior',
        onboarded: true,
        theme: 'light',
        autoBackupEnabled: false,
      },
      transactions: [
        {
          id: 'legacy-tx-1',
          type: 'income',
          amount: 50_000,
          category: 'Pocket Money',
          note: 'Grandma gift',
          date: '2025-10-01',
          // missing updatedAt, createdAt, isNeed, isDemo
        },
      ],
      goals: [
        {
          id: 'legacy-goal-1',
          name: 'Bicycle',
          targetAmount: 800_000,
          currentAmount: 200_000,
          icon: 'bicycle',
          // missing createdAt, updatedAt, targetDate
        },
      ],
      budgets: [{ category: 'Snacks & Drinks', limitAmount: 75_000 }],
      // missing debts array, supportPreferences, driveSync
      gamification: {
        xp: 120,
        streakDays: 2,
        lastActiveDate: '2025-10-01',
        // missing solvedCaseIds, completedQuizIds, missions, badges, debtStrategyBonusClaimed
      },
    },
  };

  const parsed = parseBackupJsonText(JSON.stringify(legacyPayload));
  assert.equal(parsed.appState.profile.nickname, 'Legacy Detective');
  assert.equal(parsed.appState.transactions.length, 1);
  assert.equal(parsed.appState.transactions[0].id, 'legacy-tx-1');
  assert.equal(parsed.appState.debts.length, 0);
  assert.equal(parsed.appState.gamification.xp, 120);
  assert.ok(parsed.appState.gamification.missions.length > 0);
  assert.ok(parsed.appState.gamification.badges.length > 0);
});

import { applyTransactionDeleteToState, upsertTombstone } from '../utils/streakEngine';
import fs from 'node:fs';
import path from 'node:path';

test('Privacy-safe Firestore metadata and filename helpers remain compliant', () => {
  const seed = createDemoSeedState('pro');
  const meta = buildPrivacySafeBackupMetadata(
    'uid-123',
    'drive/file:id*1',
    'dompet-detective-backup-20261130.json',
    seed,
    '1.0.0'
  );

  assert.equal(meta.ownerId, 'uid-123');
  assert.match(meta.id, /^[a-zA-Z0-9_.-]+$/);
  const rawJson = JSON.stringify(meta);
  assert.equal(rawJson.includes('amount'), false);
  assert.equal(rawJson.includes('balance'), false);
  assert.equal(sanitizeFirestoreDocId('file/with spaces?and#bad!chars').length > 0, true);
  assert.equal(
    buildDriveBackupFileName(new Date('2026-11-30T10:05:00Z')),
    'dompet-detective-backup-20261130-1005.json'
  );
});

test('Scenario 13: Deletion tombstones prevent resurrection across 2-way sync and let newer edits win', () => {
  const baseState = createDemoSeedState('teen');
  const sharedTx = makeTx({
    id: 'tx-deleted-sync',
    amount: 35_000,
    updatedAt: '2026-12-01T10:00:00.000Z',
  });
  baseState.transactions = [sharedTx];
  baseState.goals = [];
  baseState.debts = [];

  const cloudStale = cloneState(baseState);

  // Device A deletes tx at 12:00 UTC -> records tombstone
  const deviceAAfterDelete = applyTransactionDeleteToState(
    cloneState(baseState),
    'tx-deleted-sync',
    new Date('2026-12-01T12:00:00.000Z')
  );
  assert.equal(deviceAAfterDelete.transactions.length, 0);
  assert.equal(deviceAAfterDelete.tombstones?.length, 1);

  const planA = computeVaultDiffPlan({
    localState: deviceAAfterDelete,
    cloudState: cloudStale,
    lastSyncAtIso: '2026-12-01T11:00:00.000Z',
    purpose: 'sync',
  });
  assert.equal(planA.toAddTransactions.length, 0);
  assert.equal(planA.needsCloudUpload, true);

  const mergedA = applyVaultMerge({
    localState: deviceAAfterDelete,
    cloudState: cloudStale,
    plan: planA,
    mode: 'merge',
  });
  assert.equal(mergedA.nextState.transactions.length, 0);
  assert.equal(mergedA.nextState.tombstones?.length, 1);

  // Round-trip serialized payload v2 keeps tombstones intact
  const payloadV2Text = JSON.stringify(
    serializeBackupPayload(mergedA.nextState, '1.1.0', '2026-12-01T12:05:00.000Z')
  );
  const parsedV2 = parseBackupJsonText(payloadV2Text);
  assert.equal(parsedV2.appState.tombstones?.length, 1);

  // Device B (still holds unmodified tx-deleted-sync) syncs with cloud v2 -> deletes local copy
  const deviceB = cloneState(baseState);
  const planB = computeVaultDiffPlan({
    localState: deviceB,
    cloudState: parsedV2.appState,
    lastSyncAtIso: '2026-12-01T11:00:00.000Z',
    purpose: 'sync',
  });
  assert.deepEqual(planB.toDeleteLocalTransactionIds, ['tx-deleted-sync']);
  const mergedB = applyVaultMerge({
    localState: deviceB,
    cloudState: parsedV2.appState,
    plan: planB,
    mode: 'merge',
  });
  assert.equal(mergedB.nextState.transactions.length, 0);

  // Device C edited the same record strictly AFTER deletion (13:00 UTC) -> edit wins and prunes tombstone
  const deviceC = cloneState(baseState);
  deviceC.transactions[0].amount = 42_000;
  deviceC.transactions[0].updatedAt = '2026-12-01T13:00:00.000Z';
  deviceC.tombstones = upsertTombstone([], 'goal', 'goal-unrelated', '2026-12-01T11:30:00.000Z');

  const planC = computeVaultDiffPlan({
    localState: deviceC,
    cloudState: parsedV2.appState,
    lastSyncAtIso: '2026-12-01T11:00:00.000Z',
    purpose: 'sync',
  });
  assert.equal(planC.toDeleteLocalTransactionIds.length, 0);
  assert.equal(planC.preservedLocalTransactionIds.includes('tx-deleted-sync'), true);
  const mergedC = applyVaultMerge({
    localState: deviceC,
    cloudState: parsedV2.appState,
    plan: planC,
    mode: 'merge',
  });
  assert.equal(mergedC.nextState.transactions.length, 1);
  assert.equal(mergedC.nextState.transactions[0].amount, 42_000);
  assert.equal(
    mergedC.nextState.tombstones?.some((t) => t.id === 'tx-deleted-sync'),
    false
  );
  assert.equal(
    mergedC.nextState.tombstones?.some((t) => t.id === 'goal-unrelated'),
    true
  );
});

test('Scenario 14: Google Drive OAuth config uses least-privilege scopes and progressive consent', () => {
  const firebaseSource = fs.readFileSync(path.resolve('src/firebase.ts'), 'utf8');
  assert.ok(firebaseSource.includes('https://www.googleapis.com/auth/drive.file'));
  assert.ok(firebaseSource.includes('https://www.googleapis.com/auth/drive.appdata'));
  assert.equal(firebaseSource.includes("https://www.googleapis.com/auth/drive'"), false);
  assert.equal(firebaseSource.includes('mail.google.com'), false);
  assert.equal(firebaseSource.includes('gmail'), false);
  assert.equal(firebaseSource.includes('spreadsheets'), false);
  assert.ok(firebaseSource.includes('includeDriveScopes'));
});

test('Scenario 15: Custom goal milestones survive backup normalization and trigger sync diff detection', () => {
  const local = createDemoSeedState('pro');
  local.goals = [
    makeGoal({
      id: 'goal-ms-1',
      targetAmount: 1_000_000,
      currentAmount: 250_000,
      milestones: [
        { id: 'm1', title: 'Booking Fee', targetAmount: 250_000 },
        { id: 'm2', title: 'Full Kit', targetAmount: 1_000_000 },
      ],
    }),
  ];

  const json = JSON.stringify(serializeBackupPayload(local, '2.0.0'));
  const parsed = parseBackupJsonText(json);
  assert.equal(parsed.appState.goals[0].milestones?.length, 2);
  assert.equal(parsed.appState.goals[0].milestones?.[0].title, 'Booking Fee');

  const cloudEdited = cloneState(parsed.appState);
  cloudEdited.goals[0].milestones = [
    { id: 'm1', title: 'Booking Fee', targetAmount: 300_000 },
    { id: 'm2', title: 'Full Kit', targetAmount: 1_000_000 },
  ];
  cloudEdited.goals[0].updatedAt = '2026-12-03T10:00:00.000Z';

  const diff = computeVaultDiffPlan({
    localState: local,
    cloudState: cloudEdited,
    purpose: 'sync',
  });
  assert.equal(diff.conflicts.length + diff.toUpdateGoals.length, 1);
});
