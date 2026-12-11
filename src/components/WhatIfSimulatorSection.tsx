import { useMemo, useState } from 'react';
import { AppState, ExpenseCategory } from '../types/dompet';
import { useI18n } from '../i18n';
import { simulateWhatIfScenario } from '../utils/whatIfSimulator';
import { getTodayISO } from '../utils/financeMath';
import { SlidersHorizontal, TrendingUp } from 'lucide-react';

interface WhatIfSimulatorSectionProps {
  state: AppState;
}

export function WhatIfSimulatorSection({ state }: WhatIfSimulatorSectionProps) {
  const { t, tr, formatMoney, formatDate, categoryLabel } = useI18n();
  const p = t.extended.phase36;
  const today = getTodayISO();

  const [cuts, setCuts] = useState<Partial<Record<ExpenseCategory, number>>>({
    'Snacks & Drinks': 25,
    Shopping: 20,
  });
  const [goalSplitPct, setGoalSplitPct] = useState(50);

  const sim = useMemo(
    () =>
      simulateWhatIfScenario({
        transactions: state.transactions,
        goals: state.goals,
        debts: state.debts,
        categoryReductionsPct: cuts,
        goalAllocationPercent: goalSplitPct,
        todayIso: today,
      }),
    [state.transactions, state.goals, state.debts, cuts, goalSplitPct, today]
  );

  const hasActiveDebt = state.debts.some((d) => d.kind === 'debt' && !d.settled && d.amount > 0);

  return (
    <section
      data-testid="what-if-simulator-section"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <SlidersHorizontal className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {p.whatIfTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{p.whatIfSubtitle}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2 text-end">
          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            {p.whatIfMonthlyRescued}
          </p>
          <p className="text-base font-extrabold font-money text-[#0F1E3D] dark:text-white">
            {formatMoney(sim.monthlyRescuedIdr)}
          </p>
        </div>
      </div>

      {sim.categories.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{sim.explanation}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sim.categories.slice(0, 4).map((cat) => (
            <div
              key={cat.category}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200/80 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`whatif-${cat.category}`} className="font-bold text-[#0F1E3D] dark:text-white">
                  {categoryLabel(cat.category)} (-{cat.reductionPercent}%)
                </label>
                <span className="font-money font-bold text-emerald-700 dark:text-emerald-300">
                  +{formatMoney(cat.monthlySavedIdr)}/mo
                </span>
              </div>
              <input
                id={`whatif-${cat.category}`}
                type="range"
                min={0}
                max={80}
                step={5}
                value={cuts[cat.category] ?? 0}
                onChange={(e) =>
                  setCuts((prev) => ({ ...prev, [cat.category]: Number(e.target.value) }))
                }
                className="w-full accent-emerald-600"
              />
            </div>
          ))}
        </div>
      )}

      {hasActiveDebt && (
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <label htmlFor="whatif-split">{p.whatIfGoalSplitLabel}</label>
            <span className="font-money text-[#0F1E3D] dark:text-amber-300">
              {goalSplitPct}% / {100 - goalSplitPct}%
            </span>
          </div>
          <input
            id="whatif-split"
            type="range"
            min={0}
            max={100}
            step={10}
            value={goalSplitPct}
            onChange={(e) => setGoalSplitPct(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
      )}

      {/* Impact Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#0F1E3D] text-white space-y-1">
          <p className="text-[11px] text-slate-300 inline-flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            {p.whatIfAnnualized}
          </p>
          <p className="text-lg font-extrabold font-money text-amber-300">
            {formatMoney(sim.annualizedRescuedIdr)}
          </p>
        </div>

        {sim.goalImpact && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
              {p.whatIfGoalEtaLabel}: {sim.goalImpact.goalName}
            </p>
            <p className="text-sm font-extrabold font-money text-[#0F1E3D] dark:text-white">
              {sim.goalImpact.simulatedCompletionDateIso
                ? formatDate(sim.goalImpact.simulatedCompletionDateIso)
                : '—'}
            </p>
            {sim.goalImpact.daysSaved > 0 && (
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                {tr(p.whatIfDaysSaved, { days: sim.goalImpact.daysSaved })}
              </p>
            )}
          </div>
        )}

        {sim.debtImpact && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              {p.whatIfDebtEtaLabel}
            </p>
            <p className="text-sm font-extrabold font-money text-[#0F1E3D] dark:text-white">
              {sim.debtImpact.simulatedMonths} mo ({formatDate(sim.debtImpact.simulatedPayoffDateIso)})
            </p>
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              {tr(p.whatIfMonthsSaved, { months: sim.debtImpact.monthsSaved })} ·{' '}
              {tr(p.whatIfInterestSaved, {
                amount: formatMoney(sim.debtImpact.interestSavedIdr),
              })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
