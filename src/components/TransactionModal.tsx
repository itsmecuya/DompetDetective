import { useEffect, useState } from 'react';
import { Transaction, TransactionCategory, TransactionType } from '../types/dompet';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  parseIDRInput,
  validateTransactionInput,
} from '../utils/currency';
import { getTodayISO } from '../utils/financeMath';
import { useI18n } from '../i18n';
import { X } from 'lucide-react';

interface TransactionModalProps {
  open: boolean;
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: TransactionCategory;
    note: string;
    date: string;
    isNeed?: boolean;
  }) => void;
}

export function TransactionModal({
  open,
  initialType = 'expense',
  editingTransaction,
  onClose,
  onSave,
}: TransactionModalProps) {
  const { t, lang, formatMoney, categoryLabel } = useI18n();
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountRaw, setAmountRaw] = useState('');
  const [category, setCategory] = useState<TransactionCategory>(
    initialType === 'income' ? 'Allowance' : 'Snacks & Drinks'
  );
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [isNeed, setIsNeed] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountRaw(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setNote(editingTransaction.note);
      setDate(editingTransaction.date);
      setIsNeed(editingTransaction.isNeed ?? true);
    } else {
      setType(initialType);
      setAmountRaw('');
      setCategory(initialType === 'income' ? 'Allowance' : 'Snacks & Drinks');
      setNote('');
      setDate(getTodayISO());
      setIsNeed(true);
    }
    setError(null);
  }, [open, initialType, editingTransaction]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const parsedAmount = parseIDRInput(amountRaw);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(nextType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setError(null);
  };

  const handleQuickAdd = (delta: number) => {
    const current = parsedAmount ?? 0;
    setAmountRaw(String(current + delta));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTransactionInput(
      {
        type,
        amount: parsedAmount,
        category,
        note,
        date,
      },
      t,
      lang
    );
    if (!validation.valid || parsedAmount === null) {
      setError(validation.error ?? t.validation.invalidAmount);
      return;
    }

    onSave({
      id: editingTransaction?.id,
      type,
      amount: parsedAmount,
      category,
      note: note.trim(),
      date,
      isNeed: type === 'expense' ? isNeed : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#132242] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 id="tx-modal-title" className="text-lg font-bold text-[#0F1E3D] dark:text-white">
            {editingTransaction ? t.txModal.editTitle : t.txModal.addTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#0B1528] rounded-2xl">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
                type === 'expense'
                  ? 'bg-[#0F1E3D] text-white dark:bg-amber-400 dark:text-[#0F1E3D]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.txModal.expenseTab}
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`min-h-[44px] rounded-xl text-sm font-bold transition-colors ${
                type === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.txModal.incomeTab}
            </button>
          </div>

          <div>
            <label
              htmlFor="tx-amount"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              {t.txModal.amountLabel}
            </label>
            <input
              id="tx-amount"
              type="text"
              inputMode="numeric"
              value={amountRaw}
              onChange={(e) => {
                setAmountRaw(e.target.value);
                setError(null);
              }}
              placeholder="25000"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 font-money text-lg font-bold text-[#0F1E3D] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {parsedAmount !== null && (
              <p className="mt-1 text-xs font-money text-emerald-700 dark:text-emerald-300">
                {t.txModal.formattedPrefix} {formatMoney(parsedAmount)}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {[10_000, 25_000, 50_000, 100_000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleQuickAdd(preset)}
                  className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold font-money bg-slate-100 dark:bg-[#0B1528] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  +{formatMoney(preset)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1"
              >
                {t.txModal.categoryLabel}
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1"
              >
                {t.txModal.dateLabel}
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {type === 'expense' && (
            <div>
              <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                {t.txModal.needWantPrompt}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsNeed(true)}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    isNeed
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.txModal.essentialNeed}
                </button>
                <button
                  type="button"
                  onClick={() => setIsNeed(false)}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    !isNeed
                      ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200'
                      : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.txModal.funWant}
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="tx-note"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              {t.txModal.noteLabel}
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.txModal.notePlaceholder}
              className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-2xl border border-slate-300 dark:border-slate-700 font-semibold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 hover:opacity-95 text-white font-bold text-sm"
            >
              {editingTransaction ? t.txModal.saveChanges : t.txModal.saveTransaction}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
