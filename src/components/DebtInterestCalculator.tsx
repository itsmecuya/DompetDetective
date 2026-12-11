import { useMemo, useState } from 'react';
import { DebtRecord } from '../types/dompet';
import { useI18n } from '../i18n';
import { getTodayISO } from '../utils/financeMath';
import {
  DebtMonthlyPoint,
  DebtSimulationInput,
  PayoffStrategy,
  calculateDebtPayoffProgress,
  compareDebtStrategies,
  normalizeDebtInputs,
} from '../utils/debtPayoffEngine';
import {
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Flame,
  TrendingDown,
} from 'lucide-react';

interface DebtInterestCalculatorProps {
  debts: DebtRecord[];
  xp: number;
  strategyBonusClaimed: boolean;
  onUpdateDebtTerms: (
    id: string,
    patch: { annualInterestRate?: number; minimumPayment?: number }
  ) => void;
  onClaimStrategyBonus: () => void;
}

const SANDBOX_DEBTS: DebtSimulationInput[] = [
  {
    id: 'sandbox-1',
    label: 'Lab Fee (Sample)',
    balance: 200_000,
    annualInterestRate: 6,
    minimumPayment: 30_000,
  },
  {
    id: 'sandbox-2',
    label: 'Gadget Installment (Sample)',
    balance: 600_000,
    annualInterestRate: 24,
    minimumPayment: 60_000,
  },
];

