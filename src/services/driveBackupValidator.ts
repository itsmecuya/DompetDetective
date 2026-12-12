import {
  AlertDismissal,
  AppState,
  CategoryBudget,
  DebtRecord,
  DreamIconType,
  ExpenseCategory,
  GoalMilestone,
  ImpulseVaultItem,
  RecurringRule,
  SavingsGoal,
  SplitTransactionItem,
  Transaction,
  TransactionCategory,
  VaultTombstone,
  WalletAccount,
  WalletTransfer,
  WalletType,
} from '../types/dompet';
import { createDefaultBadges, createDefaultMissions } from '../data/seedData';
import { normalizeGoalMilestones } from '../utils/financeMath';

export const CURRENT_BACKUP_SCHEMA_VERSION = 2;

export interface DriveBackupPayload {
  format: 'dompet-detective-backup';
  schemaVersion: 1 | 2;
  appVersion: string;
  exportedAtIso: string;
  summary: {
    transactionCount: number;
    goalCount: number;
    budgetCount: number;
    debtCount: number;
  };
  appState: AppState;
}

export interface ParsedDriveBackup {
  appState: AppState;
  appVersion: string;
  exportedAtIso: string;
  summary: {
    transactionCount: number;
    goalCount: number;
    budgetCount: number;
    debtCount: number;
  };
}

export interface SanitizedBackupMetadata {
  id: string;
  ownerId: string;
  driveFileId: string;
  fileName: string;
  transactionCount: number;
  goalCount: number;
  budgetCount: number;
  debtCount: number;
  appVersion: string;
}

export type BackupValidationErrorCode =
  | 'EMPTY_PAYLOAD'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_FORMAT'
  | 'INVALID_PROFILE'
  | 'CORRUPT_RECORDS';

export class BackupValidationError extends Error {
  readonly code: BackupValidationErrorCode;

  constructor(code: BackupValidationErrorCode, message: string) {
    super(message);
    this.name = 'BackupValidationError';
    this.code = code;
  }
}

const VALID_DREAM_ICONS: ReadonlySet<DreamIconType> = new Set([
  'bicycle',
  'laptop',
  'books',
  'headphones',
  'emergency',
  'travel',
  'camera',
  'gift',
]);

export function sanitizeFirestoreDocId(raw: string, maxLen = 128): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : `doc_${Date.now()}`;
}

export function buildDriveBackupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    '-',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
  ].join('');
  return `dompet-detective-backup-${stamp}.json`;
}

/**
 * Strips transient device-local sync logs when serializing backup files so cloud
 * snapshots stay clean and compact while keeping full financial, tombstone, and progress data.
 */
export function serializeBackupPayload(
  appState: AppState,
  appVersion: string,
  exportedAtIso = new Date().toISOString()
): DriveBackupPayload {
  const validKinds = new Set<VaultTombstone['kind']>([
    'transaction',
    'goal',
    'budget',
    'debt',
    'wallet',
    'transfer',
    'recurring',
    'impulse',
  ]);
  const cleanTombstones: VaultTombstone[] = (appState.tombstones ?? [])
    .filter(
      (t) =>
        validKinds.has(t.kind) &&
        typeof t.id === 'string' &&
        t.id.trim().length > 0 &&
        typeof t.deletedAtIso === 'string' &&
        t.deletedAtIso.trim().length > 0
    )
    .map((t) => ({ kind: t.kind, id: t.id.trim(), deletedAtIso: t.deletedAtIso.trim() }));

  const cleanState: AppState = {
    profile: {
      ...appState.profile,
      aiCoach: appState.profile.aiCoach ? { ...appState.profile.aiCoach } : undefined,
    },
    transactions: appState.transactions.map((t) => ({
      ...t,
      splitItems: Array.isArray(t.splitItems) ? t.splitItems.map((s) => ({ ...s })) : undefined,
    })),
    goals: appState.goals.map((g) => ({ ...g })),
    budgets: appState.budgets.map((b) => ({ ...b })),
    debts: appState.debts.map((d) => ({ ...d })),
    wallets: Array.isArray(appState.wallets) ? appState.wallets.map((w) => ({ ...w })) : undefined,
    transfers: Array.isArray(appState.transfers)
      ? appState.transfers.map((tr) => ({ ...tr }))
      : undefined,
    recurringRules: Array.isArray(appState.recurringRules)
      ? appState.recurringRules.map((r) => ({ ...r }))
      : undefined,
    dismissedAlerts: Array.isArray(appState.dismissedAlerts)
      ? appState.dismissedAlerts.map((a) => ({ ...a }))
      : undefined,
    survivalMode: appState.survivalMode ? { ...appState.survivalMode } : undefined,
    impulseVault: Array.isArray(appState.impulseVault)
      ? appState.impulseVault.map((i) => ({ ...i }))
      : undefined,
    tombstones: cleanTombstones.length > 0 ? cleanTombstones : undefined,
    gamification: { ...appState.gamification },
    supportPreferences: appState.supportPreferences
      ? { ...appState.supportPreferences }
      : undefined,
  };

  return {
    format: 'dompet-detective-backup',
    schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    appVersion: appVersion.slice(0, 32),
    exportedAtIso,
    summary: {
      transactionCount: cleanState.transactions.length,
      goalCount: cleanState.goals.length,
      budgetCount: cleanState.budgets.length,
      debtCount: cleanState.debts.length,
    },
    appState: cleanState,
  };
}

