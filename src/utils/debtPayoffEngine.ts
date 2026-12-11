import { DebtRecord } from '../types/dompet';

export type PayoffStrategy = 'snowball' | 'avalanche';

export interface DebtSimulationInput {
  id: string;
  label: string;
  balance: number;
  annualInterestRate: number; // APR %, 0..200
  minimumPayment: number; // monthly IDR
}

export interface DebtMonthlyPoint {
  month: number;
  remainingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipalPaid: number;
}

export interface DebtPayoffOrderItem {
  id: string;
  label: string;
  startingBalance: number;
  annualInterestRate: number;
  payoffMonth: number | null;
  totalInterestPaid: number;
}

export interface DebtSimulationResult {
  strategy: PayoffStrategy;
  monthsToPayoff: number;
  unpayable: boolean;
  totalPrincipal: number;
  totalInterestPaid: number;
  totalPaid: number;
  monthlyMinimumTotal: number;
  monthlyBudget: number;
  payoffDateISO: string;
  monthlySchedule: DebtMonthlyPoint[];
  payoffOrder: DebtPayoffOrderItem[];
}

export interface DebtComparisonResult {
  snowball: DebtSimulationResult;
  avalanche: DebtSimulationResult;
  selected: DebtSimulationResult;
  interestSavedWithAvalanche: number;
  monthsSavedWithAvalanche: number;
  xpProjectedTotal: number;
}

export interface DebtProgressSummary {
  totalTrackedDebts: number;
  activeDebtCount: number;
  settledDebtCount: number;
  originalPrincipal: number;
  remainingPrincipal: number;
  paidPrincipal: number;
  progressPercent: number;
  xpPerPayment: number;
  xpSettlementBonus: number;
  xpStrategyBonus: number;
}

export const DEBT_XP_REWARDS = {
  perPayment: 20,
  settlementBonus: 35,
  strategyPlanBonus: 25,
} as const;

const MAX_SIMULATION_MONTHS = 360;

export function inferDefaultMinimumPayment(balance: number): number {
  if (balance <= 0) return 0;
  const fivePercent = Math.round((balance * 0.05) / 1000) * 1000;
  return Math.min(balance, Math.max(10_000, fivePercent));
}

export function normalizeDebtInputs(
  debts: DebtRecord[],
  overrides: Record<string, { annualInterestRate?: number; minimumPayment?: number }> = {}
): DebtSimulationInput[] {
  return debts
    .filter((d) => d.kind === 'debt' && !d.settled && d.amount > 0)
    .map((d) => {
      const ov = overrides[d.id];
      const rawRate = ov?.annualInterestRate ?? d.annualInterestRate ?? 0;
      const annualInterestRate = Math.max(0, Math.min(200, Number.isFinite(rawRate) ? rawRate : 0));
      const rawMin = ov?.minimumPayment ?? d.minimumPayment;
      const fallbackMin = inferDefaultMinimumPayment(d.amount);
      const minimumPayment =
        typeof rawMin === 'number' && Number.isFinite(rawMin) && rawMin > 0
          ? Math.min(d.amount, Math.round(rawMin))
          : fallbackMin;

      return {
        id: d.id,
        label: d.personName,
        balance: Math.round(d.amount),
        annualInterestRate,
        minimumPayment,
      };
    });
}

