import {
  AppState,
  GamificationState,
  SplitTransactionItem,
  Transaction,
  TransactionCategory,
  TransactionType,
  VaultTombstone,
} from '../types/dompet';

const MAX_TOMBSTONES = 500;

export function upsertTombstone(
  tombstones: VaultTombstone[] | undefined,
  kind: VaultTombstone['kind'],
  id: string,
  deletedAtIso: string
): VaultTombstone[] {
  const cleanId = id.trim();
  if (!cleanId) return tombstones ?? [];
  const filtered = (tombstones ?? []).filter(
    (entry) => !(entry.kind === kind && entry.id === cleanId)
  );
  const next: VaultTombstone[] = [
    { kind, id: cleanId, deletedAtIso },
    ...filtered,
  ];
  next.sort((a, b) => Date.parse(b.deletedAtIso) - Date.parse(a.deletedAtIso));
  return next.slice(0, MAX_TOMBSTONES);
}

export function clearTombstone(
  tombstones: VaultTombstone[] | undefined,
  kind: VaultTombstone['kind'],
  id: string
): VaultTombstone[] | undefined {
  if (!tombstones || tombstones.length === 0) return tombstones;
  const cleanId = id.trim();
  const next = tombstones.filter((entry) => !(entry.kind === kind && entry.id === cleanId));
  return next.length === tombstones.length ? tombstones : next;
}

const MS_PER_DAY = 86_400_000;
const CALENDAR_ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export type StreakUpdateReason =
  | 'initialized'
  | 'same_day_noop'
  | 'incremented'
  | 'preserved_with_freeze'
  | 'reset_after_gap'
  | 'past_date_ignored'
  | 'invalid_date';

export interface StreakUpdateResult {
  nextGamification: GamificationState;
  updated: boolean;
  streakDays: number;
  lastActiveDate: string;
  reason: StreakUpdateReason;
}

export interface SaveTransactionInput {
  id?: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  date: string;
  isNeed?: boolean;
  walletId?: string;
  splitItems?: SplitTransactionItem[];
  linkedExpenseId?: string;
}

function parseCalendarDateParts(
  value: unknown
): { year: number; month: number; day: number } | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = CALENDAR_ISO_PATTERN.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidCalendarDateISO(value: unknown): value is string {
  return parseCalendarDateParts(value) !== null;
}

/**
 * Returns the user's local calendar date (YYYY-MM-DD) for the given instant.
 * Never relies on UTC string slicing (`toISOString().slice(0, 10)`), avoiding
 * midnight boundary bugs in non-UTC timezones.
 * When `timeZone` is provided, formats in that IANA timezone using Intl parts.
 */
export function getLocalCalendarDateISO(
  referenceDate: Date = new Date(),
  timeZone?: string
): string {
  const safeDate =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate
      : new Date();

  if (timeZone && timeZone.trim().length > 0) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(safeDate);
    const year = parts.find((p) => p.type === 'year')?.value ?? '';
    const month = parts.find((p) => p.type === 'month')?.value ?? '';
    const day = parts.find((p) => p.type === 'day')?.value ?? '';
    const formatted = `${year}-${month}-${day}`;
    if (isValidCalendarDateISO(formatted)) {
      return formatted;
    }
  }

  const y = safeDate.getFullYear();
  const m = String(safeDate.getMonth() + 1).padStart(2, '0');
  const d = String(safeDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes exact whole-day calendar difference (`toDateISO - fromDateISO`) using
 * UTC midnight calendar coordinates so DST transitions (23h/25h days) cannot skew counts.
 */
export function diffCalendarDaysISO(fromDateISO: string, toDateISO: string): number | null {
  const from = parseCalendarDateParts(fromDateISO);
  const to = parseCalendarDateParts(toDateISO);
  if (!from || !to) return null;

  const fromUtcMs = Date.UTC(from.year, from.month - 1, from.day);
  const toUtcMs = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtcMs - fromUtcMs) / MS_PER_DAY);
}

/**
 * Pure, idempotent daily streak transition function.
 * - First valid activity starts streak at 1.
 * - Repeated activities on the same local calendar day do not increase streak.
 * - Activity on the exact next local calendar day increments streak by 1.
 * - Skipping 1+ local calendar days resets streak to 1 on the next valid activity.
 * - Past dates earlier than `lastActiveDate` are ignored cleanly (anti-exploit & timezone-west safe).
 * - Legacy/incomplete streak metadata is normalized safely without throwing.
 */
