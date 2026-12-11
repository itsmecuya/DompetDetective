import { FOUNDER_IDENTITY } from '../founderConfig';
import { AggregateFounderMetricsContract } from '../founderDashboardArchitecture';
import { useI18n } from '../../i18n';
import { Activity, MessageSquare } from 'lucide-react';

interface FeatureAnalyticsStubCardProps {
  contract: AggregateFounderMetricsContract;
}

const PLANNED_TRACKED_FEATURES = [
  'money_mystery',
  'savings_wishlist',
  'time_machine',
  'financial_academy',
  'debt_ledger',
] as const;

export function FeatureAnalyticsStubCard({ contract }: FeatureAnalyticsStubCardProps) {
  const { t } = useI18n();
  const dash = t.founderAdmin.placeholderDash;

  return (
    <section
      aria-labelledby="founder-feature-analytics-heading"
      data-testid="founder-feature-analytics-stub"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-[#0B1528] text-[#0F1E3D] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="founder-feature-analytics-heading"
              className="text-base font-extrabold text-[#0F1E3D] dark:text-white"
            >
              {t.founderAdmin.featureAnalyticsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.founderAdmin.featureAnalyticsSub}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-xl self-start sm:self-center">
          {t.founderAdmin.awaitingBackendLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Popular Features Table Stub */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.popularFeaturesLabel}
          </p>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {PLANNED_TRACKED_FEATURES.map((featureKey) => {
              const count = contract.popularFeatures[featureKey];
              return (
                <div key={featureKey} className="h-9 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-700 dark:text-slate-200 truncate">
                    {featureKey}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                    {count !== undefined ? count : dash}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* App Version Distribution Stub */}
        <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.appVersionsLabel}
          </p>
          <div className="h-9 flex items-center justify-between text-xs border-b border-slate-200/80 dark:border-slate-800">
            <span className="font-mono text-slate-700 dark:text-slate-200">
              v{FOUNDER_IDENTITY.appVersion}
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
              {contract.appVersionDistribution[FOUNDER_IDENTITY.appVersion] ?? dash}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
            {t.founderAdmin.awaitingBackendLabel}
          </p>
        </div>

        {/* Opt-In Feedback & Bug Queue Placeholder */}
        <div className="lg:col-span-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{t.founderAdmin.feedbackQueueTitle}</span>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.founderAdmin.feedbackQueueEmpty}
            </p>
          </div>
          <button
            type="button"
            disabled
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed self-start"
          >
            {t.founderAdmin.serverActionDisabledBtn}
          </button>
        </div>
      </div>
    </section>
  );
}
