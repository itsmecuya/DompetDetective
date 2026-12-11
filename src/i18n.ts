import { createContext, useContext } from 'react';
import { DreamIconType, TransactionCategory } from './types/dompet';
import {
  detectDeviceLanguage,
  formatCurrencyCompactLocale,
  formatCurrencyLocale,
  formatDateLocale,
  formatMonthYearLocale,
  formatTemplate,
  getLanguageMeta,
  isRtlLanguage as checkIsRtlLanguage,
  normalizeDeviceLocaleTag,
  resolveActiveLanguage,
} from './i18n/localeUtils';
import {
  LocaleManager,
  readSystemLocaleTags,
  subscribeBrowserLanguageChange,
} from './i18n/localeManager';
import {
  LanguageMetadata,
  LanguagePreference,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TranslationDictionary,
} from './i18n/types';
import { ar } from './i18n/translations/ar';
import { de } from './i18n/translations/de';
import { en } from './i18n/translations/en';
import { es } from './i18n/translations/es';
import { fr } from './i18n/translations/fr';
import { hi } from './i18n/translations/hi';
import { id } from './i18n/translations/id';
import { ja } from './i18n/translations/ja';
import { ko } from './i18n/translations/ko';
import { ms } from './i18n/translations/ms';
import { pt } from './i18n/translations/pt';
import { zhCN } from './i18n/translations/zhCN';

export * from './i18n/types';
export * from './i18n/localeUtils';
export * from './i18n/localeManager';

/**
 * Text direction type for layout mirroring and HTML dir attribute control.
 */
export type TextDirection = 'ltr' | 'rtl';

/**
 * Full per-language locale and RTL layout configuration for all 12 supported languages.
 */
export interface LanguageConfig extends LanguageMetadata {
  direction: TextDirection;
  textAlign: 'left' | 'right';
  startEdge: 'left' | 'right';
  endEdge: 'right' | 'left';
  flipDirectionalIcons: boolean;
  currencyDisplayPrefix: string;
}

/**
 * Set of RTL-script languages supported by Dompet Detective.
 */
export const RTL_LANGUAGES: ReadonlySet<SupportedLanguage> = new Set<SupportedLanguage>(['ar']);

/**
 * Complete locale + RTL configuration table keyed by SupportedLanguage.
 */
export const LANGUAGE_CONFIGS: Record<SupportedLanguage, LanguageConfig> = {
  id: {
    code: 'id',
    bcp47: 'id-ID',
    nativeName: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-id',
    currencyDisplayPrefix: 'Rp',
  },
  en: {
    code: 'en',
    bcp47: 'en-US',
    nativeName: 'English',
    englishName: 'English',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values',
    currencyDisplayPrefix: 'Rp',
  },
  ms: {
    code: 'ms',
    bcp47: 'ms-MY',
    nativeName: 'Bahasa Melayu',
    englishName: 'Malay',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-ms',
    currencyDisplayPrefix: 'Rp',
  },
  ar: {
    code: 'ar',
    bcp47: 'ar-SA',
    nativeName: 'العربية',
    englishName: 'Arabic',
    rtl: true,
    direction: 'rtl',
    textAlign: 'right',
    startEdge: 'right',
    endEdge: 'left',
    flipDirectionalIcons: true,
    androidQualifier: 'values-ar',
    currencyDisplayPrefix: 'Rp',
  },
  es: {
    code: 'es',
    bcp47: 'es-ES',
    nativeName: 'Español',
    englishName: 'Spanish',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-es',
    currencyDisplayPrefix: 'Rp',
  },
  pt: {
    code: 'pt',
    bcp47: 'pt-BR',
    nativeName: 'Português',
    englishName: 'Portuguese',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-pt',
    currencyDisplayPrefix: 'Rp',
  },
  fr: {
    code: 'fr',
    bcp47: 'fr-FR',
    nativeName: 'Français',
    englishName: 'French',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-fr',
    currencyDisplayPrefix: 'Rp',
  },
  de: {
    code: 'de',
    bcp47: 'de-DE',
    nativeName: 'Deutsch',
    englishName: 'German',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-de',
    currencyDisplayPrefix: 'Rp',
  },
  ja: {
    code: 'ja',
    bcp47: 'ja-JP',
    nativeName: '日本語',
    englishName: 'Japanese',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-ja',
    currencyDisplayPrefix: 'Rp',
  },
  ko: {
    code: 'ko',
    bcp47: 'ko-KR',
    nativeName: '한국어',
    englishName: 'Korean',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-ko',
    currencyDisplayPrefix: 'Rp',
  },
  'zh-CN': {
    code: 'zh-CN',
    bcp47: 'zh-CN',
    nativeName: '简体中文',
    englishName: 'Chinese Simplified',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-zh-rCN',
    currencyDisplayPrefix: 'Rp',
  },
  hi: {
    code: 'hi',
    bcp47: 'hi-IN',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    rtl: false,
    direction: 'ltr',
    textAlign: 'left',
    startEdge: 'left',
    endEdge: 'right',
    flipDirectionalIcons: false,
    androidQualifier: 'values-hi',
    currencyDisplayPrefix: 'Rp',
  },
};

