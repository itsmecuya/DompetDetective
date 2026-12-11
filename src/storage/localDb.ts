import { AppState } from '../types/dompet';
import { createDefaultWallets, createDemoSeedState } from '../data/seedData';

const LEGACY_STORAGE_KEY = 'dompet_detective_state_v1';
const LEGACY_SNAPSHOT_STORAGE_KEY = 'dompet_detective_pre_restore_snapshot_v1';
const DB_NAME = 'dompet_detective_idb';
const STORE_NAME = 'app_state';
const STATE_RECORD_KEY = 'primary_state';
const SNAPSHOT_RECORD_KEY = 'pre_restore_snapshot';

export interface PreRestoreSnapshot {
  createdAtIso: string;
  reason: 'restore' | 'sync';
  sourceFileName: string;
  appState: AppState;
}

function openIndexedDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdbRecord<T>(key: string): Promise<{ available: boolean; value: T | null }> {
  try {
    const db = await openIndexedDb();
    if (!db) return { available: false, value: null };
    const value = await new Promise<T | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return { available: true, value };
  } catch {
    return { available: false, value: null };
  }
}

async function writeIdbRecord<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await openIndexedDb();
    if (!db) return false;
    const written = await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
    db.close();
    return written;
  } catch {
    return false;
  }
}

async function deleteIdbRecord(key: string): Promise<boolean> {
  try {
    const db = await openIndexedDb();
    if (!db) return false;
    const deleted = await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
    db.close();
    return deleted;
  } catch {
    return false;
  }
}

export function normalizeLoadedState(raw: AppState): AppState {
  const defaultWallets = createDefaultWallets();
  const hasWallets = Array.isArray(raw.wallets) && raw.wallets.length > 0;
  const wallets = hasWallets ? raw.wallets! : [defaultWallets[0]];
  const paydayStart =
    typeof raw.profile?.paydayStartDay === 'number' && Number.isFinite(raw.profile.paydayStartDay)
      ? Math.max(1, Math.min(28, Math.round(raw.profile.paydayStartDay)))
      : 1;

  return {
    ...raw,
    profile: {
      ...raw.profile,
      languagePreference: raw.profile.languagePreference ?? 'auto',
      paydayStartDay: paydayStart,
    },
    wallets,
    transfers: Array.isArray(raw.transfers) ? raw.transfers : [],
    recurringRules: Array.isArray(raw.recurringRules) ? raw.recurringRules : [],
    dismissedAlerts: Array.isArray(raw.dismissedAlerts) ? raw.dismissedAlerts : [],
    survivalMode: raw.survivalMode ?? { active: false },
    impulseVault: Array.isArray(raw.impulseVault) ? raw.impulseVault : [],
    tombstones: Array.isArray(raw.tombstones) ? raw.tombstones : [],
    gamification: {
      ...raw.gamification,
      streakFreezeCount:
        typeof raw.gamification?.streakFreezeCount === 'number' &&
        Number.isFinite(raw.gamification.streakFreezeCount)
          ? Math.max(0, Math.min(2, Math.round(raw.gamification.streakFreezeCount)))
          : 1,
      impulseResistedCount:
        typeof raw.gamification?.impulseResistedCount === 'number' &&
        Number.isFinite(raw.gamification.impulseResistedCount)
          ? Math.max(0, Math.round(raw.gamification.impulseResistedCount))
          : 0,
    },
    supportPreferences: raw.supportPreferences ?? {
      dismissedPermanently: false,
      snoozedUntilEpochMs: 0,
      lastShownEpochMs: 0,
    },
    driveSync: raw.driveSync ?? {
      history: [],
    },
  };
}

/**
 * Loads primary vault state strictly from IndexedDB first.
 * Performs a one-time legacy migration from localStorage if IndexedDB is empty,
 * then clears the legacy localStorage blob to prevent 5MB QuotaExceededError.
 */
