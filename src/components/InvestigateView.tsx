import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  DreamIconType,
  ExpenseCategory,
  GoalMilestone,
  InvestigationCase,
  SavingsGoal,
} from '../types/dompet';
import {
  parseIDRInput,
  validateAmount,
  validateGoalInput,
  validateGoalMilestones,
} from '../utils/currency';
import {
  addDaysISO,
  calculateGoalProgress,
  evaluateGoalMilestones,
  getTodayISO,
  normalizeGoalMilestones,
  simulateMoneyTimeMachine,
} from '../utils/financeMath';
import { getEffectiveWallets } from '../utils/walletEngine';
import { detectAnomalies, runUnifiedWhatIfSimulation } from '../utils/detectiveIntelligence';
import { PayoffStrategy } from '../utils/debtPayoffEngine';
import { useI18n } from '../i18n';
import { DreamIllustration } from './DreamIllustration';
import { GoalMilestoneBar } from './GoalMilestoneBar';
import { MoneyLeakMapSection } from './MoneyLeakMapSection';
import { CaseReportSection } from './CaseReportSection';
import { FinancialDnaRadar } from './FinancialDnaRadar';
import { ImpulseVaultSection } from './ImpulseVaultSection';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';

export type InvestigateSectionTab =
  | 'mysteries'
  | 'leakmap'
  | 'report'
  | 'savings'
  | 'timemachine'
  | 'dna';

