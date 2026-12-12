import { createDefaultWallets } from '../data/seedData';
import {
  AppState,
  CategoryBudget,
  DreamIconType,
  ExpenseCategory,
  GoalMilestone,
  RecurringRule,
  SavingsGoal,
  Transaction,
  WalletAccount,
  WalletTransfer,
  WalletType,
} from '../types/dompet';
import { addDaysISO, getTodayISO, normalizeGoalMilestones } from './financeMath';
import { applyTransactionSaveToState, clearTombstone, upsertTombstone } from './streakEngine';

export interface PaydayCycleWindow {
  paydayStartDay: number;
  startISO: string;
  endISO: string;
  daysElapsed: number;
  daysRemaining: number;
  totalDays: number;
}

export interface BudgetAlertStatus {
  category: ExpenseCategory;
  spent: number;
  limitAmount: number;
  ratioPercent: number;
  severity: 'safe' | 'warning_80' | 'over_100';
}

export interface EmergencyRunwaySummary {
  liquidBalanceIdr: number;
  monthlyBurnIdr: number;
  runwayMonths: number;
  status: 'critical' | 'building' | 'solid';
}

export function getEffectiveWallets(state: Pick<AppState, 'wallets'>): WalletAccount[] {
  if (Array.isArray(state.wallets) && state.wallets.length > 0) {
    return state.wallets;
  }
  return [createDefaultWallets()[0]];
}

export function getDefaultWalletId(state: Pick<AppState, 'wallets'>): string {
  const wallets = getEffectiveWallets(state);
  return wallets.find((w) => w.isDefault)?.id ?? wallets[0].id;
}

export function calculateWalletBalance(
  walletId: string,
  wallets: WalletAccount[],
  transactions: Transaction[],
  transfers: WalletTransfer[] = []
): number {
  const wallet = wallets.find((w) => w.id === walletId);
  if (!wallet) return 0;

  const fallbackWalletId = wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id;
  let balance = Math.round(wallet.initialBalanceIdr || 0);

  for (const tx of transactions) {
    const effectiveWalletId = tx.walletId ?? fallbackWalletId;
    if (effectiveWalletId !== walletId) continue;
    if (tx.type === 'income') {
      balance += tx.amount;
    } else {
      balance -= tx.amount;
    }
  }

  for (const tr of transfers) {
    if (tr.fromWalletId === walletId) {
      balance -= tr.amount + (tr.feeIdr || 0);
    }
    if (tr.toWalletId === walletId) {
      balance += tr.amount;
    }
  }

  return balance;
}

export function calculateGlobalBalance(state: Pick<AppState, 'wallets' | 'transactions' | 'transfers'>): number {
  const wallets = getEffectiveWallets(state);
  return wallets.reduce(
    (sum, w) => sum + calculateWalletBalance(w.id, wallets, state.transactions, state.transfers ?? []),
    0
  );
}

export function calculateLiquidBalance(state: Pick<AppState, 'wallets' | 'transactions' | 'transfers'>): number {
  const wallets = getEffectiveWallets(state);
  const liquid = wallets
    .filter((w) => w.type !== 'savings')
    .reduce(
      (sum, w) => sum + calculateWalletBalance(w.id, wallets, state.transactions, state.transfers ?? []),
      0
    );
  return liquid;
}

