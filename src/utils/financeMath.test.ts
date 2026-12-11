import test from 'node:test';
import assert from 'node:assert/strict';
import { formatIDR, parseIDRInput, validateAmount, validateGoalInput } from './currency';
import {
  calculateBalance,
  calculateGoalProgress,
  evaluateMascotExpression,
  getDetectiveLevel,
  simulateMoneyTimeMachine,
  summarizePeriod,
} from './financeMath';
import { SavingsGoal, Transaction } from '../types/dompet';

test('IDR formatting and parsing work accurately', () => {
  assert.equal(formatIDR(120000), 'Rp120.000');
  assert.equal(formatIDR(-25000), '-Rp25.000');
  assert.equal(parseIDRInput('Rp 50.000'), 50000);
  assert.equal(parseIDRInput('0'), null);
  assert.equal(validateAmount(-100).valid, false);
  assert.equal(validateAmount(15000).valid, true);
});

test('Goal input validation rejects empty names and invalid amounts', () => {
  assert.equal(validateGoalInput({ name: 'A', targetAmount: 100000, currentAmount: 0 }).valid, false);
  assert.equal(validateGoalInput({ name: 'Sepatu Baru', targetAmount: 0, currentAmount: 0 }).valid, false);
  assert.equal(validateGoalInput({ name: 'Sepatu Baru', targetAmount: 500000, currentAmount: 100000 }).valid, true);
});

test('Balance and period summaries compute accurately', () => {
  const txs: Transaction[] = [
    {
      id: '1',
      type: 'income',
      amount: 200000,
      category: 'Allowance',
      note: 'Weekly allowance',
      date: '2026-11-29',
      createdAt: '2026-11-29T08:00:00Z',
    },
    {
      id: '2',
      type: 'expense',
      amount: 25000,
      category: 'Snacks & Drinks',
      note: 'Martabak',
      date: '2026-11-29',
      createdAt: '2026-11-29T10:00:00Z',
    },
    {
      id: '3',
      type: 'expense',
      amount: 50000,
      category: 'School & Books',
      note: 'Notebook',
      date: '2026-11-20',
      createdAt: '2026-11-20T10:00:00Z',
    },
  ];

  assert.equal(calculateBalance(txs), 125000);
  const todaySummary = summarizePeriod(txs, 'today', '2026-11-29');
  assert.equal(todaySummary.income, 200000);
  assert.equal(todaySummary.expense, 25000);
  assert.equal(todaySummary.net, 175000);
});

test('Savings progress and Money Time Machine compute exact dates', () => {
  const goal: SavingsGoal = {
    id: 'g1',
    name: 'Sepeda Baru',
    targetAmount: 500000,
    currentAmount: 200000,
    icon: 'bicycle',
    createdAt: '2026-11-01T00:00:00Z',
  };
  const prog = calculateGoalProgress(goal);
  assert.equal(prog.percent, 40);
  assert.equal(prog.remaining, 300000);
  assert.equal(prog.completed, false);

  const scenarios = simulateMoneyTimeMachine(300000, 10000, '2026-11-29');
  assert.equal(scenarios.length, 3);
  assert.equal(scenarios[1].dailyAmount, 10000);
  assert.equal(scenarios[1].daysToGoal, 30);
  assert.equal(scenarios[1].estimatedDate, '2026-12-29');
});

test('Detective XP levels transition cleanly across all canonical thresholds', () => {
  assert.equal(getDetectiveLevel(0).level, 1);
  assert.equal(getDetectiveLevel(0).title, 'Rookie Detective');
  assert.equal(getDetectiveLevel(149).level, 1);
  assert.equal(getDetectiveLevel(150).level, 2);
  assert.equal(getDetectiveLevel(150).title, 'Junior Detective');
  assert.equal(getDetectiveLevel(400).level, 3);
  assert.equal(getDetectiveLevel(450).title, 'Smart Detective');
  assert.equal(getDetectiveLevel(800).level, 4);
  assert.equal(getDetectiveLevel(800).title, 'Senior Detective');
  assert.equal(getDetectiveLevel(1400).level, 5);
  assert.equal(getDetectiveLevel(1500).title, 'Master Detective');
  assert.equal(getDetectiveLevel(1500).nextLevelXp, null);
});

test('Mascot expression controller switches between celebrating, thinking, curious, and happy', () => {
  const reachedGoal: SavingsGoal = {
    id: 'g1',
    name: 'Buku Komik',
    targetAmount: 100000,
    currentAmount: 100000,
    icon: 'books',
    createdAt: '2026-11-01T00:00:00Z',
  };
  const activeGoal: SavingsGoal = {
    id: 'g2',
    name: 'Laptop Belajar',
    targetAmount: 3000000,
    currentAmount: 300000,
    icon: 'laptop',
    createdAt: '2026-11-01T00:00:00Z',
  };

  assert.equal(
    evaluateMascotExpression({
      balance: 250000,
      goals: [reachedGoal],
      monthlyIncome: 500000,
      monthlyExpense: 150000,
      mode: 'junior',
    }).mood,
    'celebrating'
  );

  assert.equal(
    evaluateMascotExpression({
      balance: 50000,
      goals: [activeGoal],
      monthlyIncome: 500000,
      monthlyExpense: 460000,
      mode: 'teen',
    }).mood,
    'thinking'
  );

  assert.equal(
    evaluateMascotExpression({
      balance: 400000,
      goals: [activeGoal],
      monthlyIncome: 800000,
      monthlyExpense: 200000,
      mode: 'teen',
    }).mood,
    'curious'
  );

  assert.equal(
    evaluateMascotExpression({
      balance: 2000000,
      goals: [activeGoal],
      monthlyIncome: 2500000,
      monthlyExpense: 500000,
      mode: 'pro',
    }).mood,
    'happy'
  );
});
