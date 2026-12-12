import { CheckCircle2, Circle, Flag } from 'lucide-react';
import { useI18n } from '../i18n';
import { SavingsGoal } from '../types/dompet';
import { evaluateGoalMilestones } from '../utils/financeMath';

interface GoalMilestoneBarProps {
  goal: SavingsGoal;
  compact?: boolean;
}

export function GoalMilestoneBar({ goal, compact = false }: GoalMilestoneBarProps) {
  const { t, tr, formatMoney } = useI18n();
  const summary = evaluateGoalMilestones(goal);

  return (
    <div className="space-y-2.5" data-testid={`goal-milestone-bar-${goal.id}`}>
      {/* Milestone summary & next checkpoint callout */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
        <span className="font-semibold text-slate-600 dark:text-slate-300 font-money tabular-nums">
          {tr(t.ext.milestoneSummaryCount, {
            reached: summary.reachedCount,
            total: summary.totalCount,
          })}
        </span>
        <span
          className={`font-semibold truncate ${
            summary.completed || !summary.nextMilestone
              ? 'text-amber-600 dark:text-amber-300'
              : 'text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {summary.completed || !summary.nextMilestone
            ? t.ext.allMilestonesReached
            : tr(t.ext.nextMilestoneCallout, {
                title: summary.nextMilestone.title,
                amount: formatMoney(summary.nextMilestone.remainingAmount),
              })}
        </span>
      </div>

      {/* Progress bar with proportional milestone markers */}
      <div className="relative pt-1 pb-1">
        <div
          role="progressbar"
          aria-label={goal.name}
          aria-valuenow={summary.overallPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`relative w-full rounded-full bg-slate-100 dark:bg-[#0B1528] overflow-hidden ${
            compact ? 'h-2.5' : 'h-3.5'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              summary.completed ? 'bg-amber-400' : 'bg-emerald-500'
            }`}
            style={{ width: `${summary.overallPercent}%` }}
          />
          {summary.milestones.map((m) => {
            if (m.percentOfGoal >= 100) return null;
            return (
              <span
                key={`tick-${m.id}`}
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-0.5 bg-white/90 dark:bg-[#132242]/90 -translate-x-1/2"
                style={{ left: `${Math.min(98.5, Math.max(1.5, m.percentOfGoal))}%` }}
              />
            );
          })}
        </div>

        {/* Checkpoint marker nodes anchored cleanly over the track */}
        <div className="relative h-3.5 -mt-3 pointer-events-none" aria-hidden="true">
          {summary.milestones.map((m) => {
            const leftPct = Math.min(98.5, Math.max(1.5, m.percentOfGoal));
            return (
              <span
                key={`dot-${m.id}`}
                title={`${m.title} — ${formatMoney(m.targetAmount)}`}
                style={{ left: `${leftPct}%` }}
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors ${
                  compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
                } ${
                  m.reached
                    ? summary.completed
                      ? 'bg-amber-400 border-white dark:border-[#132242]'
                      : 'bg-emerald-600 border-white dark:border-[#132242]'
                    : m.isNext
                      ? 'bg-white dark:bg-[#132242] border-emerald-500 dark:border-emerald-400'
                      : 'bg-white dark:bg-[#132242] border-slate-300 dark:border-slate-600'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Detailed milestone checkpoint list on full cards */}
      {!compact && (
        <ul
          className="rounded-2xl bg-slate-50/85 dark:bg-[#0B1528]/70 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-200/60 dark:divide-slate-800/80 px-3"
          aria-label={t.ext.milestonesTitle}
        >
          {summary.milestones.map((m) => (
            <li
              key={m.id}
              className="py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {m.reached ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      summary.completed
                        ? 'text-amber-500 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                    aria-hidden="true"
                  />
                ) : m.isNext ? (
                  <Flag
                    className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`truncate ${
                    m.reached
                      ? 'font-semibold text-[#0F1E3D] dark:text-white'
                      : m.isNext
                        ? 'font-bold text-[#0F1E3D] dark:text-white'
                        : 'font-medium text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.title}
                </span>
                <span className="text-[11px] font-money tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {m.percentOfGoal}%
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 font-money tabular-nums">
                <span className="font-semibold text-[#0F1E3D] dark:text-slate-200">
                  {formatMoney(m.targetAmount)}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    m.reached
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : m.isNext
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.reached
                    ? t.ext.milestoneReachedTag
                    : m.isNext
                      ? t.ext.milestoneUpNextTag
                      : `-${formatMoney(m.remainingAmount)}`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
