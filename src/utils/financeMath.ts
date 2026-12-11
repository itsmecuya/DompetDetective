import { SupportedLanguage, TranslationDictionary } from '../i18n/types';
import { formatCurrencyLocale, formatTemplate } from '../i18n/localeUtils';
import { en } from '../i18n/translations/en';
import {
  CategoryBudget,
  ExperienceMode,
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