export function upsertWalletAccount(
  state: AppState,
  input: {
    id?: string;
    name: string;
    type: WalletType;
    initialBalanceIdr: number;
    isDefault?: boolean;
  },
  now = new Date()
): AppState {
  const cleanName = input.name.trim().slice(0, 48);
  if (!cleanName) return state;

  const wallets = getEffectiveWallets(state);
  const nowIso = now.toISOString();
  const initialBalanceIdr = Number.isFinite(input.initialBalanceIdr)
    ? Math.round(input.initialBalanceIdr)
    : 0;

  if (input.id) {
    const exists = wallets.some((w) => w.id === input.id);
    if (!exists) return state;
    const nextWallets = wallets.map((w) => {
      if (w.id === input.id) {
        return {
          ...w,
          name: cleanName,
          type: input.type,
          initialBalanceIdr,
          isDefault: input.isDefault ? true : w.isDefault,
          updatedAt: nowIso,
        };
      }
      return input.isDefault ? { ...w, isDefault: false, updatedAt: nowIso } : w;
    });
    return {
      ...state,
      wallets: nextWallets,
      tombstones: clearTombstone(state.tombstones, 'wallet', input.id),
    };
  }

  const newWallet: WalletAccount = {
    id: `wallet-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    type: input.type,
    initialBalanceIdr,
    isDefault: Boolean(input.isDefault),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const baseWallets = input.isDefault
    ? wallets.map((w) => ({ ...w, isDefault: false, updatedAt: nowIso }))
    : wallets;

  return {
    ...state,
    wallets: [...baseWallets, newWallet],
    tombstones: clearTombstone(state.tombstones, 'wallet', newWallet.id),
  };
}

export function deleteWalletSafely(
  state: AppState,
  walletId: string,
  now = new Date()
): { nextState: AppState; deleted: boolean; reason?: 'last_wallet' | 'default_wallet' | 'has_transactions' } {
  const wallets = getEffectiveWallets(state);
  if (wallets.length <= 1) {
    return { nextState: state, deleted: false, reason: 'last_wallet' };
  }
  const target = wallets.find((w) => w.id === walletId);
  if (!target) return { nextState: state, deleted: false };
  if (target.isDefault) {
    return { nextState: state, deleted: false, reason: 'default_wallet' };
  }
  const hasLinkedTx = state.transactions.some((tx) => tx.walletId === walletId);
  if (hasLinkedTx) {
    return { nextState: state, deleted: false, reason: 'has_transactions' };
  }

  return {
    nextState: {
      ...state,
      wallets: wallets.filter((w) => w.id !== walletId),
      tombstones: upsertTombstone(state.tombstones, 'wallet', walletId, now.toISOString()),
    },
    deleted: true,
  };
}

export function transferBetweenWallets(
  state: AppState,
  input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    feeIdr?: number;
    date: string;
    note?: string;
  },
  now = new Date()
): { nextState: AppState; success: boolean; error?: 'same_wallet' | 'invalid_amount' | 'insufficient_balance' } {
  const amount = Math.round(input.amount);
  const feeIdr = Math.max(0, Math.round(input.feeIdr ?? 0));
  if (input.fromWalletId === input.toWalletId) {
    return { nextState: state, success: false, error: 'same_wallet' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { nextState: state, success: false, error: 'invalid_amount' };
  }

  const wallets = getEffectiveWallets(state);
  const fromExists = wallets.some((w) => w.id === input.fromWalletId);
  const toExists = wallets.some((w) => w.id === input.toWalletId);
  if (!fromExists || !toExists) {
    return { nextState: state, success: false, error: 'invalid_amount' };
  }

  const available = calculateWalletBalance(
    input.fromWalletId,
    wallets,
    state.transactions,
    state.transfers ?? []
  );
  if (available < amount + feeIdr) {
    return { nextState: state, success: false, error: 'insufficient_balance' };
  }

  const transfer: WalletTransfer = {
    id: `tr-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    fromWalletId: input.fromWalletId,
    toWalletId: input.toWalletId,
    amount,
    feeIdr,
    date: input.date || getTodayISO(now),
    note: (input.note ?? '').trim().slice(0, 160),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  return {
    nextState: {
      ...state,
      transfers: [transfer, ...(state.transfers ?? [])],
    },
    success: true,
  };
}

export function getPaydayCycleWindow(
  referenceISO = getTodayISO(),
  paydayStartDay = 1
): PaydayCycleWindow {
  const safeDay = Math.max(1, Math.min(28, Math.round(paydayStartDay || 1)));
  const [y, m, d] = referenceISO.split('-').map(Number);

  const fmt = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  let cycleStart: Date;
  let cycleEnd: Date;

  if (d >= safeDay) {
    cycleStart = new Date(y, m - 1, safeDay);
    cycleEnd = new Date(y, m, safeDay - 1);
  } else {
    cycleStart = new Date(y, m - 2, safeDay);
    cycleEnd = new Date(y, m - 1, safeDay - 1);
  }

  const current = new Date(y, m - 1, d);
  const totalDays = Math.max(
    1,
    Math.round((cycleEnd.getTime() - cycleStart.getTime()) / 86_400_000) + 1
  );
  const daysElapsed = Math.max(
    1,
    Math.round((current.getTime() - cycleStart.getTime()) / 86_400_000) + 1
  );
  const daysRemaining = Math.max(
    1,
    Math.round((cycleEnd.getTime() - current.getTime()) / 86_400_000) + 1
  );

  return {
    paydayStartDay: safeDay,
    startISO: fmt(cycleStart),
    endISO: fmt(cycleEnd),
    daysElapsed,
    daysRemaining,
    totalDays,
  };
}

/**
 * Computes net spending per expense category for transactions within [startISO..endISO],
 * supporting multi-category split transactions and refunds linked via `linkedExpenseId`.
 */
export function getCategoryExpensesForWindow(
  transactions: Transaction[],
  startISO: string,
  endISO: string
): Record<string, number> {
  const inWindow = transactions.filter((tx) => tx.date >= startISO && tx.date <= endISO);

  const refundOffsetsByExpenseId = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'income' && tx.linkedExpenseId) {
      refundOffsetsByExpenseId.set(
        tx.linkedExpenseId,
        (refundOffsetsByExpenseId.get(tx.linkedExpenseId) ?? 0) + tx.amount
      );
    }
  }

  const totals: Record<string, number> = {};
  for (const tx of inWindow) {
    if (tx.type !== 'expense') continue;
    const offset = Math.min(tx.amount, refundOffsetsByExpenseId.get(tx.id) ?? 0);
    const netAmount = Math.max(0, tx.amount - offset);
    if (netAmount <= 0) continue;

    if (Array.isArray(tx.splitItems) && tx.splitItems.length > 0) {
      const splitTotal = tx.splitItems.reduce((s, item) => s + item.amount, 0) || tx.amount;
      const ratio = netAmount / splitTotal;
      for (const item of tx.splitItems) {
        const portion = Math.round(item.amount * ratio);
        totals[item.category] = (totals[item.category] ?? 0) + portion;
      }
    } else {
      totals[tx.category] = (totals[tx.category] ?? 0) + netAmount;
    }
  }

  return totals;
}

