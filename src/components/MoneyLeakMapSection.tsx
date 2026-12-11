import { useMemo, useState } from 'react';
import { AppState } from '../types/dompet';
import { computeMoneyLeakMap } from '../utils/detectiveIntelligence';
import { useI18n } from '../i18n';
import { Flame, Filter } from 'lucide-react';

interface MoneyLeakMapSectionProps {
  state: AppState;
}

export function MoneyLeakMapSection({ state }: MoneyLeakMapSectionProps) {
  const { t, formatMoney, formatDate, tr, categoryLabel } = useI18n();
  const [wantsOnly, setWantsOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const hasReal = state.transactions.some((tx) => !tx.isDemo);
  const leakMap = useMemo(
    () =>
      computeMoneyLeakMap(state.transactions, state.goals, {
        wantsOnly,
        includeDemo: !hasReal,
      }),
    [state.transactions, state.goals, wantsOnly, hasReal]
  );

  const selectedCell = leakMap.categories.find((c) => c.category === selectedCategory) ?? null;
  const drilldownTxs = useMemo(() => {
    if (!selectedCell) return [];
    const idSet = new Set(selectedCell.transactionIds);
    return state.transactions.filter((tx) => idSet.has(tx.id));
  }, [selectedCell, state.transactions]);

  return (
    <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" aria-hidden="true" />
            <span>{t.ext.leakMapTitle}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.leakMapSub}</p>
        </div>

        <button
          type="button"
          onClick={() => setWantsOnly((v) => !v)}
          className={`min-h-[40px] px-3.5 py-2 rounded-2xl border text-xs font-bold inline-flex items-center gap-1.5 self-start ${
            wantsOnly
              ? 'bg-amber-400 text-[#0F1E3D] border-amber-400'
              : 'bg-slate-50 dark:bg-[#0B1528] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
          }`}
        >
          <Filter className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{wantsOnly ? t.ext.wantsOnlyFilter : t.ext.allExpensesFilter}</span>
        </button>
      </div>

      {leakMap.categories.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.home.noExpensesYet}</p>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pe-3 text-start">{t.txModal.categoryLabel}</th>
                  {t.common.weekdaysShort.map((wd) => (
                    <th key={wd} className="py-2 px-1.5 text-center font-semibold">
                      {wd}
                    </th>
                  ))}
                  <th className="py-2 ps-3 text-end">{t.ext.annualizedImpact}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leakMap.categories.map((row) => {
                  const isSelected = selectedCategory === row.category;
                  return (
                    <tr
                      key={row.category}
                      onClick={() =>
                        setSelectedCategory((prev) => (prev === row.category ? null : row.category))
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-[#0B1528]'
                      }`}
                    >
                      <td className="py-2.5 pe-3 font-bold text-[#0F1E3D] dark:text-white">
                        <div>{categoryLabel(row.category)}</div>
                        <div className="text-[11px] font-money text-slate-500 dark:text-slate-400">
                          {formatMoney(row.totalIdr)} ({row.count}x)
                        </div>
                      </td>
                      {row.weekdayTotals.map((amt, idx) => {
                        const intensity =
                          leakMap.maxCellIdr > 0 ? amt / leakMap.maxCellIdr : 0;
                        const bgClass =
                          amt === 0
                            ? 'bg-slate-100 dark:bg-[#0B1528] text-slate-400'
                            : intensity >= 0.65
                            ? 'bg-rose-500 text-white'
                            : intensity >= 0.3
                            ? 'bg-amber-400 text-[#0F1E3D]'
                            : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200';
                        return (
                          <td key={idx} className="py-2 px-1 text-center">
                            <span
                              title={formatMoney(amt)}
                              className={`inline-block min-w-[34px] px-1.5 py-1 rounded-lg font-money text-[10px] font-bold ${bgClass}`}
                            >
                              {amt > 0 ? `${Math.round(amt / 1000)}k` : '-'}
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2.5 ps-3 text-end font-money font-bold text-amber-700 dark:text-amber-300">
                        <div>{formatMoney(row.annualized12mIdr)}</div>
                        {row.goalImpactPercent !== null && leakMap.primaryGoalName && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {row.goalImpactPercent}% · {leakMap.primaryGoalName}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedCell && (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F1E3D] dark:text-white">
                    {tr(t.ext.drilldownTitle, { category: categoryLabel(selectedCell.category) })}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.ext.timeSlotBreakdown}: {t.ext.morning} {formatMoney(selectedCell.timeSlotTotals.morning)} ·{' '}
                    {t.ext.afternoon} {formatMoney(selectedCell.timeSlotTotals.afternoon)} ·{' '}
                    {t.ext.evening} {formatMoney(selectedCell.timeSlotTotals.evening)} ·{' '}
                    {t.ext.night} {formatMoney(selectedCell.timeSlotTotals.night)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                >
                  {t.ext.clearSelection}
                </button>
              </div>
              <ul className="divide-y divide-slate-200/70 dark:divide-slate-800 text-xs">
                {drilldownTxs.map((tx) => (
                  <li key={tx.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      {formatDate(tx.date)} · {tx.note || categoryLabel(tx.category)}
                    </span>
                    <span className="font-money font-bold text-[#0F1E3D] dark:text-amber-300">
                      {formatMoney(tx.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
