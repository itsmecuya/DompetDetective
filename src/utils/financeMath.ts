import { SupportedLanguage, TranslationDictionary } from '../i18n/types';
import { formatCurrencyLocale, formatTemplate } from '../i18n/localeUtils';
import { en } from '../i18n/translations/en';
import {
  CategoryBudget,
  ExperienceMode,
  GoalMilestone,
  MascotMood,
  SavingsGoal,
  Transaction,
} from '../types/dompet';

export interface PeriodSummary {
  income: number;
  expense: number;
  net: number;
  count: number;
}

export interface MascotDecision {
  mood: MascotMood;
  headline: string;
  message: string;
  reasonCode: 'goal_achieved' | 'high_spending' | 'low_balance_vs_goal' | 'healthy_progress' | 'onboarding_welcome';
}

export interface DetectiveLevelInfo {
  level: number;
  title: string;
  currentXp: number;
  minXpForLevel: number;
  nextLevelXp: number | null;
  progressPercent: number;
}

export const DETECTIVE_LEVELS: ReadonlyArray<{ level: number; title: string; minXp: number }> = [
  { level: 1, title: 'Rookie Detective', minXp: 0 },
  { level: 2, title: 'Junior Detective', minXp: 150 },
  { level: 3, title: 'Smart Detective', minXp: 400 },
  { level: 4, title: 'Senior Detective', minXp: 800 },
  { level: 5, title: 'Master Detective', minXp: 1400 },
];

export function getDetectiveLevel(xp: number, t: TranslationDictionary = en): DetectiveLevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = DETECTIVE_LEVELS[0];
  let next: { level: number; title: string; minXp: number } | null = null;

  for (let i = 0; i < DETECTIVE_LEVELS.length; i++) {
    if (safeXp >= DETECTIVE_LEVELS[i].minXp) {
      current = DETECTIVE_LEVELS[i];
      next = DETECTIVE_LEVELS[i + 1] ?? null;
    }
  }

  const localizedTitle = t.levels[current.level] ?? current.title;

  if (!next) {
    return {
      level: current.level,
      title: localizedTitle,
      currentXp: safeXp,
      minXpForLevel: current.minXp,
      nextLevelXp: null,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const gained = safeXp - current.minXp;
  const pct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level: current.level,
    title: localizedTitle,
    currentXp: safeXp,
    minXpForLevel: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent: pct,
  };
}

export function calculateBalance(transactions: Transaction[]): number {
  return transactions.reduce((sum, tx) => {
    return tx.type === 'income' ? sum + tx.amount : sum - tx.amount;
  }, 0);
}

export function getTodayISO(referenceDate = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getTodayISO(dt);
}

export function summarizePeriod(
  transactions: Transaction[],
  period: 'today' | 'week' | 'month' | 'all',
  referenceISO = getTodayISO()
): PeriodSummary {
  const weekStart = addDaysISO(referenceISO, -6);
  const monthPrefix = referenceISO.slice(0, 7);

  const filtered = transactions.filter((tx) => {
    if (period === 'all') return true;
    if (period === 'today') return tx.date === referenceISO;
    if (period === 'week') return tx.date >= weekStart && tx.date <= referenceISO;
    return tx.date.startsWith(monthPrefix);
  });

  let income = 0;
  let expense = 0;
  for (const tx of filtered) {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;
  }

  return {
    income,
    expense,
    net: income - expense,
    count: filtered.length,
  };
}

export function getWeeklyDailyBreakdown(
  transactions: Transaction[],
  referenceISO = getTodayISO(),
  t: TranslationDictionary = en
): Array<{ date: string; label: string; income: number; expense: number }> {
  const dayNames = t.common.weekdaysShort;
  const result: Array<{ date: string; label: string; income: number; expense: number }> = [];

  for (let offset = -6; offset <= 0; offset++) {
    const date = addDaysISO(referenceISO, offset);
    const [y, m, d] = date.split('-').map(Number);
    const label = dayNames[new Date(y, m - 1, d).getDay()];
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.date === date) {
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }
    }
    result.push({ date, label, income, expense });
  }
  return result;
}

export function calculateGoalProgress(goal: SavingsGoal): {
  percent: number;
  remaining: number;
  completed: boolean;
  suggestedDaily: number;
  suggestedWeekly: number;
} {
  const safeTarget = Math.max(1, goal.targetAmount);
  const remaining = Math.max(0, safeTarget - goal.currentAmount);
  const percent = Math.min(100, Math.round((goal.currentAmount / safeTarget) * 100));
  const completed = goal.currentAmount >= goal.targetAmount;

  let daysLeft = 30;
  if (goal.targetDate) {
    const today = new Date();
    const [y, m, d] = goal.targetDate.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const diffMs = target.getTime() - today.getTime();
    daysLeft = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }

  const suggestedDaily = remaining === 0 ? 0 : Math.ceil(remaining / daysLeft);
  const suggestedWeekly = remaining === 0 ? 0 : Math.ceil(remaining / Math.max(1, daysLeft / 7));

  return { percent, remaining, completed, suggestedDaily, suggestedWeekly };
}

