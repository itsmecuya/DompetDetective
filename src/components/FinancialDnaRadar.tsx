import { useMemo } from 'react';
import { AppState } from '../types/dompet';
import { computeFinancialDna } from '../utils/detectiveIntelligence';
import { useI18n } from '../i18n';
import { Compass, Sparkles } from 'lucide-react';

interface FinancialDnaRadarProps {
  state: AppState;
}

export function FinancialDnaRadar({ state }: FinancialDnaRadarProps) {
  const { t, tr } = useI18n();
  const hasReal = state.transactions.some((tx) => !tx.isDemo);
  const dna = useMemo(
    () => computeFinancialDna(state, { includeDemo: !hasReal }),
    [state, hasReal]
  );

  // Build SVG hex polygon coordinates
  const cx = 140;
  const cy = 140;
  const maxR = 92;
  const angleOffset = -Math.PI / 2;

  const polygonPoints = dna.axes
    .map((axis, idx) => {
      const angle = angleOffset + (idx * 2 * Math.PI) / 6;
      const r = (axis.score / 100) * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{t.ext.dnaTitle}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.dnaSub}</p>
        </div>
        <div className="rounded-2xl bg-[#0F1E3D] text-white px-4 py-2 text-xs font-extrabold inline-flex items-center gap-2 self-start">
          <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
          <span>
            {t.ext.archetypeLabel}: {t.ext.archetypes[dna.archetype]} ({dna.overallScore}/100)
          </span>
        </div>
      </div>

      {dna.status === 'collecting_clues' && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-xs text-amber-900 dark:text-amber-200">
          <p className="font-extrabold">
            {tr(t.ext.collectingCluesTitle, {
              count: dna.realTxCount,
              required: dna.requiredMinTx,
            })}
          </p>
          <p className="mt-1">{t.ext.collectingCluesDesc}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Hexagonal Radar SVG */}
        <div className="lg:col-span-5 flex justify-center">
          <svg
            viewBox="0 0 280 280"
            className="w-full max-w-[280px]"
            role="img"
            aria-label={t.ext.dnaTitle}
          >
            {[0.25, 0.5, 0.75, 1].map((scale) => {
              const pts = dna.axes
                .map((_, idx) => {
                  const angle = angleOffset + (idx * 2 * Math.PI) / 6;
                  const r = scale * maxR;
                  return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={scale}
                  points={pts}
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700"
                  strokeWidth="1"
                />
              );
            })}

            {dna.axes.map((_, idx) => {
              const angle = angleOffset + (idx * 2 * Math.PI) / 6;
              return (
                <line
                  key={idx}
                  x1={cx}
                  y1={cy}
                  x2={cx + maxR * Math.cos(angle)}
                  y2={cy + maxR * Math.sin(angle)}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700"
                  strokeWidth="1"
                />
              );
            })}

            <polygon
              points={polygonPoints}
              fill="rgba(16, 185, 129, 0.28)"
              stroke="#10B981"
              strokeWidth="2.5"
            />

            {dna.axes.map((axis, idx) => {
              const angle = angleOffset + (idx * 2 * Math.PI) / 6;
              const labelR = maxR + 22;
              const lx = cx + labelR * Math.cos(angle);
              const ly = cy + labelR * Math.sin(angle);
              return (
                <text
                  key={axis.key}
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-slate-600 dark:fill-slate-300 text-[9px] font-bold"
                >
                  {t.ext.axes[axis.key]}
                </text>
              );
            })}
          </svg>
        </div>

        {/* Numeric Score Table */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dna.axes.map((axis) => (
              <div
                key={axis.key}
                className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F1E3D] dark:text-white">
                    {t.ext.axes[axis.key]}
                  </span>
                  <span className="font-money font-extrabold text-emerald-600 dark:text-emerald-300">
                    {axis.score}/100
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${axis.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">{t.ext.strongestLabel}: </span>
              <strong className="text-emerald-700 dark:text-emerald-300">
                {t.ext.axes[dna.strongestAxis]}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">{t.ext.weakestLabel}: </span>
              <strong className="text-amber-600 dark:text-amber-300">
                {t.ext.axes[dna.weakestAxis]}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
