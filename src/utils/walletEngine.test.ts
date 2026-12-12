import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData';
import {
  applyBudgetDelete,
  applyGoalDepositWithOptionalWalletTx,
  calculateEmergencyRunway,
  calculateGlobalBalance,
  calculateWalletBalance,
  deleteWalletSafely,
  evaluateBudgetAlerts,
  getCategoryExpensesForWindow,
  getDueRecurringRules,
  getPaydayCycleWindow,
  postDueRecurringRule,
  transferBetweenWallets,
  upsertGoalRecord,
  upsertRecurringRule,
  upsertWalletAccount,
} from './walletEngine';

test('Multi-wallet balances, transfers with fees, and safe wallet deletion enforce accounting invariants', () => {
  const base = createDemoSeedState('pro');
  base.transactions = [];
  base.transfers = [];
  base.wallets = [
    {
      id: 'w-cash',
      name: 'Cash',
      type: 'cash',
      initialBalanceIdr: 200_000,
      isDefault: true,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'w-bank',
      name: 'Bank',
      type: 'bank',
      initialBalanceIdr: 500_000,
      isDefault: false,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];

  assert.equal(calculateGlobalBalance(base), 700_000);

  // Reject transfer exceeding source wallet balance
  const tooBig = transferBetweenWallets(base, {
    fromWalletId: 'w-cash',
    toWalletId: 'w-bank',
    amount: 250_000,
    feeIdr: 2_500,
    date: '2026-12-05',
  });
  assert.equal(tooBig.success, false);
  assert.equal(tooBig.error, 'insufficient_balance');

  // Valid transfer deducts amount + fee from source and credits amount to target
  const transferred = transferBetweenWallets(base, {
    fromWalletId: 'w-bank',
    toWalletId: 'w-cash',
    amount: 100_000,
    feeIdr: 2_500,
    date: '2026-12-05',
    note: 'ATM withdrawal',
  });
  assert.equal(transferred.success, true);
  assert.equal(
    calculateWalletBalance(
      'w-bank',
      transferred.nextState.wallets!,
      transferred.nextState.transactions,
      transferred.nextState.transfers
    ),
    397_500
  );
  assert.equal(
    calculateWalletBalance(
      'w-cash',
      transferred.nextState.wallets!,
      transferred.nextState.transactions,
      transferred.nextState.transfers
    ),
    300_000
  );
  assert.equal(calculateGlobalBalance(transferred.nextState), 697_500);

  // Cannot delete default wallet
  const delDefault = deleteWalletSafely(transferred.nextState, 'w-cash');
  assert.equal(delDefault.deleted, false);
  assert.equal(delDefault.reason, 'default_wallet');

  // Empty unused wallet can be deleted safely with tombstone
  const added = upsertWalletAccount(transferred.nextState, {
    name: 'Temp Savings',
    type: 'savings',
    initialBalanceIdr: 0,
  });
  const tempWallet = added.wallets!.find((w) => w.name === 'Temp Savings')!;
  const delTemp = deleteWalletSafely(added, tempWallet.id);
  assert.equal(delTemp.deleted, true);
  assert.ok(delTemp.nextState.tombstones?.some((t) => t.kind === 'wallet' && t.id === tempWallet.id));
});

test('Split transactions, refund offsets, payday cycle window, and 80/100% budget alerts compute accurately', () => {
  const state = createDemoSeedState('teen');
  state.transactions = [
    {
      id: 'tx-split',
      type: 'expense',
      amount: 100_000,
      category: 'Food & Meals',
      note: 'Supermarket groceries + snacks',
      date: '2026-12-03',
      createdAt: '2026-12-03T10:00:00Z',
      splitItems: [
        { category: 'Food & Meals', amount: 70_000, isNeed: true },
        { category: 'Snacks & Drinks', amount: 30_000, isNeed: false },
      ],
    },
    {
      id: 'tx-refund',
      type: 'income',
      amount: 20_000,
      category: 'Other Income',
      note: 'Cashback voucher',
      date: '2026-12-04',
      createdAt: '2026-12-04T10:00:00Z',
      linkedExpenseId: 'tx-split',
    },
    {
      id: 'tx-transport',
      type: 'expense',
      amount: 105_000,
      category: 'Transport',
      note: 'Monthly pass',
      date: '2026-12-05',
      createdAt: '2026-12-05T10:00:00Z',
    },
  ];
  state.budgets = [
    { category: 'Food & Meals', limitAmount: 70_000 }, // net 56k / 70k => 80% warning
    { category: 'Transport', limitAmount: 100_000 }, // 105k / 100k => 105% over_100
  ];

  const cycle = getPaydayCycleWindow('2026-12-10', 25);
  assert.equal(cycle.startISO, '2026-11-25');
  assert.equal(cycle.endISO, '2026-12-24');

  const catSpend = getCategoryExpensesForWindow(state.transactions, '2026-12-01', '2026-12-31');
  assert.equal(catSpend['Food & Meals'], 56_000);
  assert.equal(catSpend['Snacks & Drinks'], 24_000);
  assert.equal(catSpend['Transport'], 105_000);

  const alerts = evaluateBudgetAlerts(state.budgets, state.transactions, 1, '2026-12-10');
  assert.equal(alerts[0].category, 'Transport');
  assert.equal(alerts[0].severity, 'over_100');
  assert.equal(alerts[1].category, 'Food & Meals');
  assert.equal(alerts[1].severity, 'warning_80');

  const afterBudgetDel = applyBudgetDelete(state, 'Transport');
  assert.equal(afterBudgetDel.budgets.length, 1);
  assert.ok(afterBudgetDel.tombstones?.some((t) => t.kind === 'budget' && t.id === 'Transport'));
});

test('Recurring bill rules post idempotently and Goal edits + wallet deposits work accurately', () => {
  const state = createDemoSeedState('pro');
  const beforeTxCount = state.transactions.length;

  const withRule = upsertRecurringRule(state, {
    title: 'Home Wi-Fi',
    type: 'expense',
    amount: 250_000,
    category: 'Bills & Data',
    cadence: 'monthly',
    nextDueDate: '2026-12-01',
    isNeed: true,
    active: true,
  });

  const due = getDueRecurringRules(withRule.recurringRules, '2026-12-10');
  assert.equal(due.length, 1);

  const posted = postDueRecurringRule(withRule, due[0].id, new Date('2026-12-10T08:00:00Z'));
  assert.equal(posted.transactions.length, beforeTxCount + 1);
  assert.equal(posted.recurringRules![0].nextDueDate, '2027-01-01');
  assert.equal(posted.recurringRules![0].lastPostedDate, '2026-12-01');

  // Re-posting before nextDueDate doesn't trigger until 2027-01-01
  assert.equal(getDueRecurringRules(posted.recurringRules, '2026-12-20').length, 0);

  // Goal edit & deposit with optional Savings Transfer ledger entry
  const edited = upsertGoalRecord(posted, {
    id: posted.goals[0].id,
    name: 'Pro Studio Headphones',
    targetAmount: 600_000,
    icon: 'headphones',
  });
  assert.equal(edited.goals[0].name, 'Pro Studio Headphones');

  const deposited = applyGoalDepositWithOptionalWalletTx(edited, {
    goalId: edited.goals[0].id,
    amount: 50_000,
    recordLedgerTransfer: true,
  });
  assert.equal(deposited.goals[0].currentAmount, edited.goals[0].currentAmount + 50_000);
  assert.equal(deposited.transactions[0].category, 'Savings Transfer');

  const runway = calculateEmergencyRunway(1_500_000, [], 500_000);
  assert.equal(runway.runwayMonths, 3);
  assert.equal(runway.status, 'solid');

  // Creating & editing custom milestones on goals preserves and updates them properly
  const withCustomMilestones = upsertGoalRecord(deposited, {
    name: 'Laptop Studio',
    targetAmount: 1_000_000,
    currentAmount: 200_000,
    icon: 'laptop',
    milestones: [
      { id: 'ms-1', title: 'DP Awal', targetAmount: 300_000 },
      { id: 'ms-2', title: 'Setengah Jalan', targetAmount: 500_000 },
      { id: 'ms-3', title: 'Lunas', targetAmount: 1_000_000 },
    ],
  });
  const createdCustomGoal = withCustomMilestones.goals[0];
  assert.equal(createdCustomGoal.milestones?.length, 3);
  assert.equal(createdCustomGoal.milestones?.[0].title, 'DP Awal');

  // Editing without overriding milestones retains existing ones
  const renamedGoalState = upsertGoalRecord(withCustomMilestones, {
    id: createdCustomGoal.id,
    name: 'Laptop Studio Pro',
    targetAmount: 1_000_000,
    icon: 'laptop',
  });
  assert.equal(renamedGoalState.goals[0].milestones?.length, 3);

  // Depositing moves currentAmount past first milestone
  const afterDeposit = applyGoalDepositWithOptionalWalletTx(renamedGoalState, {
    goalId: createdCustomGoal.id,
    amount: 150_000,
    recordLedgerTransfer: false,
  });
  assert.equal(afterDeposit.goals[0].currentAmount, 350_000);
});
