import { useMemo, useState } from 'react';
import { Transaction, WalletAccount } from '../types/dompet';
import { ParsedCsvRow, parseBankCsvText } from '../utils/csvImporter';
import { useI18n } from '../i18n';
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';

interface CsvImportModalProps {
  open: boolean;
  wallets: WalletAccount[];
  existingTransactions: Transaction[];
  onClose: () => void;
  onImportRows: (
    rows: ParsedCsvRow[],
    options: { walletId: string; skipDuplicates: boolean }
  ) => number;
}

export function CsvImportModal({
  open,
  wallets,
  existingTransactions,
  onClose,
  onImportRows,
}: CsvImportModalProps) {
  const { t, formatMoney, formatDate, tr, categoryLabel } = useI18n();
  const [rawCsv, setRawCsv] = useState('');
  const [walletId, setWalletId] = useState(
    wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id ?? ''
  );
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const summary = useMemo(
    () => parseBankCsvText(rawCsv, existingTransactions),
    [rawCsv, existingTransactions]
  );

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawCsv(text);
    setImportedCount(null);
  };

  const handleCommit = () => {
    if (summary.rows.length === 0) return;
    const count = onImportRows(summary.rows, {
      walletId: walletId || wallets[0]?.id || 'wallet-main',
      skipDuplicates,
    });
    setImportedCount(count);
    if (count > 0) {
      setTimeout(() => {
        setImportedCount(null);
        setRawCsv('');
        onClose();
      }, 900);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="w-full sm:max-w-2xl bg-white dark:bg-[#132242] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="csv-import-title" className="text-lg font-extrabold text-[#0F1E3D] dark:text-white">
                {t.ext.csvTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.ext.csvSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="csv-wallet-select" className="block text-xs font-semibold mb-1">
              {t.ext.csvTargetWalletLabel}
            </label>
            <select
              id="csv-wallet-select"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full min-h-[42px] px-4 py-2 rounded-2xl border border-dashed border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-emerald-100/70">
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.ext.csvUploadFileBtn}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="csv-raw-textarea" className="block text-xs font-semibold mb-1">
            {t.ext.csvPasteLabel}
          </label>
          <textarea
            id="csv-raw-textarea"
            rows={4}
            value={rawCsv}
            onChange={(e) => {
              setRawCsv(e.target.value);
              setImportedCount(null);
            }}
            placeholder={'Date,Type,Category,Amount,Note\n2026-12-01,expense,Food & Meals,25000,Lunch'}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs font-mono"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={skipDuplicates}
            onChange={(e) => setSkipDuplicates(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          <span>{t.ext.csvSkipDuplicates}</span>
        </label>

        {summary.rows.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0F1E3D] dark:text-amber-300">
              {tr(t.ext.csvPreviewSummary, {
                valid: summary.validCount,
                dup: summary.duplicateCount,
                invalid: summary.invalidCount,
              })}
            </p>
            <div className="max-h-48 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-50 dark:bg-[#0B1528] text-slate-500">
                  <tr>
                    <th className="py-2 px-3 text-start">{t.txModal.dateLabel}</th>
                    <th className="py-2 px-3 text-start">{t.txModal.categoryLabel}</th>
                    <th className="py-2 px-3 text-start">{t.txModal.amountLabel}</th>
                    <th className="py-2 px-3 text-start">{t.txModal.noteLabel}</th>
                    <th className="py-2 px-3 text-start">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {summary.rows.slice(0, 40).map((row) => (
                    <tr key={row.rowIndex}>
                      <td className="py-1.5 px-3 font-mono whitespace-nowrap">
                        {row.date ? formatDate(row.date) : '--'}
                      </td>
                      <td className="py-1.5 px-3">{categoryLabel(row.category)}</td>
                      <td className="py-1.5 px-3 font-money font-bold whitespace-nowrap">
                        {row.amount > 0 ? formatMoney(row.amount) : '--'}
                      </td>
                      <td className="py-1.5 px-3 truncate max-w-[140px]">{row.note}</td>
                      <td className="py-1.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                            !row.valid
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : row.isDuplicate
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {!row.valid
                            ? t.ext.csvInvalidTag
                            : row.isDuplicate
                            ? t.ext.csvDupTag
                            : t.ext.csvValidTag}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {importedCount !== null && (
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{tr(t.ext.csvImportedNotice, { count: importedCount })}</span>
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={summary.validCount === 0 && (skipDuplicates || summary.duplicateCount === 0)}
            onClick={handleCommit}
            className="min-h-[42px] px-5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold"
          >
            {tr(t.ext.csvImportValidBtn, {
              count: skipDuplicates ? summary.validCount : summary.validCount + summary.duplicateCount,
            })}
          </button>
        </div>
      </div>
    </div>
  );
}
