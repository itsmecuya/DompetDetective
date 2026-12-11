import { FOUNDER_IDENTITY } from '../founderConfig';
import { AggregateFounderMetricsContract } from '../founderDashboardArchitecture';
import { SUPPORTED_LANGUAGES, useI18n } from '../../i18n';
import { BarChart3 } from 'lucide-react';

interface UserStatsStubCardProps {
  contract: AggregateFounderMetricsContract;
}

export function UserStatsStubCard({ contract }: UserStatsStubCardProps) {
  const { t } = useI18n();
  const dash = t.founderAdmin.placeholderDash;

  const kpiCards = [
    {
      label: t.founderAdmin.totalUsersLabel,
      value: contract.totalUsers !== null ? String(contract.totalUsers) : dash,
    },
    {
      label: t.founderAdmin.dauLabel,
      value: contract.dailyActiveUsers !== null ? String(contract.dailyActiveUsers) : dash,
    },
    {
      label: t.founderAdmin.mauLabel,
      value: contract.monthlyActiveUsers !== null ? String(contract.monthlyActiveUsers) : dash,
    },
    {
      label: t.founderAdmin.growth30dLabel,
      value: contract.userGrowthPercent30d !== null ? `${contract.userGrowthPercent30d}%` : dash,
    },
  ];

  return (
    <section
      aria-labelledby="founder-user-stats-heading"
      data-testid="founder-user-stats-stub"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-[#0B1528] text-[#0F1E3D] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="founder-user-stats-heading"
              className="text-base font-extrabold text-[#0F1E3D] dark:text-white"
            >
              {t.founderAdmin.userStatsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.founderAdmin.userStatsSub}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-xl self-start sm:self-center">
          {t.founderAdmin.awaitingBackendLabel}
        </span>
      </div>

      {/* Aggregate KPI Grid (tabular-nums, zero fake numbers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4"
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {item.label}
            </p>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0F1E3D] dark:text-white mt-1.5">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Language, Coarse Region & Edition Distribution Placeholders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
        <div className="lg:col-span-6 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.languageDistLabel}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const count = contract.languageDistribution[lang.code];
              return (
                <div
                  key={lang.code}
                  className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg bg-white dark:bg-[#132242] border border-slate-200/80 dark:border-slate-800"
                >
                  <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                    {lang.code}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                    {count !== undefined ? count : dash}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.regionDistLabel}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t.founderAdmin.awaitingBackendLabel}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 pt-1">
            {Object.keys(contract.regionDistribution).length === 0 ? dash : Object.keys(contract.regionDistribution).length}
          </p>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.founderAdmin.editionBreakdownLabel}
          </p>
          <div className="space-y-2 text-xs pt-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">{t.founderAdmin.editionFreeLabel}</span>
              <span className="font-mono tabular-nums font-bold text-[#0F1E3D] dark:text-white">
                {contract.editionDistribution.free !== null ? contract.editionDistribution.free : dash}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">{t.founderAdmin.editionProLabel}</span>
              <span className="font-mono tabular-nums font-bold text-[#0F1E3D] dark:text-white">
                {contract.editionDistribution.pro !== null ? contract.editionDistribution.pro : dash}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
            v{FOUNDER_IDENTITY.appVersion}
          </p>
        </div>
      </div>
    </section>
  );
}