function validateAndNormalizeTransaction(raw: unknown, idx: number): Transaction {
  if (!raw || typeof raw !== 'object') {
    throw new BackupValidationError('CORRUPT_RECORDS', `Corrupt transaction at index ${idx}.`);
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Transaction at index ${idx} is missing an id.`);
  }
  if (r.type !== 'income' && r.type !== 'expense') {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      `Transaction "${r.id}" has invalid type.`
    );
  }
  if (typeof r.amount !== 'number' || !Number.isFinite(r.amount) || r.amount <= 0) {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      `Transaction "${r.id}" has invalid amount.`
    );
  }
  if (typeof r.category !== 'string' || r.category.trim().length === 0) {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      `Transaction "${r.id}" is missing category.`
    );
  }
  if (typeof r.date !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(r.date)) {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      `Transaction "${r.id}" has invalid date.`
    );
  }

  const createdAt =
    typeof r.createdAt === 'string' && r.createdAt.trim().length > 0
      ? r.createdAt
      : `${r.date.slice(0, 10)}T00:00:00.000Z`;

  const rawSplits = Array.isArray(r.splitItems)
    ? (r.splitItems as unknown[])
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item): SplitTransactionItem | null => {
          if (
            typeof item.category !== 'string' ||
            !item.category.trim() ||
            typeof item.amount !== 'number' ||
            !Number.isFinite(item.amount) ||
            item.amount <= 0
          ) {
            return null;
          }
          return {
            category: item.category.trim() as ExpenseCategory,
            amount: Math.round(item.amount),
            isNeed: typeof item.isNeed === 'boolean' ? item.isNeed : undefined,
            note: typeof item.note === 'string' ? item.note.slice(0, 120) : undefined,
          };
        })
        .filter((x): x is SplitTransactionItem => x !== null)
    : undefined;

  return {
    id: r.id.trim(),
    type: r.type,
    amount: Math.round(r.amount),
    category: r.category.trim() as TransactionCategory,
    note: typeof r.note === 'string' ? r.note.slice(0, 240) : '',
    date: r.date.slice(0, 10),
    createdAt,
    updatedAt: typeof r.updatedAt === 'string' && r.updatedAt.trim() ? r.updatedAt : undefined,
    isNeed: typeof r.isNeed === 'boolean' ? r.isNeed : undefined,
    isDemo: typeof r.isDemo === 'boolean' ? r.isDemo : false,
    walletId: typeof r.walletId === 'string' && r.walletId.trim() ? r.walletId.trim() : undefined,
    splitItems: rawSplits && rawSplits.length > 0 ? rawSplits : undefined,
    linkedExpenseId:
      typeof r.linkedExpenseId === 'string' && r.linkedExpenseId.trim()
        ? r.linkedExpenseId.trim()
        : undefined,
  };
}

function validateAndNormalizeGoal(raw: unknown, idx: number): SavingsGoal {
  if (!raw || typeof raw !== 'object') {
    throw new BackupValidationError('CORRUPT_RECORDS', `Corrupt savings goal at index ${idx}.`);
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Goal at index ${idx} is missing id.`);
  }
  if (typeof r.name !== 'string' || r.name.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Goal "${r.id}" is missing name.`);
  }
  if (typeof r.targetAmount !== 'number' || !Number.isFinite(r.targetAmount) || r.targetAmount <= 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Goal "${r.id}" has invalid targetAmount.`);
  }
  const currentAmount =
    typeof r.currentAmount === 'number' && Number.isFinite(r.currentAmount) && r.currentAmount >= 0
      ? Math.round(r.currentAmount)
      : 0;
  if (typeof r.currentAmount === 'number' && (!Number.isFinite(r.currentAmount) || r.currentAmount < 0)) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Goal "${r.id}" has invalid currentAmount.`);
  }

  const iconCandidate = typeof r.icon === 'string' ? (r.icon as DreamIconType) : 'gift';
  const targetAmount = Math.round(r.targetAmount);
  const rawMilestones: Array<Partial<GoalMilestone>> | undefined = Array.isArray(r.milestones)
    ? r.milestones
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
        .map((m, mIdx) => ({
          id: typeof m.id === 'string' && m.id.trim() ? m.id.trim() : `ms-${mIdx + 1}`,
          title: typeof m.title === 'string' ? m.title : '',
          targetAmount: typeof m.targetAmount === 'number' ? m.targetAmount : Number.NaN,
        }))
    : undefined;
  const normalizedMilestones = normalizeGoalMilestones(rawMilestones, targetAmount);

  return {
    id: r.id.trim(),
    name: r.name.trim().slice(0, 80),
    targetAmount,
    currentAmount,
    targetDate:
      typeof r.targetDate === 'string' && r.targetDate.trim()
        ? r.targetDate.slice(0, 10)
        : undefined,
    icon: VALID_DREAM_ICONS.has(iconCandidate) ? iconCandidate : 'gift',
    milestones: normalizedMilestones.length > 0 ? normalizedMilestones : undefined,
    createdAt:
      typeof r.createdAt === 'string' && r.createdAt.trim()
        ? r.createdAt
        : new Date().toISOString(),
    updatedAt: typeof r.updatedAt === 'string' && r.updatedAt.trim() ? r.updatedAt : undefined,
    isDemo: typeof r.isDemo === 'boolean' ? r.isDemo : false,
  };
}

function validateAndNormalizeBudget(raw: unknown, idx: number): CategoryBudget {
  if (!raw || typeof raw !== 'object') {
    throw new BackupValidationError('CORRUPT_RECORDS', `Corrupt budget at index ${idx}.`);
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.category !== 'string' || r.category.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Budget at index ${idx} is missing category.`);
  }
  if (typeof r.limitAmount !== 'number' || !Number.isFinite(r.limitAmount) || r.limitAmount < 0) {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      `Budget "${r.category}" has invalid limitAmount.`
    );
  }
  return {
    category: r.category.trim() as ExpenseCategory,
    limitAmount: Math.round(r.limitAmount),
    updatedAt: typeof r.updatedAt === 'string' && r.updatedAt.trim() ? r.updatedAt : undefined,
  };
}

