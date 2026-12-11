import { useState } from 'react';
import { Transaction, TransactionCategory, WalletAccount } from '../types/dompet';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/currency';
import { parseBankCsvStatement, ParsedCsvRow } from '../utils/csvImporter';
import { useI18n } from '../i18n';
import { FileSpreadsheet, Upload, X } from 'lucide-react';

interface CsvImportModalProps {
  open: boolean;
  wallets: WalletAccount[];
  existingTransactions: Transaction[];
  onClose: () => void;
  onImportRows: (rows: ParsedCsvRow[], targetWalletId: string) => void;
}

export function CsvImportModal({
  open,
  wallets,
  existingTransactions,
  onClose,
  onImportRows,
}: CsvImportModalProps) {
  const { t, tr, formatMoney, formatDate, categoryLabel } = useI18n();
  const p = t.extended.phase36;

  const [rows, setRows] = useState<ParsedCsvRow[]>([]);
  const [summaryMeta, setSummaryMeta] = useState<{
    rows: number;
    dupes: number;
    skipped: number;
  } | null>(null);
  const [targetWalletId, setTargetWalletId] = useState(wallets[0]?.id ?? 'wallet-main');

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const preview = parseBankCsvStatement(text, existingTransactions);
    setRows(preview.rows);
    setSummaryMeta({
      rows: preview.rows.length,
      dupes: preview.duplicateCount,
      skipped: preview.skippedCount,
    });
  };

  const selectedCount = rows.filter((r) => r.selected).length;

  const handleConfirmImport = () => {
    const chosen = rows.filter((r) => r.selected);
    if (chosen.length === 0) return;
    onImportRows(chosen, targetWalletId);
    setRows([]);
    setSummaryMeta(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={p.csvTitle}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                {p.csvTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{p.csvSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label
              htmlFor="csv-file-input"
              className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl border-2 border-dashed border-emerald-500/60 bg-emerald-50/50 dark:bg-emerald-950/30 text-xs font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{p.csvUploadLabel}</span>
            </label>
            <input
              id="csv-file-input"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFile}
              className="sr-only"
            />
          </div>

          <div>
            <label htmlFor="csv-wallet-select" className="block text-[11px] font-semibold mb-1">
              {t.extended.phase1.walletLabel}
            </label>
            <select
              id="csv-wallet-select"
              value={targetWalletId}
              onChange={(e) => setTargetWalletId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {summaryMeta && (
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {tr(p.csvSummaryMsg, summaryMeta)}
          </p>
        )}

        {rows.length > 0 && (
          <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
            {rows.map((row, idx) => {
              const cats = row.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
              return (
                <div
                  key={row.rowId}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, selected: e.target.checked } : r))
                        )
                      }
                      className="mt-1 accent-emerald-600"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#0F1E3D] dark:text-white truncate">
                          {row.note}
                        </span>
                        {row.isDuplicate && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-[10px] font-bold">
                            {p.csvDuplicateTag}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDate(row.date)} ·{' '}
                        <span
                          className={`font-money font-bold ${
                            row.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {row.type === 'income' ? '+' : '-'}
                          {formatMoney(row.amount)}
                        </span>
                      </p>
                    </div>
                  </label>

                  <select
                    aria-label={`${t.txModal.categoryLabel} ${row.note}`}
                    value={row.category}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, category: e.target.value as TransactionCategory } : r
                        )
                      )
                    }
                    className="min-h-[34px] px-2 py-1 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs shrink-0"
                  >
                    {cats.map((c) => (
                      <option key={c} value={c}>
                        {categoryLabel(c)}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={handleConfirmImport}
            className="min-h-[40px] px-5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold"
          >
            {tr(p.csvImportSelectedBtn, { count: selectedCount })}
          </button>
        </div>
      </div>
    </div>
  );
}
