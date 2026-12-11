import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { ArrowLeft, Compass, Lock, ShieldCheck } from 'lucide-react';

export interface FounderPortalInfoViewProps {
  onBack: () => void;
}

/**
 * Informational end-user entry for the future separate Founder Portal.
 * Renders Coming Soon status and privacy assurances only — never embeds admin
 * login controls, fabricated DAU/MAU metrics, or internal server configuration.
 */
export function FounderPortalInfoView({ onBack }: FounderPortalInfoViewProps) {
  const { t } = useI18n();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="space-y-6" data-testid="founder-portal-info-view">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          data-testid="founder-portal-back-btn"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132242] text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 shrink-0"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t.founderAdmin.backToAbout}</span>
        </button>

        <span className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/50 whitespace-nowrap">
          {t.about.founderDashboardStatus}
        </span>
      </div>

      <section className="rounded-3xl bg-[#0F1E3D] text-white p-6 sm:p-8 space-y-4 border border-slate-800">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              {t.about.founderDashboardTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              {t.about.founderDashboardDesc}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-[#0F1E3D] dark:text-white">
              {t.about.founderDashboardStatus}
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.about.founderDashboardDesc}
          </p>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-[#0F1E3D] dark:text-white">
              {t.founderAdmin.privacyBoundaryTitle}
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.founderAdmin.privacyBoundaryDesc}
          </p>
        </section>
      </div>
    </div>
  );
}

export default FounderPortalInfoView;