function validateAndNormalizeDebt(raw: unknown, idx: number): DebtRecord {
  if (!raw || typeof raw !== 'object') {
    throw new BackupValidationError('CORRUPT_RECORDS', `Corrupt debt record at index ${idx}.`);
  }
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Debt record at index ${idx} is missing id.`);
  }
  if (r.kind !== 'debt' && r.kind !== 'receivable') {
    throw new BackupValidationError('CORRUPT_RECORDS', `Debt "${r.id}" has invalid kind.`);
  }
  if (typeof r.personName !== 'string' || r.personName.trim().length === 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Debt "${r.id}" is missing personName.`);
  }
  if (typeof r.amount !== 'number' || !Number.isFinite(r.amount) || r.amount < 0) {
    throw new BackupValidationError('CORRUPT_RECORDS', `Debt "${r.id}" has invalid amount.`);
  }

  return {
    id: r.id.trim(),
    kind: r.kind,
    personName: r.personName.trim().slice(0, 80),
    amount: Math.round(r.amount),
    note: typeof r.note === 'string' ? r.note.slice(0, 240) : '',
    dueDate:
      typeof r.dueDate === 'string' && r.dueDate.trim() ? r.dueDate.slice(0, 10) : undefined,
    settled: Boolean(r.settled),
    createdAt:
      typeof r.createdAt === 'string' && r.createdAt.trim()
        ? r.createdAt
        : new Date().toISOString(),
    updatedAt: typeof r.updatedAt === 'string' && r.updatedAt.trim() ? r.updatedAt : undefined,
    annualInterestRate:
      typeof r.annualInterestRate === 'number' && Number.isFinite(r.annualInterestRate)
        ? Math.max(0, Math.min(200, r.annualInterestRate))
        : undefined,
    minimumPayment:
      typeof r.minimumPayment === 'number' && Number.isFinite(r.minimumPayment) && r.minimumPayment >= 0
        ? Math.round(r.minimumPayment)
        : undefined,
    originalAmount:
      typeof r.originalAmount === 'number' && Number.isFinite(r.originalAmount) && r.originalAmount >= 0
        ? Math.round(r.originalAmount)
        : undefined,
    isDemo: typeof r.isDemo === 'boolean' ? r.isDemo : false,
  };
}

