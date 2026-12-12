export type ExperienceMode = 'junior' | 'teen' | 'pro';

export type NavTab = 'home' | 'wallet' | 'investigate' | 'missions' | 'profile';

export type MascotMood = 'happy' | 'curious' | 'celebrating' | 'thinking';

export type TransactionType = 'income' | 'expense';

export type ExpenseCategory =
  | 'Snacks & Drinks'
  | 'Food & Meals'
  | 'Transport'
  | 'School & Books'
  | 'Games & Hobbies'
  | 'Shopping'
  | 'Bills & Data'
  | 'Savings Transfer'
  | 'Other Expense';

export type IncomeCategory =
  | 'Allowance'
  | 'Pocket Money'
  | 'Gift & Bonus'
  | 'Part-Time & Freelance'
  | 'Mini Business'
  | 'Salary'
  | 'Other Income';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export interface SplitTransactionItem {
  category: ExpenseCategory;
  amount: number;
  isNeed?: boolean;
  note?: string;
}

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'savings';

export interface WalletAccount {
  id: string;
  name: string;
  type: WalletType;
  initialBalanceIdr: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface WalletTransfer {
  id: string;
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  feeIdr: number;
  date: string;
  note: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // integer IDR
  category: TransactionCategory;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt?: string;
  isNeed?: boolean; // helpful for Junior/Teen needs vs wants learning
  isDemo?: boolean;
  walletId?: string;
  splitItems?: SplitTransactionItem[];
  linkedExpenseId?: string; // optional link for refunds/cashbacks offsetting an expense
}

export type DreamIconType = 'bicycle' | 'laptop' | 'books' | 'headphones' | 'emergency' | 'travel' | 'camera' | 'gift';

export interface GoalMilestone {
  id: string;
  title: string;
  targetAmount: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string; // YYYY-MM-DD optional
  icon: DreamIconType;
  milestones?: GoalMilestone[];
  createdAt: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface CategoryBudget {
  category: ExpenseCategory;
  limitAmount: number;
  updatedAt?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  walletId?: string;
  cadence: 'weekly' | 'monthly';
  dayOfMonth?: number;
  nextDueDate: string; // YYYY-MM-DD
  isNeed?: boolean;
  active: boolean;
  lastPostedDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AlertDismissal {
  fingerprint: string;
  dismissedAtIso: string;
}

export interface SurvivalModeConfig {
  active: boolean;
  activatedAtIso?: string;
  dailyLimitOverrideIdr?: number;
}

export interface ImpulseVaultItem {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  walletId?: string;
  coolHours: 24 | 48 | 72;
  unlockAtIso: string;
  status: 'cooling' | 'skipped' | 'bought';
  savedToGoalId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AiCoachPreferences {
  enabled: boolean;
  endpointUrl?: string;
  model?: string;
}

export interface DebtRecord {
  id: string;
  kind: 'debt' | 'receivable'; // debt = hutang (we owe), receivable = piutang (owed to us)
  personName: string;
  amount: number;
  note: string;
  dueDate?: string;
  settled: boolean;
  createdAt: string;
  updatedAt?: string;
  annualInterestRate?: number; // APR % (0-200)
  minimumPayment?: number; // Monthly minimum payment in IDR
  originalAmount?: number; // Initial principal for progress tracking
  isDemo?: boolean;
}

export interface InvestigationCase {
  id: string;
  title: string;
  headline: string;
  detail: string;
  clueType:
    | 'largest_category'
    | 'most_frequent'
    | 'small_recurring'
    | 'unusual_spike'
    | 'spending_trend'
    | 'savings_opportunity';
  amountInvolved: number;
  potentialMonthlySavings?: number;
  severity: 'info' | 'clue' | 'alert';
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  cadence: 'daily' | 'weekly_7d' | 'monthly_30d';
  targetCount: number;
  progressCount: number;
  completed: boolean;
  claimed: boolean;
  modes: ExperienceMode[];
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  iconKey: 'magnifier' | 'coin' | 'shield' | 'flame' | 'trophy' | 'brain';
}

export interface UserProfile {
  nickname: string;
  mode: ExperienceMode;
  ageRange?: 'under_13' | '13_17' | '18_24' | '25_plus' | 'prefer_not';
  country?: string;
  province?: string;
  city?: string;
  onboarded: boolean;
  theme: 'light' | 'dark';
  autoBackupEnabled: boolean; // future architecture preference only
  privacyMaskEnabled?: boolean;
  languagePreference?: 'auto' | 'id' | 'en' | 'ms' | 'ar' | 'es' | 'pt' | 'fr' | 'de' | 'ja' | 'ko' | 'zh-CN' | 'hi';
  paydayStartDay?: number; // 1..28 cycle reset day
  monthlyEssentialNeedIdr?: number;
  minimalGamificationMode?: boolean;
  aiCoach?: AiCoachPreferences;
}

export interface GamificationState {
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  streakFreezeCount?: number;
  lastFreezeUsedDate?: string;
  impulseResistedCount?: number;
  solvedCaseIds: string[];
  completedQuizIds: string[];
  escapeRoomSolved: boolean;
  miniBusinessBestProfit: number;
  missions: MissionItem[];
  badges: BadgeItem[];
  rewardedDebtIds?: string[];
  debtStrategyBonusClaimed?: boolean;
  debtPaymentsCount?: number;
}

export interface SupportPreferencesState {
  dismissedPermanently: boolean;
  snoozedUntilEpochMs: number;
  lastShownEpochMs: number;
}

export type SyncHistoryAction =
  | 'backup_create'
  | 'backup_update'
  | 'restore_merge'
  | 'restore_replace'
  | 'restore_rollback'
  | 'sync_manual';

export type SyncHistoryStatus =
  | 'success'
  | 'partial'
  | 'conflict_resolved'
  | 'cancelled'
  | 'failed';

export interface SyncHistoryEntry {
  id: string;
  timestampIso: string;
  action: SyncHistoryAction;
  status: SyncHistoryStatus;
  fileId?: string;
  fileName?: string;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  conflictCount: number;
  preservedCount?: number;
  uploadedAfterSync: boolean;
  message: string;
}

export interface DriveSyncState {
  lastSyncAtIso?: string;
  lastBackupAtIso?: string;
  activeFileId?: string;
  activeFileName?: string;
  lastSyncedCloudExportedAtIso?: string;
  history: SyncHistoryEntry[];
}

export interface VaultTombstone {
  kind:
    | 'transaction'
    | 'goal'
    | 'budget'
    | 'debt'
    | 'wallet'
    | 'transfer'
    | 'recurring'
    | 'impulse';
  id: string;
  deletedAtIso: string;
}

export interface AppState {
  profile: UserProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgets: CategoryBudget[];
  debts: DebtRecord[];
  wallets?: WalletAccount[];
  transfers?: WalletTransfer[];
  recurringRules?: RecurringRule[];
  dismissedAlerts?: AlertDismissal[];
  survivalMode?: SurvivalModeConfig;
  impulseVault?: ImpulseVaultItem[];
  tombstones?: VaultTombstone[];
  gamification: GamificationState;
  supportPreferences?: SupportPreferencesState;
  driveSync?: DriveSyncState;
}