export function addMonthsISO(referenceISO: string, months: number): string {
  const parts = referenceISO.split('-').map(Number);
  const year = parts[0] || 2026;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  const dt = new Date(year, month + months, Math.min(day, 28));
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function simulateDebtPayoff(
  rawInputs: DebtSimulationInput[],
  strategy: PayoffStrategy,
  extraMonthlyPayment = 0,
  referenceISO = '2026-12-01'
): DebtSimulationResult {
  const inputs = rawInputs
    .filter((d) => d.balance > 0)
    .map((d) => ({
      id: d.id,
      label: d.label,
      startingBalance: Math.round(d.balance),
      remaining: Math.round(d.balance),
      annualInterestRate: Math.max(0, Math.min(200, d.annualInterestRate)),
      minimumPayment: Math.max(1, Math.round(d.minimumPayment || inferDefaultMinimumPayment(d.balance))),
      interestPaid: 0,
      payoffMonth: null as number | null,
    }));

  const totalPrincipal = inputs.reduce((s, d) => s + d.startingBalance, 0);
  const monthlyMinimumTotal = inputs.reduce((s, d) => s + d.minimumPayment, 0);
  const safeExtra = Math.max(0, Math.round(extraMonthlyPayment));
  const monthlyBudget = monthlyMinimumTotal + safeExtra;

  if (inputs.length === 0 || totalPrincipal <= 0) {
    return {
      strategy,
      monthsToPayoff: 0,
      unpayable: false,
      totalPrincipal: 0,
      totalInterestPaid: 0,
      totalPaid: 0,
      monthlyMinimumTotal: 0,
      monthlyBudget: safeExtra,
      payoffDateISO: referenceISO,
      monthlySchedule: [{ month: 0, remainingBalance: 0, cumulativeInterest: 0, cumulativePrincipalPaid: 0 }],
      payoffOrder: [],
    };
  }

  const schedule: DebtMonthlyPoint[] = [
    {
      month: 0,
      remainingBalance: totalPrincipal,
      cumulativeInterest: 0,
      cumulativePrincipalPaid: 0,
    },
  ];

  let month = 0;
  let cumulativeInterest = 0;
  let cumulativePrincipalPaid = 0;
  let unpayable = false;
  let stagnantMonths = 0;

  while (month < MAX_SIMULATION_MONTHS && inputs.some((d) => d.remaining > 0)) {
    month += 1;
    const prevTotalRemaining = inputs.reduce((s, d) => s + d.remaining, 0);

    // 1. Accrue monthly interest
    const monthlyInterests = new Map<string, number>();
    let totalMonthInterest = 0;
    for (const debt of inputs) {
      if (debt.remaining <= 0) continue;
      const interest = Math.round(debt.remaining * (debt.annualInterestRate / 100 / 12));
      monthlyInterests.set(debt.id, interest);
      debt.remaining += interest;
      debt.interestPaid += interest;
      cumulativeInterest += interest;
      totalMonthInterest += interest;
    }

    // 2. Pay required minimums first; leftover rolls into snowball/avalanche pool
    let budgetLeft = monthlyBudget;
    for (const debt of inputs) {
      if (debt.remaining <= 0 || budgetLeft <= 0) continue;
      const required = Math.min(debt.minimumPayment, debt.remaining, budgetLeft);
      debt.remaining -= required;
      budgetLeft -= required;
      const interestPortion = Math.min(monthlyInterests.get(debt.id) ?? 0, required);
      cumulativePrincipalPaid += Math.max(0, required - interestPortion);
      if (debt.remaining === 0 && debt.payoffMonth === null) {
        debt.payoffMonth = month;
      }
    }

    // 3. Apply remaining/rollover budget according to strategy order
    if (budgetLeft > 0) {
      const prioritized = inputs
        .filter((d) => d.remaining > 0)
        .sort((a, b) => {
          if (strategy === 'snowball') {
            if (a.remaining !== b.remaining) return a.remaining - b.remaining;
            if (b.annualInterestRate !== a.annualInterestRate) {
              return b.annualInterestRate - a.annualInterestRate;
            }
            return a.label.localeCompare(b.label);
          }
          // avalanche: highest APR first, tie-break smallest balance
          if (b.annualInterestRate !== a.annualInterestRate) {
            return b.annualInterestRate - a.annualInterestRate;
          }
          if (a.remaining !== b.remaining) return a.remaining - b.remaining;
          return a.label.localeCompare(b.label);
        });

      for (const debt of prioritized) {
        if (budgetLeft <= 0) break;
        const pay = Math.min(debt.remaining, budgetLeft);
        debt.remaining -= pay;
        budgetLeft -= pay;
        cumulativePrincipalPaid += pay;
        if (debt.remaining === 0 && debt.payoffMonth === null) {
          debt.payoffMonth = month;
        }
      }
    }

    const totalRemainingAfter = inputs.reduce((s, d) => s + d.remaining, 0);
    schedule.push({
      month,
      remainingBalance: totalRemainingAfter,
      cumulativeInterest,
      cumulativePrincipalPaid: Math.min(totalPrincipal, cumulativePrincipalPaid),
    });

    if (totalRemainingAfter >= prevTotalRemaining && totalMonthInterest >= monthlyBudget) {
      stagnantMonths += 1;
      if (stagnantMonths >= 2) {
        unpayable = true;
        break;
      }
    } else {
      stagnantMonths = 0;
    }
  }

  if (inputs.some((d) => d.remaining > 0)) {
    unpayable = true;
  }

  const payoffOrder: DebtPayoffOrderItem[] = [...inputs]
    .sort((a, b) => {
      const ma = a.payoffMonth ?? MAX_SIMULATION_MONTHS + 1;
      const mb = b.payoffMonth ?? MAX_SIMULATION_MONTHS + 1;
      if (ma !== mb) return ma - mb;
      return strategy === 'snowball'
        ? a.startingBalance - b.startingBalance
        : b.annualInterestRate - a.annualInterestRate;
    })
    .map((d) => ({
      id: d.id,
      label: d.label,
      startingBalance: d.startingBalance,
      annualInterestRate: d.annualInterestRate,
      payoffMonth: d.payoffMonth,
      totalInterestPaid: d.interestPaid,
    }));

  const remainingPrincipalEnd = inputs.reduce((s, d) => s + d.remaining, 0);
  const principalSettled = Math.max(0, totalPrincipal - remainingPrincipalEnd);
  const totalInterestPaid = cumulativeInterest;

  return {
    strategy,
    monthsToPayoff: month,
    unpayable,
    totalPrincipal,
    totalInterestPaid,
    totalPaid: principalSettled + totalInterestPaid,
    monthlyMinimumTotal,
    monthlyBudget,
    payoffDateISO: addMonthsISO(referenceISO, month),
    monthlySchedule: schedule,
    payoffOrder,
  };
}

export function compareDebtStrategies(
  inputs: DebtSimulationInput[],
  selectedStrategy: PayoffStrategy,
  extraMonthlyPayment = 0,
  referenceISO = '2026-12-01'
): DebtComparisonResult {
  const snowball = simulateDebtPayoff(inputs, 'snowball', extraMonthlyPayment, referenceISO);
  const avalanche = simulateDebtPayoff(inputs, 'avalanche', extraMonthlyPayment, referenceISO);
  const selected = selectedStrategy === 'avalanche' ? avalanche : snowball;

  const activeCount = inputs.filter((d) => d.balance > 0).length;
  const xpProjectedTotal =
    activeCount > 0
      ? activeCount * (DEBT_XP_REWARDS.perPayment + DEBT_XP_REWARDS.settlementBonus) +
        DEBT_XP_REWARDS.strategyPlanBonus
      : 0;

  return {
    snowball,
    avalanche,
    selected,
    interestSavedWithAvalanche: snowball.totalInterestPaid - avalanche.totalInterestPaid,
    monthsSavedWithAvalanche: snowball.monthsToPayoff - avalanche.monthsToPayoff,
    xpProjectedTotal,
  };
}

export function calculateDebtPayoffProgress(debts: DebtRecord[]): DebtProgressSummary {
  const debtOnly = debts.filter((d) => d.kind === 'debt');
  const activeDebtCount = debtOnly.filter((d) => !d.settled && d.amount > 0).length;
  const settledDebtCount = debtOnly.filter((d) => d.settled || d.amount <= 0).length;

  let originalPrincipal = 0;
  let remainingPrincipal = 0;
  for (const d of debtOnly) {
    const orig = Math.max(d.originalAmount ?? d.amount, d.amount);
    originalPrincipal += orig;
    remainingPrincipal += d.settled ? 0 : Math.max(0, d.amount);
  }

  const paidPrincipal = Math.max(0, originalPrincipal - remainingPrincipal);
  const progressPercent =
    originalPrincipal > 0
      ? Math.min(100, Math.round((paidPrincipal / originalPrincipal) * 100))
      : 0;

  return {
    totalTrackedDebts: debtOnly.length,
    activeDebtCount,
    settledDebtCount,
    originalPrincipal,
    remainingPrincipal,
    paidPrincipal,
    progressPercent,
    xpPerPayment: DEBT_XP_REWARDS.perPayment,
    xpSettlementBonus: DEBT_XP_REWARDS.settlementBonus,
    xpStrategyBonus: DEBT_XP_REWARDS.strategyPlanBonus,
  };
}