export interface EvaluatedGoalMilestone {
  id: string;
  title: string;
  targetAmount: number;
  percentOfGoal: number;
  reached: boolean;
  remainingAmount: number;
  isNext: boolean;
  isCustom: boolean;
}

export interface GoalMilestonesSummary {
  mode: 'custom' | 'auto';
  milestones: EvaluatedGoalMilestone[];
  reachedCount: number;
  totalCount: number;
  nextMilestone: EvaluatedGoalMilestone | null;
  overallPercent: number;
  remainingToGoal: number;
  completed: boolean;
}

export function normalizeGoalMilestones(
  rawMilestones: ReadonlyArray<Partial<GoalMilestone>> | undefined,
  goalTargetAmount: number
): GoalMilestone[] {
  if (!Array.isArray(rawMilestones) || rawMilestones.length === 0) {
    return [];
  }
  const safeGoalTarget = Math.max(1, Math.round(goalTargetAmount));
  const seenAmounts = new Set<number>();
  const cleaned: GoalMilestone[] = [];

  for (let i = 0; i < rawMilestones.length; i++) {
    const item = rawMilestones[i];
    if (!item || typeof item !== 'object') continue;
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 40) : '';
    const rawAmt = typeof item.targetAmount === 'number' ? item.targetAmount : Number.NaN;
    if (!title || !Number.isFinite(rawAmt) || rawAmt <= 0) continue;

    const clampedAmount = Math.min(safeGoalTarget, Math.max(1, Math.round(rawAmt)));
    if (seenAmounts.has(clampedAmount)) continue;
    seenAmounts.add(clampedAmount);

    const id =
      typeof item.id === 'string' && item.id.trim().length > 0
        ? item.id.trim().slice(0, 64)
        : `ms-${i + 1}-${clampedAmount}`;

    cleaned.push({
      id,
      title,
      targetAmount: clampedAmount,
    });
  }

  return cleaned.sort((a, b) => a.targetAmount - b.targetAmount).slice(0, 8);
}

export function evaluateGoalMilestones(
  goal: SavingsGoal,
  options?: { autoTitles?: [string, string, string, string] }
): GoalMilestonesSummary {
  const safeGoalTarget = Math.max(1, Math.round(goal.targetAmount));
  const safeCurrent = Math.max(0, Math.round(goal.currentAmount));
  const overallPercent = Math.min(100, Math.round((safeCurrent / safeGoalTarget) * 100));
  const remainingToGoal = Math.max(0, safeGoalTarget - safeCurrent);
  const completed = safeCurrent >= safeGoalTarget;

  const custom = normalizeGoalMilestones(goal.milestones, safeGoalTarget);
  const mode: 'custom' | 'auto' = custom.length > 0 ? 'custom' : 'auto';

  let baseMilestones: Array<{ id: string; title: string; targetAmount: number; isCustom: boolean }>;

  if (custom.length > 0) {
    baseMilestones = custom.map((m) => ({
      id: m.id,
      title: m.title,
      targetAmount: m.targetAmount,
      isCustom: true,
    }));
  } else {
    const defaultTitles: [string, string, string, string] = options?.autoTitles ?? [
      '25%',
      '50%',
      '75%',
      '100%',
    ];
    const fractions = [0.25, 0.5, 0.75, 1];
    const seen = new Set<number>();
    baseMilestones = [];
    for (let i = 0; i < fractions.length; i++) {
      const targetAmount =
        i === fractions.length - 1
          ? safeGoalTarget
          : Math.min(safeGoalTarget, Math.max(1, Math.round(safeGoalTarget * fractions[i])));
      if (seen.has(targetAmount)) continue;
      seen.add(targetAmount);
      baseMilestones.push({
        id: `auto-${Math.round(fractions[i] * 100)}`,
        title: defaultTitles[i],
        targetAmount,
        isCustom: false,
      });
    }
  }

  let foundNext = false;
  const evaluated: EvaluatedGoalMilestone[] = baseMilestones.map((m) => {
    const reached = safeCurrent >= m.targetAmount;
    const isNext = !reached && !foundNext;
    if (isNext) foundNext = true;
    const percentOfGoal = Math.min(100, Math.max(1, Math.round((m.targetAmount / safeGoalTarget) * 100)));
    return {
      id: m.id,
      title: m.title,
      targetAmount: m.targetAmount,
      percentOfGoal,
      reached,
      remainingAmount: Math.max(0, m.targetAmount - safeCurrent),
      isNext,
      isCustom: m.isCustom,
    };
  });

  const reachedCount = evaluated.filter((m) => m.reached).length;
  const nextMilestone = evaluated.find((m) => m.isNext) ?? null;

  return {
    mode,
    milestones: evaluated,
    reachedCount,
    totalCount: evaluated.length,
    nextMilestone,
    overallPercent,
    remainingToGoal,
    completed,
  };
}

export interface TimeMachineScenario {
  label: string;
  dailyAmount: number;
  weeklyAmount: number;
  daysToGoal: number;
  estimatedDate: string;
}