interface InvestigateViewProps {
  state: AppState;
  cases: InvestigationCase[];
  initialSection?: InvestigateSectionTab;
  onSolveCase: (caseId: string) => void;
  onDismissAnomaly: (fingerprint: string) => void;
  onCreateGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  onEditGoal: (input: {
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    icon: DreamIconType;
    targetDate?: string;
    milestones?: GoalMilestone[];
  }) => void;
  onDepositGoal: (
    goalId: string,
    amount: number,
    options?: { walletId?: string; recordLedgerTransfer?: boolean }
  ) => void;
  onDeleteGoal: (goalId: string) => void;
  onAddImpulseItem: (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    coolHours: 24 | 48 | 72;
    walletId?: string;
  }) => void;
  onResolveImpulseItem: (
    itemId: string,
    decision: 'skipped' | 'bought',
    saveToGoalId?: string
  ) => void;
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
  onDismissAnomaly,
  onCreateGoal,
  onEditGoal,
  onDepositGoal,
  onDeleteGoal,
  onAddImpulseItem,
  onResolveImpulseItem,
}: InvestigateViewProps) {
  const { t, lang, formatMoney, formatDate, tr, dreamIconLabel } = useI18n();
  const [section, setSection] = useState<InvestigateSectionTab>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const wallets = getEffectiveWallets(state);

  // Create/Edit Goal form
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTargetRaw, setGoalTargetRaw] = useState('');
  const [goalCurrentRaw, setGoalCurrentRaw] = useState('0');
  const [goalDate, setGoalDate] = useState('');
  const [goalIcon, setGoalIcon] = useState<DreamIconType>('headphones');
  const [milestoneMode, setMilestoneMode] = useState<'auto' | 'custom'>('auto');
  const [milestoneDrafts, setMilestoneDrafts] = useState<
    Array<{ id: string; title: string; targetRaw: string }>
  >([]);
  const [goalError, setGoalError] = useState<string | null>(null);

  // Deposit to Goal state
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositRaw, setDepositRaw] = useState('25000');
  const [depositWalletId, setDepositWalletId] = useState(
    wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id ?? ''
  );
  const [depositRecordWallet, setDepositRecordWallet] = useState(true);
  const [depositError, setDepositError] = useState<string | null>(null);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Money Time Machine state
  const [selectedGoalId, setSelectedGoalId] = useState<string>(state.goals[0]?.id ?? '');
  const [customDailySavings, setCustomDailySavings] = useState<number>(15_000);

  // Unified What-If Simulator state
  const [leakCutMonthly, setLeakCutMonthly] = useState<number>(150_000);
  const [extraIncomeMonthly, setExtraIncomeMonthly] = useState<number>(100_000);
  const [debtSplitPercent, setDebtSplitPercent] = useState<number>(50);
  const [whatIfStrategy, setWhatIfStrategy] = useState<PayoffStrategy>('avalanche');

  const hasReal = state.transactions.some((tx) => !tx.isDemo);
  const anomalies = useMemo(
    () =>
      detectAnomalies(state.transactions, state.dismissedAlerts ?? [], {
        includeDemo: !hasReal,
      }),
    [state.transactions, state.dismissedAlerts, hasReal]
  );

  const selectedGoal = useMemo(
    () => state.goals.find((g) => g.id === selectedGoalId) ?? state.goals[0] ?? null,
    [state.goals, selectedGoalId]
  );

  const today = getTodayISO();
  const unifiedResult = useMemo(
    () =>
      runUnifiedWhatIfSimulation(
        state,
        {
          monthlyLeakCutIdr: leakCutMonthly,
          extraMonthlyIncomeIdr: extraIncomeMonthly,
          debtAllocationPercent: debtSplitPercent,
          strategy: whatIfStrategy,
          goalId: selectedGoal?.id,
        },
        today
      ),
    [state, leakCutMonthly, extraIncomeMonthly, debtSplitPercent, whatIfStrategy, selectedGoal?.id, today]
  );

  const openNewGoalForm = () => {
    setEditingGoalId(null);
    setGoalName('');
    setGoalTargetRaw('');
    setGoalCurrentRaw('0');
    setGoalDate('');
    setGoalIcon('headphones');
    setMilestoneMode('auto');
    setMilestoneDrafts([]);
    setGoalError(null);
    setShowGoalForm(true);
  };

  const openEditGoalForm = (g: SavingsGoal) => {
    setEditingGoalId(g.id);
    setGoalName(g.name);
    setGoalTargetRaw(String(g.targetAmount));
    setGoalCurrentRaw(String(g.currentAmount));
    setGoalDate(g.targetDate ?? '');
    setGoalIcon(g.icon);
    if (g.milestones && g.milestones.length > 0) {
      setMilestoneMode('custom');
      setMilestoneDrafts(
        g.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          targetRaw: String(m.targetAmount),
        }))
      );
    } else {
      setMilestoneMode('auto');
      setMilestoneDrafts([]);
    }
    setGoalError(null);
    setShowGoalForm(true);
  };

  const handleSwitchMilestoneMode = (nextMode: 'auto' | 'custom') => {
    setMilestoneMode(nextMode);
    setGoalError(null);
    if (nextMode === 'custom' && milestoneDrafts.length === 0) {
      const parsedTarget = parseIDRInput(goalTargetRaw);
      if (parsedTarget && parsedTarget >= 3) {
        const half = Math.max(1, Math.round(parsedTarget * 0.5));
        setMilestoneDrafts([
          { id: `ms-draft-${Date.now()}-1`, title: '50%', targetRaw: String(half) },
          { id: `ms-draft-${Date.now()}-2`, title: '100%', targetRaw: String(parsedTarget) },
        ]);
      } else {
        setMilestoneDrafts([{ id: `ms-draft-${Date.now()}-1`, title: '', targetRaw: '' }]);
      }
    }
  };

  const handleAddMilestoneDraft = () => {
    if (milestoneDrafts.length >= 8) return;
    setMilestoneDrafts((prev) => [
      ...prev,
      { id: `ms-draft-${Date.now()}-${prev.length + 1}`, title: '', targetRaw: '' },
    ]);
  };

  const handleQuickSplitMilestones = () => {
    const parsedTarget = parseIDRInput(goalTargetRaw);
    if (!parsedTarget) {
      setGoalError(t.validation.invalidAmount);
      return;
    }
    setGoalError(null);
    const roundNice = (v: number) =>
      parsedTarget >= 10_000 ? Math.max(1_000, Math.round(v / 1_000) * 1_000) : Math.max(1, Math.round(v));
    const step1 = Math.min(parsedTarget - 2, roundNice(parsedTarget / 3));
    const step2 = Math.min(parsedTarget - 1, Math.max(step1 + 1, roundNice((parsedTarget * 2) / 3)));
    const stamp = Date.now();
    if (parsedTarget < 3) {
      setMilestoneDrafts([{ id: `ms-split-${stamp}-1`, title: '100%', targetRaw: String(parsedTarget) }]);
      return;
    }
    setMilestoneDrafts([
      { id: `ms-split-${stamp}-1`, title: 'Step 1 (1/3)', targetRaw: String(step1) },
      { id: `ms-split-${stamp}-2`, title: 'Step 2 (2/3)', targetRaw: String(step2) },
      { id: `ms-split-${stamp}-3`, title: 'Step 3 (100%)', targetRaw: String(parsedTarget) },
    ]);
  };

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

    let finalMilestones: GoalMilestone[] | undefined;
    if (milestoneMode === 'custom') {
      const parsedDrafts = milestoneDrafts.map((d) => ({
        id: d.id,
        title: d.title,
        targetAmount: parseIDRInput(d.targetRaw),
      }));
      const msCheck = validateGoalMilestones(parsedDrafts, targetAmt, t, lang);
      if (!msCheck.valid) {
        setGoalError(msCheck.error ?? t.validation.invalidAmount);
        return;
      }
      finalMilestones = normalizeGoalMilestones(
        parsedDrafts.map((d) => ({
          id: d.id,
          title: d.title.trim(),
          targetAmount: d.targetAmount ?? 0,
        })),
        targetAmt
      );
    }

    setGoalError(null);
    if (editingGoalId) {
      onEditGoal({
        id: editingGoalId,
        name: goalName.trim(),
        targetAmount: targetAmt,
        currentAmount: currentAmt,
        targetDate: goalDate || undefined,
        icon: goalIcon,
        milestones: milestoneMode === 'custom' ? finalMilestones : [],
      });
    } else {
      onCreateGoal({
        name: goalName.trim(),
        targetAmount: targetAmt,
        currentAmount: currentAmt,
        targetDate: goalDate || undefined,
        icon: goalIcon,
        milestones: milestoneMode === 'custom' ? finalMilestones : undefined,
      });
    }
    setGoalName('');
    setGoalTargetRaw('');
    setGoalCurrentRaw('0');
    setGoalDate('');
    setMilestoneMode('auto');
    setMilestoneDrafts([]);
    setEditingGoalId(null);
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
    onDepositGoal(goalId, parsed, {
      walletId: depositWalletId,
      recordLedgerTransfer: depositRecordWallet,
    });
    setDepositGoalId(null);
    setDepositRaw('25000');
  };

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
            { id: 'leakmap', label: t.ext.leakMapTab },
            { id: 'report', label: t.ext.caseReportTab },
            {
              id: 'savings',
              label: tr(t.investigate.tabs.savings, { count: state.goals.length }),
            },
            { id: 'timemachine', label: t.investigate.tabs.timemachine },
            { id: 'dna', label: t.ext.dnaTab },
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

      {/* SECTION 1: MONEY MYSTERY + ANOMALY DETECTOR */}
      {section === 'mysteries' && (
        <section className="space-y-5">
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

          {/* 5-Rule Anomaly & Duplicate Radar */}
          <div className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>{t.ext.anomaliesTitle}</span>
            </h3>
            {anomalies.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.ext.noAnomalies}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {anomalies.map((anom) => (
                  <div
                    key={anom.id}
                    className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          {anom.title}
                        </span>
                        <span className="font-money font-bold">{formatMoney(anom.amountIdr)}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {anom.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismissAnomaly(anom.fingerprint)}
                      className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold self-start"
                    >
                      {t.ext.dismissClueBtn}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {section === 'leakmap' && <MoneyLeakMapSection state={state} />}

      {section === 'report' && <CaseReportSection state={state} />}

      {/* SECTION 4: SAVINGS GOALS, DREAM WISHLIST & IMPULSE COOLING VAULT */}
      {section === 'savings' && (
        <section className="space-y-6">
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
              onClick={() => (showGoalForm ? setShowGoalForm(false) : openNewGoalForm())}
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
                {editingGoalId ? t.ext.editGoalTitle : t.investigate.createGoalTitle}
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

              {/* Milestone Builder */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {t.ext.milestonesTitle}
                  </span>
                  <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#0B1528] p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => handleSwitchMilestoneMode('auto')}
                      aria-pressed={milestoneMode === 'auto'}
                      className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        milestoneMode === 'auto'
                          ? 'bg-white dark:bg-[#1A2D54] text-[#0F1E3D] dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {t.ext.milestoneModeAuto}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMilestoneMode('custom')}
                      aria-pressed={milestoneMode === 'custom'}
                      className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        milestoneMode === 'custom'
                          ? 'bg-white dark:bg-[#1A2D54] text-[#0F1E3D] dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {t.ext.milestoneModeCustom}
                    </button>
                  </div>
                </div>

                {milestoneMode === 'custom' && (
                  <div className="space-y-2.5">
                    {milestoneDrafts.map((row, idx) => (
                      <div key={row.id} className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-12 sm:col-span-6">
                          {idx === 0 && (
                            <label
                              htmlFor={`ms-title-${row.id}`}
                              className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
                            >
                              {t.ext.milestoneTitleLabel}
                            </label>
                          )}
                          <input
                            id={`ms-title-${row.id}`}
                            type="text"
                            maxLength={40}
                            aria-label={`${t.ext.milestoneTitleLabel} ${idx + 1}`}
                            value={row.title}
                            onChange={(e) =>
                              setMilestoneDrafts((prev) =>
                                prev.map((item) =>
                                  item.id === row.id ? { ...item, title: e.target.value } : item
                                )
                              )
                            }
                            placeholder={t.ext.milestoneTitlePlaceholder}
                            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                          />
                        </div>
                        <div className="col-span-9 sm:col-span-4">
                          {idx === 0 && (
                            <label
                              htmlFor={`ms-amt-${row.id}`}
                              className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
                            >
                              {t.ext.milestoneAmountLabel}
                            </label>
                          )}
                          <input
                            id={`ms-amt-${row.id}`}
                            type="text"
                            inputMode="numeric"
                            aria-label={`${t.ext.milestoneAmountLabel} ${idx + 1}`}
                            value={row.targetRaw}
                            onChange={(e) =>
                              setMilestoneDrafts((prev) =>
                                prev.map((item) =>
                                  item.id === row.id ? { ...item, targetRaw: e.target.value } : item
                                )
                              )
                            }
                            placeholder="150000"
                            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setMilestoneDrafts((prev) => prev.filter((item) => item.id !== row.id))
                            }
                            aria-label={`${t.ext.removeMilestoneAria} ${idx + 1}`}
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:border-rose-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleAddMilestoneDraft}
                        disabled={milestoneDrafts.length >= 8}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold disabled:opacity-50"
                      >
                        {t.ext.addMilestoneBtn}
                      </button>
                      <button
                        type="button"
                        onClick={handleQuickSplitMilestones}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                      >
                        {t.ext.split3MilestonesBtn}
                      </button>
                    </div>
                  </div>
                )}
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

          {state.goals.length > 0 && (() => {
            const totalSavedAll = state.goals.reduce((acc, item) => acc + Math.max(0, item.currentAmount), 0);
            const totalTargetAll = state.goals.reduce((acc, item) => acc + Math.max(0, item.targetAmount), 0);
            const completedGoalsCount = state.goals.filter((item) => item.currentAmount >= item.targetAmount).length;
            const milestoneStats = state.goals.reduce(
              (acc, item) => {
                const ms = evaluateGoalMilestones(item);
                return { reached: acc.reached + ms.reachedCount, total: acc.total + ms.totalCount };
              },
              { reached: 0, total: 0 }
            );
            return (
              <div
                className="grid grid-cols-2 lg:grid-cols-4 gap-3"
                data-testid="goals-summary-strip"
              >
                <div className="rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 px-4 py-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.ext.goalsTotalSavedLabel}
                  </p>
                  <p className="font-money tabular-nums text-base font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {formatMoney(totalSavedAll)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 px-4 py-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.ext.goalsCombinedTargetLabel}
                  </p>
                  <p className="font-money tabular-nums text-base font-extrabold text-[#0F1E3D] dark:text-white mt-0.5">
                    {formatMoney(totalTargetAll)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 px-4 py-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.ext.goalsCompletedLabel}
                  </p>
                  <p className="font-money tabular-nums text-base font-extrabold text-amber-600 dark:text-amber-300 mt-0.5">
                    {completedGoalsCount} / {state.goals.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 px-4 py-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.ext.goalsMilestonesHitLabel}
                  </p>
                  <p className="font-money tabular-nums text-base font-extrabold text-[#0F1E3D] dark:text-white mt-0.5">
                    {milestoneStats.reached} / {milestoneStats.total}
                  </p>
                </div>
              </div>
            );
          })()}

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
                const msSummary = evaluateGoalMilestones(g);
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
                      <span className="font-money tabular-nums text-sm font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
                        {prog.percent}%
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-money tabular-nums text-slate-600 dark:text-slate-300">
                        <span>
                          {tr(t.investigate.savedPrefix, { amount: formatMoney(g.currentAmount) })}
                        </span>
                        <span>
                          {tr(t.investigate.goalPrefix, { amount: formatMoney(g.targetAmount) })}
                        </span>
                      </div>
                      <GoalMilestoneBar goal={g} />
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
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {[10_000, 25_000, 50_000].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setDepositRaw(String(preset))}
                              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-xs font-money font-semibold text-[#0F1E3D] dark:text-slate-200"
                            >
                              +{formatMoney(preset)}
                            </button>
                          ))}
                          {msSummary.nextMilestone && msSummary.nextMilestone.remainingAmount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDepositRaw(String(msSummary.nextMilestone!.remainingAmount))
                              }
                              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                            >
                              {tr(t.ext.fillNextMilestoneBtn, {
                                amount: formatMoney(msSummary.nextMilestone.remainingAmount),
                              })}
                            </button>
                          )}
                        </div>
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
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={depositRecordWallet}
                              onChange={(e) => setDepositRecordWallet(e.target.checked)}
                              className="w-3.5 h-3.5 accent-emerald-600"
                            />
                            <span>{t.ext.recordFromWalletToggle}</span>
                          </label>
                          {depositRecordWallet && (
                            <select
                              aria-label={t.ext.walletLabel}
                              value={depositWalletId}
                              onChange={(e) => setDepositWalletId(e.target.value)}
                              className="min-h-[34px] px-2 py-1 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                            >
                              {wallets.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                        {depositError && <p className="text-xs text-rose-600">{depositError}</p>}
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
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
                          <button
                            type="button"
                            onClick={() => openEditGoalForm(g)}
                            aria-label={`${t.common.edit} ${g.name}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>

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

          <ImpulseVaultSection
            state={state}
            onAddImpulseItem={onAddImpulseItem}
            onResolveImpulseItem={onResolveImpulseItem}
          />
        </section>
      )}

      {/* SECTION 5: MONEY TIME MACHINE + UNIFIED WHAT-IF SIMULATOR */}
      {section === 'timemachine' && (
        <div className="space-y-6">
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

          {/* Unified What-If Cashflow Lab (Goal + Debt Split) */}
          <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                {t.ext.unifiedTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.unifiedSub}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="uwi-cut" className="block text-xs font-semibold mb-1">
                  {t.ext.leakCutLabel}:{' '}
                  <strong className="font-money text-emerald-700 dark:text-emerald-300">
                    {formatMoney(leakCutMonthly)}
                  </strong>
                </label>
                <input
                  id="uwi-cut"
                  type="range"
                  min={0}
                  max={1000000}
                  step={25000}
                  value={leakCutMonthly}
                  onChange={(e) => setLeakCutMonthly(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="uwi-inc" className="block text-xs font-semibold mb-1">
                  {t.ext.extraIncomeLabel}:{' '}
                  <strong className="font-money text-emerald-700 dark:text-emerald-300">
                    {formatMoney(extraIncomeMonthly)}
                  </strong>
                </label>
                <input
                  id="uwi-inc"
                  type="range"
                  min={0}
                  max={2000000}
                  step={50000}
                  value={extraIncomeMonthly}
                  onChange={(e) => setExtraIncomeMonthly(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="uwi-split" className="block text-xs font-semibold mb-1">
                  {t.ext.debtSplitLabel}:{' '}
                  <strong className="font-money text-amber-600 dark:text-amber-300">
                    {debtSplitPercent}% / {100 - debtSplitPercent}%
                  </strong>
                </label>
                <input
                  id="uwi-split"
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={debtSplitPercent}
                  onChange={(e) => setDebtSplitPercent(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
              <div className="flex items-end gap-2">
                {(['avalanche', 'snowball'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setWhatIfStrategy(st)}
                    className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border capitalize ${
                      whatIfStrategy === st
                        ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                        : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t.ext.goalGainLabel} ({unifiedResult.goalName ?? t.home.noGoalsYet})
                </p>
                <p className="text-lg font-extrabold font-money text-emerald-700 dark:text-emerald-300">
                  {tr(t.ext.daysFaster, { days: unifiedResult.goalDaysSaved })}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-money">
                  +{formatMoney(unifiedResult.monthlyToGoalIdr)}/mo ({unifiedResult.baselineGoalDays}d →{' '}
                  {unifiedResult.simulatedGoalDays}d)
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-1">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t.ext.debtGainLabel} ({whatIfStrategy})
                </p>
                <p className="text-lg font-extrabold font-money text-amber-600 dark:text-amber-300">
                  {tr(t.ext.monthsSaved, { months: unifiedResult.debtMonthsSaved })}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-money">
                  {tr(t.ext.interestSaved, { amount: formatMoney(unifiedResult.debtInterestSavedIdr) })}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {section === 'dna' && <FinancialDnaRadar state={state} />}
    </div>
  );
}
