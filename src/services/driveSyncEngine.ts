import {
  AlertDismissal,
  AppState,
  BadgeItem,
  CategoryBudget,
  DebtRecord,
  DriveSyncState,
  ExpenseCategory,
  ImpulseVaultItem,
  MissionItem,
  RecurringRule,
  SavingsGoal,
  SyncHistoryAction,
  SyncHistoryEntry,
  SyncHistoryStatus,
  Transaction,
  VaultTombstone,
  WalletAccount,
  WalletTransfer,
} from '../types/dompet';
import { normalizeGoalMilestones } from '../utils/financeMath';

export type ConflictEntityKind = 'transaction' | 'goal' | 'budget' | 'debt';
export type ConflictResolutionChoice = 'local' | 'cloud';
export type RestoreMode = 'merge' | 'replace';

export interface SyncConflictItem {
  conflictKey: string; // e.g. "transaction:tx-123"
  kind: ConflictEntityKind;
  recordId: string;
  label: string;
  localUpdatedAtIso: string;
  cloudUpdatedAtIso: string;
  localSummary: string;
  cloudSummary: string;
  localRecord: Transaction | SavingsGoal | CategoryBudget | DebtRecord;
  cloudRecord: Transaction | SavingsGoal | CategoryBudget | DebtRecord;
}

export interface VaultDiffPlan {
  toAddTransactions: Transaction[];
  toUpdateTransactions: Transaction[];
  toDeleteLocalTransactionIds: string[];
  skippedTransactionIds: string[];
  preservedLocalTransactionIds: string[];
  toPushLocalTransactions: Transaction[];

  toAddGoals: SavingsGoal[];
  toUpdateGoals: SavingsGoal[];
  toDeleteLocalGoalIds: string[];
  skippedGoalIds: string[];
  preservedLocalGoalIds: string[];
  toPushLocalGoals: SavingsGoal[];

  toAddBudgets: CategoryBudget[];
  toUpdateBudgets: CategoryBudget[];
  toDeleteLocalBudgetCategories: ExpenseCategory[];
  skippedBudgetCategories: ExpenseCategory[];
  preservedLocalBudgetCategories: ExpenseCategory[];
  toPushLocalBudgets: CategoryBudget[];

  toAddDebts: DebtRecord[];
  toUpdateDebts: DebtRecord[];
  toDeleteLocalDebtIds: string[];
  skippedDebtIds: string[];
  preservedLocalDebtIds: string[];
  toPushLocalDebts: DebtRecord[];

  conflicts: SyncConflictItem[];
  needsCloudUpload: boolean;
  localChanged: boolean;
}

export interface RestorePreviewSummary {
  mode: RestoreMode;
  toAddCount: number;
  toUpdateCount: number;
  skippedDuplicateCount: number;
  preservedLocalCount: number;
  conflictCount: number;
  cloudTotalCount: number;
  plan: VaultDiffPlan;
}

export interface MergeApplyResult {
  nextState: AppState;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  preservedCount: number;
  conflictResolvedCount: number;
  needsCloudUpload: boolean;
}

const MAX_SYNC_HISTORY_ITEMS = 25;

