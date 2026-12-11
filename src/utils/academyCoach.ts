import { AppState } from '../types/dompet';
import {
  DetectedAnomaly,
  FinancialDnaProfile,
  SafeToSpendSummary,
} from './detectiveIntelligence';
import { getTodayISO } from './financeMath';

export interface AcademyRecommendation {
  id: string;
  module: 'quiz' | 'escape_room' | 'mini_business' | 'debt_strategy' | 'impulse_vault';
  priority: 'high' | 'medium';
  titleKey: 'quiz' | 'escapeRoom' | 'miniBusiness' | 'debtPlan' | 'coolingVault';
  reason: string;
}

const DAILY_MICRO_TIPS: readonly string[] = [
  'Check Safe-to-Spend before opening shopping apps—every paused Want compounds into your Dream Goal.',
  'Small daily leaks (boba, delivery fees, impulse snacks) add up faster than big rare purchases.',
  'Tagging Needs vs Wants honestly trains your Financial DNA far faster than strict deprivation.',
  'Always pay high-APR debts first with Avalanche if your goal is minimizing total interest paid.',
  'Put 10-20% toward your savings goal right when allowance or salary arrives before spending starts.',
  'Review recurring bills once a month—canceling even one unused subscription frees cashflow all year.',
  'Use a 24h Cooling Vault pause on non-essential buys above Rp 50.000 to cut impulse regret.',
];

export function getDailyFinancialTip(referenceISO = getTodayISO()): string {
  const numericSeed = referenceISO
    .split('-')
    .map(Number)
    .reduce((acc, n) => acc + (Number.isFinite(n) ? n : 0), 0);
  return DAILY_MICRO_TIPS[numericSeed % DAILY_MICRO_TIPS.length];
}

export function recommendAcademyModules(params: {
  state: AppState;
  dna: FinancialDnaProfile;
  safeToSpend: SafeToSpendSummary;
  anomalies: DetectedAnomaly[];
}): AcademyRecommendation[] {
  const { state, dna, safeToSpend, anomalies } = params;
  const recs: AcademyRecommendation[] = [];

  const activeDebts = state.debts.filter((d) => d.kind === 'debt' && !d.settled && d.amount > 0);
  if (activeDebts.length > 0 && !state.gamification.debtStrategyBonusClaimed) {
    recs.push({
      id: 'rec-debt',
      module: 'debt_strategy',
      priority: 'high',
      titleKey: 'debtPlan',
      reason: `You have ${activeDebts.length} active debt(s). Simulate Snowball vs Avalanche to pick your fastest payoff route.`,
    });
  }

  if (
    safeToSpend.status === 'critical' ||
    dna.weakestAxis === 'leakResistance' ||
    anomalies.some((a) => a.kind === 'late_night_impulse' || a.kind === 'micro_burst')
  ) {
    recs.push({
      id: 'rec-impulse',
      module: 'impulse_vault',
      priority: 'high',
      titleKey: 'coolingVault',
      reason: 'High impulse or tight Safe-to-Spend detected—park next Want in the 24h Cooling Vault.',
    });
  }

  if (!state.gamification.escapeRoomSolved) {
    recs.push({
      id: 'rec-escape',
      module: 'escape_room',
      priority: 'medium',
      titleKey: 'escapeRoom',
      reason: 'Solve the Budget Escape Room puzzle to sharpen allocation instincts and earn +120 XP.',
    });
  }

  if (state.gamification.completedQuizIds.length < 3) {
    recs.push({
      id: 'rec-quiz',
      module: 'quiz',
      priority: 'medium',
      titleKey: 'quiz',
      reason: `Complete interactive financial quizzes (${state.gamification.completedQuizIds.length}/3 finished) to level up your detective rank.`,
    });
  }

  if (state.gamification.miniBusinessBestProfit <= 0) {
    recs.push({
      id: 'rec-biz',
      module: 'mini_business',
      priority: 'medium',
      titleKey: 'miniBusiness',
      reason: 'Run a virtual Mini Business pricing & cost simulation to master profit margins.',
    });
  }

  return recs.slice(0, 3);
}
