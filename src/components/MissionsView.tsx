import { useEffect, useMemo, useState } from 'react';
import { AppState, NavTab } from '../types/dompet';
import { EDUCATION_CARDS, ESCAPE_ROOM_STAGES, FINANCIAL_QUIZZES } from '../data/education';
import { DETECTIVE_LEVELS, getDetectiveLevel } from '../utils/financeMath';
import {
  computeFinancialDna,
  computeSafeToSpend,
  detectAnomalies,
} from '../utils/detectiveIntelligence';
import { recommendAcademyModules } from '../utils/academyCoach';
import { useI18n } from '../i18n';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Coins,
  Compass,
  Flame,
  KeyRound,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Store,
  Trophy,
} from 'lucide-react';

const NEEDS_WANTS_ITEMS_META: Array<{ id: string; price: number; isNeed: boolean }> = [
  { id: 'nw-1', price: 15000, isNeed: true },
  { id: 'nw-2', price: 28000, isNeed: false },
  { id: 'nw-3', price: 18000, isNeed: true },
  { id: 'nw-4', price: 35000, isNeed: false },
  { id: 'nw-5', price: 10000, isNeed: true },
];

interface MissionsViewProps {
  state: AppState;
  initialSection?: 'missions' | 'academy';
  onClaimMission: (missionId: string) => void;
  onCompleteQuiz: (quizId: string, xpReward: number) => void;
  onSolveEscapeRoom: () => void;
  onFinishMiniBusiness: (profit: number) => void;
  onNavigate?: (tab: NavTab, subSection?: string) => void;
}

