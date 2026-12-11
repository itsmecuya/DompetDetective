import { LanguagePreference, SupportedLanguage } from './types';
import { resolveActiveLanguage } from './localeUtils';

/**
 * Reads the current ordered list of system/browser locale tags dynamically
 * from `navigator.languages` / `navigator.language`. Never cached at module load.
 */
export function readSystemLocaleTags(nav?: {
  languages?: ReadonlyArray<string>;
  language?: string;
}): string[] {
  const source = nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);
  if (!source) return ['en'];

  if (source.languages && source.languages.length > 0) {
    const cleaned = source.languages.map((t) => t?.trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }

  if (source.language && source.language.trim()) {
    return [source.language.trim()];
  }

  return ['en'];
}

/**
 * Attaches a listener for browser/OS locale changes (`window` `'languagechange'`)
 * and returns an unsubscribe cleanup function.
 */
export function subscribeBrowserLanguageChange(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
    return () => {};
  }
  const handler = () => onChange();
  window.addEventListener('languagechange', handler);
  return () => {
    window.removeEventListener('languagechange', handler);
  };
}

export interface LocaleManagerOptions<TSnapshot extends { lang: SupportedLanguage }> {
  initialPreference?: LanguagePreference;
  getSystemLocales?: () => ReadonlyArray<string>;
  subscribeSystemLocaleChange?: (onChange: () => void) => () => void;
  applyLocale?: (snapshot: TSnapshot) => void;
  buildSnapshot: (
    preference: LanguagePreference,
    setPreference: (pref: LanguagePreference) => void,
    systemLocales: ReadonlyArray<string>
  ) => TSnapshot;
}

/**
 * Central locale manager coordinating preference resolution, dynamic OS/browser
 * locale detection, live `'languagechange'` subscriptions for `'auto'` mode,
 * and document locale synchronization without requiring an app restart.
 */
export class LocaleManager<TSnapshot extends { lang: SupportedLanguage }> {
  private preference: LanguagePreference;
  private systemLocales: ReadonlyArray<string>;
  private snapshot: TSnapshot;
  private readonly listeners = new Set<() => void>();
  private systemUnsubscribe: (() => void) | null = null;

  private readonly getSystemLocalesFn: () => ReadonlyArray<string>;
  private readonly subscribeSystemLocaleChangeFn: (onChange: () => void) => () => void;
  private readonly applyLocaleFn?: (snapshot: TSnapshot) => void;
  private readonly buildSnapshotFn: LocaleManagerOptions<TSnapshot>['buildSnapshot'];

  constructor(options: LocaleManagerOptions<TSnapshot>) {
    this.preference = options.initialPreference ?? 'auto';
    this.getSystemLocalesFn = options.getSystemLocales ?? (() => readSystemLocaleTags());
    this.subscribeSystemLocaleChangeFn =
      options.subscribeSystemLocaleChange ?? subscribeBrowserLanguageChange;
    this.applyLocaleFn = options.applyLocale;
    this.buildSnapshotFn = options.buildSnapshot;

    this.systemLocales = [...this.getSystemLocalesFn()];
    this.snapshot = this.buildSnapshotFn(
      this.preference,
      this.setPreference,
      this.systemLocales
    );
  }

  getPreference = (): LanguagePreference => this.preference;

  getSystemLocales = (): ReadonlyArray<string> => {
    const fresh = [...this.getSystemLocalesFn()];
    this.systemLocales = fresh;
    return fresh;
  };

  resolveLanguage = (
    preferenceOverride: LanguagePreference = this.preference,
    systemLocalesOverride?: ReadonlyArray<string>
  ): SupportedLanguage => {
    const tags = systemLocalesOverride ?? this.getSystemLocalesFn();
    return resolveActiveLanguage(preferenceOverride, tags);
  };

  getSnapshot = (): TSnapshot => this.snapshot;

  setPreference = (nextPreference: LanguagePreference): void => {
    const latestLocales = [...this.getSystemLocalesFn()];
    const nextLang = resolveActiveLanguage(nextPreference, latestLocales);
    const prevLang = this.snapshot.lang;
    const prefChanged = nextPreference !== this.preference;
    const langChanged = nextLang !== prevLang;
    const localesChanged = !arraysEqual(latestLocales, this.systemLocales);

    if (!prefChanged && !langChanged && !localesChanged) {
      return;
    }

    this.preference = nextPreference;
    this.systemLocales = latestLocales;
    this.snapshot = this.buildSnapshotFn(
      this.preference,
      this.setPreference,
      this.systemLocales
    );
    this.applyLocaleFn?.(this.snapshot);
    this.emitChange();
  };

  refreshSystemLocale = (): boolean => {
    const latestLocales = [...this.getSystemLocalesFn()];
    const localesChanged = !arraysEqual(latestLocales, this.systemLocales);
    const nextLang = resolveActiveLanguage(this.preference, latestLocales);
    const langChanged = nextLang !== this.snapshot.lang;

    if (!localesChanged && !langChanged) {
      return false;
    }

    this.systemLocales = latestLocales;
    this.snapshot = this.buildSnapshotFn(
      this.preference,
      this.setPreference,
      this.systemLocales
    );
    this.applyLocaleFn?.(this.snapshot);
    this.emitChange();
    return true;
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1 && !this.systemUnsubscribe) {
      this.systemUnsubscribe = this.subscribeSystemLocaleChangeFn(() => {
        this.refreshSystemLocale();
      });
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.systemUnsubscribe) {
        this.systemUnsubscribe();
        this.systemUnsubscribe = null;
      }
    };
  };

  destroy = (): void => {
    if (this.systemUnsubscribe) {
      this.systemUnsubscribe();
      this.systemUnsubscribe = null;
    }
    this.listeners.clear();
  };

  private emitChange(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

function arraysEqual(a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
