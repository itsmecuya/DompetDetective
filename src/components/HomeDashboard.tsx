import {
  AppState,
  InvestigationCase,
  NavTab,
  TransactionType,
} from '../types/dompet';
import { useI18n } from '../i18n';
import {
  calculateGoalProgress,
  evaluateMascotExpression,
  getDetectiveLevel,
  getTodayISO,
  getWeeklyDailyBreakdown,
  summarizePeriod,
} from '../utils/financeMath';
import {
  calculateEmergencyRunway,
  evaluateBudgetAlerts,
} from '../utils/walletEngine';
import {
  computeSafeToSpend,
  evaluateSurvivalMode,
} from '../utils/detectiveIntelligence';
import { getDailyFinancialTip } from '../utils/academyCoach';
import { shouldShowSupportPrompt } from '../founder/founderConfig';
import { MascotStage } from './MascotStage';
import { DreamIllustration } from './DreamIllustration';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Brain,
  Clock,
  Heart,
  Lightbulb,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface HomeDashboardProps {
  state: AppState;
  balance: number;
  cases: InvestigationCase[];
  justCelebrated: boolean;
  onOpenAddTx: (type: TransactionType) => void;
  onNavigate: (tab: NavTab, subSection?: string) => void;
  onToggleSurvivalMode: () => void;
  onClearDemoData: () => void;
  onOpenQrisModal: () => void;
  onSnoozeSupportPrompt: () => void;
  onDismissSupportPromptPermanently: () => void;
}

