import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DICTIONARIES,
  I18nContextValue,
  LANGUAGE_CONFIGS,
  LocaleManager,
  RTL_LANGUAGES,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  createI18nValue,
  detectDeviceLanguage,
  formatCurrencyLocale,
  formatDateLocale,
  formatMonthYearLocale,
  getRtlConfig,
  getTextDirection,
  isRtlLanguage,
  normalizeDeviceLocaleTag,
  readSystemLocaleTags,
  resolveActiveLanguage,
  translateCategory,
} from '../i18n';
import { generateMoneyMysteries } from '../utils/mysteryEngine';
import { evaluateMascotExpression, getWeeklyDailyBreakdown } from '../utils/financeMath';
import { Transaction } from '../types/dompet';

function collectLeafPaths(obj: unknown, prefix = ''): Array<{ path: string; value: unknown }> {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectLeafPaths(item, `${prefix}[${idx}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectLeafPaths(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [{ path: prefix, value: obj }];
}

test('detectDeviceLanguage matches all 12 supported locales and never forces Indonesian', () => {
  assert.equal(detectDeviceLanguage(['en-US']), 'en');
  assert.equal(detectDeviceLanguage(['id-ID']), 'id');
  assert.equal(detectDeviceLanguage(['in-ID']), 'id'); // legacy Android Indonesian tag
  assert.equal(detectDeviceLanguage(['ms-MY']), 'ms');
  assert.equal(detectDeviceLanguage(['ar-SA']), 'ar');
  assert.equal(detectDeviceLanguage(['es-MX']), 'es');
  assert.equal(detectDeviceLanguage(['pt-BR']), 'pt');
  assert.equal(detectDeviceLanguage(['fr-FR']), 'fr');
  assert.equal(detectDeviceLanguage(['de-DE']), 'de');
  assert.equal(detectDeviceLanguage(['ja-JP']), 'ja');
  assert.equal(detectDeviceLanguage(['ko-KR']), 'ko');
  assert.equal(detectDeviceLanguage(['zh-Hans-CN']), 'zh-CN');
  assert.equal(detectDeviceLanguage(['zh-CN']), 'zh-CN');
  assert.equal(detectDeviceLanguage(['hi-IN']), 'hi');

  // Unsupported language defaults to English, never Indonesian
  assert.equal(detectDeviceLanguage(['ru-RU']), 'en');
  assert.equal(detectDeviceLanguage(['it-IT', 'pl-PL']), 'en');

  // Respects priority order: English device with secondary Indonesian stays English
  assert.equal(detectDeviceLanguage(['en-US', 'id-ID']), 'en');
  assert.equal(normalizeDeviceLocaleTag(''), null);
});

test('resolveActiveLanguage honors manual override and returns to auto cleanly', () => {
  assert.equal(resolveActiveLanguage('auto', ['fr-FR']), 'fr');
  assert.equal(resolveActiveLanguage('ja', ['en-US']), 'ja');
  assert.equal(resolveActiveLanguage('ar', ['id-ID']), 'ar');
  assert.equal(resolveActiveLanguage(undefined, ['de-DE']), 'de');
});

test('RTL detection and configuration are enabled strictly for Arabic among the 12 languages', () => {
  assert.equal(isRtlLanguage('ar'), true);
  assert.equal(RTL_LANGUAGES.has('ar'), true);
  assert.equal(getTextDirection('ar'), 'rtl');
  assert.deepEqual(getRtlConfig('ar'), {
    dir: 'rtl',
    isRtl: true,
    textAlign: 'right',
    startEdge: 'right',
    endEdge: 'left',
    flipDirectionalIcons: true,
  });
  assert.equal(LANGUAGE_CONFIGS.ar.bcp47, 'ar-SA');

  for (const meta of SUPPORTED_LANGUAGES) {
    assert.ok(DICTIONARIES[meta.code].dashboard, `Missing dashboard section for ${meta.code}`);
    assert.ok(DICTIONARIES[meta.code].nav, `Missing nav section for ${meta.code}`);
    assert.ok(DICTIONARIES[meta.code].wallet, `Missing wallet section for ${meta.code}`);
    if (meta.code !== 'ar') {
      assert.equal(isRtlLanguage(meta.code), false);
      assert.equal(RTL_LANGUAGES.has(meta.code), false);
      assert.equal(getTextDirection(meta.code), 'ltr');
      assert.equal(LANGUAGE_CONFIGS[meta.code].direction, 'ltr');
    }
  }
});

test('All 12 translation dictionaries have 100% matching key coverage and non-empty strings', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 12);
  const enLeaves = collectLeafPaths(DICTIONARIES.en);
  const enPaths = enLeaves.map((l) => l.path);

  for (const meta of SUPPORTED_LANGUAGES) {
    const dict = DICTIONARIES[meta.code as SupportedLanguage];
    assert.ok(dict, `Missing dictionary for ${meta.code}`);
    const leaves = collectLeafPaths(dict);
    const paths = leaves.map((l) => l.path);
    assert.deepEqual(
      paths,
      enPaths,
      `Key structure mismatch for language ${meta.code}`
    );
    for (const leaf of leaves) {
      assert.equal(
        typeof leaf.value,
        'string',
        `Expected string at ${meta.code}.${leaf.path}`
      );
      assert.ok(
        String(leaf.value).trim().length > 0,
        `Empty translation at ${meta.code}.${leaf.path}`
      );
    }
  }
});

test('Financial calculations and canonical category keys stay invariant across languages', () => {
  const txs: Transaction[] = [
    {
      id: 'tx-1',
      type: 'income',
      amount: 200_000,
      category: 'Allowance',
      note: 'Allowance',
      date: '2026-11-28',
      createdAt: '2026-11-28T08:00:00Z',
    },
    {
      id: 'tx-2',
      type: 'expense',
      amount: 30_000,
      category: 'Snacks & Drinks',
      note: 'Boba',
      date: '2026-11-28',
      createdAt: '2026-11-28T10:00:00Z',
      isNeed: false,
    },
    {
      id: 'tx-3',
      type: 'expense',
      amount: 25_000,
      category: 'Snacks & Drinks',
      note: 'Tea',
      date: '2026-11-29',
      createdAt: '2026-11-29T10:00:00Z',
      isNeed: false,
    },
  ];

  const casesEn = generateMoneyMysteries(txs, DICTIONARIES.en, 'en');
  const casesAr = generateMoneyMysteries(txs, DICTIONARIES.ar, 'ar');
  const casesJa = generateMoneyMysteries(txs, DICTIONARIES.ja, 'ja');

  assert.equal(casesEn.length, casesAr.length);
  assert.equal(casesEn.length, casesJa.length);
  assert.equal(casesEn[0].id, casesAr[0].id);
  assert.equal(casesEn[0].amountInvolved, casesAr[0].amountInvolved);
  assert.equal(casesEn[0].potentialMonthlySavings, casesJa[0].potentialMonthlySavings);
  // Category display label translates without mutating stored category key
  assert.notEqual(translateCategory('Snacks & Drinks', 'ja'), 'Snacks & Drinks');
  assert.equal(txs[1].category, 'Snacks & Drinks');

  // Mascot mood & weekly breakdown calculations stay invariant while localizing copy
  const mascotEn = evaluateMascotExpression({
    balance: 145_000,
    goals: [],
    monthlyIncome: 200_000,
    monthlyExpense: 55_000,
    mode: 'teen',
    t: DICTIONARIES.en,
    lang: 'en',
  });
  const mascotHi = evaluateMascotExpression({
    balance: 145_000,
    goals: [],
    monthlyIncome: 200_000,
    monthlyExpense: 55_000,
    mode: 'teen',
    t: DICTIONARIES.hi,
    lang: 'hi',
  });
  assert.equal(mascotEn.mood, mascotHi.mood);
  assert.notEqual(mascotEn.headline, mascotHi.headline);

  const weeklyAr = getWeeklyDailyBreakdown(txs, '2026-11-29', DICTIONARIES.ar);
  assert.equal(weeklyAr.length, 7);
  assert.ok(DICTIONARIES.ar.common.weekdaysShort.includes(weeklyAr[6].label));
});

test('Locale-aware date and currency formatting produce valid output for all 12 languages', () => {
  for (const meta of SUPPORTED_LANGUAGES) {
    const money = formatCurrencyLocale(125_000, meta.code);
    assert.ok(money.includes('Rp'), `Expected Rp prefix for ${meta.code}, got ${money}`);
    const dt = formatDateLocale('2026-11-29', meta.code);
    assert.ok(dt.length > 0);
    const mo = formatMonthYearLocale('2026-11', meta.code);
    assert.ok(mo.length > 0);
  }
});

test('LocaleManager listens for system locale changes in auto mode without requiring restart', () => {
  let currentSystemTags = ['en-US'];
  const systemListenerHolder: { fn: (() => void) | null } = { fn: null };
  let detachCount = 0;
  const appliedLanguages: SupportedLanguage[] = [];

  const manager = new LocaleManager<I18nContextValue>({
    initialPreference: 'auto',
    getSystemLocales: () => currentSystemTags,
    subscribeSystemLocaleChange: (onChange) => {
      systemListenerHolder.fn = onChange;
      return () => {
        systemListenerHolder.fn = null;
        detachCount += 1;
      };
    },
    applyLocale: (snapshot) => {
      appliedLanguages.push(snapshot.lang);
    },
    buildSnapshot: (pref, setPref, locales) => createI18nValue(pref, setPref, locales),
  });

  assert.equal(manager.getSnapshot().lang, 'en');
  assert.equal(manager.getSnapshot().isRtl, false);

  let notifications = 0;
  const unsubscribe = manager.subscribe(() => {
    notifications += 1;
  });
  assert.ok(systemListenerHolder.fn !== null, 'System languagechange listener should attach on subscribe');

  // OS locale changes to Indonesian -> immediately reflected in auto mode
  currentSystemTags = ['id-ID'];
  systemListenerHolder.fn();
  assert.equal(notifications, 1);
  assert.equal(manager.getSnapshot().lang, 'id');
  assert.equal(manager.getSnapshot().dir, 'ltr');
  assert.equal(appliedLanguages[appliedLanguages.length - 1], 'id');

  // OS locale changes to Arabic -> immediately flips RTL and Arabic dictionary
  currentSystemTags = ['ar-SA'];
  systemListenerHolder.fn();
  assert.equal(notifications, 2);
  assert.equal(manager.getSnapshot().lang, 'ar');
  assert.equal(manager.getSnapshot().isRtl, true);
  assert.equal(manager.getSnapshot().dir, 'rtl');

  // Manual override locks language despite further OS locale changes
  manager.setPreference('ja');
  assert.equal(manager.getSnapshot().lang, 'ja');
  assert.equal(manager.getSnapshot().isRtl, false);
  currentSystemTags = ['fr-FR'];
  systemListenerHolder.fn();
  assert.equal(manager.getSnapshot().lang, 'ja');

  // Returning to auto picks up the latest system locale immediately
  manager.setPreference('auto');
  assert.equal(manager.getSnapshot().lang, 'fr');

  unsubscribe();
  assert.equal(detachCount, 1, 'System listener should detach cleanly when last subscriber leaves');
  manager.destroy();
});

test('readSystemLocaleTags reads dynamic navigator tags cleanly with fallback', () => {
  assert.deepEqual(readSystemLocaleTags({ languages: ['id-ID', 'en-US'], language: 'en-US' }), [
    'id-ID',
    'en-US',
  ]);
  assert.deepEqual(readSystemLocaleTags({ languages: [], language: 'ko-KR' }), ['ko-KR']);
  assert.deepEqual(readSystemLocaleTags({ languages: [], language: '' }), ['en']);
});

test('All view components consume I18nProvider/LocaleManager without bypassing translations', () => {
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const providerMatches = appSource.match(/<I18nProvider\b/g) ?? [];
  assert.equal(providerMatches.length, 1, 'App.tsx should mount exactly one root I18nProvider');
  assert.equal(appSource.includes('aria-label="Primary Navigation"'), false);
  assert.equal(appSource.includes('aria-label="Bottom Navigation"'), false);
  assert.ok(appSource.includes('localeManager.subscribe'));

  const aboutDompet = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AboutDompetView.tsx'),
    'utf8'
  );
  assert.equal(aboutDompet.includes('FOUNDER_IDENTITY.tagline'), false);

  const errorBoundary = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ErrorBoundary.tsx'),
    'utf8'
  );
  assert.ok(errorBoundary.includes('I18nContext'));
  assert.ok(errorBoundary.includes('localeManager'));
  assert.equal(errorBoundary.includes('Something went wrong'), false);
  assert.equal(errorBoundary.includes('Try again'), false);
  assert.equal(errorBoundary.includes('Reload app'), false);
});
