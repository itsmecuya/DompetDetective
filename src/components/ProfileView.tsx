import { useEffect, useMemo, useState } from 'react';
import { AppState, ExperienceMode, UserProfile } from '../types/dompet';
import { getTodayISO, summarizePeriod } from '../utils/financeMath';
import { parseIDRInput } from '../utils/currency';
import { buildPrivacySafeExportCsv } from '../storage/localDb';
import {
  getSessionAiCoachKey,
  requestByokCoachAdvice,
  setSessionAiCoachKey,
} from '../services/aiCoachService';
import { LanguagePreference, useI18n } from '../i18n';
import { AboutView } from './AboutView';
import { SupportDevelopmentView } from './SupportDevelopmentView';
import { FounderPortalInfoView } from './FounderPortalInfoView';
import { DriveBackupPanel } from './DriveBackupPanel';
import { LocalVaultBackupCard } from './LocalVaultBackupCard';
import { FeedbackModal } from './FeedbackModal';
import { PWAInstallButton } from './PWAInstallButton';
import type { UpdateCheckResult } from '../services/updateChecker';
import {
  Bot,
  Calendar,
  Download,
  FileSearch,
  Globe,
  Heart,
  Lock,
  MessageSquarePlus,
  Moon,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';

interface ProfileViewProps {
  state: AppState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onClearDemoData: () => void;
  onWipeAllData: () => void;
  onOpenQrisModal: () => void;
  onRestoreBackupState?: (restored: AppState) => void;
  onMutateVaultState?: (updater: (prev: AppState) => AppState) => void;
  sharedUpdateResult?: UpdateCheckResult | null;
  onUpdateChecked?: (result: UpdateCheckResult, isManual: boolean) => void;
}

export function ProfileView({
  state,
  onUpdateProfile,
  onClearDemoData,
  onWipeAllData,
  onOpenQrisModal,
  onRestoreBackupState,
  onMutateVaultState,
  sharedUpdateResult,
  onUpdateChecked,
}: ProfileViewProps) {
  const {
    t,
    meta,
    preference,
    supportedLanguages,
    setLanguagePreference,
    formatMoney,
    formatDate,
    formatMonthYear,
    tr,
    categoryLabel,
    privacyMasked,
  } = useI18n();

  const [nickname, setNickname] = useState(state.profile.nickname);
  const [country, setCountry] = useState(state.profile.country ?? 'Indonesia');
  const [province, setProvince] = useState(state.profile.province ?? '');
  const [city, setCity] = useState(state.profile.city ?? '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>(getTodayISO());
  const [subView, setSubView] = useState<'main' | 'about' | 'support' | 'founderAdmin'>('main');
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

  // Cycle & Planning settings
  const [essentialBurnRaw, setEssentialBurnRaw] = useState(
    String(state.profile.monthlyEssentialNeedIdr ?? 0)
  );

  // Zero-PII BYOK AI Coach state
  const [aiEndpoint, setAiEndpoint] = useState(
    state.profile.aiCoach?.endpointUrl ?? 'https://api.openai.com/v1/chat/completions'
  );
  const [aiModel, setAiModel] = useState(state.profile.aiCoach?.model ?? 'gpt-4o-mini');
  const [aiKey, setAiKey] = useState(() => getSessionAiCoachKey());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setNickname(state.profile.nickname);
    setCountry(state.profile.country ?? 'Indonesia');
    setProvince(state.profile.province ?? '');
    setCity(state.profile.city ?? '');
    setEssentialBurnRaw(String(state.profile.monthlyEssentialNeedIdr ?? 0));
  }, [
    state.profile.nickname,
    state.profile.country,
    state.profile.province,
    state.profile.city,
    state.profile.monthlyEssentialNeedIdr,
  ]);

  const today = getTodayISO();
  const monthPrefix = today.slice(0, 7);
  const formattedMonth = formatMonthYear(monthPrefix);
  const monthSummary = summarizePeriod(state.transactions, 'month', today);

  // Build calendar days for current month
  const calendarDays = useMemo(() => {
    const [y, m] = monthPrefix.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const list: Array<{ date: string; dayNum: number; income: number; expense: number }> = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${monthPrefix}-${String(d).padStart(2, '0')}`;
      let income = 0;
      let expense = 0;
      for (const tx of state.transactions) {
        if (tx.date === dateStr) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      list.push({ date: dateStr, dayNum: d, income, expense });
    }
    return list;
  }, [state.transactions, monthPrefix]);

  const selectedDayTransactions = useMemo(
    () => state.transactions.filter((tx) => tx.date === selectedDay),
    [state.transactions, selectedDay]
  );

  // Money Wrapped top category
  const topExpenseCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthPrefix)) {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);
    return sorted[0] ?? null;
  }, [state.transactions, monthPrefix]);

  const totalSavedInGoals = state.goals.reduce((s, g) => s + g.currentAmount, 0);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      nickname: nickname.trim() || 'Detective',
      country: country.trim(),
      province: province.trim(),
      city: city.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportCsv = () => {
    const csv = buildPrivacySafeExportCsv(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dompet-detective-report-${monthPrefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAskByokCoach = async () => {
    setAiLoading(true);
    setAiError(null);
    setSessionAiCoachKey(aiKey);
    onUpdateProfile({
      aiCoach: {
        enabled: true,
        endpointUrl: aiEndpoint.trim(),
        model: aiModel.trim(),
      },
    });
    const res = await requestByokCoachAdvice({
      state: {
        ...state,
        profile: {
          ...state.profile,
          aiCoach: { enabled: true, endpointUrl: aiEndpoint.trim(), model: aiModel.trim() },
        },
      },
      endpointUrl: aiEndpoint,
      model: aiModel,
      apiKey: aiKey,
    });
    setAiLoading(false);
    if (!res.ok) {
      setAiError(res.error ?? 'Error');
    } else {
      setAiAdvice(res.advice);
    }
  };

  const activeSourceLabel =
    preference === 'auto' ? t.profile.languageAutoSource : t.profile.languageManualSource;

  if (subView === 'about') {
    return (
      <AboutView
        onBack={() => setSubView('main')}
        onOpenSupportPage={() => setSubView('support')}
        onOpenQrisModal={onOpenQrisModal}
        onOpenFounderDashboard={() => setSubView('founderAdmin')}
        sharedUpdateResult={sharedUpdateResult}
        onUpdateChecked={onUpdateChecked}
      />
    );
  }

  if (subView === 'founderAdmin') {
    return <FounderPortalInfoView onBack={() => setSubView('about')} />;
  }

  if (subView === 'support') {
    return (
      <SupportDevelopmentView
        onBack={() => setSubView('main')}
        onOpenQrisModal={onOpenQrisModal}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Language & Region Settings */}
      <section
        data-testid="language-settings"
        aria-label={t.profile.languageSectionTitle}
        className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                {t.profile.languageSectionTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.profile.languageSectionSub}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="active-language-indicator"
              className="text-xs font-bold text-emerald-700 dark:text-emerald-300"
            >
              {tr(t.profile.languageCurrentIndicator, {
                language: meta.nativeName,
                source: activeSourceLabel,
              })}
            </span>
            <PWAInstallButton showInstalledBadge />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-8">
            <label htmlFor="prof-language" className="block text-xs font-semibold mb-1">
              {t.profile.languageSelectLabel}
            </label>
            <select
              id="prof-language"
              data-testid="language-select"
              value={preference}
              onChange={(e) => setLanguagePreference(e.target.value as LanguagePreference)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#0F1E3D] dark:text-white"
            >
              <option value="auto">
                {t.profile.languageAutoSource} ({meta.nativeName})
              </option>
              {supportedLanguages.map((langMeta) => (
                <option key={langMeta.code} value={langMeta.code}>
                  {langMeta.nativeName} — {langMeta.englishName}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <button
              type="button"
              data-testid="language-auto-btn"
              disabled={preference === 'auto'}
              onClick={() => setLanguagePreference('auto')}
              className="w-full min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1528] text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.profile.languageUseAutoBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Profile & Mode Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                {t.profile.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.profile.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={t.app.switchTheme}
              className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1528] text-xs font-bold inline-flex items-center gap-2 shrink-0"
            >
              {state.profile.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  {t.profile.lightModeBtn}
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#0F1E3D]" aria-hidden="true" />
                  {t.profile.darkModeBtn}
                </>
              )}
            </button>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-nick" className="block text-xs font-semibold mb-1">
                  {t.profile.nicknameLabel}
                </label>
                <input
                  id="prof-nick"
                  type="text"
                  maxLength={32}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>

              <div>
                <label htmlFor="prof-age" className="block text-xs font-semibold mb-1">
                  {t.profile.ageRangeLabel}
                </label>
                <select
                  id="prof-age"
                  value={state.profile.ageRange ?? 'prefer_not'}
                  onChange={(e) =>
                    onUpdateProfile({ ageRange: e.target.value as UserProfile['ageRange'] })
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                >
                  <option value="prefer_not">{t.profile.ageOptions.prefer_not}</option>
                  <option value="under_13">{t.profile.ageOptions.under_13}</option>
                  <option value="13_17">{t.profile.ageOptions['13_17']}</option>
                  <option value="18_24">{t.profile.ageOptions['18_24']}</option>
                  <option value="25_plus">{t.profile.ageOptions['25_plus']}</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold mb-1.5">{t.profile.modeLabel}</span>
              <div className="grid grid-cols-3 gap-2">
                {(['junior', 'teen', 'pro'] as const).map((mId) => (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => onUpdateProfile({ mode: mId as ExperienceMode })}
                    className={`min-h-[44px] px-2 rounded-2xl text-xs font-bold border transition-colors truncate ${
                      state.profile.mode === mId
                        ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                        : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {t.modes[mId].title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="prof-country" className="block text-xs font-semibold mb-1">
                  {t.profile.countryLabel}
                </label>
                <input
                  id="prof-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-province" className="block text-xs font-semibold mb-1">
                  {t.profile.provinceLabel}
                </label>
                <input
                  id="prof-province"
                  type="text"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder={t.profile.provincePlaceholder}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-city" className="block text-xs font-semibold mb-1">
                  {t.profile.cityLabel}
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={t.profile.cityPlaceholder}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.profile.noGpsNote}
              </p>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shrink-0"
              >
                {savedNotice ? t.profile.profileSavedBtn : t.profile.saveProfileBtn}
              </button>
            </div>
          </form>
        </section>

        {/* Money Wrapped & Safe Export */}
        <section className="lg:col-span-5 rounded-3xl bg-[#0F1E3D] text-white p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-300">
              {tr(t.profile.moneyWrappedKicker, { month: formattedMonth })}
            </p>
            <h3 className="text-xl font-extrabold mt-1">{t.profile.moneyWrappedTitle}</h3>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">{t.profile.monthlyIncome}</span>
                <span className="font-money font-bold text-emerald-300">
                  {formatMoney(monthSummary.income)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">{t.profile.monthlySpending}</span>
                <span className="font-money font-bold text-amber-300">
                  {formatMoney(monthSummary.expense)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">{t.profile.savedInGoals}</span>
                <span className="font-money font-bold text-white">
                  {formatMoney(totalSavedInGoals)}
                </span>
              </div>
              {topExpenseCat && (
                <div className="flex justify-between gap-2 pt-2 border-t border-white/10">
                  <span className="text-slate-300">{t.profile.topCategory}</span>
                  <span className="font-bold text-amber-300">
                    {categoryLabel(topExpenseCat[0])} ({formatMoney(topExpenseCat[1])})
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-white text-[#0F1E3D] hover:bg-slate-100 text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            {t.profile.exportCsvBtn}
          </button>
        </section>
      </div>

      {/* Payday Cycle, Runway Baseline, Calm Mode & Zero-PII BYOK AI Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{t.ext.cycleBudgetTitle}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-payday" className="block text-xs font-semibold mb-1">
                {t.ext.paydayStartLabel}
              </label>
              <input
                id="prof-payday"
                type="number"
                min={1}
                max={28}
                value={state.profile.paydayStartDay ?? 1}
                onChange={(e) =>
                  onUpdateProfile({
                    paydayStartDay: Math.max(1, Math.min(28, Number(e.target.value) || 1)),
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
              />
            </div>

            <div>
              <label htmlFor="prof-burn" className="block text-xs font-semibold mb-1">
                {t.ext.essentialBurnLabel}
              </label>
              <input
                id="prof-burn"
                type="text"
                inputMode="numeric"
                value={essentialBurnRaw}
                onChange={(e) => {
                  setEssentialBurnRaw(e.target.value);
                  const val = parseIDRInput(e.target.value) ?? 0;
                  onUpdateProfile({ monthlyEssentialNeedIdr: Math.max(0, val) });
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
              />
            </div>
          </div>

          <label className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(state.profile.minimalGamificationMode)}
              onChange={(e) =>
                onUpdateProfile({ minimalGamificationMode: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 accent-emerald-600 rounded"
            />
            <div className="text-xs">
              <p className="font-bold text-[#0F1E3D] dark:text-white">
                {t.ext.minimalGamificationLabel}
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {t.ext.minimalGamificationDesc}
              </p>
            </div>
          </label>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
                <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t.ext.aiCoachTitle}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.ext.aiCoachSub}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
              {t.ext.aiZeroPiiBadge}
            </span>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(state.profile.aiCoach?.enabled)}
              onChange={(e) =>
                onUpdateProfile({
                  aiCoach: {
                    ...state.profile.aiCoach,
                    enabled: e.target.checked,
                    endpointUrl: aiEndpoint,
                    model: aiModel,
                  },
                })
              }
              className="w-4 h-4 accent-emerald-600 rounded"
            />
            <span>{t.ext.aiEnableLabel}</span>
          </label>

          {state.profile.aiCoach?.enabled && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="ai-endpoint" className="block text-[11px] font-semibold mb-1">
                    {t.ext.aiEndpointLabel}
                  </label>
                  <input
                    id="ai-endpoint"
                    type="url"
                    value={aiEndpoint}
                    onChange={(e) => setAiEndpoint(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="ai-model" className="block text-[11px] font-semibold mb-1">
                    {t.ext.aiModelLabel}
                  </label>
                  <input
                    id="ai-model"
                    type="text"
                    value={aiModel}
                    onChange={(e) => setAiModel(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ai-key" className="block text-[11px] font-semibold mb-1">
                  {t.ext.aiKeyLabel}
                </label>
                <input
                  id="ai-key"
                  type="password"
                  value={aiKey}
                  onChange={(e) => {
                    setAiKey(e.target.value);
                    setSessionAiCoachKey(e.target.value);
                  }}
                  placeholder="sk-..."
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {t.ext.aiKeyHint}
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void handleAskByokCoach()}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{aiLoading ? t.ext.aiAsking : t.ext.aiAskBtn}</span>
              </button>
              {aiError && <p className="text-xs font-semibold text-rose-600">{aiError}</p>}
              {aiAdvice && (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {aiAdvice}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Monthly Financial Calendar */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {tr(t.profile.calendarTitle, { month: formattedMonth })}
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t.profile.calendarHint}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {calendarDays.map((d) => {
            const active = selectedDay === d.date;
            const hasActivity = d.income > 0 || d.expense > 0;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedDay(d.date)}
                className={`min-h-[44px] p-1.5 rounded-xl border text-center transition-colors flex flex-col items-center justify-center ${
                  active
                    ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                    : hasActivity
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-[#0F1E3D] dark:text-white'
                    : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <span className="text-xs font-bold">{d.dayNum}</span>
                {hasActivity && (
                  <span className="text-[10px] font-money leading-none mt-0.5 truncate max-w-full">
                    {privacyMasked
                      ? '••••'
                      : (() => {
                          const net = d.income - d.expense;
                          const k = Math.round(Math.abs(net) / 1000);
                          return `${net >= 0 ? '+' : '-'}${k}k`;
                        })()}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
            {tr(t.profile.activityOn, { date: formatDate(selectedDay) })}
          </p>
          {selectedDayTransactions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.profile.noActivityOnDay}
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {selectedDayTransactions.map((tx) => {
                const catDisplay = categoryLabel(tx.category);
                return (
                  <li key={tx.id} className="flex justify-between gap-2">
                    <span>
                      {tx.note || catDisplay} · {catDisplay}
                    </span>
                    <span
                      className={`font-money font-bold ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Google Drive Backup, Privacy & Data Safety */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DriveBackupPanel
          state={state}
          onRestoreBackupState={(restored) => onRestoreBackupState?.(restored)}
          onMutateVaultState={onMutateVaultState}
        />

        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.profile.privacyTitle}
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <Lock className="w-3.5 h-3.5 inline me-1 text-emerald-600" aria-hidden="true" />
            {t.profile.privacyDesc}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onClearDemoData}
              className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t.profile.removeDemoBtn}
            </button>

            {confirmWipe ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onWipeAllData();
                    setConfirmWipe(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-rose-600 text-white text-xs font-bold"
                >
                  {t.profile.confirmDeleteAllBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="min-h-[44px] px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                >
                  {t.common.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t.profile.deleteAllBtn}
              </button>
            )}
          </div>
        </section>
      </div>

      <LocalVaultBackupCard
        state={state}
        onRestoreBackupState={(restored) => onRestoreBackupState?.(restored)}
      />

      {/* About DOMPET DETECTIVE & Voluntary Support Development Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-[#0B1528] text-[#0F1E3D] dark:text-amber-300 border border-amber-200/70 dark:border-amber-400/20 flex items-center justify-center shrink-0">
              <FileSearch className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.about.entryTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {t.about.entrySub}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="open-about-btn"
            onClick={() => setSubView('about')}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-xs font-bold self-start"
          >
            {t.about.openAboutBtn}
          </button>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.support.entryTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {t.support.entrySub}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="open-support-btn"
              onClick={() => setSubView('support')}
              className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t.support.openSupportBtn}
            </button>
            <button
              type="button"
              data-testid="profile-qris-btn"
              onClick={onOpenQrisModal}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              {t.support.supportViaQrisBtn}
            </button>
          </div>
        </section>

        <section className="md:col-span-2 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <MessageSquarePlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.feedback.cardTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {t.feedback.cardDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="open-feedback-modal-btn"
            onClick={() => setFeedbackModalOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-sky-500 text-white dark:text-[#0F1E3D] text-xs font-bold shrink-0 self-start sm:self-center"
          >
            {t.feedback.openBtn}
          </button>
        </section>
      </div>

      <FeedbackModal
        open={feedbackModalOpen}
        mode={state.profile.mode}
        onClose={() => setFeedbackModalOpen(false)}
      />
    </div>
  );
}
