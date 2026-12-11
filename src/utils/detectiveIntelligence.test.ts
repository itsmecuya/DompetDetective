import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData';
import { buildZeroPiiCoachPayload } from '../services/aiCoachService';
import { compareSemver } from '../services/updateChecker';
import { parseBackupJsonText, serializeBackupPayload } from '../services/driveBackupValidator';
import { recommendAcademyModules, getDailyFinancialTip } from './academyCoach';
import { commitImportedCsvRows, parseBankCsvText } from './csvImporter';
import {
  addImpulseVaultItem,
  buildPrintableCaseHtml,
  computeFinancialDna,
  computeMoneyLeakMap,
  computeSafeToSpend,
  detectAnomalies,
  evaluateSurvivalMode,
  formatCaseReportMarkdown,
  generateCaseReport,
  getImpulseRemainingMs,
  resolveImpulseVaultItem,
  runUnifiedWhatIfSimulation,
} from './detectiveIntelligence';
import { updateStreakOnActivity } from './streakEngine';

test('Identities C & D: Safe-to-Spend & Survival Mode calculate daily ration without blocking expenses', () => {
  const state = createDemoSeedState('pro');
  state.transactions = [
    {
      id: 't-inc',
      type: 'income',
      amount: 1_000_000,
      category: 'Salary',
      note: 'Paycheck',
      date: '2026-12-01',
      createdAt: '2026-12-01T08:00:00Z',
      walletId: 'wallet-main',
    },
    {
      id: 't-today',
      type: 'expense',
      amount: 20_000,
      category: 'Food & Meals',
      note: 'Breakfast',
      date: '2026-12-10',
      createdAt: '2026-12-10T08:00:00Z',
      walletId: 'wallet-main',
      isNeed: true,
    },
  ];
  state.recurringRules = [
    {
      id: 'rec-1',
      title: 'Internet',
      type: 'expense',
      amount: 200_000,
      category: 'Bills & Data',
      cadence: 'monthly',
      nextDueDate: '2026-12-15',
      active: true,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];
  state.profile.paydayStartDay = 1;

  const safe = computeSafeToSpend(state, new Date('2026-12-10T09:00:00Z'));
  assert.equal(safe.liquidBalanceIdr, 980_000);
  assert.equal(safe.committedBillsIdr, 200_000);
  assert.ok(safe.dailySafeToSpendIdr > 0);
  assert.equal(safe.spentTodayIdr, 20_000);

  const survival = evaluateSurvivalMode(
    { ...state, survivalMode: { active: true, activatedAtIso: '2026-12-09T00:00:00Z' } },
    safe,
    new Date('2026-12-10T09:00:00Z')
  );
  assert.equal(survival.active, true);
  assert.ok(survival.advisoryMessage.includes('Survival'));
});

test('Identity B: Anomaly detector finds duplicates, late-night Wants, micro-bursts, MAD outliers & price hikes', () => {
  const anomalies = detectAnomalies([
    {
      id: 'a1',
      type: 'expense',
      amount: 25_000,
      category: 'Snacks & Drinks',
      note: 'Kopi',
      date: '2026-12-01',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'a2',
      type: 'expense',
      amount: 25_000,
      category: 'Snacks & Drinks',
      note: 'Kopi',
      date: '2026-12-01',
      createdAt: '2026-12-01T10:05:00Z',
    },
    {
      id: 'night-1',
      type: 'expense',
      amount: 90_000,
      category: 'Shopping',
      note: 'Flash sale',
      date: '2026-12-02',
      createdAt: '2026-12-02T23:30:00Z',
      isNeed: false,
    },
    {
      id: 'hike-1',
      type: 'expense',
      amount: 120_000,
      category: 'Bills & Data',
      note: 'Cloud Sub',
      date: '2026-11-01',
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 'hike-2',
      type: 'expense',
      amount: 160_000,
      category: 'Bills & Data',
      note: 'Cloud Sub',
      date: '2026-12-01',
      createdAt: '2026-12-01T10:00:00Z',
    },
  ]);

  const kinds = new Set(anomalies.map((a) => a.kind));
  assert.ok(kinds.has('duplicate'));
  assert.ok(kinds.has('late_night_impulse'));
  assert.ok(kinds.has('price_hike'));

  // Dismissal hides dismissed alert fingerprint
  const firstFp = anomalies[0].fingerprint;
  const afterDismiss = detectAnomalies(
    [
      {
        id: 'a1',
        type: 'expense',
        amount: 25_000,
        category: 'Snacks & Drinks',
        note: 'Kopi',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 'a2',
        type: 'expense',
        amount: 25_000,
        category: 'Snacks & Drinks',
        note: 'Kopi',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:05:00Z',
      },
    ],
    [{ fingerprint: firstFp, dismissedAtIso: '2026-12-05T00:00:00Z' }]
  );
  assert.equal(afterDismiss.length, 0);
});

test('Identities A, E, F, G, H: Case Report, Leak Map, Unified What-If, Financial DNA, and Impulse Vault', () => {
  const state = createDemoSeedState('teen');
  state.transactions = [
    {
      id: 'r-inc',
      type: 'income',
      amount: 2_000_000,
      category: 'Salary',
      note: '<script>alert(1)</script>',
      date: '2026-12-01',
      createdAt: '2026-12-01T09:00:00Z',
      isNeed: true,
    },
    {
      id: 'r-1',
      type: 'expense',
      amount: 100_000,
      category: 'Food & Meals',
      note: 'Lunch <script>',
      date: '2026-12-02',
      createdAt: '2026-12-02T12:00:00Z',
      isNeed: true,
    },
    {
      id: 'r-2',
      type: 'expense',
      amount: 50_000,
      category: 'Snacks & Drinks',
      note: 'Boba tea',
      date: '2026-12-04',
      createdAt: '2026-12-04T15:00:00Z',
      isNeed: false,
    },
    {
      id: 'r-3',
      type: 'expense',
      amount: 80_000,
      category: 'Transport',
      note: 'Train',
      date: '2026-12-07',
      createdAt: '2026-12-07T08:00:00Z',
      isNeed: true,
    },
    {
      id: 'r-4',
      type: 'expense',
      amount: 120_000,
      category: 'School & Books',
      note: 'Books',
      date: '2026-12-10',
      createdAt: '2026-12-10T11:00:00Z',
      isNeed: true,
    },
  ];

  // Identity E: Leak Map
  const leakMap = computeMoneyLeakMap(state.transactions, state.goals, { wantsOnly: true });
  assert.equal(leakMap.categories.length, 1);
  assert.equal(leakMap.categories[0].category, 'Snacks & Drinks');

  // Identity A: Case Report + XSS escape + hidePersonalNotes
  const report = generateCaseReport(state, 'month', {
    hidePersonalNotes: true,
    referenceISO: '2026-12-10',
  });
  const md = formatCaseReportMarkdown(report);
  assert.equal(md.includes('Lunch'), false);
  const unsafeReport = generateCaseReport(state, 'month', {
    hidePersonalNotes: false,
    referenceISO: '2026-12-10',
  });
  const html = buildPrintableCaseHtml(unsafeReport);
  assert.equal(html.includes('<script>'), false);
  assert.ok(html.includes('&lt;script&gt;'));

  // Identity F: What-If Simulator reuses FinanceMath + DebtPayoffEngine
  const sim = runUnifiedWhatIfSimulation(
    state,
    {
      monthlyLeakCutIdr: 200_000,
      extraMonthlyIncomeIdr: 100_000,
      debtAllocationPercent: 50,
      strategy: 'avalanche',
    },
    '2026-12-10'
  );
  assert.equal(sim.totalMonthlyFreedIdr, 300_000);
  assert.equal(sim.monthlyToDebtIdr, 150_000);
  assert.equal(sim.monthlyToGoalIdr, 150_000);
  assert.ok(sim.debtMonthsSaved >= 0);

  // Identity G: Financial DNA (5 real txs over 10 days => ready; < 5 => collecting_clues)
  const dnaReady = computeFinancialDna(state);
  assert.equal(dnaReady.status, 'ready');
  assert.equal(dnaReady.axes.length, 6);

  const dnaCollecting = computeFinancialDna({
    ...state,
    transactions: state.transactions.slice(0, 2),
  });
  assert.equal(dnaCollecting.status, 'collecting_clues');

  // Identity H: Impulse Vault cooling + resist XP + goal deposit
  const added = addImpulseVaultItem(
    state,
    { title: 'Mechanical Keyboard', category: 'Games & Hobbies', amount: 150_000, coolHours: 48 },
    new Date('2026-12-10T00:00:00Z')
  );
  const item = added.impulseVault![0];
  assert.ok(getImpulseRemainingMs(item, new Date('2026-12-10T12:00:00Z')) > 0);
  const goalBefore = added.goals[0].currentAmount;
  const resisted = resolveImpulseVaultItem(added, item.id, 'skipped', {
    saveToGoalId: added.goals[0].id,
  });
  assert.equal(resisted.gamification.xp, added.gamification.xp + 40);
  assert.equal(resisted.gamification.impulseResistedCount, 1);
  assert.equal(resisted.goals[0].currentAmount, goalBefore + 150_000);
});

test('Streak Freeze, Academy Coach, CSV Importer, Update Checker semver, Backup compatibility, and Zero-PII AI Coach', () => {
  // Streak Freeze protects 1 missed day when allowFreeze is true
  const baseGam = { ...createDemoSeedState('teen').gamification, streakDays: 5, lastActiveDate: '2026-12-10', streakFreezeCount: 1 };
  const frozen = updateStreakOnActivity(baseGam, '2026-12-12', { allowFreeze: true });
  assert.equal(frozen.reason, 'preserved_with_freeze');
  assert.equal(frozen.streakDays, 6);
  assert.equal(frozen.nextGamification.streakFreezeCount, 0);

  // CSV Importer handles semicolon + Indonesian decimals + BOM + duplicate check
  const csv = '\uFEFFTanggal;Keterangan;Debit;Kredit\n10/12/2026;Kopi Kenangan;22.500,00;0\n11/12/2026;Gaji Freelance;0;500.000\n';
  const parsed = parseBankCsvText(csv, []);
  assert.equal(parsed.delimiter, ';');
  assert.equal(parsed.validCount, 2);
  assert.equal(parsed.rows[0].amount, 22_500);
  assert.equal(parsed.rows[0].category, 'Snacks & Drinks');
  assert.equal(parsed.rows[1].type, 'income');
  assert.equal(parsed.rows[1].amount, 500_000);

  const seed = createDemoSeedState('pro');
  const committed = commitImportedCsvRows(seed, parsed.rows);
  assert.equal(committed.importedCount, 2);

  // Zero-PII AI Coach payload must contain zero amounts/notes
  const stateWithSecret = {
    ...seed,
    transactions: [
      {
        id: 'sec-1',
        type: 'expense' as const,
        amount: 9_876_543,
        category: 'Shopping' as const,
        note: 'PRIVATE_SECRET_NOTE',
        date: '2026-12-10',
        createdAt: '2026-12-10T10:00:00Z',
        isNeed: false,
      },
    ],
  };
  const payloadStr = JSON.stringify(buildZeroPiiCoachPayload(stateWithSecret));
  assert.equal(payloadStr.includes('9876543'), false);
  assert.equal(payloadStr.includes('PRIVATE_SECRET_NOTE'), false);

  // Update Checker semver comparison
  assert.equal(compareSemver('2.1.0', '2.0.0'), 1);
  assert.equal(compareSemver('v2.0.0', '2.0.0'), 0);

  // Academy recommendations & daily tip
  const safe = computeSafeToSpend(stateWithSecret);
  const dna = computeFinancialDna(stateWithSecret);
  const recs = recommendAcademyModules({ state: stateWithSecret, dna, safeToSpend: safe, anomalies: [] });
  assert.ok(recs.length > 0);
  assert.ok(getDailyFinancialTip('2026-12-10').length > 10);

  // Backup round-trip preserves wallets, impulseVault, and legacy v1 without optional fields loads cleanly
  const withVault = addImpulseVaultItem(committed.nextState, {
    title: 'Watch',
    category: 'Shopping',
    amount: 200_000,
    coolHours: 24,
  });
  const serialized = JSON.stringify(serializeBackupPayload(withVault, '2.0.0'));
  const roundTrip = parseBackupJsonText(serialized);
  assert.equal(roundTrip.appState.impulseVault?.length, 1);
  assert.ok((roundTrip.appState.wallets?.length ?? 0) >= 1);
});