export async function loadAppState(): Promise<AppState> {
  const idbResult = await readIdbRecord<AppState>(STATE_RECORD_KEY);
  if (idbResult.value && idbResult.value.profile) {
    return normalizeLoadedState(idbResult.value);
  }

  let legacyParsed: AppState | null = null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      legacyParsed = JSON.parse(raw) as AppState;
    }
  } catch {
    legacyParsed = null;
  }

  if (legacyParsed && legacyParsed.profile) {
    const normalized = normalizeLoadedState(legacyParsed);
    if (idbResult.available) {
      const migrated = await writeIdbRecord(STATE_RECORD_KEY, normalized);
      if (migrated) {
        try {
          window.localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    }
    return normalized;
  }

  return normalizeLoadedState(createDemoSeedState('teen'));
}

export async function saveAppState(state: AppState): Promise<void> {
  const writtenToIdb = await writeIdbRecord(STATE_RECORD_KEY, state);
  if (writtenToIdb) {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore
    }
    return;
  }

  // Fallback only when IndexedDB is unavailable in the runtime environment
  try {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export async function savePreRestoreSnapshot(snapshot: PreRestoreSnapshot): Promise<void> {
  const writtenToIdb = await writeIdbRecord(SNAPSHOT_RECORD_KEY, snapshot);
  if (writtenToIdb) {
    try {
      window.localStorage.removeItem(LEGACY_SNAPSHOT_STORAGE_KEY);
    } catch {
      // ignore
    }
    return;
  }

  try {
    window.localStorage.setItem(LEGACY_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors cleanly
  }
}

export async function loadPreRestoreSnapshot(): Promise<PreRestoreSnapshot | null> {
  const idbResult = await readIdbRecord<PreRestoreSnapshot>(SNAPSHOT_RECORD_KEY);
  if (idbResult.value && idbResult.value.appState?.profile) {
    return idbResult.value;
  }

  try {
    const raw = window.localStorage.getItem(LEGACY_SNAPSHOT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PreRestoreSnapshot;
      if (parsed && parsed.appState?.profile) {
        if (idbResult.available) {
          const migrated = await writeIdbRecord(SNAPSHOT_RECORD_KEY, parsed);
          if (migrated) {
            window.localStorage.removeItem(LEGACY_SNAPSHOT_STORAGE_KEY);
          }
        }
        return parsed;
      }
    }
  } catch {
    // ignore corrupt snapshot
  }
  return null;
}

export async function clearPreRestoreSnapshot(): Promise<void> {
  try {
    window.localStorage.removeItem(LEGACY_SNAPSHOT_STORAGE_KEY);
  } catch {
    // ignore
  }
  await deleteIdbRecord(SNAPSHOT_RECORD_KEY);
}

export async function wipeAllLocalData(): Promise<AppState> {
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_SNAPSHOT_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openIndexedDb();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      db.close();
    }
  } catch {
    // ignore
  }
  const fresh = createDemoSeedState('teen');
  // Fresh blank state without demo transactions when user explicitly wipes data
  return {
    ...fresh,
    profile: {
      ...fresh.profile,
      nickname: 'Detective',
      onboarded: true,
    },
    wallets: [createDefaultWallets()[0]],
    transfers: [],
    recurringRules: [],
    dismissedAlerts: [],
    survivalMode: { active: false },
    impulseVault: [],
    transactions: [],
    goals: [],
    debts: [],
    tombstones: [],
    gamification: {
      ...fresh.gamification,
      xp: 0,
      streakDays: 0,
      streakFreezeCount: 1,
      impulseResistedCount: 0,
      solvedCaseIds: [],
      completedQuizIds: [],
      rewardedDebtIds: [],
      debtStrategyBonusClaimed: false,
      debtPaymentsCount: 0,
    },
    driveSync: {
      history: [],
    },
  };
}

export function buildPrivacySafeExportCsv(state: AppState): string {
  const header = 'Date,Type,Category,Amount_IDR,Needs_Or_Wants,Note';
  const rows = state.transactions.map((tx) => {
    const safeNote = `"${(tx.note || '').replace(/"/g, '""')}"`;
    const needTag = tx.isNeed === true ? 'Need' : tx.isNeed === false ? 'Want' : 'Unspecified';
    return `${tx.date},${tx.type},${tx.category},${tx.amount},${needTag},${safeNote}`;
  });
  return [header, ...rows].join('\n');
}