export function parseBackupJsonText(rawText: string): ParsedDriveBackup {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    throw new BackupValidationError('EMPTY_PAYLOAD', 'Backup file is empty.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new BackupValidationError(
      'INVALID_JSON',
      'Corrupt or malformed JSON backup file. No local data was changed.'
    );
  }
  return validateAndNormalizeBackupPayload(parsed);
}

export function validateAndNormalizeBackupPayload(raw: unknown): ParsedDriveBackup {
  if (!raw || typeof raw !== 'object') {
    throw new BackupValidationError(
      'UNSUPPORTED_FORMAT',
      'Invalid backup file: expected JSON object.'
    );
  }

  const record = raw as Record<string, unknown>;
  if (
    record.format !== 'dompet-detective-backup' ||
    (record.schemaVersion !== 1 && record.schemaVersion !== 2)
  ) {
    throw new BackupValidationError(
      'UNSUPPORTED_FORMAT',
      'Unsupported backup format or version.'
    );
  }

  const candidateState = record.appState as Record<string, unknown> | undefined;
  if (!candidateState || typeof candidateState !== 'object') {
    throw new BackupValidationError('UNSUPPORTED_FORMAT', 'Backup file is missing appState.');
  }

  const profile = candidateState.profile as Record<string, unknown> | undefined;
  if (
    !profile ||
    typeof profile !== 'object' ||
    typeof profile.nickname !== 'string' ||
    profile.nickname.trim().length === 0 ||
    (profile.mode !== 'junior' && profile.mode !== 'teen' && profile.mode !== 'pro')
  ) {
    throw new BackupValidationError('INVALID_PROFILE', 'Backup file has invalid profile structure.');
  }

  if (
    !Array.isArray(candidateState.transactions) ||
    !Array.isArray(candidateState.goals) ||
    !Array.isArray(candidateState.budgets) ||
    (candidateState.debts !== undefined && !Array.isArray(candidateState.debts)) ||
    !candidateState.gamification ||
    typeof candidateState.gamification !== 'object'
  ) {
    throw new BackupValidationError(
      'CORRUPT_RECORDS',
      'Backup file is missing required financial vault arrays.'
    );
  }

  const normalizedTransactions = candidateState.transactions.map((item, idx) =>
    validateAndNormalizeTransaction(item, idx)
  );
  const normalizedGoals = candidateState.goals.map((item, idx) =>
    validateAndNormalizeGoal(item, idx)
  );
  const normalizedBudgets = candidateState.budgets.map((item, idx) =>
    validateAndNormalizeBudget(item, idx)
  );
  // Legacy v1 backups from early prototypes could omit debts array; normalize safely to []
  const normalizedDebts = Array.isArray(candidateState.debts)
    ? candidateState.debts.map((item, idx) => validateAndNormalizeDebt(item, idx))
    : [];

  const rawGamification = candidateState.gamification as Record<string, unknown>;
  const normalizedGamification: AppState['gamification'] = {
    xp:
      typeof rawGamification.xp === 'number' && Number.isFinite(rawGamification.xp)
        ? Math.max(0, Math.round(rawGamification.xp))
        : 0,
    streakDays:
      typeof rawGamification.streakDays === 'number' && Number.isFinite(rawGamification.streakDays)
        ? Math.max(0, Math.round(rawGamification.streakDays))
        : 0,
    lastActiveDate:
      typeof rawGamification.lastActiveDate === 'string'
        ? rawGamification.lastActiveDate
        : new Date().toISOString().slice(0, 10),
    solvedCaseIds: Array.isArray(rawGamification.solvedCaseIds)
      ? rawGamification.solvedCaseIds.filter((x): x is string => typeof x === 'string')
      : [],
    completedQuizIds: Array.isArray(rawGamification.completedQuizIds)
      ? rawGamification.completedQuizIds.filter((x): x is string => typeof x === 'string')
      : [],
    escapeRoomSolved: Boolean(rawGamification.escapeRoomSolved),
    miniBusinessBestProfit:
      typeof rawGamification.miniBusinessBestProfit === 'number' &&
      Number.isFinite(rawGamification.miniBusinessBestProfit)
        ? Math.round(rawGamification.miniBusinessBestProfit)
        : 0,
    missions: Array.isArray(rawGamification.missions)
      ? (rawGamification.missions as AppState['gamification']['missions'])
      : createDefaultMissions(),
    badges: Array.isArray(rawGamification.badges)
      ? (rawGamification.badges as AppState['gamification']['badges'])
      : createDefaultBadges(),
    rewardedDebtIds: Array.isArray(rawGamification.rewardedDebtIds)
      ? rawGamification.rewardedDebtIds.filter((x): x is string => typeof x === 'string')
      : [],
    debtStrategyBonusClaimed: Boolean(rawGamification.debtStrategyBonusClaimed),
    debtPaymentsCount:
      typeof rawGamification.debtPaymentsCount === 'number' &&
      Number.isFinite(rawGamification.debtPaymentsCount)
        ? Math.max(0, Math.round(rawGamification.debtPaymentsCount))
        : 0,
    streakFreezeCount:
      typeof rawGamification.streakFreezeCount === 'number' &&
      Number.isFinite(rawGamification.streakFreezeCount)
        ? Math.max(0, Math.min(2, Math.round(rawGamification.streakFreezeCount)))
        : 1,
    lastFreezeUsedDate:
      typeof rawGamification.lastFreezeUsedDate === 'string'
        ? rawGamification.lastFreezeUsedDate.slice(0, 10)
        : undefined,
    impulseResistedCount:
      typeof rawGamification.impulseResistedCount === 'number' &&
      Number.isFinite(rawGamification.impulseResistedCount)
        ? Math.max(0, Math.round(rawGamification.impulseResistedCount))
        : 0,
  };

  const validTombKinds = new Set<VaultTombstone['kind']>([
    'transaction',
    'goal',
    'budget',
    'debt',
    'wallet',
    'transfer',
    'recurring',
    'impulse',
  ]);
  const normalizedTombstones: VaultTombstone[] = Array.isArray(candidateState.tombstones)
    ? candidateState.tombstones
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item): VaultTombstone => {
          const kind =
            typeof item.kind === 'string' && validTombKinds.has(item.kind as VaultTombstone['kind'])
              ? (item.kind as VaultTombstone['kind'])
              : 'transaction';
          return {
            kind,
            id: typeof item.id === 'string' ? item.id.trim() : '',
            deletedAtIso:
              typeof item.deletedAtIso === 'string' && item.deletedAtIso.trim()
                ? item.deletedAtIso.trim()
                : '',
          };
        })
        .filter((t) => t.id.length > 0 && t.deletedAtIso.length > 0)
    : [];

  const validWalletTypes = new Set<WalletType>(['cash', 'bank', 'ewallet', 'savings']);
  const normalizedWallets: WalletAccount[] | undefined = Array.isArray(candidateState.wallets)
    ? candidateState.wallets
        .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
        .filter((w) => typeof w.id === 'string' && w.id.trim() && typeof w.name === 'string' && w.name.trim())
        .map((w): WalletAccount => ({
          id: String(w.id).trim(),
          name: String(w.name).trim().slice(0, 48),
          type: validWalletTypes.has(w.type as WalletType) ? (w.type as WalletType) : 'cash',
          initialBalanceIdr:
            typeof w.initialBalanceIdr === 'number' && Number.isFinite(w.initialBalanceIdr)
              ? Math.round(w.initialBalanceIdr)
              : 0,
          isDefault: Boolean(w.isDefault),
          createdAt: typeof w.createdAt === 'string' && w.createdAt ? w.createdAt : new Date().toISOString(),
          updatedAt: typeof w.updatedAt === 'string' && w.updatedAt ? w.updatedAt : undefined,
        }))
    : undefined;

  const normalizedTransfers: WalletTransfer[] | undefined = Array.isArray(candidateState.transfers)
    ? candidateState.transfers
        .filter((tr): tr is Record<string, unknown> => Boolean(tr && typeof tr === 'object'))
        .filter(
          (tr) =>
            typeof tr.id === 'string' &&
            typeof tr.fromWalletId === 'string' &&
            typeof tr.toWalletId === 'string' &&
            typeof tr.amount === 'number' &&
            tr.amount > 0
        )
        .map((tr): WalletTransfer => ({
          id: String(tr.id).trim(),
          fromWalletId: String(tr.fromWalletId).trim(),
          toWalletId: String(tr.toWalletId).trim(),
          amount: Math.round(Number(tr.amount)),
          feeIdr:
            typeof tr.feeIdr === 'number' && Number.isFinite(tr.feeIdr) && tr.feeIdr >= 0
              ? Math.round(tr.feeIdr)
              : 0,
          date: typeof tr.date === 'string' ? tr.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
          note: typeof tr.note === 'string' ? tr.note.slice(0, 160) : '',
          createdAt: typeof tr.createdAt === 'string' && tr.createdAt ? tr.createdAt : new Date().toISOString(),
          updatedAt: typeof tr.updatedAt === 'string' && tr.updatedAt ? tr.updatedAt : undefined,
        }))
    : undefined;

  const normalizedRecurring: RecurringRule[] | undefined = Array.isArray(candidateState.recurringRules)
    ? candidateState.recurringRules
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .filter(
          (r) =>
            typeof r.id === 'string' &&
            typeof r.title === 'string' &&
            (r.type === 'income' || r.type === 'expense') &&
            typeof r.amount === 'number' &&
            r.amount > 0
        )
        .map((r): RecurringRule => ({
          id: String(r.id).trim(),
          title: String(r.title).trim().slice(0, 80),
          type: r.type as 'income' | 'expense',
          amount: Math.round(Number(r.amount)),
          category: (typeof r.category === 'string' && r.category.trim()
            ? r.category.trim()
            : 'Bills & Data') as TransactionCategory,
          walletId: typeof r.walletId === 'string' && r.walletId.trim() ? r.walletId.trim() : undefined,
          cadence: r.cadence === 'weekly' ? 'weekly' : 'monthly',
          dayOfMonth: typeof r.dayOfMonth === 'number' ? Math.max(1, Math.min(28, Math.round(r.dayOfMonth))) : undefined,
          nextDueDate: typeof r.nextDueDate === 'string' ? r.nextDueDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
          isNeed: typeof r.isNeed === 'boolean' ? r.isNeed : undefined,
          active: r.active !== false,
          lastPostedDate: typeof r.lastPostedDate === 'string' ? r.lastPostedDate.slice(0, 10) : undefined,
          createdAt: typeof r.createdAt === 'string' && r.createdAt ? r.createdAt : new Date().toISOString(),
          updatedAt: typeof r.updatedAt === 'string' && r.updatedAt ? r.updatedAt : undefined,
        }))
    : undefined;

  const normalizedDismissedAlerts: AlertDismissal[] | undefined = Array.isArray(candidateState.dismissedAlerts)
    ? candidateState.dismissedAlerts
        .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
        .filter((a) => typeof a.fingerprint === 'string' && typeof a.dismissedAtIso === 'string')
        .map((a) => ({ fingerprint: String(a.fingerprint), dismissedAtIso: String(a.dismissedAtIso) }))
    : undefined;

  const normalizedImpulseVault: ImpulseVaultItem[] | undefined = Array.isArray(candidateState.impulseVault)
    ? candidateState.impulseVault
        .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
        .filter((i) => typeof i.id === 'string' && typeof i.title === 'string' && typeof i.amount === 'number' && i.amount > 0)
        .map((i): ImpulseVaultItem => ({
          id: String(i.id).trim(),
          title: String(i.title).trim().slice(0, 80),
          category: (typeof i.category === 'string' && i.category.trim()
            ? i.category.trim()
            : 'Shopping') as ExpenseCategory,
          amount: Math.round(Number(i.amount)),
          walletId: typeof i.walletId === 'string' && i.walletId.trim() ? i.walletId.trim() : undefined,
          coolHours: i.coolHours === 48 ? 48 : i.coolHours === 72 ? 72 : 24,
          unlockAtIso: typeof i.unlockAtIso === 'string' ? i.unlockAtIso : new Date().toISOString(),
          status: i.status === 'skipped' || i.status === 'bought' ? i.status : 'cooling',
          savedToGoalId: typeof i.savedToGoalId === 'string' ? i.savedToGoalId : undefined,
          createdAt: typeof i.createdAt === 'string' && i.createdAt ? i.createdAt : new Date().toISOString(),
          updatedAt: typeof i.updatedAt === 'string' && i.updatedAt ? i.updatedAt : undefined,
        }))
    : undefined;

  const normalizedState: AppState = {
    profile: {
      ...(profile as unknown as AppState['profile']),
      nickname: profile.nickname.trim().slice(0, 48),
      onboarded: true,
      theme: profile.theme === 'dark' ? 'dark' : 'light',
      autoBackupEnabled: Boolean(profile.autoBackupEnabled),
      languagePreference:
        typeof profile.languagePreference === 'string'
          ? (profile.languagePreference as AppState['profile']['languagePreference'])
          : 'auto',
      paydayStartDay:
        typeof profile.paydayStartDay === 'number' && Number.isFinite(profile.paydayStartDay)
          ? Math.max(1, Math.min(28, Math.round(profile.paydayStartDay)))
          : 1,
    },
    transactions: normalizedTransactions,
    goals: normalizedGoals,
    budgets: normalizedBudgets,
    debts: normalizedDebts,
    wallets: normalizedWallets,
    transfers: normalizedTransfers,
    recurringRules: normalizedRecurring,
    dismissedAlerts: normalizedDismissedAlerts,
    survivalMode:
      candidateState.survivalMode && typeof candidateState.survivalMode === 'object'
        ? {
            active: Boolean((candidateState.survivalMode as Record<string, unknown>).active),
            activatedAtIso:
              typeof (candidateState.survivalMode as Record<string, unknown>).activatedAtIso === 'string'
                ? ((candidateState.survivalMode as Record<string, unknown>).activatedAtIso as string)
                : undefined,
            dailyLimitOverrideIdr:
              typeof (candidateState.survivalMode as Record<string, unknown>).dailyLimitOverrideIdr === 'number'
                ? Math.round(
                    (candidateState.survivalMode as Record<string, unknown>).dailyLimitOverrideIdr as number
                  )
                : undefined,
          }
        : undefined,
    impulseVault: normalizedImpulseVault,
    tombstones: normalizedTombstones,
    gamification: normalizedGamification,
    supportPreferences:
      candidateState.supportPreferences && typeof candidateState.supportPreferences === 'object'
        ? (candidateState.supportPreferences as AppState['supportPreferences'])
        : undefined,
  };

  return {
    appState: normalizedState,
    appVersion:
      typeof record.appVersion === 'string' ? record.appVersion.slice(0, 32) : '1.0.0',
    exportedAtIso:
      typeof record.exportedAtIso === 'string' && record.exportedAtIso.trim()
        ? record.exportedAtIso
        : new Date().toISOString(),
    summary: {
      transactionCount: normalizedState.transactions.length,
      goalCount: normalizedState.goals.length,
      budgetCount: normalizedState.budgets.length,
      debtCount: normalizedState.debts.length,
    },
  };
}

/**
 * Privacy-safe metadata extractor for Firestore backup index.
 * Strictly excludes transaction amounts, balances, notes, goals, and debts.
 */
export function buildPrivacySafeBackupMetadata(
  ownerId: string,
  driveFileId: string,
  fileName: string,
  appState: AppState,
  appVersion: string
): SanitizedBackupMetadata {
  const safeId = sanitizeFirestoreDocId(`drive_${driveFileId}`, 128);
  const clampCount = (n: number, maxVal: number) =>
    Math.max(0, Math.min(maxVal, Math.trunc(Number.isFinite(n) ? n : 0)));

  return {
    id: safeId,
    ownerId,
    driveFileId: driveFileId.slice(0, 256),
    fileName: (fileName || 'dompet-detective-backup.json').slice(0, 160),
    transactionCount: clampCount(appState.transactions.length, 1000000),
    goalCount: clampCount(appState.goals.length, 10000),
    budgetCount: clampCount(appState.budgets.length, 100),
    debtCount: clampCount(appState.debts.length, 10000),
    appVersion: (appVersion || '1.0.0').slice(0, 32),
  };
}
