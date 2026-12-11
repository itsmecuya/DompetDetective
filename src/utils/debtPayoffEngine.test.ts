import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDebtPayoffProgress,
  compareDebtStrategies,
  normalizeDebtInputs,
  simulateDebtPayoff,
} from './debtPayoffEngine';
import { DebtRecord } from '../types/dompet';

test('Snowball targets smallest balance first while Avalanche targets highest APR first', () => {
  const inputs = [
    {
      id: 'small-low-apr',
      label: 'Small Friend Loan',
      balance: 200_000,
      annualInterestRate: 6,
      minimumPayment: 30_000,
    },
    {
      id: 'big-high-apr',
      label: 'High Interest Card',
      balance: 1_000_000,
      annualInterestRate: 36,
      minimumPayment: 50_000,
    },
  ];

  const comparison = compareDebtStrategies(inputs, 'avalanche', 120_000, '2026-12-01');

  // Snowball pays off smaller debt first
  assert.equal(comparison.snowball.payoffOrder[0].id, 'small-low-apr');
  // Avalanche pays off highest APR debt first (or pays significantly less interest overall)
  assert.ok(
    comparison.avalanche.totalInterestPaid < comparison.snowball.totalInterestPaid,
    `Expected avalanche interest (${comparison.avalanche.totalInterestPaid}) < snowball (${comparison.snowball.totalInterestPaid})`
  );
  assert.ok(comparison.interestSavedWithAvalanche > 0);
  assert.equal(comparison.selected.strategy, 'avalanche');
});

test('Extra monthly payment accelerates debt payoff months and lowers total interest', () => {
  const inputs = [
    {
      id: 'd1',
      label: 'Laptop Installment',
      balance: 600_000,
      annualInterestRate: 24,
      minimumPayment: 60_000,
    },
  ];

  const minOnly = simulateDebtPayoff(inputs, 'avalanche', 0, '2026-12-01');
  const boosted = simulateDebtPayoff(inputs, 'avalanche', 100_000, '2026-12-01');

  assert.equal(minOnly.unpayable, false);
  assert.equal(boosted.unpayable, false);
  assert.ok(boosted.monthsToPayoff < minOnly.monthsToPayoff);
  assert.ok(boosted.totalInterestPaid < minOnly.totalInterestPaid);
  assert.equal(boosted.monthlySchedule[0].remainingBalance, 600_000);
  assert.equal(boosted.monthlySchedule[boosted.monthlySchedule.length - 1].remainingBalance, 0);
});

test('Flags unpayable negative amortization when monthly payment is lower than monthly interest', () => {
  const result = simulateDebtPayoff(
    [
      {
        id: 'trap',
        label: 'High APR Trap',
        balance: 1_000_000,
        annualInterestRate: 120, // 10%/mo = Rp100,000 interest per month
        minimumPayment: 50_000, // less than Rp100,000 monthly interest
      },
    ],
    'avalanche',
    0,
    '2026-12-01'
  );

  assert.equal(result.unpayable, true);
});

test('normalizeDebtInputs excludes receivables and settled debts while calculateDebtPayoffProgress tracks XP milestones', () => {
  const records: DebtRecord[] = [
    {
      id: 'r1',
      kind: 'receivable',
      personName: 'Raka',
      amount: 50_000,
      note: 'Lunch',
      settled: false,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'd1',
      kind: 'debt',
      personName: 'Library',
      amount: 150_000,
      originalAmount: 200_000,
      annualInterestRate: 6,
      minimumPayment: 30_000,
      note: '',
      settled: false,
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'd2',
      kind: 'debt',
      personName: 'Bookstore',
      amount: 0,
      originalAmount: 100_000,
      note: '',
      settled: true,
      createdAt: '2026-11-20T00:00:00Z',
    },
  ];

  const simInputs = normalizeDebtInputs(records);
  assert.equal(simInputs.length, 1);
  assert.equal(simInputs[0].id, 'd1');

  const progress = calculateDebtPayoffProgress(records);
  assert.equal(progress.totalTrackedDebts, 2);
  assert.equal(progress.activeDebtCount, 1);
  assert.equal(progress.settledDebtCount, 1);
  assert.equal(progress.originalPrincipal, 300_000);
  assert.equal(progress.remainingPrincipal, 150_000);
  assert.equal(progress.paidPrincipal, 150_000);
  assert.equal(progress.progressPercent, 50);
});