export function HomeDashboard({
  state,
  balance,
  cases,
  justCelebrated,
  onOpenAddTx,
  onNavigate,
  onToggleSurvivalMode,
  onClearDemoData,
  onOpenQrisModal,
  onSnoozeSupportPrompt,
  onDismissSupportPromptPermanently,
}: HomeDashboardProps) {
  const { t, lang, privacyMasked, formatMoney, formatCompactMoney, tr, categoryLabel } = useI18n();
  const today = getTodayISO();
  const todaySummary = summarizePeriod(state.transactions, 'today', today);
  const monthSummary = summarizePeriod(state.transactions, 'month', today);
  const weeklyDays = getWeeklyDailyBreakdown(state.transactions, today, t);
  const maxWeeklyVal = Math.max(
    1,
    ...weeklyDays.map((d) => Math.max(d.income, d.expense))
  );

  const safeToSpend = computeSafeToSpend(state);
  const survival = evaluateSurvivalMode(state, safeToSpend);
  const runway = calculateEmergencyRunway(
    safeToSpend.liquidBalanceIdr,
    state.transactions,
    state.profile.monthlyEssentialNeedIdr,
    today
  );
  const budgetAlerts = evaluateBudgetAlerts(
    state.budgets,
    state.transactions,
    state.profile.paydayStartDay ?? 1,
    today
  ).filter((b) => b.severity !== 'safe');
  const dailyTip = getDailyFinancialTip(today);

  const mascotDecision = evaluateMascotExpression({
    balance,
    goals: state.goals,
    monthlyIncome: monthSummary.income,
    monthlyExpense: monthSummary.expense,
    budgets: state.budgets,
    transactions: state.transactions,
    mode: state.profile.mode,
    justCompletedAction: justCelebrated,
    t,
    lang,
    privacyMasked,
  });

  const levelInfo = getDetectiveLevel(state.gamification.xp, t);
  const activeGoal = state.goals.find((g) => g.currentAmount < g.targetAmount) ?? state.goals[0];
  const dailyMission =
    state.gamification.missions.find((m) => m.cadence === 'daily' && !m.claimed) ??
    state.gamification.missions[0];
  const dailyMissionCopy = dailyMission ? t.missions.items[dailyMission.id] : undefined;
  const latestCase = cases[0] ?? null;

  const hasDemoData =
    state.transactions.some((tx) => tx.isDemo) || state.goals.some((g) => g.isDemo);
  const showGentleSupport = shouldShowSupportPrompt(state);

  return (
    <div className="space-y-6">
      {hasDemoData && (
        <div
          role="region"
          aria-label={t.home.demoBannerTitle}
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="text-sm text-amber-950 dark:text-amber-100">
            <span className="font-bold">{t.home.demoBannerTitle}</span>{' '}
            <span className="text-amber-800 dark:text-amber-200">
              {t.home.demoBannerDesc}
            </span>
          </div>
          <button
            type="button"
            onClick={onClearDemoData}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F1E3D] border border-amber-300 dark:border-amber-600 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            {t.home.removeDemoBtn}
          </button>
        </div>
      )}

      {/* Survival Mode Banner / Non-blocking suggestion */}
      {(survival.active || survival.shouldSuggest) && (
        <div
          role="region"
          aria-label={t.ext.survivalActiveBadge}
          className={`rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
            survival.active
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700/60'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldAlert
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                survival.active ? 'text-rose-600 dark:text-rose-300' : 'text-amber-600 dark:text-amber-300'
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="font-extrabold text-[#0F1E3D] dark:text-white">
                {survival.active ? t.ext.survivalActiveBadge : t.ext.survivalSuggestion}
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">{survival.advisoryMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSurvivalMode}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
              survival.active
                ? 'bg-white dark:bg-[#0F1E3D] border border-rose-300 text-rose-700 dark:text-rose-200'
                : 'bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D]'
            }`}
          >
            {survival.active ? t.ext.disableSurvivalBtn : t.ext.enableSurvivalBtn}
          </button>
        </div>
      )}

      {/* Hero Row: Mascot + Current Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <MascotStage
            decision={mascotDecision}
            greeting={`${tr(t.home.greetingPrefix, { name: state.profile.nickname })} · ${t.modes[state.profile.mode].title}`}
          />

          {/* Quick Actions */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAddTx('income')}
              className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.home.quickIncome}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAddTx('expense')}
              className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 hover:opacity-95 text-white dark:text-[#0F1E3D] font-bold text-sm inline-flex items-center justify-center gap-1.5 shadow-xs transition-opacity"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.home.quickExpense}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('missions', 'academy')}
              className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 hover:border-slate-300 text-[#0F1E3D] dark:text-slate-100 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Brain className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.home.quickQuiz}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('investigate', 'timemachine')}
              className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 hover:border-slate-300 text-[#0F1E3D] dark:text-slate-100 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.home.quickTimeMachine}</span>
            </button>
          </div>
        </div>

        {/* Balance, Safe-to-Spend & Emergency Runway Card */}
        <section
          aria-label={t.home.currentBalanceLabel}
          className="lg:col-span-5 rounded-3xl bg-[#0F1E3D] text-white p-5 sm:p-6 flex flex-col justify-between shadow-sm space-y-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span>{t.home.currentBalanceLabel}</span>
              <span>{t.home.offlineVault}</span>
            </div>
            <p
              data-testid="home-balance"
              className="mt-2 text-3xl sm:text-4xl font-extrabold font-money tracking-tight text-white"
            >
              {formatMoney(balance)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-200 font-semibold">{t.ext.safeToSpendTitle}</span>
              <span
                className={`font-money font-extrabold ${
                  safeToSpend.status === 'critical'
                    ? 'text-rose-300'
                    : safeToSpend.status === 'caution'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {formatMoney(safeToSpend.dailySafeToSpendIdr)} {t.common.perDay}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-300 pt-1">
              <div>
                <span>{t.ext.remainingToday}: </span>
                <strong className="text-white font-money">
                  {formatCompactMoney(safeToSpend.remainingTodayIdr)}
                </strong>
              </div>
              <div>
                <span>{t.ext.committedBills}: </span>
                <strong className="text-white font-money">
                  {formatCompactMoney(safeToSpend.committedBillsIdr)}
                </strong>
              </div>
              <div>
                <span>{t.ext.runwayLabel}: </span>
                <strong className="text-amber-300 font-money">
                  {tr(t.ext.runwayMonths, { months: runway.runwayMonths })}
                </strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <div>
              <div className="flex items-center gap-1 text-xs text-emerald-300">
                <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.home.todayIncome}</span>
              </div>
              <p className="mt-1 text-base sm:text-lg font-bold font-money text-white">
                {formatMoney(todaySummary.income)}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1 text-xs text-amber-300">
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.home.todayExpense}</span>
              </div>
              <p className="mt-1 text-base sm:text-lg font-bold font-money text-white">
                {formatMoney(todaySummary.expense)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Budget Alerts & Daily Micro Tip Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-3 flex items-start gap-3">
          <Lightbulb className="w-4 h-4 text-emerald-600 dark:text-emerald-300 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="text-xs">
            <p className="font-extrabold text-[#0F1E3D] dark:text-white">{t.ext.dailyTipTitle}</p>
            <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">{dailyTip}</p>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>{t.ext.budgetAlertsTitle}</span>
            </p>
            {budgetAlerts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.ext.liquidPool}: {formatCompactMoney(safeToSpend.liquidBalanceIdr)}
              </p>
            ) : (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 truncate mt-0.5">
                {categoryLabel(budgetAlerts[0].category)} ({budgetAlerts[0].ratioPercent}% —{' '}
                {budgetAlerts[0].severity === 'over_100' ? t.ext.budgetOver100 : t.ext.budgetWarning80})
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold shrink-0"
          >
            {t.home.openWallet}
          </button>
        </div>
      </div>

      {/* Middle Grid: Weekly Financial Summary + Detective Level & XP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section
          aria-label={t.home.weeklySummaryTitle}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.home.weeklySummaryTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.home.weeklySummarySub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold text-[#0F1E3D] dark:text-emerald-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              {t.home.openWallet}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
            {weeklyDays.map((day) => {
              const incH = Math.round((day.income / maxWeeklyVal) * 100);
              const expH = Math.round((day.expense / maxWeeklyVal) * 100);
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <div className="w-full flex items-end justify-center gap-1 h-24">
                    <div
                      title={`${t.home.quickIncome} ${day.label}: ${formatMoney(day.income)}`}
                      style={{ height: `${Math.max(day.income > 0 ? 12 : 4, incH)}%` }}
                      className={`w-2.5 sm:w-3 rounded-t-md ${
                        day.income > 0
                          ? 'bg-emerald-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                    <div
                      title={`${t.home.quickExpense} ${day.label}: ${formatMoney(day.expense)}`}
                      style={{ height: `${Math.max(day.expense > 0 ? 12 : 4, expH)}%` }}
                      className={`w-2.5 sm:w-3 rounded-t-md ${
                        day.expense > 0
                          ? 'bg-amber-400'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <span>{t.home.weeklyLegend}</span>
            <span className="font-money font-semibold">
              {t.home.monthNetPrefix} {formatCompactMoney(monthSummary.net)}
            </span>
          </div>
        </section>

        {/* Detective Rank & XP + Daily Mission */}
        <section
          aria-label={t.home.dailyMissionLabel}
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tr(t.home.levelLabel, { level: levelInfo.level })} ·{' '}
                    {tr(t.home.streakSuffix, { days: state.gamification.streakDays })}
                  </p>
                  <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                    {levelInfo.title}
                  </h3>
                </div>
              </div>
              <span className="font-money text-sm font-bold text-amber-600 dark:text-amber-300 shrink-0">
                {levelInfo.currentXp} XP
              </span>
            </div>

            <div className="mt-3">
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#0B1528] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {levelInfo.nextLevelXp
                  ? tr(t.home.xpToNext, { xp: levelInfo.nextLevelXp - levelInfo.currentXp })
                  : t.home.maxRankReached}
              </p>
            </div>
          </div>

          {dailyMission && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.home.dailyMissionLabel} · +{dailyMission.xpReward} XP
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('missions')}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t.home.viewAll}
                </button>
              </div>
              <p className="mt-1 text-sm font-bold text-[#0F1E3D] dark:text-white">
                {dailyMissionCopy?.title ?? dailyMission.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {dailyMissionCopy?.description ?? dailyMission.description}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Active Savings Goal + Latest Investigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section
          aria-label={t.home.savingsProgressTitle}
          className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.home.savingsProgressTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('investigate', 'savings')}
              className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 shrink-0"
            >
              {t.home.manageGoals}
            </button>
          </div>

          {activeGoal ? (
            (() => {
              const prog = calculateGoalProgress(activeGoal);
              return (
                <div className="flex items-start gap-3.5">
                  <DreamIllustration icon={activeGoal.icon} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-[#0F1E3D] dark:text-white truncate">
                        {activeGoal.name}
                      </p>
                      <span className="font-money text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        {prog.percent}%
                      </span>
                    </div>
                    <p className="text-xs font-money text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatMoney(activeGoal.currentAmount)} / {formatMoney(activeGoal.targetAmount)}
                    </p>
                    <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#0B1528] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                      {prog.completed
                        ? t.home.goalAchievedShort
                        : tr(t.home.suggestedPaceWeekly, {
                            amount: formatMoney(prog.suggestedWeekly),
                          })}
                    </p>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="py-4 text-sm text-slate-500 dark:text-slate-400">
              {t.home.noGoalsYet}
            </div>
          )}
        </section>

        <section
          aria-label={t.home.latestInvestigationTitle}
          className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.home.latestInvestigationTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('investigate')}
              className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold text-[#0F1E3D] dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              {t.home.openCaseBoard}
            </button>
          </div>

          {latestCase ? (
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 border border-amber-200/70 dark:border-amber-700/50 flex items-center justify-center shrink-0">
                <Search className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {latestCase.title}
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#0F1E3D] dark:text-white">
                  {latestCase.headline}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {latestCase.detail}
                </p>
              </div>
            </div>
          ) : (
            <p className="py-4 text-sm text-slate-500 dark:text-slate-400">
              {t.home.noExpensesYet}
            </p>
          )}
        </section>
      </div>

      {showGentleSupport && (
        <section
          data-testid="gentle-support-prompt"
          aria-label={t.support.gentlePromptTitle}
          className="rounded-3xl bg-white dark:bg-[#132242] border border-emerald-200 dark:border-emerald-800/60 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#0F1E3D] dark:text-white">
                {t.support.gentlePromptTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {t.support.gentlePromptDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenQrisModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              {t.support.supportViaQrisBtn}
            </button>
            <button
              type="button"
              onClick={onSnoozeSupportPrompt}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t.support.laterBtn}
            </button>
            <button
              type="button"
              onClick={onDismissSupportPromptPermanently}
              className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
            >
              {t.support.neverShowBtn}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
