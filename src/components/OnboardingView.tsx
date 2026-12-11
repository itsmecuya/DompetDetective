import { useState } from 'react';
import { ExperienceMode } from '../types/dompet';
import { LanguagePreference, useI18n } from '../i18n';
import { Compass, Globe, Lock, Sparkles, TrendingUp } from 'lucide-react';

interface OnboardingViewProps {
  initialMode: ExperienceMode;
  initialNickname: string;
  onComplete: (mode: ExperienceMode, nickname: string) => void;
}

const MODE_IDS: Array<{ id: ExperienceMode; icon: typeof Sparkles }> = [
  { id: 'junior', icon: Sparkles },
  { id: 'teen', icon: Compass },
  { id: 'pro', icon: TrendingUp },
];

export function OnboardingView({ initialMode, initialNickname, onComplete }: OnboardingViewProps) {
  const { t, isRtl, preference, meta, supportedLanguages, setLanguagePreference } = useI18n();
  const [selectedMode, setSelectedMode] = useState<ExperienceMode>(initialMode);
  const [nickname, setNickname] = useState(initialNickname === 'Detective Mira' ? '' : initialNickname);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(selectedMode, nickname.trim() || 'Detective');
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-slate-50 dark:bg-[#0B1528] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-8"
    >
      <main className="w-full max-w-4xl bg-white dark:bg-[#132242] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-10">
        <div className="flex items-center justify-end mb-4">
          <div className="inline-flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <label htmlFor="onboarding-lang" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.onboarding.languageLabel}
            </label>
            <select
              id="onboarding-lang"
              value={preference}
              onChange={(e) => setLanguagePreference(e.target.value as LanguagePreference)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0F1E3D] dark:text-white"
            >
              <option value="auto">
                {t.profile.languageAutoSource} ({meta.nativeName})
              </option>
              {supportedLanguages.map((langMeta) => (
                <option key={langMeta.code} value={langMeta.code}>
                  {langMeta.nativeName} · {langMeta.englishName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col items-center text-center lg:items-start lg:text-start">
            <img
              src="/src/assets/images/mascot_happy_1796005577040.jpg"
              alt={t.app.name}
              referrerPolicy="no-referrer"
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl object-cover border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1E3D]"
            />
            <p className="mt-5 text-xs font-semibold tracking-wide text-emerald-700 dark:text-emerald-300">
              {t.app.name} · {t.app.tagline}
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0F1E3D] dark:text-white leading-tight">
              {t.onboarding.headline}
            </h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.onboarding.description}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t.onboarding.privacyNote}</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5">
            <div>
              <label
                htmlFor="onboarding-nickname"
                className="block text-sm font-semibold text-[#0F1E3D] dark:text-slate-100 mb-1.5"
              >
                {t.onboarding.nicknameLabel}
              </label>
              <input
                id="onboarding-nickname"
                type="text"
                maxLength={32}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.onboarding.nicknamePlaceholder}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-[#0F1E3D] dark:text-slate-100 mb-2">
                {t.onboarding.chooseModeLabel}
              </p>
              <div className="space-y-3" role="radiogroup" aria-label={t.profile.modeLabel}>
                {MODE_IDS.map((opt) => {
                  const Icon = opt.icon;
                  const active = selectedMode === opt.id;
                  const copy = t.modes[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedMode(opt.id)}
                      className={`w-full text-start p-4 rounded-2xl border transition-all min-h-[44px] flex items-start gap-3.5 ${
                        active
                          ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-500/15 dark:border-emerald-400 dark:text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-amber-400 text-[#0F1E3D]'
                            : 'bg-white dark:bg-[#132242] text-[#0F1E3D] dark:text-amber-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-base">{copy.title}</span>
                          {active && (
                            <span className="text-xs font-semibold text-amber-300 dark:text-emerald-300">
                              {t.common.selected}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs mt-0.5 ${
                            active ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {copy.subtitle}
                        </p>
                        <p
                          className={`text-xs mt-1.5 ${
                            active ? 'text-emerald-300' : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {copy.highlights.join(' · ')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold text-base transition-all shadow-sm"
            >
              {t.onboarding.startButton}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
