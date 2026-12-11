import { useEffect } from 'react';
import {
  AggregateFounderMetricsContract,
  FOUNDER_AUTH_POLICY,
  INITIAL_FOUNDER_DASHBOARD_CONTRACT,
} from '../founderDashboardArchitecture';
import { useI18n } from '../../i18n';
import { UserStatsStubCard } from './UserStatsStubCard';
import { FeatureAnalyticsStubCard } from './FeatureAnalyticsStubCard';
import { AnnouncementsStubCard } from './AnnouncementsStubCard';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

export interface FounderDashboardProps {
  onBack?: () => void;
  contract?: AggregateFounderMetricsContract;
}

/**
 * FounderDashboard structural foundation (`src/founder/admin`).
 *
 * PRIVACY & SECURITY ISOLATION:
 * - Accepts NO private user financial state (balances, transactions, goals, debts, notes).
 * - Renders only aggregate schema placeholders awaiting authenticated backend integration.
 * - Contains zero embedded credentials, API secrets, or username-only admin checks.
 */
export function FounderDashboard({
  onBack,
  contract = INITIAL_FOUNDER_DASHBOARD_CONTRACT,
}: FounderDashboardProps) {
  const { t } = useI18n();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="space-y-6" data-testid="founder-dashboard-foundation">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            data-testid="founder-dashboard-back-btn"
            onClick={onBack}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132242] text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.founderAdmin.backToAbout}</span>
          </button>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg sm:text-xl font-extrabold font-display text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.pageTitle}
          </h2>
          <span className="text-xs font-bold px-3 py-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-[#0F1E3D] dark:text-amber-300 whitespace-nowrap">
            {t.founderAdmin.statusBadge}
          </span>
        </div>
      </div>

      {/* Security & Privacy Boundary Guardrails */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-[#0F1E3D] text-white p-5 space-y-2 border border-slate-800">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-white">
              {t.founderAdmin.rbacNoticeTitle}
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {t.founderAdmin.rbacNoticeDesc}
          </p>
          <p className="text-[11px] font-mono text-emerald-300 pt-1">
            role={FOUNDER_AUTH_POLICY.rbacRoleRequired} · mfa={String(FOUNDER_AUTH_POLICY.requireMfaForAdminActions)} · clientSecrets={String(FOUNDER_AUTH_POLICY.embedSecretsInClientBundleOrApk)}
          </p>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 space-y-2">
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

      {/* Structural Layout Stubs */}
      <UserStatsStubCard contract={contract} />
      <FeatureAnalyticsStubCard contract={contract} />
      <AnnouncementsStubCard />
    </div>
  );
}

export default FounderDashboard;