export function evaluateBudgetAlerts(
  budgets: CategoryBudget[],
  transactions: Transaction[],
  paydayStartDay = 1,
  referenceISO = getTodayISO()
): BudgetAlertStatus[] {
  const window = getPaydayCycleWindow(referenceISO, paydayStartDay);
  const categorySpend = getCategoryExpensesForWindow(transactions, window.startISO, window.endISO);

  return budgets
    .filter((b) => b.limitAmount > 0)
    .map((b): BudgetAlertStatus => {
      const spent = categorySpend[b.category] ?? 0;
      const ratioPercent = Math.round((spent / b.limitAmount) * 100);
      const severity =
        ratioPercent >= 100 ? 'over_100' : ratioPercent >= 80 ? 'warning_80' : 'safe';
      return {
        category: b.category,
        spent,
        limitAmount: b.limitAmount,
        ratioPercent,
        severity,
      };
    })
    .sort((a, b) => b.ratioPercent - a.ratioPercent);
}

export function applyBudgetDelete(
  state: AppState,
  category: ExpenseCategory,
  now = new Date()
): AppState {
  const exists = state.budgets.some((b) => b.category === category);
  if (!exists) return state;
  return {
    ...state,
    budgets: state.budgets.filter((b) => b.category !== category),
    tombstones: upsertTombstone(state.tombstones, 'budget', category, now.toISOString()),
  };
}

