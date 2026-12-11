import { useEffect, useMemo, useState } from 'react';
import { AppState, DreamIconType, InvestigationCase, SavingsGoal } from '../types/dompet';
import { parseIDRInput, validateAmount, validateGoalInput } from '../utils/currency';
import {
  addDaysISO,
  calculateGoalProgress,
  getTodayISO,
  simulateMoneyTimeMachine,
} from '../utils/financeMath';
import { useI18n } from '../i18n';
import { DreamIllustration } from './DreamIllustration';
import { CheckCircle2, Clock, Plus, Search, Sparkles, Trash2 } from 'lucide-react';

interface InvestigateViewProps {
  state: AppState;
  cases: InvestigationCase[];
  initialSection?: 'mysteries' | 'savings' | 'timemachine';
  onSolveCase: (caseId: string) => void;
  onCreateGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  onDepositGoal: (goalId: string, amount: number) => void;
  onDeleteGoal: (goalId: string) => void;
}

const DREAM_ICON_IDS: DreamIconType[] = [
  'headphones',
  'bicycle',
  'laptop',
  'books',
  'emergency',
  'camera',
  'travel',
  'gift',
];

export function InvestigateView({
  state,
  cases,
  initialSection = 'mysteries',
  onSolveCase,
  onCreateGoal,
  onDepositGoal,
  onDeleteGoal,
}: InvestigateViewProps) {
  const { t, lang, formatMoney, formatDate, tr, dreamIconLabel } = useI18n();
  const [section, setSection] = useState<'mysteries' | 'savings' | 'timemachine'>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  // Create Goal form
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTargetRaw, setGoalTargetRaw] = useState('');
  const [goalCurrentRaw, setGoalCurrentRaw] = useState('0');
  const [goalDate, setGoalDate] = useState('');
  const [goalIcon, setGoalIcon] = useState<DreamIconType>('headphones');
  const [goalError, setGoalError] = useState<string | null>(null);

  // Deposit to Goal state
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositRaw, setDepositRaw] = useState('25000');
  const [depositError, setDepositError] = useState<string | null>(null);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Money Time Machine state
  const [selectedGoalId, setSelectedGoalId] = useState<string>(state.goals[0]?.id ?? '');
  const [customDailySavings, setCustomDailySavings] = useState<number>(15_000);

  const selectedGoal = useMemo(
    () => state.goals.find((g) => g.id === selectedGoalId) ?? state.goals[0] ?? null,
    [state.goals, selectedGoalId]
  );

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmt = parseIDRInput(goalTargetRaw);
    const currentAmt =
      goalCurrentRaw.trim() === ''
        ? 0
        : Number.parseInt(goalCurrentRaw.replace(/[^\d]/g, ''), 10) || 0;

    const check = validateGoalInput(
      {
        name: goalName,
        targetAmount: targetAmt,
        currentAmount: currentAmt,
      },
      t,
      lang
    );
    if (!check.valid || targetAmt === null) {
      setGoalError(check.error ?? t.validation.invalidAmount);
      return;
    }

    setGoalError(null);
    onCreateGoal({
      name: goalName.trim(),
      targetAmount: targetAmt,
      currentAmount: currentAmt,
      targetDate: goalDate || undefined,
      icon: goalIcon,
    });
    setGoalName('');
    setGoalTargetRaw('');
    setGoalCurrentRaw('0');
    setGoalDate('');
    setShowGoalForm(false);
  };

  const handleDepositSubmit = (goalId: string) => {
    const parsed = parseIDRInput(depositRaw);
    const check = validateAmount(parsed, 1_000_000_000, t, lang);
    if (!check.valid || parsed === null) {
      setDepositError(check.error ?? t.validation.invalidAmount);
      return;
    }
    setDepositError(null);
    onDepositGoal(goalId, parsed);
    setDepositGoalId(null);
    setDepositRaw('25000');
  };

  const today = getTodayISO();
  const timeMachineRemaining = selectedGoal
    ? Math.max(0, selectedGoal.targetAmount - selectedGoal.currentAmount)
    : 0;
  const scenarios = simulateMoneyTimeMachine(timeMachineRemaining, customDailySavings, today, t);
  const customDays =
    timeMachineRemaining === 0
      ? 0
      : Math.ceil(timeMachineRemaining / Math.max(1_000, customDailySavings));
  const customCompletionDate = addDaysISO(today, customDays);

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            {
              id: 'mysteries',
              label: tr(t.investigate.tabs.mysteries, { count: cases.length }),
            },
            {
              id: 'savings',
              label: tr(t.investigate.tabs.savings, { count: state.goals.length }),
            },
            { id: 'timemachine', label: t.investigate.tabs.timemachine },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 border transition-colors ${
              section === tab.id
                ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-[#132242] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: MONEY MYSTERY */}
      {section === 'mysteries' && (
        <section className="space-y-4">
          <div className="rounded-3xl bg-[#0F1E3D] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-300">
                {t.investigate.mysteryBannerKicker}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
                {t.investigate.mysteryBannerTitle}
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                {t.investigate.mysteryBannerSub}
              </p>
            </div>
            <img
              src="/src/assets/images/mascot_curious_1796005578141.jpg"
              alt={t.mascot.moods.curious}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0"
            />
          </div>

          {cases.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-8 text-center">
              <Search className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
              <h3 className="mt-3 text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.investigate.noCluesTitle}
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {t.investigate.noCluesSub}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="mystery-cases">
              {cases.map((c) => {
                const solved = state.gamification.solvedCaseIds.includes(c.id);
                return (
                  <article
                    key={c.id}
                    className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          {c.title}
                        </span>
                        <span className="font-money font-bold text-slate-500 dark:text-slate-400">
                          {formatMoney(c.amountInvolved)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-[#0F1E3D] dark:text-white">
                        {c.headline}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {c.detail}
                      </p>
                      {c.potentialMonthlySavings ? (
                        <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          {tr(t.investigate.potentialSavings, {
                            amount: formatMoney(c.potentialMonthlySavings),
                          })}
                        </p>
                      ) : null}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      {solved ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          {t.investigate.clueReviewed}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSolveCase(c.id)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.investigate.markClueReviewed}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: SAVINGS GOALS & DREAM WISHLIST */}
      {section === 'savings' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F1E3D] dark:text-white">
                {t.investigate.savingsTitle}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t.investigate.savingsSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGoalForm((prev) => !prev)}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {showGoalForm ? t.investigate.closeForm : t.investigate.newDreamGoal}
            </button>
          </div>

          {showGoalForm && (
            <form
              onSubmit={handleGoalSubmit}
              className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs"
            >
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.investigate.createGoalTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="goal-name" className="block text-xs font-semibold mb-1">
                    {t.investigate.goalNameLabel}
                  </label>
                  <input
                    id="goal-name"
                    type="text"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    placeholder={t.investigate.goalNamePlaceholder}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="goal-icon" className="block text-xs font-semibold mb-1">
                    {t.investigate.dreamIconLabel}
                  </label>
                  <select
                    id="goal-icon"
                    value={goalIcon}
                    onChange={(e) => setGoalIcon(e.target.value as DreamIconType)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                  >
                    {DREAM_ICON_IDS.map((id) => (
                      <option key={id} value={id}>
                        {dreamIconLabel(id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="goal-target" className="block text-xs font-semibold mb-1">
                    {t.investigate.targetAmountLabel}
                  </label>
                  <input
                    id="goal-target"
                    type="text"
                    inputMode="numeric"
                    value={goalTargetRaw}
                    onChange={(e) => setGoalTargetRaw(e.target.value)}
                    placeholder="500000"
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                  />
                </div>
                <div>
                  <label htmlFor="goal-current" className="block text-xs font-semibold mb-1">
                    {t.investigate.startingSavingsLabel}
                  </label>
                  <input
                    id="goal-current"
                    type="text"
                    inputMode="numeric"
                    value={goalCurrentRaw}
                    onChange={(e) => setGoalCurrentRaw(e.target.value)}
                    placeholder="100000"
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                  />
                </div>
                <div>
                  <label htmlFor="goal-date" className="block text-xs font-semibold mb-1">
                    {t.investigate.targetDateLabel}
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={goalDate}
                    onChange={(e) => setGoalDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              {goalError && <p className="text-xs font-semibold text-rose-600">{goalError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-sm font-bold"
                >
                  {t.investigate.saveGoalBtn}
                </button>
              </div>
            </form>
          )}

          {state.goals.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-8 text-center">
              <p className="font-bold text-[#0F1E3D] dark:text-white">
                {t.investigate.emptyWishlistTitle}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t.investigate.emptyWishlistSub}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="goals-grid">
              {state.goals.map((g) => {
                const prog = calculateGoalProgress(g);
                return (
                  <article
                    key={g.id}
                    className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <DreamIllustration icon={g.icon} />
                        <div className="min-w-0">
                          <h3 className="font-bold text-base text-[#0F1E3D] dark:text-white truncate">
                            {g.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {g.targetDate
                              ? tr(t.investigate.targetPrefix, { date: formatDate(g.targetDate) })
                              : t.investigate.flexibleTimeline}
                            {g.isDemo ? ` · ${t.common.sampleTag}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-money text-sm font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
                        {prog.percent}%
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-money text-slate-600 dark:text-slate-300 mb-1.5">
                        <span>
                          {tr(t.investigate.savedPrefix, { amount: formatMoney(g.currentAmount) })}
                        </span>
                        <span>
                          {tr(t.investigate.goalPrefix, { amount: formatMoney(g.targetAmount) })}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-[#0B1528] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            prog.completed ? 'bg-amber-400' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${prog.percent}%` }}
                        />
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {prog.completed
                        ? t.investigate.goalReachedMsg
                        : tr(t.investigate.suggestedGoalPace, {
                            daily: formatMoney(prog.suggestedDaily),
                            weekly: formatMoney(prog.suggestedWeekly),
                          })}
                    </p>

                    {depositGoalId === g.id ? (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${t.investigate.addSavingsBtn} ${g.name}`}
                            value={depositRaw}
                            onChange={(e) => setDepositRaw(e.target.value)}
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 font-money text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleDepositSubmit(g.id)}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                          >
                            {t.common.add}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDepositGoalId(null)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                        {depositError && <p className="text-xs text-rose-600">{depositError}</p>}
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDepositGoalId(g.id);
                            setDepositError(null);
                          }}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.investigate.addSavingsBtn}
                        </button>

                        {confirmDeleteGoalId === g.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteGoal(g.id);
                                setConfirmDeleteGoalId(null);
                              }}
                              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                            >
                              {t.common.confirm}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGoalId(null)}
                              className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
                            >
                              {t.common.cancel}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGoalId(g.id)}
                            aria-label={`${t.common.delete} ${g.name}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: MONEY TIME MACHINE */}
      {section === 'timemachine' && (
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {t.investigate.timeMachineKicker}
              </p>
              <h2 className="text-xl font-extrabold text-[#0F1E3D] dark:text-white mt-0.5">
                {t.investigate.timeMachineTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {t.investigate.timeMachineSub}
              </p>
            </div>
            <Clock className="w-8 h-8 text-amber-500 shrink-0" aria-hidden="true" />
          </div>

          {state.goals.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.investigate.needGoalForTm}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tm-goal" className="block text-xs font-semibold mb-1">
                    {t.investigate.selectGoalLabel}
                  </label>
                  <select
                    id="tm-goal"
                    value={selectedGoal?.id ?? ''}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                  >
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} (
                        {tr(t.investigate.remainingLabel, {
                          amount: formatMoney(Math.max(0, g.targetAmount - g.currentAmount)),
                        })}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tm-slider" className="block text-xs font-semibold mb-1">
                    {t.investigate.dailyPaceLabel}{' '}
                    <span className="font-money text-emerald-700 dark:text-emerald-300 font-bold">
                      {formatMoney(customDailySavings)} {t.common.perDay}
                    </span>
                  </label>
                  <input
                    id="tm-slider"
                    type="range"
                    min={2000}
                    max={100000}
                    step={1000}
                    value={customDailySavings}
                    onChange={(e) => setCustomDailySavings(Number(e.target.value))}
                    className="w-full accent-emerald-600 min-h-[44px]"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#0F1E3D] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-300">
                    {tr(t.investigate.estimatedArrivalFor, { goal: selectedGoal?.name ?? '' })}
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold font-money mt-0.5 text-amber-300">
                    {customDays === 0
                      ? t.investigate.alreadyAchieved
                      : `${formatDate(customCompletionDate)} (${customDays} ${
                          customDays === 1 ? t.common.dayUnit : t.common.daysUnit
                        })`}
                  </p>
                </div>
                <p className="text-xs text-emerald-300 font-money font-semibold">
                  {tr(t.investigate.savedPerWeek, {
                    amount: formatMoney(customDailySavings * 7),
                  })}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {scenarios.map((sc) => (
                  <div
                    key={sc.label}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800"
                  >
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{sc.label}</p>
                    <p className="mt-1 font-money text-base font-extrabold text-[#0F1E3D] dark:text-white">
                      {formatMoney(sc.dailyAmount)} {t.common.perDay}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {sc.daysToGoal === 0
                        ? t.investigate.reachedToday
                        : tr(t.investigate.arrivesOn, {
                            days: sc.daysToGoal,
                            date: formatDate(sc.estimatedDate),
                          })}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
