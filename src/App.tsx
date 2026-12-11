import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  CategoryBudget,
  DebtRecord,
  ExperienceMode,
  NavTab,
  SavingsGoal,
  Transaction,
  TransactionCategory,
  TransactionType,
  UserProfile,
} from './types/dompet';
import {
  I18nProvider,
  LanguagePreference,
  applyDocumentLocale,
  createI18nValue,
  localeManager,
} from './i18n';
import { loadAppState, saveAppState, wipeAllLocalData } from './storage/localDb';
import { calculateBalance } from './utils/financeMath';
import { DEBT_XP_REWARDS } from './utils/debtPayoffEngine';
import { claimCompletedMission } from './utils/missionClaimGuard';
import { generateMoneyMysteries } from './utils/mysteryEngine';
import {
  applyTransactionDeleteToState,
  applyTransactionSaveToState,
  getLocalCalendarDateISO,
  updateStreakOnActivity,
  upsertTombstone,
} from './utils/streakEngine';
import { OnboardingView } from './components/OnboardingView';
import { HomeDashboard } from './components/HomeDashboard';
import { WalletView } from './components/WalletView';
import { InvestigateView } from './components/InvestigateView';
import { MissionsView } from './components/MissionsView';
import { ProfileView } from './components/ProfileView';
import { TransactionModal } from './components/TransactionModal';
import { QrisViewerModal } from './components/QrisViewerModal';
import { applySupportPermanentDismiss, applySupportSnooze } from './founder/founderConfig';
import {
  Award,
  Eye,
  EyeOff,
  Home,
  Moon,
  Plus,
  Search,
  Sun,
  User,
  Wallet,
} from 'lucide-react';

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [investigateSection, setInvestigateSection] = useState<'mysteries' | 'savings' | 'timemachine'>('mysteries');
  const [missionsSection, setMissionsSection] = useState<'missions' | 'academy'>('missions');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalType, setTxModalType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [justCelebrated, setJustCelebrated] = useState(false);
  const [qrisModalOpen, setQrisModalOpen] = useState(false);

  // Hydrate offline-first state
  useEffect(() => {
    let mounted = true;
    loadAppState().then((loaded) => {
      if (!mounted) return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !loaded.profile.onboarded) {
        loaded = {
          ...loaded,
          profile: { ...loaded.profile, onboarded: true },
        };
      }
      setState(loaded);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const languagePreference: LanguagePreference = state?.profile.languagePreference ?? 'auto';
  const [systemLocaleTick, setSystemLocaleTick] = useState(0);

  const setLanguagePreference = useCallback((pref: LanguagePreference) => {
    localeManager.setPreference(pref);
    setState((prev) =>
      prev
        ? {
            ...prev,
            profile: {
              ...prev.profile,
              languagePreference: pref,
            },
          }
        : prev
    );
  }, []);

  // Keep LocaleManager aligned with the persisted preference and listen for OS/browser locale changes
  useEffect(() => {
    localeManager.setPreference(languagePreference);
  }, [languagePreference]);

  useEffect(() => {
    return localeManager.subscribe(() => {
      setSystemLocaleTick((tick) => tick + 1);
    });
  }, []);

  const privacyMaskEnabled = Boolean(state?.profile.privacyMaskEnabled);

  const i18n = useMemo(() => {
    void systemLocaleTick;
    return createI18nValue(
      languagePreference,
      setLanguagePreference,
      localeManager.getSystemLocales(),
      privacyMaskEnabled
    );
  }, [languagePreference, setLanguagePreference, systemLocaleTick, privacyMaskEnabled]);

  // Sync dark mode, document lang, RTL direction, title, and persist state
  useEffect(() => {
    applyDocumentLocale(i18n.lang, i18n.t);
  }, [i18n.lang, i18n.t]);

  useEffect(() => {
    if (!state) return;
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveAppState(state);
  }, [state]);

  const balance = useMemo(
    () => (state ? calculateBalance(state.transactions) : 0),
    [state]
  );

  const cases = useMemo(
    () => (state ? generateMoneyMysteries(state.transactions, i18n.t, i18n.lang, i18n.privacyMasked) : []),
    [state, i18n.t, i18n.lang, i18n.privacyMasked]
  );

  const navItems = useMemo(
    () =>
      [
        { id: 'home' as NavTab, label: i18n.t.nav.home, icon: Home },
        { id: 'wallet' as NavTab, label: i18n.t.nav.wallet, icon: Wallet },
        { id: 'investigate' as NavTab, label: i18n.t.nav.investigate, icon: Search },
        { id: 'missions' as NavTab, label: i18n.t.nav.missions, icon: Award },
        { id: 'profile' as NavTab, label: i18n.t.nav.profile, icon: User },
      ],
    [i18n.t.nav]
  );

  const renderLoading = () => (
    <div
      dir={i18n.dir}
      className="min-h-screen bg-slate-50 dark:bg-[#0B1528] flex items-center justify-center p-6"
    >
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
        {i18n.t.app.loadingVault}
      </p>
    </div>
  );

  const renderOnboarding = (currentState: AppState) => (
    <OnboardingView
      initialMode={currentState.profile.mode}
      initialNickname={currentState.profile.nickname}
      onComplete={(mode: ExperienceMode, nickname: string) => {
        setState((prev) =>
          prev
            ? {
                ...prev,
                profile: {
                  ...prev.profile,
                  mode,
                  nickname,
                  onboarded: true,
                },
              }
            : prev
        );
      }}
    />
  );

  const triggerCelebration = () => {
    setJustCelebrated(true);
    setTimeout(() => setJustCelebrated(false), 3500);
  };

  const handleNavigate = (tab: NavTab, subSection?: string) => {
    setActiveTab(tab);
    if (tab === 'investigate' && (subSection === 'mysteries' || subSection === 'savings' || subSection === 'timemachine')) {
      setInvestigateSection(subSection);
    }
    if (tab === 'missions' && (subSection === 'missions' || subSection === 'academy')) {
      setMissionsSection(subSection);
    }
  };

  const handleSaveTransaction = (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: TransactionCategory;
    note: string;
    date: string;
    isNeed?: boolean;
  }) => {
    setState((prev) => (prev ? applyTransactionSaveToState(prev, data) : prev));
  };

  const handleDeleteTx = (id: string) => {
    setState((prev) => (prev ? applyTransactionDeleteToState(prev, id) : prev));
  };

  const handleUpdateBudget = (budget: CategoryBudget) => {
    const stampedBudget: CategoryBudget = {
      ...budget,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => {
      if (!prev) return prev;
      const exists = prev.budgets.some((b) => b.category === stampedBudget.category);
      const nextBudgets = exists
        ? prev.budgets.map((b) => (b.category === stampedBudget.category ? stampedBudget : b))
        : [...prev.budgets, stampedBudget];
      return { ...prev, budgets: nextBudgets };
    });
  };

  const handleAddDebt = (debt: Omit<DebtRecord, 'id' | 'createdAt' | 'settled'>) => {
    setState((prev) => {
      if (!prev) return prev;
      const nowIso = new Date().toISOString();
      const item: DebtRecord = {
        ...debt,
        originalAmount: debt.originalAmount ?? debt.amount,
        id: `debt-${Date.now()}`,
        settled: false,
        createdAt: nowIso,
        updatedAt: nowIso,
        isDemo: false,
      };
      return { ...prev, debts: [item, ...prev.debts] };
    });
  };

  const handlePayDebt = (id: string, paymentAmount: number) => {
    const cleanPay = Math.max(0, Math.round(paymentAmount));
    if (cleanPay <= 0) return;
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.debts.find((d) => d.id === id);
      if (!target || target.settled || target.amount <= 0) return prev;

      const appliedPay = Math.min(target.amount, cleanPay);
      const nextRemaining = Math.max(0, target.amount - appliedPay);
      const settledNow = nextRemaining === 0;
      const rewardedIds = prev.gamification.rewardedDebtIds ?? [];
      const shouldGrantSettlementBonus =
        target.kind === 'debt' && settledNow && !rewardedIds.includes(id);

      const xpGain =
        (target.kind === 'debt' ? DEBT_XP_REWARDS.perPayment : 0) +
        (shouldGrantSettlementBonus ? DEBT_XP_REWARDS.settlementBonus : 0);

      if (settledNow) {
        triggerCelebration();
      }

      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + xpGain,
          debtPaymentsCount: (prev.gamification.debtPaymentsCount ?? 0) + 1,
          rewardedDebtIds: shouldGrantSettlementBonus ? [...rewardedIds, id] : rewardedIds,
        },
        getLocalCalendarDateISO()
      ).nextGamification;

      return {
        ...prev,
        debts: prev.debts.map((d) =>
          d.id === id
            ? {
                ...d,
                originalAmount: d.originalAmount ?? d.amount,
                amount: nextRemaining,
                settled: settledNow,
                isDemo: false,
                updatedAt: new Date().toISOString(),
              }
            : d
        ),
        gamification: nextGamification,
      };
    });
  };

  const handleToggleDebtSettled = (id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.debts.find((d) => d.id === id);
      if (!target) return prev;
      const nextSettled = !target.settled;
      const rewardedIds = prev.gamification.rewardedDebtIds ?? [];
      const shouldGrantBonus =
        target.kind === 'debt' && nextSettled && !rewardedIds.includes(id);

      if (shouldGrantBonus) {
        triggerCelebration();
      }

      return {
        ...prev,
        debts: prev.debts.map((d) =>
          d.id === id
            ? {
                ...d,
                originalAmount: d.originalAmount ?? d.amount,
                settled: nextSettled,
                updatedAt: new Date().toISOString(),
              }
            : d
        ),
        gamification: {
          ...prev.gamification,
          xp: prev.gamification.xp + (shouldGrantBonus ? DEBT_XP_REWARDS.settlementBonus : 0),
          rewardedDebtIds: shouldGrantBonus ? [...rewardedIds, id] : rewardedIds,
        },
      };
    });
  };

  const handleUpdateDebtTerms = (
    id: string,
    patch: { annualInterestRate?: number; minimumPayment?: number }
  ) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            debts: prev.debts.map((d) =>
              d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
            ),
          }
        : prev
    );
  };

  const handleClaimDebtStrategyBonus = () => {
    setState((prev) => {
      if (!prev || prev.gamification.debtStrategyBonusClaimed) return prev;
      triggerCelebration();
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          xp: prev.gamification.xp + DEBT_XP_REWARDS.strategyPlanBonus,
          debtStrategyBonusClaimed: true,
        },
      };
    });
  };

  const handleDeleteDebt = (id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const exists = prev.debts.some((d) => d.id === id);
      if (!exists) return prev;
      return {
        ...prev,
        debts: prev.debts.filter((d) => d.id !== id),
        tombstones: upsertTombstone(prev.tombstones, 'debt', id, new Date().toISOString()),
      };
    });
  };

  const handleSolveCase = (caseId: string) => {
    setState((prev) => {
      if (!prev || !caseId.trim() || prev.gamification.solvedCaseIds.includes(caseId)) {
        return prev;
      }
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + 30,
          solvedCaseIds: [...prev.gamification.solvedCaseIds, caseId],
          missions: prev.gamification.missions.map((m) =>
            m.id === 'mission-solve-case'
              ? { ...m, progressCount: m.targetCount, completed: true }
              : m
          ),
          badges: prev.gamification.badges.map((b) =>
            b.id === 'badge-case-cracker' ? { ...b, unlocked: true } : b
          ),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        gamification: nextGamification,
      };
    });
  };

  const handleCreateGoal = (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => {
    setState((prev) => {
      if (
        !prev ||
        typeof goal.name !== 'string' ||
        goal.name.trim().length === 0 ||
        !Number.isFinite(goal.targetAmount) ||
        goal.targetAmount <= 0 ||
        !Number.isFinite(goal.currentAmount) ||
        goal.currentAmount < 0
      ) {
        return prev;
      }
      const nowIso = new Date().toISOString();
      const newGoal: SavingsGoal = {
        ...goal,
        name: goal.name.trim(),
        id: `goal-${Date.now()}`,
        createdAt: nowIso,
        updatedAt: nowIso,
        isDemo: false,
      };
      if (newGoal.currentAmount >= newGoal.targetAmount) {
        triggerCelebration();
      }
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + 25,
          badges: prev.gamification.badges.map((b) =>
            b.id === 'badge-dream-starter' ? { ...b, unlocked: true } : b
          ),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        goals: [newGoal, ...prev.goals],
        gamification: nextGamification,
      };
    });
  };

  const handleDepositGoal = (goalId: string, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    setState((prev) => {
      if (!prev) return prev;
      const targetExists = prev.goals.some((g) => g.id === goalId);
      if (!targetExists) return prev;
      let hitGoal = false;
      const nowIso = new Date().toISOString();
      const nextGoals = prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextCurrent = g.currentAmount + Math.round(amount);
        if (nextCurrent >= g.targetAmount) hitGoal = true;
        return { ...g, currentAmount: nextCurrent, isDemo: false, updatedAt: nowIso };
      });
      if (hitGoal) triggerCelebration();
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + (hitGoal ? 60 : 20),
          missions: prev.gamification.missions.map((m) => {
            if (m.id === 'challenge-7d-savings') {
              const nextCount = Math.min(m.targetCount, m.progressCount + 1);
              return {
                ...m,
                progressCount: nextCount,
                completed: m.completed || nextCount >= m.targetCount,
              };
            }
            return m;
          }),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        goals: nextGoals,
        gamification: nextGamification,
      };
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const exists = prev.goals.some((g) => g.id === goalId);
      if (!exists) return prev;
      return {
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
        tombstones: upsertTombstone(prev.tombstones, 'goal', goalId, new Date().toISOString()),
      };
    });
  };

  const handleClaimMission = (missionId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const result = claimCompletedMission(prev.gamification, missionId);
      if (!result.claimed) {
        return prev;
      }
      queueMicrotask(triggerCelebration);
      return {
        ...prev,
        gamification: result.nextGamification,
      };
    });
  };

  const handleCompleteQuiz = (quizId: string, xpReward: number) => {
    setState((prev) => {
      if (
        !prev ||
        !quizId.trim() ||
        !Number.isFinite(xpReward) ||
        xpReward < 0 ||
        prev.gamification.completedQuizIds.includes(quizId)
      ) {
        return prev;
      }
      triggerCelebration();
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + xpReward,
          completedQuizIds: [...prev.gamification.completedQuizIds, quizId],
          missions: prev.gamification.missions.map((m) =>
            m.id === 'mission-quiz-daily'
              ? { ...m, progressCount: m.targetCount, completed: true }
              : m
          ),
          badges: prev.gamification.badges.map((b) =>
            b.id === 'badge-quiz-whiz' ? { ...b, unlocked: true } : b
          ),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        gamification: nextGamification,
      };
    });
  };

  const handleSolveEscapeRoom = () => {
    setState((prev) => {
      if (!prev) return prev;
      triggerCelebration();
      const firstTime = !prev.gamification.escapeRoomSolved;
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + (firstTime ? 100 : 15),
          escapeRoomSolved: true,
          badges: prev.gamification.badges.map((b) =>
            b.id === 'badge-quiz-whiz' ? { ...b, unlocked: true } : b
          ),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        gamification: nextGamification,
      };
    });
  };

  const handleFinishMiniBusiness = (profit: number) => {
    if (!Number.isFinite(profit)) return;
    setState((prev) => {
      if (!prev) return prev;
      if (profit > 0) triggerCelebration();
      const nextGamification = updateStreakOnActivity(
        {
          ...prev.gamification,
          xp: prev.gamification.xp + (profit > 0 ? 75 : 25),
          miniBusinessBestProfit: Math.max(prev.gamification.miniBusinessBestProfit, profit),
          badges: prev.gamification.badges.map((b) =>
            b.id === 'badge-mini-ceo' && profit > 0 ? { ...b, unlocked: true } : b
          ),
        },
        getLocalCalendarDateISO()
      ).nextGamification;
      return {
        ...prev,
        gamification: nextGamification,
      };
    });
  };

  const handleClearDemoData = () => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            transactions: prev.transactions.filter((t) => !t.isDemo),
            goals: prev.goals.filter((g) => !g.isDemo),
            debts: prev.debts.filter((d) => !d.isDemo),
          }
        : prev
    );
  };

  const handleWipeAllData = async () => {
    const currentPref = state?.profile.languagePreference ?? 'auto';
    const fresh = await wipeAllLocalData();
    setState({
      ...fresh,
      profile: {
        ...fresh.profile,
        languagePreference: currentPref,
      },
    });
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) =>
      prev ? { ...prev, profile: { ...prev.profile, ...patch } } : prev
    );
  };

  const handleSnoozeSupportPrompt = () => {
    setState((prev) =>
      prev
        ? { ...prev, supportPreferences: applySupportSnooze(prev.supportPreferences) }
        : prev
    );
  };

  const handleDismissSupportPromptPermanently = () => {
    setState((prev) =>
      prev
        ? { ...prev, supportPreferences: applySupportPermanentDismiss(prev.supportPreferences) }
        : prev
    );
  };

  const renderMainApp = (activeState: AppState) => (
      <div
        dir={i18n.isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen bg-slate-50 dark:bg-[#0B1528] text-slate-900 dark:text-slate-100 transition-colors pb-24 md:pb-10"
      >
        {/* Top Bar (3-zone contract on desktop, compact 48px on mobile) */}
        <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 dark:bg-[#0F1E3D]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="text-base sm:text-lg font-extrabold font-display tracking-tight text-[#0F1E3D] dark:text-white whitespace-nowrap shrink-0"
            >
              {i18n.t.app.name}
            </button>

            <nav className="hidden md:flex items-center gap-6" aria-label={i18n.t.nav.primaryLabel}>
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-nav-id={item.id}
                    onClick={() => handleNavigate(item.id)}
                    className={`min-h-[40px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                      active
                        ? 'text-[#0F1E3D] dark:text-amber-300 border-emerald-500'
                        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0F1E3D] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="privacy-mask-toggle-btn"
                aria-pressed={Boolean(activeState.profile.privacyMaskEnabled)}
                aria-label={
                  activeState.profile.privacyMaskEnabled
                    ? i18n.t.privacy.showAmounts
                    : i18n.t.privacy.hideAmounts
                }
                title={
                  activeState.profile.privacyMaskEnabled
                    ? i18n.t.privacy.showAmounts
                    : i18n.t.privacy.hideAmounts
                }
                onClick={() =>
                  handleUpdateProfile({
                    privacyMaskEnabled: !activeState.profile.privacyMaskEnabled,
                  })
                }
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {activeState.profile.privacyMaskEnabled ? (
                  <EyeOff className="w-4 h-4 text-amber-500" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleUpdateProfile({ theme: activeState.profile.theme === 'dark' ? 'light' : 'dark' })
                }
                aria-label={i18n.t.app.switchTheme}
                className="md:hidden min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {activeState.profile.theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setTxModalType('expense');
                  setTxModalOpen(true);
                }}
                className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{i18n.t.app.addClue}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {activeTab === 'home' && (
            <HomeDashboard
              state={activeState}
              balance={balance}
              cases={cases}
              justCelebrated={justCelebrated}
              onOpenAddTx={(type) => {
                setEditingTx(null);
                setTxModalType(type);
                setTxModalOpen(true);
              }}
              onNavigate={handleNavigate}
              onClearDemoData={handleClearDemoData}
              onOpenQrisModal={() => setQrisModalOpen(true)}
              onSnoozeSupportPrompt={handleSnoozeSupportPrompt}
              onDismissSupportPromptPermanently={handleDismissSupportPromptPermanently}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletView
              state={activeState}
              onOpenAddTx={(type) => {
                setEditingTx(null);
                setTxModalType(type);
                setTxModalOpen(true);
              }}
              onEditTx={(tx) => {
                setEditingTx(tx);
                setTxModalType(tx.type);
                setTxModalOpen(true);
              }}
              onDeleteTx={handleDeleteTx}
              onUpdateBudget={handleUpdateBudget}
              onAddDebt={handleAddDebt}
              onPayDebt={handlePayDebt}
              onToggleDebtSettled={handleToggleDebtSettled}
              onUpdateDebtTerms={handleUpdateDebtTerms}
              onClaimDebtStrategyBonus={handleClaimDebtStrategyBonus}
              onDeleteDebt={handleDeleteDebt}
            />
          )}

          {activeTab === 'investigate' && (
            <InvestigateView
              state={activeState}
              cases={cases}
              initialSection={investigateSection}
              onSolveCase={handleSolveCase}
              onCreateGoal={handleCreateGoal}
              onDepositGoal={handleDepositGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {activeTab === 'missions' && (
            <MissionsView
              state={activeState}
              initialSection={missionsSection}
              onClaimMission={handleClaimMission}
              onCompleteQuiz={handleCompleteQuiz}
              onSolveEscapeRoom={handleSolveEscapeRoom}
              onFinishMiniBusiness={handleFinishMiniBusiness}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              state={activeState}
              onUpdateProfile={handleUpdateProfile}
              onClearDemoData={handleClearDemoData}
              onWipeAllData={handleWipeAllData}
              onOpenQrisModal={() => setQrisModalOpen(true)}
              onRestoreBackupState={(restored) => setState(restored)}
              onMutateVaultState={(updater) => setState((prev) => (prev ? updater(prev) : prev))}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar (5 tabs, <= 64px height) */}
        <nav
          aria-label={i18n.t.nav.bottomLabel}
          className="md:hidden fixed bottom-0 start-0 end-0 z-40 h-16 bg-white/95 dark:bg-[#0F1E3D]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-nav-id={item.id}
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-amber-300 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] leading-tight truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Add / Edit Transaction Modal */}
        <TransactionModal
          open={txModalOpen}
          initialType={txModalType}
          editingTransaction={editingTx}
          onClose={() => {
            setTxModalOpen(false);
            setEditingTx(null);
          }}
          onSave={handleSaveTransaction}
        />

        {/* Official QRIS Voluntary Support Modal */}
        <QrisViewerModal
          open={qrisModalOpen}
          onClose={() => setQrisModalOpen(false)}
        />
      </div>
  );

  return (
    <I18nProvider value={i18n}>
      {!state ? renderLoading() : !state.profile.onboarded ? renderOnboarding(state) : renderMainApp(state)}
    </I18nProvider>
  );
}