export function calculateEmergencyRunway(
  liquidBalanceIdr: number,
  transactions: Transaction[],
  monthlyEssentialOverrideIdr?: number,
  referenceISO = getTodayISO()
): EmergencyRunwaySummary {
  let monthlyBurnIdr = Math.max(0, Math.round(monthlyEssentialOverrideIdr ?? 0));

  if (monthlyBurnIdr === 0) {
    const start90 = addDaysISO(referenceISO, -90);
    const expenses90 = transactions.filter(
      (tx) => tx.type === 'expense' && !tx.isDemo && tx.date >= start90 && tx.date <= referenceISO
    );
    const essentialExpenses = expenses90.filter((tx) => tx.isNeed === true);
    const pool = essentialExpenses.length > 0 ? essentialExpenses : expenses90;
    const sum = pool.reduce((s, tx) => s + tx.amount, 0);
    monthlyBurnIdr = Math.round(sum / 3);
  }

  if (monthlyBurnIdr <= 0) {
    return {
      liquidBalanceIdr,
      monthlyBurnIdr: 0,
      runwayMonths: liquidBalanceIdr > 0 ? 6 : 0,
      status: liquidBalanceIdr > 0 ? 'solid' : 'critical',
    };
  }

  const runwayMonths = Math.max(0, Math.round((liquidBalanceIdr / monthlyBurnIdr) * 10) / 10);
  const status = runwayMonths < 1 ? 'critical' : runwayMonths < 3 ? 'building' : 'solid';

  return {
    liquidBalanceIdr,
    monthlyBurnIdr,
    runwayMonths,
    status,
  };
}

export function upsertGoalRecord(
  state: AppState,
  input: {
    id?: string;
    name: string;
    targetAmount: number;
    currentAmount?: number;
    icon: DreamIconType;
    targetDate?: string;
    milestones?: GoalMilestone[];
  },
  now = new Date()
): AppState {
  const cleanName = input.name.trim().slice(0, 80);
  const targetAmount = Math.round(input.targetAmount);
  if (!cleanName || !Number.isFinite(targetAmount) || targetAmount <= 0) return state;

  const nowIso = now.toISOString();
  if (input.id) {
    const exists = state.goals.some((g) => g.id === input.id);
    if (!exists) return state;
    return {
      ...state,
      goals: state.goals.map((g) => {
        if (g.id !== input.id) return g;
        const nextMilestones =
          input.milestones !== undefined
            ? normalizeGoalMilestones(input.milestones, targetAmount)
            : normalizeGoalMilestones(g.milestones, targetAmount);
        return {
          ...g,
          name: cleanName,
          targetAmount,
          currentAmount:
            typeof input.currentAmount === 'number' && Number.isFinite(input.currentAmount)
              ? Math.max(0, Math.round(input.currentAmount))
              : g.currentAmount,
          icon: input.icon,
          targetDate: input.targetDate || undefined,
          milestones: nextMilestones.length > 0 ? nextMilestones : undefined,
          isDemo: false,
          updatedAt: nowIso,
        };
      }),
      tombstones: clearTombstone(state.tombstones, 'goal', input.id),
    };
  }

  const normalizedMilestones = normalizeGoalMilestones(input.milestones, targetAmount);
  const newGoal: SavingsGoal = {
    id: `goal-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    targetAmount,
    currentAmount: Math.max(0, Math.round(input.currentAmount ?? 0)),
    icon: input.icon,
    targetDate: input.targetDate || undefined,
    milestones: normalizedMilestones.length > 0 ? normalizedMilestones : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: false,
  };

  return {
    ...state,
    goals: [newGoal, ...state.goals],
    tombstones: clearTombstone(state.tombstones, 'goal', newGoal.id),
  };
}

export function applyGoalDepositWithOptionalWalletTx(
  state: AppState,
  params: { goalId: string; amount: number; walletId?: string; recordLedgerTransfer?: boolean },
  now = new Date()
): AppState {
  const addAmt = Math.round(params.amount);
  if (!Number.isFinite(addAmt) || addAmt <= 0) return state;
  const target = state.goals.find((g) => g.id === params.goalId);
  if (!target) return state;

  const nowIso = now.toISOString();
  let nextState: AppState = {
    ...state,
    goals: state.goals.map((g) =>
      g.id === params.goalId
        ? { ...g, currentAmount: g.currentAmount + addAmt, updatedAt: nowIso, isDemo: false }
        : g
    ),
  };

  if (params.recordLedgerTransfer) {
    nextState = applyTransactionSaveToState(
      nextState,
      {
        type: 'expense',
        amount: addAmt,
        category: 'Savings Transfer',
        note: `Goal deposit: ${target.name}`,
        date: getTodayISO(now),
        isNeed: true,
        walletId: params.walletId ?? getDefaultWalletId(nextState),
      },
      now
    );
  } else {
    nextState = {
      ...nextState,
      gamification: {
        ...nextState.gamification,
        xp: nextState.gamification.xp + 25,
      },
    };
  }

  return nextState;
}

export function upsertRecurringRule(
  state: AppState,
  input: Omit<RecurringRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  now = new Date()
): AppState {
  const cleanTitle = input.title.trim().slice(0, 80);
  const amount = Math.round(input.amount);
  if (!cleanTitle || !Number.isFinite(amount) || amount <= 0) return state;

  const nowIso = now.toISOString();
  const list = state.recurringRules ?? [];

  if (input.id && list.some((r) => r.id === input.id)) {
    return {
      ...state,
      recurringRules: list.map((r) =>
        r.id === input.id ? { ...r, ...input, title: cleanTitle, amount, updatedAt: nowIso } : r
      ),
      tombstones: clearTombstone(state.tombstones, 'recurring', input.id),
    };
  }

  const rule: RecurringRule = {
    ...input,
    id: `rec-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    amount,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    ...state,
    recurringRules: [rule, ...list],
    tombstones: clearTombstone(state.tombstones, 'recurring', rule.id),
  };
}