export function updateStreakOnActivity(
  gamification: GamificationState,
  activityDateISO: string,
  options?: { allowFreeze?: boolean }
): StreakUpdateResult {
  const rawLastDate =
    typeof gamification?.lastActiveDate === 'string' ? gamification.lastActiveDate.trim() : '';
  const hasValidLastDate = isValidCalendarDateISO(rawLastDate);
  const prevStreak =
    typeof gamification?.streakDays === 'number' &&
    Number.isFinite(gamification.streakDays) &&
    gamification.streakDays > 0
      ? Math.floor(gamification.streakDays)
      : 0;

  if (!gamification || typeof gamification !== 'object' || !isValidCalendarDateISO(activityDateISO)) {
    return {
      nextGamification: gamification,
      updated: false,
      streakDays: prevStreak,
      lastActiveDate: hasValidLastDate ? rawLastDate : '',
      reason: 'invalid_date',
    };
  }

  const normalizedActivityDate = activityDateISO.trim();

  if (prevStreak === 0 || !hasValidLastDate) {
    return {
      nextGamification: {
        ...gamification,
        streakDays: 1,
        lastActiveDate: normalizedActivityDate,
      },
      updated: true,
      streakDays: 1,
      lastActiveDate: normalizedActivityDate,
      reason: 'initialized',
    };
  }

  const deltaDays = diffCalendarDaysISO(rawLastDate, normalizedActivityDate);
  if (deltaDays === null) {
    return {
      nextGamification: gamification,
      updated: false,
      streakDays: prevStreak,
      lastActiveDate: rawLastDate,
      reason: 'invalid_date',
    };
  }

  if (deltaDays < 0) {
    return {
      nextGamification: gamification,
      updated: false,
      streakDays: prevStreak,
      lastActiveDate: rawLastDate,
      reason: 'past_date_ignored',
    };
  }

  if (deltaDays === 0) {
    if (gamification.streakDays === prevStreak && gamification.lastActiveDate === rawLastDate) {
      return {
        nextGamification: gamification,
        updated: false,
        streakDays: prevStreak,
        lastActiveDate: rawLastDate,
        reason: 'same_day_noop',
      };
    }
    return {
      nextGamification: {
        ...gamification,
        streakDays: prevStreak,
        lastActiveDate: rawLastDate,
      },
      updated: false,
      streakDays: prevStreak,
      lastActiveDate: rawLastDate,
      reason: 'same_day_noop',
    };
  }

  if (deltaDays === 1) {
    const nextStreak = prevStreak + 1;
    const currentFreezes = Math.max(0, Math.min(2, gamification.streakFreezeCount ?? 0));
    const earnedMilestoneFreeze = nextStreak % 7 === 0 && currentFreezes < 2 ? 1 : 0;
    return {
      nextGamification: {
        ...gamification,
        streakDays: nextStreak,
        lastActiveDate: normalizedActivityDate,
        streakFreezeCount: Math.min(2, currentFreezes + earnedMilestoneFreeze),
      },
      updated: true,
      streakDays: nextStreak,
      lastActiveDate: normalizedActivityDate,
      reason: 'incremented',
    };
  }

  // Missing exactly 1 calendar day (deltaDays === 2) can consume 1 Streak Freeze token if enabled
  const availableFreezes = Math.max(0, Math.floor(gamification.streakFreezeCount ?? 0));
  if (options?.allowFreeze && deltaDays === 2 && availableFreezes > 0) {
    const nextStreak = prevStreak + 1;
    return {
      nextGamification: {
        ...gamification,
        streakDays: nextStreak,
        lastActiveDate: normalizedActivityDate,
        streakFreezeCount: availableFreezes - 1,
        lastFreezeUsedDate: normalizedActivityDate,
      },
      updated: true,
      streakDays: nextStreak,
      lastActiveDate: normalizedActivityDate,
      reason: 'preserved_with_freeze',
    };
  }

  return {
    nextGamification: {
      ...gamification,
      streakDays: 1,
      lastActiveDate: normalizedActivityDate,
    },
    updated: true,
    streakDays: 1,
    lastActiveDate: normalizedActivityDate,
    reason: 'reset_after_gap',
  };
}

function isValidTransactionInput(data: SaveTransactionInput): boolean {
  if (!data || typeof data !== 'object') return false;
  if (data.type !== 'income' && data.type !== 'expense') return false;
  if (typeof data.amount !== 'number' || !Number.isFinite(data.amount) || data.amount <= 0) {
    return false;
  }
  if (typeof data.category !== 'string' || data.category.trim().length === 0) {
    return false;
  }
  if (!isValidCalendarDateISO(data.date)) {
    return false;
  }
  return true;
}