export function simulateMoneyTimeMachine(
  remainingAmount: number,
  baseDailySavings: number,
  referenceISO = getTodayISO(),
  t: TranslationDictionary = en
): TimeMachineScenario[] {
  const safeRemaining = Math.max(0, remainingAmount);
  const gentleDaily = Math.max(2_000, Math.round(baseDailySavings * 0.6 / 500) * 500);
  const steadyDaily = Math.max(5_000, Math.round(baseDailySavings / 500) * 500);
  const turboDaily = Math.max(10_000, Math.round(baseDailySavings * 1.6 / 500) * 500);

  const buildScenario = (label: string, daily: number): TimeMachineScenario => {
    if (safeRemaining === 0) {
      return {
        label,
        dailyAmount: daily,
        weeklyAmount: daily * 7,
        daysToGoal: 0,
        estimatedDate: referenceISO,
      };
    }
    const daysToGoal = Math.ceil(safeRemaining / daily);
    return {
      label,
      dailyAmount: daily,
      weeklyAmount: daily * 7,
      daysToGoal,
      estimatedDate: addDaysISO(referenceISO, daysToGoal),
    };
  };

  return [
    buildScenario(t.investigate.scenarios.gentle, gentleDaily),
    buildScenario(t.investigate.scenarios.steady, steadyDaily),
    buildScenario(t.investigate.scenarios.turbo, turboDaily),
  ];
}

/**
 * Mascot Expression Controller (mirrors Android MascotAnimationController.kt):
 * Evaluates current balance relative to active savings goals and recent spending ratio.
 * - Goal hit (`currentAmount >= targetAmount`) -> 'celebrating'
 * - High spending (monthly expense >= 85% of monthly income, or balance < 0) -> 'thinking'
 * - Moderate curiosity (balance < 40% of active goal target) -> 'curious'
 * - Healthy positive balance & steady savings -> 'happy'
 */
export function evaluateMascotExpression(params: {
  balance: number;
  goals: SavingsGoal[];
  monthlyIncome: number;
  monthlyExpense: number;
  budgets?: CategoryBudget[];
  transactions?: Transaction[];
  mode: ExperienceMode;
  justCompletedAction?: boolean;
  t?: TranslationDictionary;
  lang?: SupportedLanguage;
  privacyMasked?: boolean;
}): MascotDecision {
  const {
    balance,
    goals,
    monthlyIncome,
    monthlyExpense,
    mode,
    justCompletedAction,
    t = en,
    lang = 'en',
    privacyMasked = false,
  } = params;

  const fmt = (amount: number): string =>
    privacyMasked ? 'Rp ••••••' : formatCurrencyLocale(amount, lang);

  const completedGoal = goals.find((g) => g.currentAmount >= g.targetAmount);
  const primaryGoal = goals.find((g) => g.currentAmount < g.targetAmount) ?? goals[0];

  if (justCompletedAction || completedGoal) {
    const message = completedGoal
      ? formatTemplate(t.mascot.messages.goalReachedWithName, { goalName: completedGoal.name })
      : t.mascot.messages.goalReachedGeneric;
    return {
      mood: 'celebrating',
      headline:
        mode === 'junior' ? t.mascot.headlines.goalAchievedJunior : t.mascot.headlines.goalAchievedDefault,
      message,
      reasonCode: 'goal_achieved',
    };
  }

  const spendingRatio = monthlyIncome > 0 ? monthlyExpense / monthlyIncome : monthlyExpense > 0 ? 1.2 : 0;
  const isHighSpending = balance < 0 || spendingRatio >= 0.85;

  if (isHighSpending) {
    return {
      mood: 'thinking',
      headline:
        mode === 'junior' ? t.mascot.headlines.highSpendingJunior : t.mascot.headlines.highSpendingDefault,
      message:
        balance < 0
          ? t.mascot.messages.negativeBalance
          : formatTemplate(t.mascot.messages.highSpendingPct, {
              pct: Math.round(spendingRatio * 100),
            }),
      reasonCode: 'high_spending',
    };
  }

  if (primaryGoal && balance < primaryGoal.targetAmount * 0.4) {
    const remaining = Math.max(0, primaryGoal.targetAmount - primaryGoal.currentAmount);
    return {
      mood: 'curious',
      headline: t.mascot.headlines.lowBalance,
      message: formatTemplate(t.mascot.messages.remainingForGoal, {
        amount: fmt(remaining),
        goalName: primaryGoal.name,
      }),
      reasonCode: 'low_balance_vs_goal',
    };
  }

  return {
    mood: 'happy',
    headline: mode === 'pro' ? t.mascot.headlines.healthyPro : t.mascot.headlines.healthyDefault,
    message: primaryGoal
      ? formatTemplate(t.mascot.messages.healthyWithGoal, {
          balance: fmt(balance),
          goalName: primaryGoal.name,
          pct: calculateGoalProgress(primaryGoal).percent,
        })
      : formatTemplate(t.mascot.messages.healthyNoGoal, {
          balance: fmt(balance),
        }),
    reasonCode: 'healthy_progress',
  };
}