/**
 * Extended application translation dictionary exposing both `dashboard` and `home`
 * nested objects alongside `app`, `nav`, `wallet`, `txModal`, `investigate`, `missions`,
 * `profile`, `onboarding`, `mascot`, `modes`, `common`, `validation`, `levels`,
 * `categories`, and `dreamIcons`.
 */
export interface AppTranslationDictionary extends TranslationDictionary {
  dashboard: TranslationDictionary['home'];
}

function buildAppDictionary(base: TranslationDictionary): AppTranslationDictionary {
  return {
    app: base.app,
    nav: base.nav,
    errorBoundary: base.errorBoundary,
    common: base.common,
    modes: base.modes,
    onboarding: base.onboarding,
    mascot: base.mascot,
    dashboard: base.home,
    home: base.home,
    wallet: base.wallet,
    txModal: base.txModal,
    validation: base.validation,
    investigate: base.investigate,
    missions: base.missions,
    profile: base.profile,
    about: base.about,
    founderAdmin: base.founderAdmin,
    support: base.support,
    cloudDrive: base.cloudDrive,
    localVault: base.localVault,
    privacy: base.privacy,
    feedback: base.feedback,
    ext: base.ext,
    levels: base.levels,
    categories: base.categories,
    dreamIcons: base.dreamIcons,
  };
}

/**
 * Complete translation dictionaries for all 12 supported languages:
 * id, en, ms, ar (RTL), es, pt, fr, de, ja, ko, zh-CN, and hi.
 */
export const DICTIONARIES: Record<SupportedLanguage, AppTranslationDictionary> = {
  id: buildAppDictionary(id),
  en: buildAppDictionary(en),
  ms: buildAppDictionary(ms),
  ar: buildAppDictionary(ar),
  es: buildAppDictionary(es),
  pt: buildAppDictionary(pt),
  fr: buildAppDictionary(fr),
  de: buildAppDictionary(de),
  ja: buildAppDictionary(ja),
  ko: buildAppDictionary(ko),
  'zh-CN': buildAppDictionary(zhCN),
  hi: buildAppDictionary(hi),
};

export const TRANSLATIONS = DICTIONARIES;

export function getLocaleConfig(lang: SupportedLanguage): LanguageConfig {
  return LANGUAGE_CONFIGS[lang] ?? LANGUAGE_CONFIGS.en;
}

export function getTextDirection(lang: SupportedLanguage): TextDirection {
  return RTL_LANGUAGES.has(lang) ? 'rtl' : 'ltr';
}

export function getRtlConfig(lang: SupportedLanguage) {
  const config = getLocaleConfig(lang);
  return {
    dir: config.direction,
    isRtl: config.rtl,
    textAlign: config.textAlign,
    startEdge: config.startEdge,
    endEdge: config.endEdge,
    flipDirectionalIcons: config.flipDirectionalIcons,
  } as const;
}

export function applyDocumentLocale(
  lang: SupportedLanguage,
  dictionary: AppTranslationDictionary = getTranslations(lang)
): void {
  if (typeof document === 'undefined') return;
  const config = getLocaleConfig(lang);
  document.documentElement.lang = config.bcp47;
  document.documentElement.dir = config.direction;
  document.title = `${dictionary.app.name} — ${dictionary.app.tagline}`;
}