export function parseEpochMs(isoOrDate?: string): number {
  if (!isoOrDate || typeof isoOrDate !== 'string') return 0;
  const trimmed = isoOrDate.trim();
  if (!trimmed) return 0;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getTransactionTimestampMs(tx: Transaction): number {
  return Math.max(
    parseEpochMs(tx.updatedAt),
    parseEpochMs(tx.createdAt),
    parseEpochMs(tx.date)
  );
}

export function getGoalTimestampMs(goal: SavingsGoal): number {
  return Math.max(parseEpochMs(goal.updatedAt), parseEpochMs(goal.createdAt));
}

export function getDebtTimestampMs(debt: DebtRecord): number {
  return Math.max(parseEpochMs(debt.updatedAt), parseEpochMs(debt.createdAt));
}

export function getBudgetTimestampMs(budget: CategoryBudget, fallbackIso?: string): number {
  return Math.max(parseEpochMs(budget.updatedAt), parseEpochMs(fallbackIso));
}

function areTransactionsEqual(a: Transaction, b: Transaction): boolean {
  return (
    a.id === b.id &&
    a.type === b.type &&
    Math.round(a.amount) === Math.round(b.amount) &&
    a.category === b.category &&
    (a.note ?? '') === (b.note ?? '') &&
    a.date === b.date &&
    (a.isNeed ?? null) === (b.isNeed ?? null) &&
    (a.walletId ?? '') === (b.walletId ?? '') &&
    (a.linkedExpenseId ?? '') === (b.linkedExpenseId ?? '') &&
    JSON.stringify(a.splitItems ?? []) === JSON.stringify(b.splitItems ?? []) &&
    Boolean(a.isDemo) === Boolean(b.isDemo)
  );
}

function areGoalsEqual(a: SavingsGoal, b: SavingsGoal): boolean {
  const milestonesA = normalizeGoalMilestones(a.milestones, a.targetAmount);
  const milestonesB = normalizeGoalMilestones(b.milestones, b.targetAmount);
  return (
    a.id === b.id &&
    a.name === b.name &&
    Math.round(a.targetAmount) === Math.round(b.targetAmount) &&
    Math.round(a.currentAmount) === Math.round(b.currentAmount) &&
    (a.targetDate ?? '') === (b.targetDate ?? '') &&
    a.icon === b.icon &&
    JSON.stringify(milestonesA) === JSON.stringify(milestonesB) &&
    Boolean(a.isDemo) === Boolean(b.isDemo)
  );
}

function areBudgetsEqual(a: CategoryBudget, b: CategoryBudget): boolean {
  return a.category === b.category && Math.round(a.limitAmount) === Math.round(b.limitAmount);
}

function areDebtsEqual(a: DebtRecord, b: DebtRecord): boolean {
  return (
    a.id === b.id &&
    a.kind === b.kind &&
    a.personName === b.personName &&
    Math.round(a.amount) === Math.round(b.amount) &&
    (a.note ?? '') === (b.note ?? '') &&
    (a.dueDate ?? '') === (b.dueDate ?? '') &&
    Boolean(a.settled) === Boolean(b.settled) &&
    (a.annualInterestRate ?? 0) === (b.annualInterestRate ?? 0) &&
    (a.minimumPayment ?? 0) === (b.minimumPayment ?? 0) &&
    (a.originalAmount ?? a.amount) === (b.originalAmount ?? b.amount) &&
    Boolean(a.isDemo) === Boolean(b.isDemo)
  );
}

function formatSummaryAmount(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

function classifyExistingPair(
  localTs: number,
  cloudTs: number,
  lastSyncMs: number,
  purpose: 'sync' | 'restore'
): 'local_newer' | 'cloud_newer' | 'conflict' {
  if (purpose === 'restore') {
    // During explicit Restore, if cloud is strictly newer, update; if local was edited more
    // recently or edited after lastSync, surface conflict instead of silently overwriting.
    if (lastSyncMs > 0 && localTs > lastSyncMs && cloudTs > lastSyncMs) {
      return 'conflict';
    }
    if (localTs > cloudTs) {
      return 'conflict';
    }
    if (cloudTs > localTs) {
      return 'cloud_newer';
    }
    return 'conflict';
  }

  // Two-way manual sync classification
  if (lastSyncMs > 0) {
    const localChangedSinceSync = localTs > lastSyncMs;
    const cloudChangedSinceSync = cloudTs > lastSyncMs;
    if (localChangedSinceSync && cloudChangedSinceSync) {
      return 'conflict';
    }
    if (localChangedSinceSync && !cloudChangedSinceSync) {
      return 'local_newer';
    }
    if (cloudChangedSinceSync && !localChangedSinceSync) {
      return 'cloud_newer';
    }
  }

  // No reliable lastSync baseline (or both timestamps missing/equal while payloads differ):
  // Never silently overwrite differing payloads!
  return 'conflict';
}

function buildTombstoneMap(
  tombstones: VaultTombstone[] | undefined
): Map<string, { tombstone: VaultTombstone; epochMs: number }> {
  const map = new Map<string, { tombstone: VaultTombstone; epochMs: number }>();
  for (const t of tombstones ?? []) {
    if (!t || !t.id || !t.deletedAtIso) continue;
    const ms = parseEpochMs(t.deletedAtIso);
    if (ms <= 0) continue;
    const key = `${t.kind}:${t.id}`;
    const existing = map.get(key);
    if (!existing || ms > existing.epochMs) {
      map.set(key, { tombstone: t, epochMs: ms });
    }
  }
  return map;
}

export function computeVaultDiffPlan(params: {
  localState: AppState;
  cloudState: AppState;
  cloudExportedAtIso?: string;
  lastSyncAtIso?: string;
  purpose: 'sync' | 'restore';
}): VaultDiffPlan {
  const { localState, cloudState, cloudExportedAtIso, lastSyncAtIso, purpose } = params;
  const lastSyncMs = parseEpochMs(lastSyncAtIso);
  const localTombs = buildTombstoneMap(localState.tombstones);
  const cloudTombs = buildTombstoneMap(cloudState.tombstones);

  const getTombstoneMs = (kind: ConflictEntityKind, id: string): {
    effectiveMs: number;
    localMs: number;
    cloudMs: number;
  } => {
    const key = `${kind}:${id}`;
    const localMs = localTombs.get(key)?.epochMs ?? 0;
    const cloudMs = cloudTombs.get(key)?.epochMs ?? 0;
    return {
      effectiveMs: Math.max(localMs, cloudMs),
      localMs,
      cloudMs,
    };
  };

  const plan: VaultDiffPlan = {
    toAddTransactions: [],
    toUpdateTransactions: [],
    toDeleteLocalTransactionIds: [],
    skippedTransactionIds: [],
    preservedLocalTransactionIds: [],
    toPushLocalTransactions: [],

    toAddGoals: [],
    toUpdateGoals: [],
    toDeleteLocalGoalIds: [],
    skippedGoalIds: [],
    preservedLocalGoalIds: [],
    toPushLocalGoals: [],

    toAddBudgets: [],
    toUpdateBudgets: [],
    toDeleteLocalBudgetCategories: [],
    skippedBudgetCategories: [],
    preservedLocalBudgetCategories: [],
    toPushLocalBudgets: [],

    toAddDebts: [],
    toUpdateDebts: [],
    toDeleteLocalDebtIds: [],
    skippedDebtIds: [],
    preservedLocalDebtIds: [],
    toPushLocalDebts: [],

    conflicts: [],
    needsCloudUpload: false,
    localChanged: false,
  };

  // Propagate any local tombstones missing/older in cloud
  for (const [key, localEntry] of localTombs) {
    const cloudEntry = cloudTombs.get(key);
    if (!cloudEntry || localEntry.epochMs > cloudEntry.epochMs) {
      plan.needsCloudUpload = true;
      break;
    }
  }

  // 1. Transactions
  const localTxMap = new Map(localState.transactions.map((t) => [t.id, t]));
  const cloudTxMap = new Map(cloudState.transactions.map((t) => [t.id, t]));

  for (const [id, cloudTx] of cloudTxMap) {
    const localTx = localTxMap.get(id);
    const cloudTs = getTransactionTimestampMs(cloudTx);
    const { effectiveMs, cloudMs } = getTombstoneMs('transaction', id);

    if (!localTx) {
      if (effectiveMs >= cloudTs && effectiveMs > 0) {
        plan.skippedTransactionIds.push(id);
        if (cloudMs < effectiveMs) {
          plan.needsCloudUpload = true;
        }
        continue;
      }
      plan.toAddTransactions.push(cloudTx);
      plan.localChanged = true;
      continue;
    }

    const localTs = getTransactionTimestampMs(localTx);
    if (effectiveMs >= Math.max(localTs, cloudTs) && effectiveMs > 0) {
      plan.toDeleteLocalTransactionIds.push(id);
      plan.localChanged = true;
      if (cloudMs < effectiveMs) {
        plan.needsCloudUpload = true;
      }
      continue;
    }

    if (areTransactionsEqual(localTx, cloudTx)) {
      plan.skippedTransactionIds.push(id);
      continue;
    }
    const verdict = classifyExistingPair(localTs, cloudTs, lastSyncMs, purpose);
    if (verdict === 'cloud_newer') {
      plan.toUpdateTransactions.push(cloudTx);
      plan.localChanged = true;
    } else if (verdict === 'local_newer') {
      plan.preservedLocalTransactionIds.push(id);
      plan.toPushLocalTransactions.push(localTx);
      plan.needsCloudUpload = true;
    } else {
      plan.conflicts.push({
        conflictKey: `transaction:${id}`,
        kind: 'transaction',
        recordId: id,
        label: `${localTx.category} (${localTx.date})`,
        localUpdatedAtIso: localTx.updatedAt || localTx.createdAt || localTx.date,
        cloudUpdatedAtIso: cloudTx.updatedAt || cloudTx.createdAt || cloudTx.date,
        localSummary: `${localTx.type.toUpperCase()} · ${formatSummaryAmount(localTx.amount)} · ${localTx.note || '-'}`,
        cloudSummary: `${cloudTx.type.toUpperCase()} · ${formatSummaryAmount(cloudTx.amount)} · ${cloudTx.note || '-'}`,
        localRecord: localTx,
        cloudRecord: cloudTx,
      });
    }
  }
  for (const [id, localTx] of localTxMap) {
    if (!cloudTxMap.has(id)) {
      const localTs = getTransactionTimestampMs(localTx);
      const { effectiveMs, cloudMs } = getTombstoneMs('transaction', id);
      if (effectiveMs > 0 && effectiveMs >= localTs && (purpose === 'sync' || cloudMs >= localTs)) {
        plan.toDeleteLocalTransactionIds.push(id);
        plan.localChanged = true;
        continue;
      }
      plan.preservedLocalTransactionIds.push(id);
      plan.toPushLocalTransactions.push(localTx);
      plan.needsCloudUpload = true;
    }
  }

  // 2. Savings Goals
  const localGoalMap = new Map(localState.goals.map((g) => [g.id, g]));
  const cloudGoalMap = new Map(cloudState.goals.map((g) => [g.id, g]));

  for (const [id, cloudGoal] of cloudGoalMap) {
    const localGoal = localGoalMap.get(id);
    const cloudTs = getGoalTimestampMs(cloudGoal);
    const { effectiveMs, cloudMs } = getTombstoneMs('goal', id);

    if (!localGoal) {
      if (effectiveMs >= cloudTs && effectiveMs > 0) {
        plan.skippedGoalIds.push(id);
        if (cloudMs < effectiveMs) {
          plan.needsCloudUpload = true;
        }
        continue;
      }
      plan.toAddGoals.push(cloudGoal);
      plan.localChanged = true;
      continue;
    }

    const localTs = getGoalTimestampMs(localGoal);
    if (effectiveMs >= Math.max(localTs, cloudTs) && effectiveMs > 0) {
      plan.toDeleteLocalGoalIds.push(id);
      plan.localChanged = true;
      if (cloudMs < effectiveMs) {
        plan.needsCloudUpload = true;
      }
      continue;
    }

    if (areGoalsEqual(localGoal, cloudGoal)) {
      plan.skippedGoalIds.push(id);
      continue;
    }
    const verdict = classifyExistingPair(localTs, cloudTs, lastSyncMs, purpose);
    if (verdict === 'cloud_newer') {
      plan.toUpdateGoals.push(cloudGoal);
      plan.localChanged = true;
    } else if (verdict === 'local_newer') {
      plan.preservedLocalGoalIds.push(id);
      plan.toPushLocalGoals.push(localGoal);
      plan.needsCloudUpload = true;
    } else {
      plan.conflicts.push({
        conflictKey: `goal:${id}`,
        kind: 'goal',
        recordId: id,
        label: localGoal.name,
        localUpdatedAtIso: localGoal.updatedAt || localGoal.createdAt,
        cloudUpdatedAtIso: cloudGoal.updatedAt || cloudGoal.createdAt,
        localSummary: `${formatSummaryAmount(localGoal.currentAmount)} / ${formatSummaryAmount(localGoal.targetAmount)}`,
        cloudSummary: `${formatSummaryAmount(cloudGoal.currentAmount)} / ${formatSummaryAmount(cloudGoal.targetAmount)}`,
        localRecord: localGoal,
        cloudRecord: cloudGoal,
      });
    }
  }
  for (const [id, localGoal] of localGoalMap) {
    if (!cloudGoalMap.has(id)) {
      const localTs = getGoalTimestampMs(localGoal);
      const { effectiveMs, cloudMs } = getTombstoneMs('goal', id);
      if (effectiveMs > 0 && effectiveMs >= localTs && (purpose === 'sync' || cloudMs >= localTs)) {
        plan.toDeleteLocalGoalIds.push(id);
        plan.localChanged = true;
        continue;
      }
      plan.preservedLocalGoalIds.push(id);
      plan.toPushLocalGoals.push(localGoal);
      plan.needsCloudUpload = true;
    }
  }

  // 3. Category Budgets (keyed by canonical category)
  const localBudgetMap = new Map(localState.budgets.map((b) => [b.category, b]));
  const cloudBudgetMap = new Map(cloudState.budgets.map((b) => [b.category, b]));

  for (const [category, cloudBudget] of cloudBudgetMap) {
    const localBudget = localBudgetMap.get(category);
    const cloudTs = getBudgetTimestampMs(cloudBudget, cloudExportedAtIso);
    const { effectiveMs, cloudMs } = getTombstoneMs('budget', category);

    if (!localBudget) {
      if (effectiveMs >= cloudTs && effectiveMs > 0) {
        plan.skippedBudgetCategories.push(category);
        if (cloudMs < effectiveMs) {
          plan.needsCloudUpload = true;
        }
        continue;
      }
      plan.toAddBudgets.push(cloudBudget);
      plan.localChanged = true;
      continue;
    }

    const localTs = getBudgetTimestampMs(localBudget);
    if (effectiveMs >= Math.max(localTs, cloudTs) && effectiveMs > 0) {
      plan.toDeleteLocalBudgetCategories.push(category);
      plan.localChanged = true;
      if (cloudMs < effectiveMs) {
        plan.needsCloudUpload = true;
      }
      continue;
    }

    if (areBudgetsEqual(localBudget, cloudBudget)) {
      plan.skippedBudgetCategories.push(category);
      continue;
    }
    const verdict = classifyExistingPair(localTs, cloudTs, lastSyncMs, purpose);
    if (verdict === 'cloud_newer') {
      plan.toUpdateBudgets.push(cloudBudget);
      plan.localChanged = true;
    } else if (verdict === 'local_newer') {
      plan.preservedLocalBudgetCategories.push(category);
      plan.toPushLocalBudgets.push(localBudget);
      plan.needsCloudUpload = true;
    } else {
      plan.conflicts.push({
        conflictKey: `budget:${category}`,
        kind: 'budget',
        recordId: category,
        label: category,
        localUpdatedAtIso: localBudget.updatedAt || '',
        cloudUpdatedAtIso: cloudBudget.updatedAt || cloudExportedAtIso || '',
        localSummary: formatSummaryAmount(localBudget.limitAmount),
        cloudSummary: formatSummaryAmount(cloudBudget.limitAmount),
        localRecord: localBudget,
        cloudRecord: cloudBudget,
      });
    }
  }
  for (const [category, localBudget] of localBudgetMap) {
    if (!cloudBudgetMap.has(category)) {
      const localTs = getBudgetTimestampMs(localBudget);
      const { effectiveMs, cloudMs } = getTombstoneMs('budget', category);
      if (effectiveMs > 0 && effectiveMs >= localTs && (purpose === 'sync' || cloudMs >= localTs)) {
        plan.toDeleteLocalBudgetCategories.push(category);
        plan.localChanged = true;
        continue;
      }
      plan.preservedLocalBudgetCategories.push(category);
      plan.toPushLocalBudgets.push(localBudget);
      plan.needsCloudUpload = true;
    }
  }

  // 4. Debts & Receivables
  const localDebtMap = new Map(localState.debts.map((d) => [d.id, d]));
  const cloudDebtMap = new Map(cloudState.debts.map((d) => [d.id, d]));

  for (const [id, cloudDebt] of cloudDebtMap) {
    const localDebt = localDebtMap.get(id);
    const cloudTs = getDebtTimestampMs(cloudDebt);
    const { effectiveMs, cloudMs } = getTombstoneMs('debt', id);

    if (!localDebt) {
      if (effectiveMs >= cloudTs && effectiveMs > 0) {
        plan.skippedDebtIds.push(id);
        if (cloudMs < effectiveMs) {
          plan.needsCloudUpload = true;
        }
        continue;
      }
      plan.toAddDebts.push(cloudDebt);
      plan.localChanged = true;
      continue;
    }

    const localTs = getDebtTimestampMs(localDebt);
    if (effectiveMs >= Math.max(localTs, cloudTs) && effectiveMs > 0) {
      plan.toDeleteLocalDebtIds.push(id);
      plan.localChanged = true;
      if (cloudMs < effectiveMs) {
        plan.needsCloudUpload = true;
      }
      continue;
    }

    if (areDebtsEqual(localDebt, cloudDebt)) {
      plan.skippedDebtIds.push(id);
      continue;
    }
    const verdict = classifyExistingPair(localTs, cloudTs, lastSyncMs, purpose);
    if (verdict === 'cloud_newer') {
      plan.toUpdateDebts.push(cloudDebt);
      plan.localChanged = true;
    } else if (verdict === 'local_newer') {
      plan.preservedLocalDebtIds.push(id);
      plan.toPushLocalDebts.push(localDebt);
      plan.needsCloudUpload = true;
    } else {
      plan.conflicts.push({
        conflictKey: `debt:${id}`,
        kind: 'debt',
        recordId: id,
        label: `${localDebt.personName} (${localDebt.kind})`,
        localUpdatedAtIso: localDebt.updatedAt || localDebt.createdAt,
        cloudUpdatedAtIso: cloudDebt.updatedAt || cloudDebt.createdAt,
        localSummary: `${formatSummaryAmount(localDebt.amount)} · ${localDebt.settled ? 'Settled' : 'Open'}`,
        cloudSummary: `${formatSummaryAmount(cloudDebt.amount)} · ${cloudDebt.settled ? 'Settled' : 'Open'}`,
        localRecord: localDebt,
        cloudRecord: cloudDebt,
      });
    }
  }
  for (const [id, localDebt] of localDebtMap) {
    if (!cloudDebtMap.has(id)) {
      const localTs = getDebtTimestampMs(localDebt);
      const { effectiveMs, cloudMs } = getTombstoneMs('debt', id);
      if (effectiveMs > 0 && effectiveMs >= localTs && (purpose === 'sync' || cloudMs >= localTs)) {
        plan.toDeleteLocalDebtIds.push(id);
        plan.localChanged = true;
        continue;
      }
      plan.preservedLocalDebtIds.push(id);
      plan.toPushLocalDebts.push(localDebt);
      plan.needsCloudUpload = true;
    }
  }

  return plan;
}

export function previewRestoreFromBackup(params: {
  localState: AppState;
  cloudState: AppState;
  cloudExportedAtIso?: string;
  mode?: RestoreMode;
}): RestorePreviewSummary {
  const mode = params.mode ?? 'merge';
  const plan = computeVaultDiffPlan({
    localState: params.localState,
    cloudState: params.cloudState,
    cloudExportedAtIso: params.cloudExportedAtIso,
    lastSyncAtIso: params.localState.driveSync?.lastSyncAtIso,
    purpose: 'restore',
  });

  const cloudTotalCount =
    params.cloudState.transactions.length +
    params.cloudState.goals.length +
    params.cloudState.budgets.length +
    params.cloudState.debts.length;

  if (mode === 'replace') {
    const localTotalCount =
      params.localState.transactions.length +
      params.localState.goals.length +
      params.localState.budgets.length +
      params.localState.debts.length;
    return {
      mode,
      toAddCount: cloudTotalCount,
      toUpdateCount: 0,
      skippedDuplicateCount: 0,
      preservedLocalCount: 0,
      conflictCount: 0,
      cloudTotalCount: Math.max(cloudTotalCount, localTotalCount === 0 ? 0 : cloudTotalCount),
      plan,
    };
  }

  return {
    mode,
    toAddCount:
      plan.toAddTransactions.length +
      plan.toAddGoals.length +
      plan.toAddBudgets.length +
      plan.toAddDebts.length,
    toUpdateCount:
      plan.toUpdateTransactions.length +
      plan.toUpdateGoals.length +
      plan.toUpdateBudgets.length +
      plan.toUpdateDebts.length,
    skippedDuplicateCount:
      plan.skippedTransactionIds.length +
      plan.skippedGoalIds.length +
      plan.skippedBudgetCategories.length +
      plan.skippedDebtIds.length,
    preservedLocalCount:
      plan.preservedLocalTransactionIds.length +
      plan.preservedLocalGoalIds.length +
      plan.preservedLocalBudgetCategories.length +
      plan.preservedLocalDebtIds.length,
    conflictCount: plan.conflicts.length,
    cloudTotalCount,
    plan,
  };
}

function mergeMissions(localMissions: MissionItem[], cloudMissions: MissionItem[]): MissionItem[] {
  const cloudMap = new Map(cloudMissions.map((m) => [m.id, m]));
  const seen = new Set<string>();
  const merged = localMissions.map((lm) => {
    seen.add(lm.id);
    const cm = cloudMap.get(lm.id);
    if (!cm) return lm;
    return {
      ...lm,
      progressCount: Math.max(lm.progressCount, cm.progressCount),
      completed: lm.completed || cm.completed,
      claimed: lm.claimed || cm.claimed,
    };
  });
  for (const cm of cloudMissions) {
    if (!seen.has(cm.id)) {
      merged.push(cm);
    }
  }
  return merged;
}

function mergeBadges(localBadges: BadgeItem[], cloudBadges: BadgeItem[]): BadgeItem[] {
  const cloudMap = new Map(cloudBadges.map((b) => [b.id, b]));
  const seen = new Set<string>();
  const merged = localBadges.map((lb) => {
    seen.add(lb.id);
    const cb = cloudMap.get(lb.id);
    if (!cb) return lb;
    return {
      ...lb,
      unlocked: lb.unlocked || cb.unlocked,
      unlockedAt: lb.unlockedAt || cb.unlockedAt,
    };
  });
  for (const cb of cloudBadges) {
    if (!seen.has(cb.id)) {
      merged.push(cb);
    }
  }
  return merged;
}

function unionStringList(a?: string[], b?: string[]): string[] {
  return Array.from(new Set([...(a ?? []), ...(b ?? [])]));
}

export function applyVaultMerge(params: {
  localState: AppState;
  cloudState: AppState;
  plan: VaultDiffPlan;
  resolutions?: Record<string, ConflictResolutionChoice>;
  mode?: RestoreMode;
}): MergeApplyResult {
  const { localState, cloudState, plan, resolutions = {}, mode = 'merge' } = params;

  if (mode === 'replace') {
    const nextState: AppState = {
      ...cloudState,
      profile: {
        ...cloudState.profile,
        theme: localState.profile.theme,
        languagePreference: localState.profile.languagePreference ?? cloudState.profile.languagePreference,
      },
      supportPreferences: localState.supportPreferences ?? cloudState.supportPreferences,
      driveSync: localState.driveSync ?? { history: [] },
    };
    const count =
      cloudState.transactions.length +
      cloudState.goals.length +
      cloudState.budgets.length +
      cloudState.debts.length;
    return {
      nextState,
      addedCount: count,
      updatedCount: 0,
      skippedCount: 0,
      preservedCount: 0,
      conflictResolvedCount: 0,
      needsCloudUpload: false,
    };
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let preservedCount = 0;
  let conflictResolvedCount = 0;
  let needsCloudUpload = plan.needsCloudUpload;

  // Build maps for merged records
  const txMap = new Map<string, Transaction>();
  for (const t of localState.transactions) {
    txMap.set(t.id, t);
  }
  for (const id of plan.toDeleteLocalTransactionIds) {
    if (txMap.delete(id)) {
      updatedCount += 1;
    }
  }
  for (const t of plan.toAddTransactions) {
    txMap.set(t.id, t);
    addedCount += 1;
  }
  for (const t of plan.toUpdateTransactions) {
    txMap.set(t.id, t);
    updatedCount += 1;
  }
  skippedCount += plan.skippedTransactionIds.length;
  preservedCount += plan.preservedLocalTransactionIds.length;

  const goalMap = new Map<string, SavingsGoal>();
  for (const g of localState.goals) {
    goalMap.set(g.id, g);
  }
  for (const id of plan.toDeleteLocalGoalIds) {
    if (goalMap.delete(id)) {
      updatedCount += 1;
    }
  }
  for (const g of plan.toAddGoals) {
    goalMap.set(g.id, g);
    addedCount += 1;
  }
  for (const g of plan.toUpdateGoals) {
    goalMap.set(g.id, g);
    updatedCount += 1;
  }
  skippedCount += plan.skippedGoalIds.length;
  preservedCount += plan.preservedLocalGoalIds.length;

  const budgetMap = new Map<ExpenseCategory, CategoryBudget>();
  for (const b of localState.budgets) {
    budgetMap.set(b.category, b);
  }
  for (const category of plan.toDeleteLocalBudgetCategories) {
    if (budgetMap.delete(category)) {
      updatedCount += 1;
    }
  }
  for (const b of plan.toAddBudgets) {
    budgetMap.set(b.category, b);
    addedCount += 1;
  }
  for (const b of plan.toUpdateBudgets) {
    budgetMap.set(b.category, b);
    updatedCount += 1;
  }
  skippedCount += plan.skippedBudgetCategories.length;
  preservedCount += plan.preservedLocalBudgetCategories.length;

  const debtMap = new Map<string, DebtRecord>();
  for (const d of localState.debts) {
    debtMap.set(d.id, d);
  }
  for (const id of plan.toDeleteLocalDebtIds) {
    if (debtMap.delete(id)) {
      updatedCount += 1;
    }
  }
  for (const d of plan.toAddDebts) {
    debtMap.set(d.id, d);
    addedCount += 1;
  }
  for (const d of plan.toUpdateDebts) {
    debtMap.set(d.id, d);
    updatedCount += 1;
  }
  skippedCount += plan.skippedDebtIds.length;
  preservedCount += plan.preservedLocalDebtIds.length;

  // Apply explicit conflict resolutions (defaults safely to 'local' if omitted, never silent overwrite)
  for (const conflict of plan.conflicts) {
    const choice: ConflictResolutionChoice = resolutions[conflict.conflictKey] ?? 'local';
    conflictResolvedCount += 1;
    if (choice === 'cloud') {
      updatedCount += 1;
      if (conflict.kind === 'transaction') {
        txMap.set(conflict.recordId, conflict.cloudRecord as Transaction);
      } else if (conflict.kind === 'goal') {
        goalMap.set(conflict.recordId, conflict.cloudRecord as SavingsGoal);
      } else if (conflict.kind === 'budget') {
        budgetMap.set(conflict.recordId as ExpenseCategory, conflict.cloudRecord as CategoryBudget);
      } else if (conflict.kind === 'debt') {
        debtMap.set(conflict.recordId, conflict.cloudRecord as DebtRecord);
      }
    } else {
      preservedCount += 1;
      needsCloudUpload = true;
      if (conflict.kind === 'transaction') {
        txMap.set(conflict.recordId, conflict.localRecord as Transaction);
      } else if (conflict.kind === 'goal') {
        goalMap.set(conflict.recordId, conflict.localRecord as SavingsGoal);
      } else if (conflict.kind === 'budget') {
        budgetMap.set(conflict.recordId as ExpenseCategory, conflict.localRecord as CategoryBudget);
      } else if (conflict.kind === 'debt') {
        debtMap.set(conflict.recordId, conflict.localRecord as DebtRecord);
      }
    }
  }

  // Merge tombstones and prune obsolete tombstones superseded by newer existing records
  const mergedTombMap = new Map<string, VaultTombstone>();
  for (const entry of [...(localState.tombstones ?? []), ...(cloudState.tombstones ?? [])]) {
    if (!entry || !entry.id || !entry.deletedAtIso) continue;
    const key = `${entry.kind}:${entry.id}`;
    const existing = mergedTombMap.get(key);
    if (!existing || parseEpochMs(entry.deletedAtIso) > parseEpochMs(existing.deletedAtIso)) {
      mergedTombMap.set(key, entry);
    }
  }
  const mergedTombstones = Array.from(mergedTombMap.values())
    .filter((entry) => {
      const tombMs = parseEpochMs(entry.deletedAtIso);
      if (entry.kind === 'transaction') {
        const tx = txMap.get(entry.id);
        return !tx || tombMs >= getTransactionTimestampMs(tx);
      }
      if (entry.kind === 'goal') {
        const goal = goalMap.get(entry.id);
        return !goal || tombMs >= getGoalTimestampMs(goal);
      }
      if (entry.kind === 'budget') {
        const budget = budgetMap.get(entry.id as ExpenseCategory);
        return !budget || tombMs >= getBudgetTimestampMs(budget);
      }
      if (entry.kind === 'debt') {
        const debt = debtMap.get(entry.id);
        return !debt || tombMs >= getDebtTimestampMs(debt);
      }
      return true;
    })
    .sort((a, b) => parseEpochMs(b.deletedAtIso) - parseEpochMs(a.deletedAtIso))
    .slice(0, 500);

  // Sort transactions newest date first for clean UX
  const mergedTransactions = Array.from(txMap.values()).sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return getTransactionTimestampMs(b) - getTransactionTimestampMs(a);
  });

  const mergedGamification: AppState['gamification'] = {
    xp: Math.max(localState.gamification.xp, cloudState.gamification.xp),
    streakDays: Math.max(localState.gamification.streakDays, cloudState.gamification.streakDays),
    lastActiveDate:
      localState.gamification.lastActiveDate >= cloudState.gamification.lastActiveDate
        ? localState.gamification.lastActiveDate
        : cloudState.gamification.lastActiveDate,
    solvedCaseIds: unionStringList(
      localState.gamification.solvedCaseIds,
      cloudState.gamification.solvedCaseIds
    ),
    completedQuizIds: unionStringList(
      localState.gamification.completedQuizIds,
      cloudState.gamification.completedQuizIds
    ),
    escapeRoomSolved:
      localState.gamification.escapeRoomSolved || cloudState.gamification.escapeRoomSolved,
    miniBusinessBestProfit: Math.max(
      localState.gamification.miniBusinessBestProfit,
      cloudState.gamification.miniBusinessBestProfit
    ),
    missions: mergeMissions(localState.gamification.missions, cloudState.gamification.missions),
    badges: mergeBadges(localState.gamification.badges, cloudState.gamification.badges),
    rewardedDebtIds: unionStringList(
      localState.gamification.rewardedDebtIds,
      cloudState.gamification.rewardedDebtIds
    ),
    debtStrategyBonusClaimed:
      Boolean(localState.gamification.debtStrategyBonusClaimed) ||
      Boolean(cloudState.gamification.debtStrategyBonusClaimed),
    debtPaymentsCount: Math.max(
      localState.gamification.debtPaymentsCount ?? 0,
      cloudState.gamification.debtPaymentsCount ?? 0
    ),
    streakFreezeCount: Math.max(
      localState.gamification.streakFreezeCount ?? 1,
      cloudState.gamification.streakFreezeCount ?? 1
    ),
    lastFreezeUsedDate:
      (localState.gamification.lastFreezeUsedDate ?? '') >=
      (cloudState.gamification.lastFreezeUsedDate ?? '')
        ? localState.gamification.lastFreezeUsedDate
        : cloudState.gamification.lastFreezeUsedDate,
    impulseResistedCount: Math.max(
      localState.gamification.impulseResistedCount ?? 0,
      cloudState.gamification.impulseResistedCount ?? 0
    ),
  };

  if (
    mergedGamification.xp > cloudState.gamification.xp ||
    mergedGamification.solvedCaseIds.length > cloudState.gamification.solvedCaseIds.length ||
    mergedGamification.completedQuizIds.length > cloudState.gamification.completedQuizIds.length
  ) {
    needsCloudUpload = true;
  }

  const mergeByUpdatedTimestamp = <T extends { id: string; createdAt: string; updatedAt?: string }>(
    kind: VaultTombstone['kind'],
    localItems: T[] | undefined,
    cloudItems: T[] | undefined
  ): T[] | undefined => {
    if (!localItems && !cloudItems) return undefined;
    const map = new Map<string, T>();
    for (const item of localItems ?? []) map.set(item.id, item);
    for (const item of cloudItems ?? []) {
      const existing = map.get(item.id);
      if (!existing) {
        const tombMs = parseEpochMs(mergedTombMap.get(`${kind}:${item.id}`)?.deletedAtIso);
        const itemMs = Math.max(parseEpochMs(item.updatedAt), parseEpochMs(item.createdAt));
        if (!(tombMs > 0 && tombMs >= itemMs)) {
          map.set(item.id, item);
        }
      } else {
        const existingMs = Math.max(parseEpochMs(existing.updatedAt), parseEpochMs(existing.createdAt));
        const cloudMs = Math.max(parseEpochMs(item.updatedAt), parseEpochMs(item.createdAt));
        if (cloudMs > existingMs) {
          map.set(item.id, item);
        }
      }
    }
    return Array.from(map.values()).filter((item) => {
      const tombMs = parseEpochMs(mergedTombMap.get(`${kind}:${item.id}`)?.deletedAtIso);
      const itemMs = Math.max(parseEpochMs(item.updatedAt), parseEpochMs(item.createdAt));
      return !(tombMs > 0 && tombMs >= itemMs);
    });
  };

  const mergedWallets = mergeByUpdatedTimestamp<WalletAccount>(
    'wallet',
    localState.wallets,
    cloudState.wallets
  );
  const mergedTransfers = mergeByUpdatedTimestamp<WalletTransfer>(
    'transfer',
    localState.transfers,
    cloudState.transfers
  );
  const mergedRecurring = mergeByUpdatedTimestamp<RecurringRule>(
    'recurring',
    localState.recurringRules,
    cloudState.recurringRules
  );
  const mergedImpulse = mergeByUpdatedTimestamp<ImpulseVaultItem>(
    'impulse',
    localState.impulseVault,
    cloudState.impulseVault
  );

  const alertMap = new Map<string, AlertDismissal>();
  for (const d of [...(localState.dismissedAlerts ?? []), ...(cloudState.dismissedAlerts ?? [])]) {
    if (d.fingerprint && !alertMap.has(d.fingerprint)) {
      alertMap.set(d.fingerprint, d);
    }
  }

  const nextState: AppState = {
    ...localState,
    transactions: mergedTransactions,
    goals: Array.from(goalMap.values()),
    budgets: Array.from(budgetMap.values()),
    debts: Array.from(debtMap.values()),
    wallets: mergedWallets,
    transfers: mergedTransfers,
    recurringRules: mergedRecurring,
    impulseVault: mergedImpulse,
    dismissedAlerts: Array.from(alertMap.values()),
    survivalMode: localState.survivalMode ?? cloudState.survivalMode,
    tombstones: mergedTombstones,
    gamification: mergedGamification,
    driveSync: localState.driveSync ?? { history: [] },
  };

  return {
    nextState,
    addedCount,
    updatedCount,
    skippedCount,
    preservedCount,
    conflictResolvedCount,
    needsCloudUpload,
  };
}

export function appendSyncHistory(
  current: DriveSyncState | undefined,
  params: {
    action: SyncHistoryAction;
    status: SyncHistoryStatus;
    fileId?: string;
    fileName?: string;
    addedCount?: number;
    updatedCount?: number;
    skippedCount?: number;
    conflictCount?: number;
    preservedCount?: number;
    uploadedAfterSync?: boolean;
    message: string;
    nowIso?: string;
    updateLastSync?: boolean;
    updateLastBackup?: boolean;
    cloudExportedAtIso?: string;
  }
): DriveSyncState {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const base: DriveSyncState = current ?? { history: [] };
  const entry: SyncHistoryEntry = {
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: nowIso,
    action: params.action,
    status: params.status,
    fileId: params.fileId ?? base.activeFileId,
    fileName: params.fileName ?? base.activeFileName,
    addedCount: params.addedCount ?? 0,
    updatedCount: params.updatedCount ?? 0,
    skippedCount: params.skippedCount ?? 0,
    conflictCount: params.conflictCount ?? 0,
    preservedCount: params.preservedCount,
    uploadedAfterSync: Boolean(params.uploadedAfterSync),
    message: params.message.slice(0, 240),
  };

  return {
    lastSyncAtIso: params.updateLastSync ? nowIso : base.lastSyncAtIso,
    lastBackupAtIso: params.updateLastBackup ? nowIso : base.lastBackupAtIso,
    activeFileId: params.fileId ?? base.activeFileId,
    activeFileName: params.fileName ?? base.activeFileName,
    lastSyncedCloudExportedAtIso:
      params.cloudExportedAtIso ?? base.lastSyncedCloudExportedAtIso,
    history: [entry, ...(base.history ?? [])].slice(0, MAX_SYNC_HISTORY_ITEMS),
  };
}