function buildSvgPolyline(
  schedule: DebtMonthlyPoint[],
  maxMonths: number,
  maxBalance: number,
  width: number,
  height: number,
  padX: number,
  padY: number
): string {
  if (schedule.length === 0) return '';
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const safeMaxM = Math.max(1, maxMonths);
  const safeMaxB = Math.max(1, maxBalance);

  return schedule
    .map((pt) => {
      const x = padX + (pt.month / safeMaxM) * plotW;
      const y = padY + plotH - (pt.remainingBalance / safeMaxB) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function DebtInterestCalculator({
  debts,
  xp,
  strategyBonusClaimed,
  onUpdateDebtTerms,
  onClaimStrategyBonus,
}: DebtInterestCalculatorProps) {
  const { t, tr, formatMoney, formatDate } = useI18n();
  const [strategy, setStrategy] = useState<PayoffStrategy>('avalanche');
  const [extraMonthly, setExtraMonthly] = useState<number>(100_000);
  const [useSandbox, setUseSandbox] = useState<boolean>(false);
  const [sandboxRates, setSandboxRates] = useState<Record<string, { annualInterestRate?: number; minimumPayment?: number }>>({});

  const progress = useMemo(() => calculateDebtPayoffProgress(debts), [debts]);

  const realInputs = useMemo(() => normalizeDebtInputs(debts), [debts]);
  const hasRealDebts = realInputs.length > 0;
  const isSandboxActive = !hasRealDebts && useSandbox;

  const activeInputs = useMemo(() => {
    if (hasRealDebts) return realInputs;
    if (!isSandboxActive) return [];
    return SANDBOX_DEBTS.map((item) => ({
      ...item,
      annualInterestRate: sandboxRates[item.id]?.annualInterestRate ?? item.annualInterestRate,
      minimumPayment: sandboxRates[item.id]?.minimumPayment ?? item.minimumPayment,
    }));
  }, [hasRealDebts, realInputs, isSandboxActive, sandboxRates]);

  const sliderMax = useMemo(() => {
    const total = activeInputs.reduce((s, d) => s + d.balance, 0);
    return Math.max(500_000, Math.min(10_000_000, Math.ceil(total / 2 / 50_000) * 50_000));
  }, [activeInputs]);

  const effectiveExtra = Math.min(extraMonthly, sliderMax);
  const todayISO = getTodayISO();

  const comparison = useMemo(
    () => compareDebtStrategies(activeInputs, strategy, effectiveExtra, todayISO),
    [activeInputs, strategy, effectiveExtra, todayISO]
  );

  const selectedRes = comparison.selected;
  const alternateRes = strategy === 'avalanche' ? comparison.snowball : comparison.avalanche;
  const maxChartMonths = Math.max(
    1,
    comparison.snowball.monthsToPayoff,
    comparison.avalanche.monthsToPayoff
  );
  const maxChartBalance = Math.max(1, selectedRes.totalPrincipal);

  const svgWidth = 620;
  const svgHeight = 190;
  const padX = 16;
  const padY = 16;

  const selectedPoints = buildSvgPolyline(
    selectedRes.monthlySchedule,
    maxChartMonths,
    maxChartBalance,
    svgWidth,
    svgHeight,
    padX,
    padY
  );
  const alternatePoints = buildSvgPolyline(
    alternateRes.monthlySchedule,
    maxChartMonths,
    maxChartBalance,
    svgWidth,
    svgHeight,
    padX,
    padY
  );

  const selectedAreaPoints =
    selectedPoints.length > 0
      ? `${padX},${svgHeight - padY} ${selectedPoints} ${(
          padX +
          (selectedRes.monthsToPayoff / maxChartMonths) * (svgWidth - padX * 2)
        ).toFixed(1)},${svgHeight - padY}`
      : '';

  const selectedStrategyLabel =
    strategy === 'snowball' ? t.wallet.debtCalc.snowballName : t.wallet.debtCalc.avalancheName;
  const alternateStrategyLabel =
    strategy === 'snowball' ? t.wallet.debtCalc.avalancheName : t.wallet.debtCalc.snowballName;

  const firstSnowballMonth = comparison.snowball.payoffOrder[0]?.payoffMonth;

  const handleTermChange = (
    id: string,
    patch: { annualInterestRate?: number; minimumPayment?: number }
  ) => {
    if (hasRealDebts) {
      onUpdateDebtTerms(id, patch);
    } else {
      setSandboxRates((prev) => ({
        ...prev,
        [id]: { ...prev[id], ...patch },
      }));
    }
  };

  return (
    <section
      data-testid="debt-interest-calculator"
      aria-labelledby="debt-calc-title"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-6"
    >
      {/* Header & XP Progress Anchor */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {t.wallet.debtCalc.kicker}
          </p>
          <h3
            id="debt-calc-title"
            className="text-xl font-extrabold text-[#0F1E3D] dark:text-white mt-0.5 flex items-center gap-2"
          >
            <Calculator className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{t.wallet.debtCalc.title}</span>
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t.wallet.debtCalc.subtitle}
          </p>
        </div>

        <button
          type="button"
          data-testid="claim-debt-strategy-xp"
          disabled={strategyBonusClaimed || activeInputs.length === 0}
          onClick={onClaimStrategyBonus}
          className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
            strategyBonusClaimed
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : activeInputs.length === 0
              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
              : 'bg-[#0F1E3D] dark:bg-emerald-600 hover:bg-[#182d59] dark:hover:bg-emerald-500 text-white'
          }`}
        >
          {strategyBonusClaimed ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Award className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
          )}
          <span>
            {strategyBonusClaimed
              ? t.wallet.debtCalc.strategyClaimedBtn
              : t.wallet.debtCalc.commitStrategyBtn}
          </span>
        </button>
      </div>

      {/* Debt Freedom Progress & Detective XP Bar */}
      <div className="rounded-2xl bg-[#0F1E3D] text-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-white" data-testid="debt-progress-text">
              {tr(t.wallet.debtCalc.progressLabel, {
                paid: formatMoney(progress.paidPrincipal),
                total: formatMoney(progress.originalPrincipal),
                pct: progress.progressPercent,
              })}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">{t.wallet.debtCalc.xpSummary}</p>
          </div>
          <div className="text-sm font-extrabold font-money tabular-nums text-amber-300 whitespace-nowrap">
            {xp} XP
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            data-testid="debt-progress-bar"
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>
      </div>

      {activeInputs.length === 0 ? (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-6 text-center space-y-3">
          <p className="text-base font-bold text-[#0F1E3D] dark:text-white">
            {t.wallet.debtCalc.emptyTitle}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
            {t.wallet.debtCalc.emptyDesc}
          </p>
          <button
            type="button"
            data-testid="load-debt-sandbox-btn"
            onClick={() => setUseSandbox(true)}
            className="min-h-[44px] px-5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold"
          >
            {t.wallet.debtCalc.useSandboxBtn}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {isSandboxActive && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
              <span>{t.wallet.debtCalc.sandboxBanner}</span>
              <button
                type="button"
                onClick={() => setUseSandbox(false)}
                className="underline font-bold whitespace-nowrap"
              >
                {t.wallet.debtCalc.exitSandboxBtn}
              </button>
            </div>
          )}

          {/* Strategy Selector + Extra Payment Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.wallet.debtCalc.strategyLabel}
              </p>
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-[#0B1528]"
                role="group"
                aria-label={t.wallet.debtCalc.strategyLabel}
              >
                <button
                  type="button"
                  data-testid="strategy-snowball-btn"
                  aria-pressed={strategy === 'snowball'}
                  onClick={() => setStrategy('snowball')}
                  className={`min-h-[44px] text-start px-4 py-3 rounded-xl transition-colors ${
                    strategy === 'snowball'
                      ? 'bg-white dark:bg-[#132242] text-[#0F1E3D] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F1E3D] dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Flame className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span>{t.wallet.debtCalc.snowballName}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {t.wallet.debtCalc.snowballDesc}
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="strategy-avalanche-btn"
                  aria-pressed={strategy === 'avalanche'}
                  onClick={() => setStrategy('avalanche')}
                  className={`min-h-[44px] text-start px-4 py-3 rounded-xl transition-colors ${
                    strategy === 'avalanche'
                      ? 'bg-white dark:bg-[#132242] text-[#0F1E3D] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F1E3D] dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{t.wallet.debtCalc.avalancheName}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {t.wallet.debtCalc.avalancheDesc}
                  </p>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2 pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="debt-extra-slider"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {t.wallet.debtCalc.extraPaymentLabel}
                </label>
                <span
                  data-testid="debt-extra-readout"
                  className="font-money tabular-nums text-sm font-extrabold text-emerald-700 dark:text-emerald-300"
                >
                  +{formatMoney(effectiveExtra)} {t.common.perMonth}
                </span>
              </div>
              <input
                id="debt-extra-slider"
                data-testid="debt-extra-slider"
                type="range"
                min={0}
                max={sliderMax}
                step={25_000}
                value={effectiveExtra}
                onChange={(e) => setExtraMonthly(Number(e.target.value))}
                className="w-full accent-emerald-600 min-h-[44px] cursor-pointer"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-money tabular-nums">
                {tr(t.wallet.debtCalc.totalMonthlyBudget, {
                  amount: formatMoney(selectedRes.monthlyBudget),
                  min: formatMoney(selectedRes.monthlyMinimumTotal),
                  extra: formatMoney(effectiveExtra),
                })}
              </p>
            </div>
          </div>

          {selectedRes.unpayable && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.wallet.debtCalc.unpayableWarning}</span>
            </div>
          )}

          {/* 4-Column KPI Summary Strip (tabular numerals, clean hairline separators) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.wallet.debtCalc.kpiPayoffTime}
              </p>
              <p
                data-testid="debt-calc-months"
                className="text-xl font-extrabold font-money tabular-nums text-[#0F1E3D] dark:text-white mt-0.5"
              >
                {tr(t.wallet.debtCalc.kpiMonthsValue, { months: selectedRes.monthsToPayoff })}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                {tr(t.wallet.debtCalc.kpiTargetDate, { date: formatDate(selectedRes.payoffDateISO) })}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.wallet.debtCalc.kpiTotalInterest}
              </p>
              <p
                data-testid="debt-calc-interest"
                className="text-xl font-extrabold font-money tabular-nums text-amber-700 dark:text-amber-300 mt-0.5"
              >
                {formatMoney(selectedRes.totalInterestPaid)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.wallet.debtCalc.kpiTotalPaid}
              </p>
              <p
                data-testid="debt-calc-total-paid"
                className="text-xl font-extrabold font-money tabular-nums text-[#0F1E3D] dark:text-white mt-0.5"
              >
                {formatMoney(selectedRes.totalPaid)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.wallet.debtCalc.kpiComparison}
              </p>
              <p
                data-testid="debt-calc-comparison"
                className="text-sm font-bold text-emerald-700 dark:text-emerald-300 mt-1"
              >
                {comparison.interestSavedWithAvalanche > 0
                  ? tr(t.wallet.debtCalc.avalancheSaves, {
                      amount: formatMoney(comparison.interestSavedWithAvalanche),
                    })
                  : t.wallet.debtCalc.snowballEqualHint}
              </p>
              {firstSnowballMonth !== null && firstSnowballMonth !== undefined && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {tr(t.wallet.debtCalc.snowballFirstWinHint, { month: firstSnowballMonth })}
                </p>
              )}
            </div>
          </div>

          {/* Remaining Balance Payoff Curve + Projected Payoff Order */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F1E3D] dark:text-white">
                  {t.wallet.debtCalc.chartTitle}
                </h4>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block" aria-hidden="true" />
                    {tr(t.wallet.debtCalc.chartSelectedLegend, { strategy: selectedStrategyLabel })}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-b-2 border-dashed border-amber-500 inline-block" aria-hidden="true" />
                    {tr(t.wallet.debtCalc.chartCompareLegend, { strategy: alternateStrategyLabel })}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] p-3 sm:p-4">
                <div className="flex items-center justify-between text-[11px] font-money tabular-nums text-slate-500 dark:text-slate-400 mb-1">
                  <span>{formatMoney(maxChartBalance)}</span>
                  <span>{formatMoney(0)}</span>
                </div>
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  role="img"
                  aria-label={t.wallet.debtCalc.chartTitle}
                  className="w-full h-44 sm:h-48 overflow-visible"
                >
                  {/* Baseline & Mid Grid Lines */}
                  <line
                    x1={padX}
                    y1={padY}
                    x2={svgWidth - padX}
                    y2={padY}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1={padX}
                    y1={svgHeight / 2}
                    x2={svgWidth - padX}
                    y2={svgHeight / 2}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1={padX}
                    y1={svgHeight - padY}
                    x2={svgWidth - padX}
                    y2={svgHeight - padY}
                    className="stroke-slate-300 dark:stroke-slate-700"
                  />

                  {selectedAreaPoints && (
                    <polygon
                      points={selectedAreaPoints}
                      className="fill-emerald-500/12 dark:fill-emerald-400/15"
                    />
                  )}
                  {selectedPoints && (
                    <polyline
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={selectedPoints}
                    />
                  )}
                  {alternatePoints && (
                    <polyline
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2.25"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={alternatePoints}
                    />
                  )}
                  <circle cx={padX} cy={padY} r="4" fill="#10b981" />
                  <circle
                    cx={(
                      padX +
                      (selectedRes.monthsToPayoff / maxChartMonths) * (svgWidth - padX * 2)
                    ).toFixed(1)}
                    cy={svgHeight - padY}
                    r="4"
                    fill="#10b981"
                  />
                </svg>
                <div className="flex items-center justify-between text-[11px] font-money tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                  <span>{tr(t.wallet.debtCalc.chartMonthAxis, { month: 0 })}</span>
                  <span>
                    {tr(t.wallet.debtCalc.chartMonthAxis, {
                      month: Math.round(maxChartMonths / 2),
                    })}
                  </span>
                  <span>{tr(t.wallet.debtCalc.chartMonthAxis, { month: maxChartMonths })}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <h4 className="text-sm font-bold text-[#0F1E3D] dark:text-white">
                {t.wallet.debtCalc.payoffOrderTitle}
              </h4>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="payoff-order-list">
                {selectedRes.payoffOrder.map((item, idx) => {
                  const inputItem = activeInputs.find((a) => a.id === item.id);
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F1E3D] dark:text-white truncate">
                            {idx + 1}. {item.label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {tr(t.wallet.debtCalc.payoffOrderItem, {
                              month: item.payoffMonth ?? selectedRes.monthsToPayoff,
                              interest: formatMoney(item.totalInterestPaid),
                            })}
                          </p>
                        </div>
                        <span className="text-xs font-money tabular-nums font-bold text-slate-700 dark:text-slate-200 shrink-0">
                          {formatMoney(item.startingBalance)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          <span>{t.wallet.debtCalc.rateInputLabel}</span>
                          <input
                            type="number"
                            min={0}
                            max={200}
                            step={0.5}
                            aria-label={`${item.label} ${t.wallet.debtCalc.rateInputLabel}`}
                            value={inputItem?.annualInterestRate ?? item.annualInterestRate}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(200, Number(e.target.value) || 0));
                              handleTermChange(item.id, { annualInterestRate: val });
                            }}
                            className="w-16 bg-transparent text-end font-money tabular-nums font-bold text-[#0F1E3D] dark:text-white focus:outline-none"
                          />
                        </label>

                        <label className="flex items-center justify-between gap-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          <span>{t.wallet.debtCalc.minPayInputLabel}</span>
                          <input
                            type="number"
                            min={1000}
                            step={5000}
                            aria-label={`${item.label} ${t.wallet.debtCalc.minPayInputLabel}`}
                            value={inputItem?.minimumPayment ?? 10000}
                            onChange={(e) => {
                              const val = Math.max(1000, Math.round(Number(e.target.value) || 1000));
                              handleTermChange(item.id, { minimumPayment: val });
                            }}
                            className="w-24 bg-transparent text-end font-money tabular-nums font-bold text-[#0F1E3D] dark:text-white focus:outline-none"
                          />
                        </label>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