export function getTranslations(lang: SupportedLanguage): AppTranslationDictionary {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}

export function translateCategory(
  category: TransactionCategory | string,
  lang: SupportedLanguage
): string {
  const dict = getTranslations(lang);
  return dict.categories[category as TransactionCategory] ?? category;
}

export function translateDreamIcon(
  icon: DreamIconType,
  lang: SupportedLanguage
): string {
  const dict = getTranslations(lang);
  return dict.dreamIcons[icon] ?? icon;
}

export function translateLevelTitle(level: number, lang: SupportedLanguage): string {
  const dict = getTranslations(lang);
  return dict.levels[level] ?? dict.levels[1];
}

export interface I18nContextValue {
  lang: SupportedLanguage;
  preference: LanguagePreference;
  meta: LanguageMetadata;
  localeConfig: LanguageConfig;
  dir: TextDirection;
  isRtl: boolean;
  t: AppTranslationDictionary;
  privacyMasked: boolean;
  supportedLanguages: ReadonlyArray<LanguageMetadata>;
  setLanguagePreference: (pref: LanguagePreference) => void;
  formatMoney: (amount: number) => string;
  formatCompactMoney: (amount: number) => string;
  formatDate: (isoDate: string) => string;
  formatMonthYear: (monthPrefix: string) => string;
  tr: (template: string, vars?: Record<string, string | number>) => string;
  categoryLabel: (category: TransactionCategory | string) => string;
  dreamIconLabel: (icon: DreamIconType) => string;
  levelTitle: (level: number) => string;
}

export function readInitialStoredLanguagePreference(): LanguagePreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem('dompet_detective_state_v1');
    if (!raw) return 'auto';
    const parsed = JSON.parse(raw) as { profile?: { languagePreference?: unknown } };
    const candidate = parsed?.profile?.languagePreference;
    if (
      candidate === 'auto' ||
      (typeof candidate === 'string' &&
        SUPPORTED_LANGUAGES.some((meta) => meta.code === candidate))
    ) {
      return candidate as LanguagePreference;
    }
  } catch {
    // Ignore storage read errors cleanly
  }
  return 'auto';
}

export const localeManager = new LocaleManager<I18nContextValue>({
  initialPreference: readInitialStoredLanguagePreference(),
  applyLocale: (snapshot) => applyDocumentLocale(snapshot.lang, snapshot.t),
  buildSnapshot: (pref, setPref, systemLocales) =>
    createI18nValue(pref, setPref, systemLocales),
});

export const I18nContext = createContext<I18nContextValue>(localeManager.getSnapshot());

export function createI18nValue(
  preference: LanguagePreference,
  setLanguagePreference: (pref: LanguagePreference) => void,
  deviceLocales?: readonly string[],
  privacyMasked = false
): I18nContextValue {
  const tags = deviceLocales ?? readSystemLocaleTags();
  const lang = resolveActiveLanguage(preference, tags);
  const t = getTranslations(lang);
  const meta = getLanguageMeta(lang);
  const localeConfig = getLocaleConfig(lang);
  return {
    lang,
    preference,
    meta,
    localeConfig,
    dir: localeConfig.direction,
    isRtl: checkIsRtlLanguage(lang),
    t,
    privacyMasked,
    supportedLanguages: SUPPORTED_LANGUAGES,
    setLanguagePreference,
    formatMoney: (amount) => (privacyMasked ? 'Rp ••••••' : formatCurrencyLocale(amount, lang)),
    formatCompactMoney: (amount) =>
      privacyMasked ? 'Rp •••' : formatCurrencyCompactLocale(amount, lang),
    formatDate: (iso) => formatDateLocale(iso, lang),
    formatMonthYear: (monthPrefix) => formatMonthYearLocale(monthPrefix, lang),
    tr: formatTemplate,
    categoryLabel: (cat) => translateCategory(cat, lang),
    dreamIconLabel: (icon) => translateDreamIcon(icon, lang),
    levelTitle: (lvl) => translateLevelTitle(lvl, lang),
  };
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export const I18nProvider = I18nContext.Provider;

export {
  detectDeviceLanguage,
  normalizeDeviceLocaleTag,
  resolveActiveLanguage,
  subscribeBrowserLanguageChange,
};