export function deleteRecurringRule(state: AppState, ruleId: string, now = new Date()): AppState {
  const list = state.recurringRules ?? [];
  if (!list.some((r) => r.id === ruleId)) return state;
  return {
    ...state,
    recurringRules: list.filter((r) => r.id !== ruleId),
    tombstones: upsertTombstone(state.tombstones, 'recurring', ruleId, now.toISOString()),
  };
}

function advanceNextDueDate(dateISO: string, cadence: 'weekly' | 'monthly'): string {
  if (cadence === 'weekly') {
    return addDaysISO(dateISO, 7);
  }
  const [y, m, d] = dateISO.split('-').map(Number);
  const nextMonth = new Date(y, m, Math.min(d, 28));
  return `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}-${String(nextMonth.getDate()).padStart(2, '0')}`;
}

export function getDueRecurringRules(
  rules: RecurringRule[] = [],
  referenceISO = getTodayISO()
): RecurringRule[] {
  return rules.filter((r) => r.active && r.nextDueDate <= referenceISO);
}

export function postDueRecurringRule(
  state: AppState,
  ruleId: string,
  now = new Date()
): AppState {
  const rules = state.recurringRules ?? [];
  const rule = rules.find((r) => r.id === ruleId);
  if (!rule || !rule.active) return state;

  const todayISO = getTodayISO(now);
  // Guard idempotency: never double-post on the exact same due cycle date
  if (rule.lastPostedDate === rule.nextDueDate) return state;

  let nextState = applyTransactionSaveToState(
    state,
    {
      type: rule.type,
      amount: rule.amount,
      category: rule.category,
      note: `${rule.title} (Recurring)`,
      date: rule.nextDueDate <= todayISO ? todayISO : rule.nextDueDate,
      isNeed: rule.isNeed,
      walletId: rule.walletId,
    },
    now
  );

  const nextDue = advanceNextDueDate(rule.nextDueDate, rule.cadence);
  nextState = {
    ...nextState,
    recurringRules: (nextState.recurringRules ?? []).map((r) =>
      r.id === ruleId
        ? {
            ...r,
            lastPostedDate: rule.nextDueDate,
            nextDueDate: nextDue,
            updatedAt: now.toISOString(),
          }
        : r
    ),
  };

  return nextState;
}