/**
 * Pure state transition for saving (creating or editing) a transaction.
 * - Rejects invalid inputs without touching transactions, XP, or streak.
 * - Editing an existing transaction (`data.id`) preserves `createdAt` and NEVER modifies XP or streak.
 * - Creating a valid new transaction grants +15 XP, updates missions/badges, and updates daily streak once per local date.
 */
export function applyTransactionSaveToState(
  state: AppState,
  data: SaveTransactionInput,
  now: Date = new Date(),
  timeZone?: string
): AppState {
  if (!state || !isValidTransactionInput(data)) {
    return state;
  }

  const nowIso = now.toISOString();
  const cleanAmount = Math.round(data.amount);
  const cleanNote = typeof data.note === 'string' ? data.note : '';

  const cleanSplits =
    data.type === 'expense' && Array.isArray(data.splitItems) && data.splitItems.length > 0
      ? data.splitItems
          .filter((s) => s.amount > 0)
          .map((s) => ({ ...s, amount: Math.round(s.amount) }))
      : undefined;

  if (data.id) {
    const targetExists = state.transactions.some((t) => t.id === data.id);
    if (!targetExists) {
      return state;
    }

    const nextTransactions = state.transactions.map((t) =>
      t.id === data.id
        ? {
            ...t,
            type: data.type,
            amount: cleanAmount,
            category: data.category,
            note: cleanNote,
            date: data.date,
            isNeed: data.isNeed,
            walletId: data.walletId ?? t.walletId,
            splitItems: cleanSplits,
            linkedExpenseId: data.linkedExpenseId,
            isDemo: false,
            updatedAt: nowIso,
          }
        : t
    );

    return {
      ...state,
      transactions: nextTransactions,
      tombstones: clearTombstone(state.tombstones, 'transaction', data.id),
    };
  }

  const defaultWalletId =
    data.walletId ??
    state.wallets?.find((w) => w.isDefault)?.id ??
    state.wallets?.[0]?.id ??
    'wallet-main';

  const newTx: Transaction = {
    id: `tx-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    type: data.type,
    amount: cleanAmount,
    category: data.category,
    note: cleanNote,
    date: data.date,
    createdAt: nowIso,
    updatedAt: nowIso,
    isNeed: data.isNeed,
    walletId: defaultWalletId,
    splitItems: cleanSplits,
    linkedExpenseId: data.linkedExpenseId,
    isDemo: false,
  };
  const nextTransactions = [newTx, ...state.transactions];

  const nextMissions = state.gamification.missions.map((m) => {
    if (m.id === 'mission-log-today' && !m.completed) {
      return { ...m, progressCount: m.targetCount, completed: true };
    }
    if (m.id === 'challenge-30d-budget') {
      const nextCount = Math.min(m.targetCount, nextTransactions.length);
      const needs = nextTransactions
        .filter((tx) => tx.type === 'expense' && tx.isNeed === true)
        .reduce((sum, tx) => sum + tx.amount, 0);
      const wants = nextTransactions
        .filter((tx) => tx.type === 'expense' && tx.isNeed === false)
        .reduce((sum, tx) => sum + tx.amount, 0);
      return {
        ...m,
        progressCount: nextCount,
        completed: m.completed || (nextCount >= m.targetCount && needs >= wants),
      };
    }
    return m;
  });

  const nextBadges = state.gamification.badges.map((b) =>
    b.id === 'badge-first-clue' && !b.unlocked
      ? { ...b, unlocked: true, unlockedAt: data.date }
      : b
  );

  const activityDate = getLocalCalendarDateISO(now, timeZone);
  const streakResult = updateStreakOnActivity(
    {
      ...state.gamification,
      xp: state.gamification.xp + 15,
      missions: nextMissions,
      badges: nextBadges,
    },
    activityDate,
    { allowFreeze: true }
  );

  return {
    ...state,
    transactions: nextTransactions,
    tombstones: clearTombstone(state.tombstones, 'transaction', newTx.id),
    gamification: streakResult.nextGamification,
  };
}

/**
 * Pure state transition for deleting a transaction.
 * Records a deletion tombstone so 2-way sync never resurrects deleted items.
 * Deleting transactions never modifies XP or streak.
 */
export function applyTransactionDeleteToState(
  state: AppState,
  txId: string,
  now: Date = new Date()
): AppState {
  if (!state || typeof txId !== 'string' || txId.trim().length === 0) {
    return state;
  }
  const cleanId = txId.trim();
  const exists = state.transactions.some((t) => t.id === cleanId);
  if (!exists) {
    return state;
  }
  return {
    ...state,
    transactions: state.transactions.filter((t) => t.id !== cleanId),
    tombstones: upsertTombstone(state.tombstones, 'transaction', cleanId, now.toISOString()),
  };
}
