import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData.ts';
import {
  applyLocalBackupRestore,
  createPreRestoreSnapshotRecord,
  inspectLocalBackupText,
  prepareLocalBackupExport,
  previewLocalBackupRestore,
} from './localVaultTransfer.ts';

test('prepareLocalBackupExport & inspectLocalBackupText round-trip unencrypted vault JSON', async () => {
  const state = createDemoSeedState('pro');
  state.transactions = [
    {
      id: 'tx-local-1',
      type: 'expense',
      amount: 35000,
      category: 'Food & Meals',
      note: 'Nasi Goreng',
      date: '2026-12-05',
      isNeed: true,
      createdAt: '2026-12-05T10:00:00Z',
    },
  ];

  const exported = await prepareLocalBackupExport(state, '1.2.0', {
    encrypt: false,
    nowDate: new Date('2026-12-10T08:00:00Z'),
  });

  assert.equal(exported.encrypted, false);
  assert.equal(exported.fileName, 'dompet-detective-backup-20261210-0800.json');
  assert.equal(exported.selfTestVerified, true);

  const inspected = await inspectLocalBackupText(exported.content);
  assert.equal(inspected.status, 'ready');
  if (inspected.status === 'ready') {
    assert.equal(inspected.wasEncrypted, false);
    assert.equal(inspected.parsed.appState.transactions.length, 1);
    assert.equal(inspected.parsed.appState.transactions[0].note, 'Nasi Goreng');
  }
});

test('prepareLocalBackupExport encrypts DDENC2, runs self-test, prompts passphrase, and rejects wrong passphrase', async () => {
  const state = createDemoSeedState('teen');
  const exported = await prepareLocalBackupExport(state, '1.2.0', {
    encrypt: true,
    passphrase: 'DDVK-SAFE-TEST-9999-ABCD-1234',
    iterations: 10_000,
    nowDate: new Date('2026-12-10T08:30:00Z'),
  });

  assert.equal(exported.encrypted, true);
  assert.equal(exported.selfTestVerified, true);
  assert.match(exported.fileName, /\.encrypted\.json$/);

  const withoutPass = await inspectLocalBackupText(exported.content);
  assert.equal(withoutPass.status, 'needs_passphrase');

  const wrongPass = await inspectLocalBackupText(exported.content, 'wrong-key');
  assert.equal(wrongPass.status, 'error');
  if (wrongPass.status === 'error') {
    assert.equal(wrongPass.code, 'WRONG_PASSPHRASE_OR_TAMPERED');
  }

  const rightPass = await inspectLocalBackupText(
    exported.content,
    'DDVK-SAFE-TEST-9999-ABCD-1234'
  );
  assert.equal(rightPass.status, 'ready');
  if (rightPass.status === 'ready') {
    assert.equal(rightPass.wasEncrypted, true);
    assert.equal(rightPass.parsed.appState.profile.mode, 'teen');
  }
});

test('merge restore preserves non-conflicting local items and rollback snapshot preserves exact prior state', async () => {
  const localState = createDemoSeedState('pro');
  localState.transactions = [
    {
      id: 'tx-local-only',
      type: 'income',
      amount: 500000,
      category: 'Allowance',
      note: 'Local income',
      date: '2026-12-08',
      createdAt: '2026-12-08T09:00:00Z',
    },
  ];

  const incomingState = createDemoSeedState('pro');
  incomingState.transactions = [
    {
      id: 'tx-imported-1',
      type: 'expense',
      amount: 22000,
      category: 'Snacks & Drinks',
      note: 'Matcha',
      date: '2026-12-09',
      isNeed: false,
      createdAt: '2026-12-09T11:00:00Z',
    },
  ];

  const exported = await prepareLocalBackupExport(incomingState, '1.2.0', { encrypt: false });
  const inspected = await inspectLocalBackupText(exported.content);
  assert.equal(inspected.status, 'ready');
  if (inspected.status !== 'ready') return;

  const snapshot = createPreRestoreSnapshotRecord(localState, exported.fileName);
  const preview = previewLocalBackupRestore(localState, inspected.parsed, 'merge');
  assert.equal(preview.toAddCount, 1);
  assert.equal(preview.preservedLocalCount >= 1, true);

  const merged = applyLocalBackupRestore({
    localState,
    parsed: inspected.parsed,
    mode: 'merge',
  });

  assert.equal(merged.nextState.transactions.length, 2);
  assert.equal(snapshot.appState.transactions.length, 1);
  assert.equal(snapshot.appState.transactions[0].id, 'tx-local-only');
});
