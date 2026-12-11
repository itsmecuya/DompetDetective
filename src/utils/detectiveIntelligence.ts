import {
  AlertDismissal,
  AppState,
  ExpenseCategory,
  ImpulseVaultItem,
  SavingsGoal,
  Transaction,
} from '../types/dompet';
import { compareDebtStrategies, normalizeDebtInputs, PayoffStrategy } from './debtPayoffEngine';
import { addDaysISO, calculateGoalProgress, getTodayISO, simulateMoneyTimeMachine } from './financeMath';
import { applyTransactionSaveToState, diffCalendarDaysISO } from './streakEngine';
import {
  calculateLiquidBalance,
  getDefaultWalletId,
  getPaydayCycleWindow,
} from './walletEngine';

/* ============================================================================
 * IDENTITY C (DD-F021) — DAILY SAFE-TO-SPEND ENGINE
 * ========================================================================== */

export interface SafeToSpendSummary {
  liquidBalanceIdr: number;
  committedBillsIdr: number;
  goalReserveIdr: number;
  spendablePoolIdr: number;
  daysRemainingInCycle: number;
  dailySafeToSpendIdr: number;
  spentTodayIdr: number;
  remainingTodayIdr: number;
  cycleStartISO: string;
  cycleEndISO: string;
  status: 'healthy' | 'caution' | 'critical';
  shouldSuggestSurvival: boolean;
}

export function computeSafeToSpend(
  state: AppState,
  referenceDate = new Date()
): SafeToSpendSummary {
  const todayISO = getTodayISO(referenceDate);
  const paydayStartDay = state.profile.paydayStartDay ?? 1;
  const cycle = getPaydayCycleWindow(todayISO, paydayStartDay);

  const liquidBalanceIdr = calculateLiquidBalance(state);

  const committedBillsIdr = (state.recurringRules ?? [])
    .filter(
      (r) =>
        r.active &&
        r.type === 'expense' &&
        r.nextDueDate >= todayISO &&
        r.nextDueDate <= cycle.endISO
    )
    .reduce((sum, r) => sum + r.amount, 0);

  // Reserve a gentle 10% of remaining top priority goal or up to 15% of liquid balance if goals active
  const primaryGoal = state.goals.find((g) => g.currentAmount < g.targetAmount);
  const goalRemaining = primaryGoal ? Math.max(0, primaryGoal.targetAmount - primaryGoal.currentAmount) : 0;
  const rawGoalReserve = primaryGoal ? Math.min(goalRemaining, Math.round(Math.max(0, liquidBalanceIdr) * 0.1)) : 0;

  const afterBills = liquidBalanceIdr - committedBillsIdr;
  const goalReserveIdr = afterBills > rawGoalReserve ? rawGoalReserve : 0;
  const spendablePoolIdr = Math.max(0, afterBills - goalReserveIdr);

  const dailySafeToSpendIdr =
    state.survivalMode?.active &&
    typeof state.survivalMode.dailyLimitOverrideIdr === 'number' &&
    state.survivalMode.dailyLimitOverrideIdr > 0
      ? Math.min(
          Math.round(state.survivalMode.dailyLimitOverrideIdr),
          Math.max(0, Math.floor(spendablePoolIdr / cycle.daysRemaining)) || Math.round(state.survivalMode.dailyLimitOverrideIdr)
        )
      : Math.max(0, Math.floor(spendablePoolIdr / cycle.daysRemaining));

  const spentTodayIdr = state.transactions
    .filter((tx) => tx.type === 'expense' && tx.date === todayISO)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const remainingTodayIdr = dailySafeToSpendIdr - spentTodayIdr;

  let status: SafeToSpendSummary['status'] = 'healthy';
  if (liquidBalanceIdr <= 0 || spendablePoolIdr <= 0 || remainingTodayIdr < 0) {
    status = 'critical';
  } else if (dailySafeToSpendIdr < 35_000 || spentTodayIdr >= dailySafeToSpendIdr * 0.8) {
    status = 'caution';
  }

  const shouldSuggestSurvival =
    !state.survivalMode?.active &&
    (liquidBalanceIdr <= 0 || spendablePoolIdr < 100_000 || (dailySafeToSpendIdr > 0 && dailySafeToSpendIdr < 25_000));

  return {
    liquidBalanceIdr,
    committedBillsIdr,
    goalReserveIdr,
    spendablePoolIdr,
    daysRemainingInCycle: cycle.daysRemaining,
    dailySafeToSpendIdr,
    spentTodayIdr,
    remainingTodayIdr,
    cycleStartISO: cycle.startISO,
    cycleEndISO: cycle.endISO,
    status,
    shouldSuggestSurvival,
  };
}

/* ============================================================================
 * IDENTITY B (DD-F037) — SMART ANOMALY & DUPLICATE TRANSACTION DETECTOR
 * ========================================================================== */

export type AnomalyRuleKind =
  | 'duplicate'
  | 'outlier_mad'
  | 'late_night_impulse'
  | 'micro_burst'
  | 'price_hike';

