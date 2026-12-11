import { useMemo, useState } from 'react';
import { AppState } from '../types/dompet';
import {
  CaseReportPeriod,
  buildPrintableCaseHtml,
  formatCaseReportMarkdown,
  generateCaseReport,
} from '../utils/detectiveIntelligence';
import { useI18n } from '../i18n';
import { Check, Copy, Download, FileText, Printer } from 'lucide-react';

interface CaseReportSectionProps {
  state: AppState;
}

export function CaseReportSection({ state }: CaseReportSectionProps) {
  const { t, formatMoney, categoryLabel } = useI18n();
  const [period, setPeriod] = useState<CaseReportPeriod>('month');
  const [hidePersonalNotes, setHidePersonalNotes] = useState(true);
  const [copied, setCopied] = useState(false);

  const report = useMemo(
    () => generateCaseReport(state, period, { hidePersonalNotes }),
    [state, period, hidePersonalNotes]
  );

  const handleCopyMarkdown = async () => {
    const md = formatCaseReportMarkdown(report);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatCaseReportMarkdown(report);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dompet-detective-dossier-${period}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPrintableHtml = () => {
    const html = buildPrintableCaseHtml(report);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dompet-detective-printable-dossier-${period}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{t.ext.reportTitle}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{report.periodLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'week', label: t.ext.reportPeriodWeek },
              { id: 'month', label: t.ext.reportPeriodMonth },
              { id: 'cycle', label: t.ext.reportPeriodCycle },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border ${
                period === p.id
                  ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                  : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Verdict & KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[#0F1E3D] text-white p-4">
          <p className="text-xs text-slate-300">{t.ext.verdictGrade}</p>
          <p className="text-2xl font-extrabold text-amber-300 mt-1">
            {report.grade} · {report.score}/100
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.incomeLabel}</p>
          <p className="text-base font-extrabold font-money text-emerald-700 dark:text-emerald-300 mt-1">
            {formatMoney(report.incomeIdr)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.expenseLabel}</p>
          <p className="text-base font-extrabold font-money text-amber-700 dark:text-amber-300 mt-1">
            {formatMoney(report.expenseIdr)}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.netLabel}</p>
          <p className="text-base font-extrabold font-money text-[#0F1E3D] dark:text-white mt-1">
            {formatMoney(report.netSavingsIdr)} ({report.savingsRatePercent}%)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.ext.topLeaksTitle}
          </h3>
          {report.topLeaks.length === 0 ? (
            <p className="text-xs text-slate-500">{t.home.noExpensesYet}</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {report.topLeaks.map((l, idx) => (
                <li key={l.category} className="flex justify-between gap-2">
                  <span>
                    {idx + 1}. <strong>{categoryLabel(l.category)}</strong> ({l.count}x)
                    {!hidePersonalNotes && l.sampleNote ? ` — "${l.sampleNote}"` : ''}
                  </span>
                  <span className="font-money font-bold">{formatMoney(l.amountIdr)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.ext.actionPlanTitle}
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 list-disc ps-4">
            {report.actionChecklist.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={hidePersonalNotes}
            onChange={(e) => setHidePersonalNotes(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          <span>{t.ext.hideNotesToggle}</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.ext.copiedNotice : t.ext.copyMdBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.ext.downloadMdBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPrintableHtml}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.ext.exportPrintHtmlBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