export function MissionsView({
  state,
  initialSection = 'missions',
  onClaimMission,
  onCompleteQuiz,
  onSolveEscapeRoom,
  onFinishMiniBusiness,
  onNavigate,
}: MissionsViewProps) {
  const { t, formatMoney, tr } = useI18n();
  const [tab, setTab] = useState<'missions' | 'academy'>(initialSection);
  const [academyMode, setAcademyMode] = useState<
    'quizzes' | 'needswants' | 'escape' | 'business' | 'lessons'
  >('quizzes');
  const [nwIndex, setNwIndex] = useState(0);
  const [nwScore, setNwScore] = useState(0);
  const [nwFeedback, setNwFeedback] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialSection);
  }, [initialSection]);

  // Quiz interactive state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  // Escape Room state
  const [escapeStageIdx, setEscapeStageIdx] = useState(0);
  const [escapeFeedback, setEscapeFeedback] = useState<string | null>(null);
  const [escapeUnlocked, setEscapeUnlocked] = useState(state.gamification.escapeRoomSolved);

  // Virtual Mini Business ("Es Teh Detective Stand") 5-day simulation
  const [bizDay, setBizDay] = useState(1);
  const [bizCash, setBizCash] = useState(100_000);
  const [bizCups, setBizCups] = useState(20);
  const [bizPrice, setBizPrice] = useState(5000);
  const [bizHistory, setBizHistory] = useState<
    Array<{ day: number; cost: number; sold: number; revenue: number; profit: number }>
  >([]);

  const levelInfo = getDetectiveLevel(state.gamification.xp, t);
  const minimalMode = Boolean(state.profile.minimalGamificationMode);
  const freezeCount = state.gamification.streakFreezeCount ?? 0;

  const hasReal = state.transactions.some((tx) => !tx.isDemo);
  const coachRecommendations = useMemo(() => {
    const dna = computeFinancialDna(state, { includeDemo: !hasReal });
    const safeToSpend = computeSafeToSpend(state);
    const anomalies = detectAnomalies(state.transactions, state.dismissedAlerts ?? [], {
      includeDemo: !hasReal,
    });
    return recommendAcademyModules({ state, dna, safeToSpend, anomalies });
  }, [state, hasReal]);

  const modeQuizzes = useMemo(
    () => FINANCIAL_QUIZZES.filter((q) => q.modes.includes(state.profile.mode)),
    [state.profile.mode]
  );

  const badgeIcon = (key: string) => {
    switch (key) {
      case 'magnifier':
        return Search;
      case 'coin':
        return Coins;
      case 'shield':
        return ShieldCheck;
      case 'flame':
        return Flame;
      case 'brain':
        return Brain;
      default:
        return Trophy;
    }
  };

  const handleOpenRecommendation = (
    module: 'quiz' | 'escape_room' | 'mini_business' | 'debt_strategy' | 'impulse_vault'
  ) => {
    if (module === 'quiz') {
      setTab('academy');
      setAcademyMode('quizzes');
    } else if (module === 'escape_room') {
      setTab('academy');
      setAcademyMode('escape');
    } else if (module === 'mini_business') {
      setTab('academy');
      setAcademyMode('business');
    } else if (module === 'debt_strategy') {
      onNavigate?.('wallet');
    } else if (module === 'impulse_vault') {
      onNavigate?.('investigate', 'savings');
    }
  };

  const handleEscapeChoice = (isCorrect: boolean, feedback: string) => {
    setEscapeFeedback(feedback);
    if (isCorrect) {
      if (escapeStageIdx + 1 < ESCAPE_ROOM_STAGES.length) {
        setTimeout(() => {
          setEscapeStageIdx((i) => i + 1);
          setEscapeFeedback(null);
        }, 700);
      } else {
        setEscapeUnlocked(true);
        onSolveEscapeRoom();
      }
    }
  };

  const handleSimulateBusinessDay = () => {
    const unitCost = 2500;
    const totalCost = bizCups * unitCost;
    if (totalCost > bizCash || bizDay > 5) return;

    const demandFactor =
      bizPrice <= 4000 ? 0.95 : bizPrice <= 6000 ? 0.85 : bizPrice <= 8000 ? 0.55 : 0.3;
    const cupsSold = Math.min(bizCups, Math.max(1, Math.round(bizCups * demandFactor)));
    const revenue = cupsSold * bizPrice;
    const profit = revenue - totalCost;
    const nextCash = bizCash + profit;

    setBizCash(nextCash);
    const entry = { day: bizDay, cost: totalCost, sold: cupsSold, revenue, profit };
    const nextHist = [...bizHistory, entry];
    setBizHistory(nextHist);

    if (bizDay === 5) {
      const totalProfit = nextCash - 100_000;
      onFinishMiniBusiness(totalProfit);
    }
    setBizDay((d) => d + 1);
  };

  const resetBusinessSim = () => {
    setBizDay(1);
    setBizCash(100_000);
    setBizCups(20);
    setBizPrice(5000);
    setBizHistory([]);
  };

  const currentEscapeStageMeta = ESCAPE_ROOM_STAGES[escapeStageIdx];
  const currentEscapeStageCopy = t.missions.escapeStages[escapeStageIdx];

  return (
    <div className="space-y-6">
      {/* Rank Banner or Calm Mode Notice */}
      {minimalMode ? (
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-[#0F1E3D] dark:text-white">
            {t.ext.minimalModeNotice}
          </p>
        </section>
      ) : (
        <section className="rounded-3xl bg-[#0F1E3D] text-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#0F1E3D] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-slate-300">
                  {tr(t.missions.rankHeader, {
                    level: levelInfo.level,
                    total: DETECTIVE_LEVELS.length,
                  })}
                </p>
                <h2 className="text-xl font-extrabold text-white">{levelInfo.title}</h2>
              </div>
            </div>

            <div className="text-start sm:text-end space-y-1">
              <p className="font-money text-2xl font-extrabold text-amber-300">
                {levelInfo.currentXp} XP
              </p>
              <p className="text-xs text-emerald-300">
                {tr(t.missions.streakGentle, { days: state.gamification.streakDays })}
              </p>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>

          {/* Streak Freeze Protection Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-sky-200">
              <Snowflake className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t.ext.streakFreezeLabel}: {freezeCount}/2
              </span>
            </span>
            <span className="text-slate-300">{t.ext.freezeProtectedHint}</span>
          </div>
        </section>
      )}

      {/* Adaptive Academy Coach */}
      {coachRecommendations.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div>
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{t.ext.coachTitle}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.coachSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {coachRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-3"
              >
                <div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                      rec.priority === 'high'
                        ? 'bg-amber-400 text-[#0F1E3D]'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                    }`}
                  >
                    {rec.priority === 'high' ? t.ext.priorityHigh : t.ext.priorityMedium}
                  </span>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-2 leading-relaxed">
                    {rec.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenRecommendation(rec.module)}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold self-start"
                >
                  {rec.module === 'quiz'
                    ? t.missions.academyTabs.quizzes
                    : rec.module === 'escape_room'
                    ? t.missions.academyTabs.escape
                    : rec.module === 'mini_business'
                    ? t.missions.academyTabs.business
                    : rec.module === 'impulse_vault'
                    ? t.ext.vaultTitle
                    : t.wallet.debtsTitle}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main sub-tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('missions')}
          className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold border transition-colors ${
            tab === 'missions'
              ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
              : 'bg-white dark:bg-[#132242] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
          }`}
        >
          {t.missions.tabs.missions}
        </button>
        <button
          type="button"
          onClick={() => setTab('academy')}
          className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold border transition-colors ${
            tab === 'academy'
              ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
              : 'bg-white dark:bg-[#132242] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
          }`}
        >
          {t.missions.tabs.academy}
        </button>
      </div>

      {tab === 'missions' && (
        <div className="space-y-6">
          {/* Missions */}
          <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.missions.challengesTitle}
            </h3>
            <div className="space-y-3">
              {state.gamification.missions.map((m) => {
                const cadenceText = t.missions.cadence[m.cadence];
                const missionCopy = t.missions.items[m.id];
                const safeTarget =
                  Number.isFinite(m.targetCount) && m.targetCount > 0 ? m.targetCount : 1;
                const safeProgress =
                  Number.isFinite(m.progressCount) && m.progressCount >= 0 ? m.progressCount : 0;
                const pct = Math.min(100, Math.round((safeProgress / safeTarget) * 100));
                const canClaim = m.completed && !m.claimed && safeProgress >= safeTarget;
                return (
                  <div
                    key={m.id}
                    data-mission-id={m.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {cadenceText}
                        {!minimalMode ? ` · +${m.xpReward} XP` : ''}
                      </p>
                      <p className="font-bold text-sm text-[#0F1E3D] dark:text-white mt-0.5">
                        {missionCopy?.title ?? m.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {missionCopy?.description ?? m.description}
                      </p>
                      <div className="mt-2 flex items-center gap-2.5 max-w-xs">
                        <div className="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {Math.min(safeProgress, safeTarget)}/{safeTarget}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {m.claimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          {t.missions.claimed}
                        </span>
                      ) : canClaim ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(m.id)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F1E3D] text-xs font-extrabold transition-colors"
                        >
                          {minimalMode ? t.common.confirm : tr(t.missions.claimXp, { xp: m.xpReward })}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed opacity-85"
                        >
                          {t.missions.lockedHint}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Virtual Badges (hidden in minimal calm mode) */}
          {!minimalMode && (
            <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white mb-3">
                {t.missions.badgesTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.gamification.badges.map((b) => {
                  const Icon = badgeIcon(b.iconKey);
                  const badgeCopy = t.missions.badges[b.id];
                  return (
                    <div
                      key={b.id}
                      className={`p-4 rounded-2xl border flex items-start gap-3 ${
                        b.unlocked
                          ? 'bg-amber-50/60 dark:bg-amber-950/25 border-amber-200 dark:border-amber-700/60'
                          : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-800 opacity-70'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          b.unlocked
                            ? 'bg-amber-400 text-[#0F1E3D]'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-[#0F1E3D] dark:text-white">
                          {badgeCopy?.title ?? b.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {badgeCopy?.description ?? b.description}
                        </p>
                        <p className="text-[11px] font-semibold mt-1 text-emerald-700 dark:text-emerald-300">
                          {b.unlocked ? t.missions.unlocked : t.missions.lockedHint}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'academy' && (
        <div className="space-y-5">
          {/* Academy Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'quizzes', label: t.missions.academyTabs.quizzes, icon: Brain },
                { id: 'needswants', label: t.missions.academyTabs.needswants, icon: Sparkles },
                { id: 'escape', label: t.missions.academyTabs.escape, icon: KeyRound },
                { id: 'business', label: t.missions.academyTabs.business, icon: Store },
                { id: 'lessons', label: t.missions.academyTabs.lessons, icon: BookOpen },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAcademyMode(item.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 ${
                    academyMode === item.id
                      ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-amber-400 dark:text-[#0F1E3D] dark:border-amber-400'
                      : 'bg-white dark:bg-[#132242] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {academyMode === 'needswants' && (
            <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {t.missions.nwKicker}
                  </p>
                  <h3 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                    {t.missions.nwTitle}
                  </h3>
                </div>
                <span className="font-money text-sm font-bold text-amber-600 dark:text-amber-300 shrink-0">
                  {tr(t.missions.scoreLabel, {
                    score: nwScore,
                    total: NEEDS_WANTS_ITEMS_META.length,
                  })}
                </span>
              </div>

              {nwIndex < NEEDS_WANTS_ITEMS_META.length ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tr(t.missions.itemOf, {
                        current: nwIndex + 1,
                        total: NEEDS_WANTS_ITEMS_META.length,
                      })}
                    </p>
                    <p className="text-lg font-extrabold text-[#0F1E3D] dark:text-white mt-0.5">
                      {t.missions.nwItems[nwIndex]?.item} ({formatMoney(NEEDS_WANTS_ITEMS_META[nwIndex].price)})
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const curMeta = NEEDS_WANTS_ITEMS_META[nwIndex];
                        const curCopy = t.missions.nwItems[nwIndex];
                        const ok = curMeta.isNeed === true;
                        const nextScore = ok ? nwScore + 1 : nwScore;
                        setNwScore(nextScore);
                        setNwFeedback(
                          tr(
                            ok ? t.missions.nwFeedbackRightNeed : t.missions.nwFeedbackWrongNeed,
                            { tip: curCopy?.tip ?? '' }
                          )
                        );
                        setTimeout(() => {
                          setNwFeedback(null);
                          const next = nwIndex + 1;
                          setNwIndex(next);
                          if (next === NEEDS_WANTS_ITEMS_META.length) {
                            onCompleteQuiz('game-needs-wants', 40);
                          }
                        }, 800);
                      }}
                      className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
                    >
                      {t.txModal.essentialNeed}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const curMeta = NEEDS_WANTS_ITEMS_META[nwIndex];
                        const curCopy = t.missions.nwItems[nwIndex];
                        const ok = curMeta.isNeed === false;
                        const nextScore = ok ? nwScore + 1 : nwScore;
                        setNwScore(nextScore);
                        setNwFeedback(
                          tr(
                            ok ? t.missions.nwFeedbackRightWant : t.missions.nwFeedbackWrongWant,
                            { tip: curCopy?.tip ?? '' }
                          )
                        );
                        setTimeout(() => {
                          setNwFeedback(null);
                          const next = nwIndex + 1;
                          setNwIndex(next);
                          if (next === NEEDS_WANTS_ITEMS_META.length) {
                            onCompleteQuiz('game-needs-wants', 40);
                          }
                        }, 800);
                      }}
                      className="min-h-[48px] rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] font-bold text-sm"
                    >
                      {t.txModal.funWant}
                    </button>
                  </div>

                  {nwFeedback && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {nwFeedback}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 space-y-3">
                  <p className="font-extrabold text-base text-emerald-900 dark:text-emerald-100">
                    {tr(t.missions.nwComplete, {
                      score: nwScore,
                      total: NEEDS_WANTS_ITEMS_META.length,
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNwIndex(0);
                      setNwScore(0);
                      setNwFeedback(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F1E3D] text-white text-xs font-bold"
                  >
                    {t.common.playAgain}
                  </button>
                </div>
              )}
            </section>
          )}

          {academyMode === 'quizzes' && (
            <div className="space-y-4">
              {modeQuizzes.map((q) => {
                const alreadyDone = state.gamification.completedQuizIds.includes(q.id);
                const chosen = selectedAnswers[q.id];
                const answered = chosen !== undefined;
                const isRight = chosen === q.correctIndex;
                const quizCopy = t.missions.quizzes[q.id];
                const options = quizCopy?.options ?? q.options;

                return (
                  <article
                    key={q.id}
                    className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        {quizCopy?.topic ?? q.topic}
                        {!minimalMode ? ` · +${q.xpReward} XP` : ''}
                      </span>
                      {alreadyDone && (
                        <span className="font-bold text-amber-600">{t.missions.quizCompleted}</span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                      {quizCopy?.question ?? q.question}
                    </h3>
                    <div className="space-y-2">
                      {options.map((opt, idx) => {
                        const isThisChosen = chosen === idx;
                        const correctOpt = idx === q.correctIndex;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: idx }));
                              if (idx === q.correctIndex) {
                                onCompleteQuiz(q.id, q.xpReward);
                              }
                            }}
                            className={`w-full text-start min-h-[44px] px-4 py-2.5 rounded-2xl border text-sm font-medium transition-colors ${
                              answered && correctOpt
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                                : isThisChosen && !correctOpt
                                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100'
                                : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p
                        className={`text-xs font-medium leading-relaxed ${
                          isRight
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {isRight ? t.missions.quizCorrectPrefix : t.missions.quizWrongPrefix}
                        {quizCopy?.explanation ?? q.explanation}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {academyMode === 'escape' && (
            <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                    {tr(t.missions.escapeStageOf, {
                      current: Math.min(escapeStageIdx + 1, ESCAPE_ROOM_STAGES.length),
                      total: ESCAPE_ROOM_STAGES.length,
                    })}
                  </p>
                  <h3 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                    {t.missions.escapeTitle}
                  </h3>
                </div>
                <KeyRound className="w-7 h-7 text-amber-500 shrink-0" aria-hidden="true" />
              </div>

              {escapeUnlocked ? (
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 space-y-3">
                  <p className="font-extrabold text-base text-emerald-900 dark:text-emerald-100">
                    {t.missions.escapeUnlockedTitle}
                  </p>
                  <p className="text-sm text-emerald-800 dark:text-emerald-200">
                    {t.missions.escapeUnlockedDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEscapeUnlocked(false);
                      setEscapeStageIdx(0);
                      setEscapeFeedback(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F1E3D] text-white text-xs font-bold"
                  >
                    {t.missions.escapeReplay}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
                    <h4 className="font-bold text-sm text-[#0F1E3D] dark:text-white">
                      {currentEscapeStageCopy?.title ?? currentEscapeStageMeta.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {currentEscapeStageCopy?.story ?? currentEscapeStageMeta.story}
                    </p>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-300 mt-2">
                      {t.missions.escapeCluePrefix}{' '}
                      {currentEscapeStageCopy?.clue ?? currentEscapeStageMeta.clue}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {currentEscapeStageMeta.options.map((opt, idx) => {
                      const optCopy = currentEscapeStageCopy?.options[idx];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            handleEscapeChoice(
                              opt.isCorrect,
                              optCopy?.feedback ?? opt.feedback
                            )
                          }
                          className="w-full text-start min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-sm font-semibold"
                        >
                          {optCopy?.label ?? opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {escapeFeedback && (
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                      {escapeFeedback}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {academyMode === 'business' && (
            <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {t.missions.bizKicker}
                  </p>
                  <h3 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                    {t.missions.bizTitle}
                  </h3>
                </div>
                <div className="font-money text-sm font-bold text-[#0F1E3D] dark:text-amber-300">
                  {t.missions.bizCashLabel} {formatMoney(bizCash)}
                </div>
              </div>

              {bizDay <= 5 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
                  <div>
                    <label htmlFor="biz-cups" className="block text-xs font-semibold mb-1">
                      {tr(t.missions.bizDayCupsLabel, { day: bizDay })}
                    </label>
                    <input
                      id="biz-cups"
                      type="range"
                      min={5}
                      max={35}
                      step={5}
                      value={bizCups}
                      onChange={(e) => setBizCups(Number(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                    <p className="text-xs font-money mt-1">
                      {tr(t.missions.bizIngredientCost, {
                        cups: bizCups,
                        cost: formatMoney(bizCups * 2500),
                      })}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="biz-price" className="block text-xs font-semibold mb-1">
                      {tr(t.missions.bizPriceLabel, { price: formatMoney(bizPrice) })}
                    </label>
                    <input
                      id="biz-price"
                      type="range"
                      min={3000}
                      max={10000}
                      step={1000}
                      value={bizPrice}
                      onChange={(e) => setBizPrice(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {t.missions.bizPriceTip}
                    </p>
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={bizCups * 2500 > bizCash}
                      onClick={handleSimulateBusinessDay}
                      className="min-h-[44px] px-5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-bold"
                    >
                      {tr(t.missions.bizOpenStand, { day: bizDay })}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700 space-y-2">
                  <p className="font-extrabold text-base text-[#0F1E3D] dark:text-white">
                    {tr(t.missions.bizComplete, { profit: formatMoney(bizCash - 100_000) })}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {tr(t.missions.bizCapitalNote, { cash: formatMoney(bizCash) })}
                  </p>
                  <button
                    type="button"
                    onClick={resetBusinessSim}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F1E3D] text-white text-xs font-bold mt-2"
                  >
                    {t.missions.bizNewRun}
                  </button>
                </div>
              )}

              {bizHistory.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs font-money">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2 pe-3 text-start">{t.missions.bizTable.day}</th>
                        <th className="py-2 pe-3 text-start">{t.missions.bizTable.cost}</th>
                        <th className="py-2 pe-3 text-start">{t.missions.bizTable.sold}</th>
                        <th className="py-2 pe-3 text-start">{t.missions.bizTable.revenue}</th>
                        <th className="py-2 text-start">{t.missions.bizTable.profit}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {bizHistory.map((h) => (
                        <tr key={h.day}>
                          <td className="py-2 pe-3 font-bold">
                            {t.missions.bizTable.day} {h.day}
                          </td>
                          <td className="py-2 pe-3">{formatMoney(h.cost)}</td>
                          <td className="py-2 pe-3">
                            {h.sold} {t.missions.bizTable.cupsUnit}
                          </td>
                          <td className="py-2 pe-3">{formatMoney(h.revenue)}</td>
                          <td
                            className={`py-2 font-bold ${
                              h.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {formatMoney(h.profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {academyMode === 'lessons' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDUCATION_CARDS.filter((c) => c.modes.includes(state.profile.mode)).map((card) => {
                const lessonCopy = t.missions.lessons[card.id];
                return (
                  <article
                    key={card.id}
                    className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-2"
                  >
                    <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                      {lessonCopy?.title ?? card.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lessonCopy?.summary ?? card.summary}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 pt-1">
                      {t.missions.lessonExamplePrefix} {lessonCopy?.example ?? card.example}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
