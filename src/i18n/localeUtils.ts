import {
  LanguageMetadata,
  LanguagePreference,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
} from './types';

const LANGUAGE_MAP = new Map<SupportedLanguage, LanguageMetadata>(
  SUPPORTED_LANGUAGES.map((meta) => [meta.code, meta])
);

export function getLanguageMeta(code: SupportedLanguage): LanguageMetadata {
  return LANGUAGE_MAP.get(code) ?? LANGUAGE_MAP.get('en')!;
}

export function isRtlLanguage(code: SupportedLanguage): boolean {
  return getLanguageMeta(code).rtl;
}

/**
 * Normalizes a BCP-47 device locale string (e.g., "in-ID", "id_ID", "zh-Hans-CN", "ar-EG")
 * into one of the 12 supported languages, or returns null if unsupported.
 */
export function normalizeDeviceLocaleTag(tag: string): SupportedLanguage | null {
  if (!tag) return null;
  const normalized = tag.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) return null;

  // Legacy Java/Android Indonesian code "in" maps to "id"
  if (normalized === 'in' || normalized.startsWith('in-')) {
    return 'id';
  }

  // Chinese Simplified variants
  if (
    normalized === 'zh-cn' ||
    normalized === 'zh-sg' ||
    normalized.startsWith('zh-hans')
  ) {
    return 'zh-CN';
  }

  const primary = normalized.split('-')[0];
  switch (primary) {
    case 'id':
      return 'id';
    case 'en':
      return 'en';
    case 'ms':
      return 'ms';
    case 'ar':
      return 'ar';
    case 'es':
      return 'es';
    case 'pt':
      return 'pt';
    case 'fr':
      return 'fr';
    case 'de':
      return 'de';
    case 'ja':
      return 'ja';
    case 'ko':
      return 'ko';
    case 'hi':
      return 'hi';
    default:
      return null;
  }
}

/**
 * Detects preferred supported language from the device/browser language list.
 * Respects user/device order; falls back to 'en' if none match.
 * Never forces Indonesian on devices using another supported language.
 */
export function detectDeviceLanguage(preferredTags?: ReadonlyArray<string>): SupportedLanguage {
  const tags =
    preferredTags ??
    (typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language]
      : ['en']);

  for (const tag of tags) {
    const match = normalizeDeviceLocaleTag(tag);
    if (match) return match;
  }
  return 'en';
}

export function resolveActiveLanguage(
  preference: LanguagePreference | undefined,
  preferredTags?: ReadonlyArray<string>
): SupportedLanguage {
  if (!preference || preference === 'auto') {
    return detectDeviceLanguage(preferredTags);
  }
  return LANGUAGE_MAP.has(preference) ? preference : detectDeviceLanguage(preferredTags);
}

/**
 * Formats an IDR integer amount using locale-aware grouping while preserving IDR unit clarity.
 */
export function formatCurrencyLocale(amount: number, lang: SupportedLanguage): string {
  if (!Number.isFinite(amount)) {
    return formatCurrencyLocale(0, lang);
  }
  const meta = getLanguageMeta(lang);
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const absNum = Math.abs(rounded);

  try {
    const formattedNumber = new Intl.NumberFormat(meta.bcp47, {
      maximumFractionDigits: 0,
    }).format(absNum);
    return `${sign}Rp${formattedNumber}`;
  } catch {
    const fallback = absNum.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}Rp${fallback}`;
  }
}

export function formatCurrencyCompactLocale(amount: number, lang: SupportedLanguage): string {
  if (!Number.isFinite(amount)) return formatCurrencyLocale(0, lang);
  const meta = getLanguageMeta(lang);
  const rounded = Math.round(amount);
  try {
    const num = new Intl.NumberFormat(meta.bcp47, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(rounded);
    return `Rp${num}`;
  } catch {
    return formatCurrencyLocale(rounded, lang);
  }
}

export function formatDateLocale(isoDate: string, lang: SupportedLanguage): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const meta = getLanguageMeta(lang);
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat(meta.bcp47, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function formatMonthYearLocale(monthPrefix: string, lang: SupportedLanguage): string {
  if (!/^\d{4}-\d{2}$/.test(monthPrefix)) return monthPrefix;
  const meta = getLanguageMeta(lang);
  const [y, m] = monthPrefix.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  try {
    return new Intl.DateTimeFormat(meta.bcp47, {
      year: 'numeric',
      month: 'long',
    }).format(dt);
  } catch {
    return monthPrefix;
  }
}

export function formatTemplate(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}