export interface DetectedAnomaly {
  id: string;
  fingerprint: string;
  kind: AnomalyRuleKind;
  severity: 'info' | 'warning' | 'alert';
  title: string;
  description: string;
  amountIdr: number;
  transactionIds: string[];
  category?: ExpenseCategory;
  date: string;
}

function computeMedian(sortedNums: number[]): number {
  if (sortedNums.length === 0) return 0;
  const mid = Math.floor(sortedNums.length / 2);
  return sortedNums.length % 2 === 0
    ? (sortedNums[mid - 1] + sortedNums[mid]) / 2
    : sortedNums[mid];
}

export function detectAnomalies(
  transactions: Transaction[],
  dismissedAlerts: AlertDismissal[] = [],
  options: { includeDemo?: boolean } = {}
): DetectedAnomaly[] {
  const dismissedSet = new Set(dismissedAlerts.map((d) => d.fingerprint));
  const pool = (options.includeDemo ? transactions : transactions.filter((t) => !t.isDemo)).filter(
    (t) => t.type === 'expense'
  );

  const findings: DetectedAnomaly[] = [];

  // Rule 1: Potential Duplicate (same date, same category, same amount)
  const seenBuckets = new Map<string, Transaction[]>();
  for (const tx of pool) {
    const key = `${tx.date}|${tx.category}|${Math.round(tx.amount)}`;
    const list = seenBuckets.get(key) ?? [];
    list.push(tx);
    seenBuckets.set(key, list);
  }
  for (const [key, list] of seenBuckets) {
    if (list.length >= 2) {
      const fp = `dup:${key}`;
      if (!dismissedSet.has(fp)) {
        findings.push({
          id: `anom-${fp}`,
          fingerprint: fp,
          kind: 'duplicate',
          severity: 'alert',
          title: 'Possible Duplicate Charge',
          description: `${list.length}x identical Rp ${list[0].amount.toLocaleString('id-ID')} in ${list[0].category} on ${list[0].date}.`,
          amountIdr: list[0].amount * (list.length - 1),
          transactionIds: list.map((x) => x.id),
          category: list[0].category as ExpenseCategory,
          date: list[0].date,
        });
      }
    }
  }

  // Rule 2: MAD Robust Statistical Outlier per category (min 5 samples)
  const byCategory = new Map<string, Transaction[]>();
  for (const tx of pool) {
    const list = byCategory.get(tx.category) ?? [];
    list.push(tx);
    byCategory.set(tx.category, list);
  }
  for (const [category, list] of byCategory) {
    if (list.length < 5) continue;
    const amounts = list.map((t) => t.amount).sort((a, b) => a - b);
    const median = computeMedian(amounts);
    const absDevs = amounts.map((a) => Math.abs(a - median)).sort((a, b) => a - b);
    const mad = Math.max(computeMedian(absDevs), median * 0.15);
    const threshold = median + 3 * mad;
    for (const tx of list) {
      if (tx.amount > threshold && tx.amount > 50_000) {
        const fp = `mad:${tx.id}`;
        if (!dismissedSet.has(fp)) {
          findings.push({
            id: `anom-${fp}`,
            fingerprint: fp,
            kind: 'outlier_mad',
            severity: 'warning',
            title: `Unusual Spike in ${category}`,
            description: `Rp ${tx.amount.toLocaleString('id-ID')} is far above your typical Rp ${Math.round(median).toLocaleString('id-ID')} median.`,
            amountIdr: tx.amount,
            transactionIds: [tx.id],
            category: category as ExpenseCategory,
            date: tx.date,
          });
        }
      }
    }
  }

  // Rule 3: Late-Night Impulse Want (local time 22:00 - 04:59, isNeed === false)
  for (const tx of pool) {
    if (tx.isNeed !== false) continue;
    const hourMatch = /T(\d{2}):/.exec(tx.createdAt || '');
    if (!hourMatch) continue;
    const hour = Number(hourMatch[1]);
    if (hour >= 22 || hour < 5) {
      const fp = `night:${tx.id}`;
      if (!dismissedSet.has(fp)) {
        findings.push({
          id: `anom-${fp}`,
          fingerprint: fp,
          kind: 'late_night_impulse',
          severity: 'info',
          title: 'Late-Night Impulse Clue',
          description: `"${tx.note || tx.category}" logged late at night (${String(hour).padStart(2, '0')}:00) as a Want.`,
          amountIdr: tx.amount,
          transactionIds: [tx.id],
          category: tx.category as ExpenseCategory,
          date: tx.date,
        });
      }
    }
  }

  // Rule 4: Micro-Transaction Burst (>=4 small txs <= 25.000 on same day)
  const smallByDate = new Map<string, Transaction[]>();
  for (const tx of pool) {
    if (tx.amount <= 25_000) {
      const list = smallByDate.get(tx.date) ?? [];
      list.push(tx);
      smallByDate.set(tx.date, list);
    }
  }
  for (const [date, list] of smallByDate) {
    if (list.length >= 4) {
      const fp = `burst:${date}`;
      const sum = list.reduce((s, t) => s + t.amount, 0);
      if (!dismissedSet.has(fp)) {
        findings.push({
          id: `anom-${fp}`,
          fingerprint: fp,
          kind: 'micro_burst',
          severity: 'warning',
          title: 'Small-Expense Burst',
          description: `${list.length} micro-purchases on ${date} totaling Rp ${sum.toLocaleString('id-ID')}.`,
          amountIdr: sum,
          transactionIds: list.map((t) => t.id),
          date,
        });
      }
    }
  }

  // Rule 5: Price Hike (>= 15% rise on recurring note keyword in same category)
  const sortedChrono = [...pool].sort((a, b) => a.date.localeCompare(b.date));
  const lastBySignature = new Map<string, Transaction>();
  for (const tx of sortedChrono) {
    const cleanNote = (tx.note || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (cleanNote.length < 3) continue;
    const sig = `${tx.category}|${cleanNote}`;
    const prev = lastBySignature.get(sig);
    if (prev && tx.date > prev.date && tx.amount >= prev.amount * 1.15 && tx.amount - prev.amount >= 5_000) {
      const pct = Math.round(((tx.amount - prev.amount) / prev.amount) * 100);
      const fp = `hike:${tx.id}`;
      if (!dismissedSet.has(fp)) {
        findings.push({
          id: `anom-${fp}`,
          fingerprint: fp,
          kind: 'price_hike',
          severity: 'info',
          title: `Price Increase Detected (+${pct}%)`,
          description: `"${tx.note}" rose from Rp ${prev.amount.toLocaleString('id-ID')} to Rp ${tx.amount.toLocaleString('id-ID')}.`,
          amountIdr: tx.amount - prev.amount,
          transactionIds: [prev.id, tx.id],
          category: tx.category as ExpenseCategory,
          date: tx.date,
        });
      }
    }
    lastBySignature.set(sig, tx);
  }

  return findings;
}

/* ============================================================================
 * IDENTITY E (DD-F039) — MONEY LEAK MAP HEATMAP & DRILLDOWN
 * ========================================================================== */

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'night';

export interface LeakCategoryCell {
  category: string;
  weekdayTotals: [number, number, number, number, number, number, number]; // Sun..Sat
  totalIdr: number;
  count: number;
  annualized12mIdr: number;
  goalImpactPercent: number | null;
  timeSlotTotals: Record<TimeSlot, number>;
  transactionIds: string[];
}

export interface MoneyLeakMapResult {
  categories: LeakCategoryCell[];
  grandTotalIdr: number;
  annualizedTotalIdr: number;
  maxCellIdr: number;
  primaryGoalName: string | null;
  primaryGoalRemainingIdr: number;
}

function getTimeSlotFromCreatedAt(createdAt: string): TimeSlot {
  const m = /T(\d{2}):/.exec(createdAt || '');
  if (!m) return 'afternoon';
  const h = Number(m[1]);
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

export function computeMoneyLeakMap(
  transactions: Transaction[],
  goals: SavingsGoal[] = [],
  options: { wantsOnly?: boolean; categoryFilter?: string; includeDemo?: boolean } = {}
): MoneyLeakMapResult {
  const activeGoal = goals.find((g) => g.currentAmount < g.targetAmount) ?? null;
  const primaryGoalRemainingIdr = activeGoal
    ? Math.max(0, activeGoal.targetAmount - activeGoal.currentAmount)
    : 0;

  const filtered = transactions.filter((tx) => {
    if (tx.type !== 'expense') return false;
    if (!options.includeDemo && tx.isDemo) return false;
    if (options.wantsOnly && tx.isNeed !== false) return false;
    if (options.categoryFilter && tx.category !== options.categoryFilter) return false;
    return true;
  });

  // Find observation window in months (min 1 month for safe annualized extrapolation)
  let minDate = '';
  let maxDate = '';
  for (const tx of filtered) {
    if (!minDate || tx.date < minDate) minDate = tx.date;
    if (!maxDate || tx.date > maxDate) maxDate = tx.date;
  }
  const spanDays = minDate && maxDate ? Math.max(30, (diffCalendarDaysISO(minDate, maxDate) ?? 30) + 1) : 30;
  const yearFactor = 365 / spanDays;

  const map = new Map<string, LeakCategoryCell>();
  for (const tx of filtered) {
    const items =
      Array.isArray(tx.splitItems) && tx.splitItems.length > 0
        ? tx.splitItems.map((s) => ({ cat: s.category, amt: s.amount }))
        : [{ cat: tx.category, amt: tx.amount }];

    const [y, m, d] = tx.date.split('-').map(Number);
    const weekday = new Date(y, (m || 1) - 1, d || 1).getDay();
    const slot = getTimeSlotFromCreatedAt(tx.createdAt);

    for (const part of items) {
      let cell = map.get(part.cat);
      if (!cell) {
        cell = {
          category: part.cat,
          weekdayTotals: [0, 0, 0, 0, 0, 0, 0],
          totalIdr: 0,
          count: 0,
          annualized12mIdr: 0,
          goalImpactPercent: null,
          timeSlotTotals: { morning: 0, afternoon: 0, evening: 0, night: 0 },
          transactionIds: [],
        };
        map.set(part.cat, cell);
      }
      cell.weekdayTotals[weekday] += part.amt;
      cell.totalIdr += part.amt;
      cell.count += 1;
      cell.timeSlotTotals[slot] += part.amt;
      if (!cell.transactionIds.includes(tx.id)) {
        cell.transactionIds.push(tx.id);
      }
    }
  }

  let maxCellIdr = 0;
  let grandTotalIdr = 0;
  const categories = Array.from(map.values())
    .map((cell) => {
      const annualized12mIdr = Math.round(cell.totalIdr * yearFactor);
      for (const v of cell.weekdayTotals) {
        if (v > maxCellIdr) maxCellIdr = v;
      }
      grandTotalIdr += cell.totalIdr;
      const goalImpactPercent =
        primaryGoalRemainingIdr > 0
          ? Math.min(999, Math.round((annualized12mIdr / primaryGoalRemainingIdr) * 100))
          : null;
      return { ...cell, annualized12mIdr, goalImpactPercent };
    })
    .sort((a, b) => b.totalIdr - a.totalIdr);

  return {
    categories,
    grandTotalIdr,
    annualizedTotalIdr: Math.round(grandTotalIdr * yearFactor),
    maxCellIdr,
    primaryGoalName: activeGoal?.name ?? null,
    primaryGoalRemainingIdr,
  };
}

/* ============================================================================
 * IDENTITY D (DD-F038) — SURVIVAL MODE ADVISOR (NON-BLOCKING GUARD)
 * ========================================================================== */

export interface SurvivalModeStatus {
  active: boolean;
  shouldSuggest: boolean;
  dailyRationIdr: number;
  upcomingEssentialBillsIdr: number;
  wantsSpentWhileActiveIdr: number;
  advisoryMessage: string;
}

export function evaluateSurvivalMode(
  state: AppState,
  safeToSpend: SafeToSpendSummary,
  referenceDate = new Date()
): SurvivalModeStatus {
  const active = Boolean(state.survivalMode?.active);
  const dailyRationIdr =
    state.survivalMode?.dailyLimitOverrideIdr && state.survivalMode.dailyLimitOverrideIdr > 0
      ? Math.round(state.survivalMode.dailyLimitOverrideIdr)
      : Math.max(0, safeToSpend.dailySafeToSpendIdr);

  const todayISO = getTodayISO(referenceDate);
  const activeStart = state.survivalMode?.activatedAtIso?.slice(0, 10) ?? todayISO;

  const wantsSpentWhileActiveIdr = state.transactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.isNeed === false &&
        tx.date >= activeStart &&
        tx.date <= todayISO
    )
    .reduce((sum, tx) => sum + tx.amount, 0);

  const advisoryMessage = active
    ? `Survival ration active: aim for Rp ${dailyRationIdr.toLocaleString('id-ID')}/day on Essentials while pausing Wants.`
    : safeToSpend.shouldSuggestSurvival
      ? `Safe-to-Spend is tight (Rp ${safeToSpend.dailySafeToSpendIdr.toLocaleString('id-ID')}/day). Consider enabling Survival Mode.`
      : 'Cashflow runway looks balanced for your current cycle.';

  return {
    active,
    shouldSuggest: safeToSpend.shouldSuggestSurvival,
    dailyRationIdr,
    upcomingEssentialBillsIdr: safeToSpend.committedBillsIdr,
    wantsSpentWhileActiveIdr,
    advisoryMessage,
  };
}

/* ============================================================================
 * IDENTITY A (DD-F036) — DETECTIVE CASE REPORT GENERATOR (A-D, MD & PRINT)
 * ========================================================================== */

export type CaseReportPeriod = 'week' | 'month' | 'cycle';

export interface DetectiveCaseReport {
  generatedAtIso: string;
  period: CaseReportPeriod;
  periodLabel: string;
  startISO: string;
  endISO: string;
  grade: 'A' | 'B' | 'C' | 'D';
  score: number;
  incomeIdr: number;
  expenseIdr: number;
  netSavingsIdr: number;
  savingsRatePercent: number;
  needsSharePercent: number;
  topLeaks: Array<{ category: string; amountIdr: number; count: number; sampleNote?: string }>;
  openAnomaliesCount: number;
  actionChecklist: string[];
  hidePersonalNotes: boolean;
}

export function generateCaseReport(
  state: AppState,
  period: CaseReportPeriod = 'month',
  options: { hidePersonalNotes?: boolean; referenceISO?: string } = {}
): DetectiveCaseReport {
  const refISO = options.referenceISO ?? getTodayISO();
  const hidePersonalNotes = Boolean(options.hidePersonalNotes);
  let startISO = addDaysISO(refISO, -29);
  let endISO = refISO;
  let periodLabel = 'Last 30 Days';

  if (period === 'week') {
    startISO = addDaysISO(refISO, -6);
    periodLabel = 'Last 7 Days';
  } else if (period === 'cycle') {
    const win = getPaydayCycleWindow(refISO, state.profile.paydayStartDay ?? 1);
    startISO = win.startISO;
    endISO = win.endISO;
    periodLabel = `Payday Cycle (${win.startISO} to ${win.endISO})`;
  }

  const periodTxs = state.transactions.filter((t) => t.date >= startISO && t.date <= endISO);
  const incomeIdr = periodTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = periodTxs.filter((t) => t.type === 'expense');
  const expenseIdr = expenses.reduce((s, t) => s + t.amount, 0);
  const netSavingsIdr = incomeIdr - expenseIdr;
  const savingsRatePercent =
    incomeIdr > 0 ? Math.round(((incomeIdr - expenseIdr) / incomeIdr) * 100) : expenseIdr === 0 ? 100 : 0;

  const needsAmt = expenses.filter((t) => t.isNeed === true).reduce((s, t) => s + t.amount, 0);
  const wantsAmt = expenses.filter((t) => t.isNeed === false).reduce((s, t) => s + t.amount, 0);
  const taggedTotal = needsAmt + wantsAmt;
  const needsSharePercent = taggedTotal > 0 ? Math.round((needsAmt / taggedTotal) * 100) : 70;

  const byCat = new Map<string, { amountIdr: number; count: number; sampleNote?: string }>();
  for (const tx of expenses) {
    const cur = byCat.get(tx.category) ?? { amountIdr: 0, count: 0, sampleNote: undefined };
    cur.amountIdr += tx.amount;
    cur.count += 1;
    if (!hidePersonalNotes && !cur.sampleNote && tx.note) {
      cur.sampleNote = tx.note;
    }
    byCat.set(tx.category, cur);
  }
  const topLeaks = Array.from(byCat.entries())
    .map(([category, info]) => ({ category, ...info }))
    .sort((a, b) => b.amountIdr - a.amountIdr)
    .slice(0, 3);

  const anomalies = detectAnomalies(periodTxs, state.dismissedAlerts ?? []);

  // Verdict Score 0..100
  let score = 60;
  if (savingsRatePercent >= 25) score += 20;
  else if (savingsRatePercent >= 10) score += 10;
  else if (savingsRatePercent < 0) score -= 20;

  if (needsSharePercent >= 65) score += 15;
  else if (needsSharePercent < 45) score -= 10;

  if (anomalies.length === 0) score += 5;
  else score -= Math.min(15, anomalies.length * 5);

  score = Math.max(0, Math.min(100, score));
  const grade: DetectiveCaseReport['grade'] =
    score >= 82 ? 'A' : score >= 66 ? 'B' : score >= 48 ? 'C' : 'D';

  const actionChecklist: string[] = [];
  if (topLeaks[0]) {
    actionChecklist.push(
      `Trim "${topLeaks[0].category}" by 15% next cycle to save ~Rp ${Math.round(topLeaks[0].amountIdr * 0.15).toLocaleString('id-ID')}.`
    );
  }
  if (savingsRatePercent < 20) {
    actionChecklist.push('Set aside at least 15-20% of income right when money arrives (Pay Yourself First).');
  }
  if (anomalies.length > 0) {
    actionChecklist.push(`Review ${anomalies.length} flagged spending anomaly clue(s) in Investigate.`);
  }
  if (actionChecklist.length === 0) {
    actionChecklist.push('Maintain your healthy Needs/Wants balance and protect your daily logging streak.');
  }

  return {
    generatedAtIso: new Date().toISOString(),
    period,
    periodLabel,
    startISO,
    endISO,
    grade,
    score,
    incomeIdr,
    expenseIdr,
    netSavingsIdr,
    savingsRatePercent,
    needsSharePercent,
    topLeaks,
    openAnomaliesCount: anomalies.length,
    actionChecklist,
    hidePersonalNotes,
  };
}

export function formatCaseReportMarkdown(report: DetectiveCaseReport): string {
  const lines = [
    `# Dompet Detective — Financial Case Dossier`,
    `- **Period**: ${report.periodLabel}`,
    `- **Verdict Grade**: ${report.grade} (${report.score}/100)`,
    `- **Income**: Rp ${report.incomeIdr.toLocaleString('id-ID')}`,
    `- **Expense**: Rp ${report.expenseIdr.toLocaleString('id-ID')}`,
    `- **Net Savings**: Rp ${report.netSavingsIdr.toLocaleString('id-ID')} (${report.savingsRatePercent}%)`,
    `- **Needs Share**: ${report.needsSharePercent}%`,
    `- **Open Anomaly Clues**: ${report.openAnomaliesCount}`,
    ``,
    `## Top Spending Leaks`,
    ...(report.topLeaks.length > 0
      ? report.topLeaks.map(
          (l, idx) =>
            `${idx + 1}. **${l.category}** — Rp ${l.amountIdr.toLocaleString('id-ID')} (${l.count}x)${!report.hidePersonalNotes && l.sampleNote ? ` · e.g. "${l.sampleNote}"` : ''}`
        )
      : ['No expenses logged in this period.']),
    ``,
    `## Next Detective Actions`,
    ...report.actionChecklist.map((a) => `- ${a}`),
  ];
  return lines.join('\n');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPrintableCaseHtml(report: DetectiveCaseReport): string {
  const leaksRows = report.topLeaks
    .map(
      (l) =>
        `<tr><td>${escapeHtml(l.category)}</td><td>Rp ${l.amountIdr.toLocaleString('id-ID')}</td><td>${l.count}x</td><td>${!report.hidePersonalNotes && l.sampleNote ? escapeHtml(l.sampleNote) : 'Hidden'}</td></tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Dompet Detective Case Dossier</title>
<style>
  body { font-family: system-ui, sans-serif; color: #0f1e3d; padding: 32px; max-width: 780px; margin: 0 auto; }
  h1 { margin: 0 0 8px; }
  .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: #0f1e3d; color: #fff; font-weight: 800; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 13px; }
  th { background: #f8fafc; }
</style>
</head>
<body>
  <h1>Dompet Detective — Financial Case Report</h1>
  <p>Period: <strong>${escapeHtml(report.periodLabel)}</strong></p>
  <p><span class="badge">Grade ${escapeHtml(report.grade)} · ${report.score}/100</span></p>
  <table>
    <tr><th>Income</th><th>Expense</th><th>Net Savings</th><th>Savings Rate</th></tr>
    <tr>
      <td>Rp ${report.incomeIdr.toLocaleString('id-ID')}</td>
      <td>Rp ${report.expenseIdr.toLocaleString('id-ID')}</td>
      <td>Rp ${report.netSavingsIdr.toLocaleString('id-ID')}</td>
      <td>${report.savingsRatePercent}%</td>
    </tr>
  </table>
  <h2>Top Spending Leaks</h2>
  <table>
    <tr><th>Category</th><th>Total</th><th>Count</th><th>Sample Note</th></tr>
    ${leaksRows || '<tr><td colspan="4">No expenses recorded in this window.</td></tr>'}
  </table>
  <h2>Next Actions</h2>
  <ul>${report.actionChecklist.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
</body>
</html>`;
}

/* ============================================================================
 * IDENTITY F (DD-F040) — UNIFIED WHAT-IF SIMULATOR (GOAL + DEBT REUSING ENGINES)
 * ========================================================================== */

export interface UnifiedWhatIfParams {
  monthlyLeakCutIdr: number;
  extraMonthlyIncomeIdr: number;
  debtAllocationPercent: number; // 0..100, remainder goes to active Goal
  strategy: PayoffStrategy;
  goalId?: string;
}

export interface UnifiedWhatIfResult {
  totalMonthlyFreedIdr: number;
  monthlyToGoalIdr: number;
  monthlyToDebtIdr: number;
  goalName: string | null;
  baselineGoalDays: number;
  simulatedGoalDays: number;
  goalDaysSaved: number;
  baselineDebtMonths: number;
  simulatedDebtMonths: number;
  debtMonthsSaved: number;
  debtInterestSavedIdr: number;
}

export function runUnifiedWhatIfSimulation(
  state: AppState,
  params: UnifiedWhatIfParams,
  referenceISO = getTodayISO()
): UnifiedWhatIfResult {
  const cut = Math.max(0, Math.round(params.monthlyLeakCutIdr));
  const extra = Math.max(0, Math.round(params.extraMonthlyIncomeIdr));
  const totalMonthlyFreedIdr = cut + extra;
  const debtPct = Math.max(0, Math.min(100, Math.round(params.debtAllocationPercent)));

  const monthlyToDebtIdr = Math.round((totalMonthlyFreedIdr * debtPct) / 100);
  const monthlyToGoalIdr = Math.max(0, totalMonthlyFreedIdr - monthlyToDebtIdr);

  // 1. Goal simulation reusing simulateMoneyTimeMachine
  const targetGoal =
    (params.goalId ? state.goals.find((g) => g.id === params.goalId) : undefined) ??
    state.goals.find((g) => g.currentAmount < g.targetAmount) ??
    state.goals[0] ??
    null;

  let baselineGoalDays = 0;
  let simulatedGoalDays = 0;
  if (targetGoal) {
    const progress = calculateGoalProgress(targetGoal);
    const baseDaily = Math.max(5_000, progress.suggestedDaily || 10_000);
    const simDaily = baseDaily + Math.round(monthlyToGoalIdr / 30);
    const baseScenarios = simulateMoneyTimeMachine(progress.remaining, baseDaily, referenceISO);
    const simScenarios = simulateMoneyTimeMachine(progress.remaining, simDaily, referenceISO);
    baselineGoalDays = baseScenarios[1].daysToGoal;
    simulatedGoalDays = simScenarios[1].daysToGoal;
  }

  // 2. Debt simulation reusing compareDebtStrategies
  const debtInputs = normalizeDebtInputs(state.debts);
  let baselineDebtMonths = 0;
  let simulatedDebtMonths = 0;
  let debtInterestSavedIdr = 0;

  if (debtInputs.length > 0) {
    const baselineDebt = compareDebtStrategies(debtInputs, params.strategy, 0, referenceISO).selected;
    const simulatedDebt = compareDebtStrategies(
      debtInputs,
      params.strategy,
      monthlyToDebtIdr,
      referenceISO
    ).selected;
    baselineDebtMonths = baselineDebt.monthsToPayoff;
    simulatedDebtMonths = simulatedDebt.monthsToPayoff;
    debtInterestSavedIdr = Math.max(0, baselineDebt.totalInterestPaid - simulatedDebt.totalInterestPaid);
  }

  return {
    totalMonthlyFreedIdr,
    monthlyToGoalIdr,
    monthlyToDebtIdr,
    goalName: targetGoal?.name ?? null,
    baselineGoalDays,
    simulatedGoalDays,
    goalDaysSaved: Math.max(0, baselineGoalDays - simulatedGoalDays),
    baselineDebtMonths,
    simulatedDebtMonths,
    debtMonthsSaved: Math.max(0, baselineDebtMonths - simulatedDebtMonths),
    debtInterestSavedIdr,
  };
}

/* ============================================================================
 * IDENTITY G (DD-F041) — FINANCIAL DNA 6-AXIS SCORING & ARCHETYPES
 * ========================================================================== */

export interface FinancialDnaAxis {
  key: 'discipline' | 'resilience' | 'leakResistance' | 'goalVelocity' | 'debtHealth' | 'consistency';
  score: number; // 0..100
}

export type FinancialArchetypeId =
  | 'iron_vault'
  | 'strategist'
  | 'steady_builder'
  | 'impulse_hunter'
  | 'rising_rookie';

export interface FinancialDnaProfile {
  status: 'collecting_clues' | 'ready';
  realTxCount: number;
  requiredMinTx: number;
  daySpan: number;
  axes: FinancialDnaAxis[];
  overallScore: number;
  archetype: FinancialArchetypeId;
  strongestAxis: FinancialDnaAxis['key'];
  weakestAxis: FinancialDnaAxis['key'];
}

export function computeFinancialDna(
  state: AppState,
  options: { includeDemo?: boolean } = {}
): FinancialDnaProfile {
  const realTxs = options.includeDemo
    ? state.transactions
    : state.transactions.filter((t) => !t.isDemo);

  const dates = realTxs.map((t) => t.date).sort();
  const daySpan =
    dates.length >= 2 ? (diffCalendarDaysISO(dates[0], dates[dates.length - 1]) ?? 0) + 1 : dates.length;

  const requiredMinTx = 5;
  const ready = realTxs.length >= requiredMinTx && daySpan >= 7;

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  // 1. Discipline: Needs vs Wants + budget adherence
  const expenses = realTxs.filter((t) => t.type === 'expense');
  const needs = expenses.filter((t) => t.isNeed === true).reduce((s, t) => s + t.amount, 0);
  const wants = expenses.filter((t) => t.isNeed === false).reduce((s, t) => s + t.amount, 0);
  const discipline = clamp(needs + wants > 0 ? (needs / (needs + wants)) * 100 : 60);

  // 2. Resilience: savings rate + positive balance
  const income = realTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenseTotal = expenses.reduce((s, t) => s + t.amount, 0);
  const netRate = income > 0 ? ((income - expenseTotal) / income) * 100 : 0;
  const resilience = clamp(40 + netRate * 1.2);

  // 3. Leak Resistance: micro-want share & impulse resistance
  const microWants = expenses.filter((t) => t.isNeed === false && t.amount <= 30_000).reduce((s, t) => s + t.amount, 0);
  const microShare = expenseTotal > 0 ? (microWants / expenseTotal) * 100 : 0;
  const impulseBonus = Math.min(20, (state.gamification.impulseResistedCount ?? 0) * 5);
  const leakResistance = clamp(90 - microShare * 1.3 + impulseBonus);

  // 4. Goal Velocity: average progress across active goals
  const activeGoals = state.goals;
  const goalVelocity =
    activeGoals.length > 0
      ? clamp(
          activeGoals.reduce((s, g) => s + calculateGoalProgress(g).percent, 0) / activeGoals.length
        )
      : 45;

  // 5. Debt Health: 100 if zero active debts, else progress + payment discipline
  const activeDebts = state.debts.filter((d) => d.kind === 'debt' && !d.settled && d.amount > 0);
  let debtHealth = 100;
  if (activeDebts.length > 0) {
    const remaining = activeDebts.reduce((s, d) => s + d.amount, 0);
    const original = activeDebts.reduce((s, d) => s + Math.max(d.originalAmount ?? d.amount, d.amount), 0);
    const paidPct = original > 0 ? ((original - remaining) / original) * 100 : 0;
    debtHealth = clamp(45 + paidPct * 0.55);
  }

  // 6. Consistency: streak + unique active logging days
  const uniqueDays = new Set(realTxs.map((t) => t.date)).size;
  const consistency = clamp(Math.min(100, uniqueDays * 6 + state.gamification.streakDays * 5));

  const axes: FinancialDnaAxis[] = [
    { key: 'discipline', score: discipline },
    { key: 'resilience', score: resilience },
    { key: 'leakResistance', score: leakResistance },
    { key: 'goalVelocity', score: goalVelocity },
    { key: 'debtHealth', score: debtHealth },
    { key: 'consistency', score: consistency },
  ];

  const overallScore = Math.round(axes.reduce((s, a) => s + a.score, 0) / axes.length);
  const sorted = [...axes].sort((a, b) => b.score - a.score);
  const strongestAxis = sorted[0].key;
  const weakestAxis = sorted[sorted.length - 1].key;

  let archetype: FinancialArchetypeId = 'rising_rookie';
  if (!ready) {
    archetype = 'rising_rookie';
  } else if (overallScore >= 82 && resilience >= 75) {
    archetype = 'iron_vault';
  } else if (debtHealth >= 80 && goalVelocity >= 65) {
    archetype = 'strategist';
  } else if (consistency >= 70 && discipline >= 65) {
    archetype = 'steady_builder';
  } else if (leakResistance < 55) {
    archetype = 'impulse_hunter';
  } else {
    archetype = 'steady_builder';
  }

  return {
    status: ready ? 'ready' : 'collecting_clues',
    realTxCount: realTxs.length,
    requiredMinTx,
    daySpan,
    axes,
    overallScore,
    archetype,
    strongestAxis,
    weakestAxis,
  };
}

/* ============================================================================
 * IDENTITY H (DD-F042) — IMPULSE COOLING VAULT & REGRET SHIELD
 * ========================================================================== */

export function addImpulseVaultItem(
  state: AppState,
  input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    coolHours: 24 | 48 | 72;
    walletId?: string;
  },
  now = new Date()
): AppState {
  const cleanTitle = input.title.trim().slice(0, 80);
  const amount = Math.round(input.amount);
  if (!cleanTitle || !Number.isFinite(amount) || amount <= 0) return state;

  const unlockMs = now.getTime() + input.coolHours * 3_600_000;
  const item: ImpulseVaultItem = {
    id: `imp-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    category: input.category,
    amount,
    walletId: input.walletId ?? getDefaultWalletId(state),
    coolHours: input.coolHours,
    unlockAtIso: new Date(unlockMs).toISOString(),
    status: 'cooling',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  return {
    ...state,
    impulseVault: [item, ...(state.impulseVault ?? [])],
  };
}

export function getImpulseRemainingMs(item: ImpulseVaultItem, now = new Date()): number {
  const unlockMs = Date.parse(item.unlockAtIso);
  if (!Number.isFinite(unlockMs)) return 0;
  return Math.max(0, unlockMs - now.getTime());
}

export function resolveImpulseVaultItem(
  state: AppState,
  itemId: string,
  decision: 'skipped' | 'bought',
  options: { saveToGoalId?: string } = {},
  now = new Date()
): AppState {
  const list = state.impulseVault ?? [];
  const target = list.find((i) => i.id === itemId);
  if (!target || target.status !== 'cooling') return state;

  const nowIso = now.toISOString();
  let nextState: AppState = {
    ...state,
    impulseVault: list.map((i) =>
      i.id === itemId
        ? {
            ...i,
            status: decision,
            savedToGoalId: decision === 'skipped' ? options.saveToGoalId : undefined,
            updatedAt: nowIso,
          }
        : i
    ),
  };

  if (decision === 'skipped') {
    nextState = {
      ...nextState,
      gamification: {
        ...nextState.gamification,
        xp: nextState.gamification.xp + 40,
        impulseResistedCount: (nextState.gamification.impulseResistedCount ?? 0) + 1,
      },
      goals: options.saveToGoalId
        ? nextState.goals.map((g) =>
            g.id === options.saveToGoalId
              ? { ...g, currentAmount: g.currentAmount + target.amount, updatedAt: nowIso, isDemo: false }
              : g
          )
        : nextState.goals,
    };
  } else {
    nextState = applyTransactionSaveToState(
      nextState,
      {
        type: 'expense',
        amount: target.amount,
        category: target.category,
        note: `${target.title} (Impulse Vault Purchase)`,
        date: getTodayISO(now),
        isNeed: false,
        walletId: target.walletId,
      },
      now
    );
  }

  return nextState;
}
