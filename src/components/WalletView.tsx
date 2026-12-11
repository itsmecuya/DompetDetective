import { useMemo, useState } from 'react';
import {
  AppState,
  CategoryBudget,
  DebtRecord,
  ExpenseCategory,
  Transaction,
  TransactionType,
} from '../types/dompet';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  parseIDRInput,
  validateAmount,
} from '../utils/currency';
import { calculateBalance, getTodayISO, summarizePeriod } from '../utils/financeMath';
import { useI18n } from '../i18n';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Coins,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { DebtInterestCalculator } from './DebtInterestCalculator';

interface WalletViewProps {
  state: AppState;
  onOpenAddTx: (type: TransactionType) => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (id: string) => void;
  onUpdateBudget: (budget: CategoryBudget) => void;
  onAddDebt: (debt: Omit<DebtRecord, 'id' | 'createdAt' | 'settled'>) => void;
  onPayDebt: (id: string, paymentAmount: number) => void;
  onToggleDebtSettled: (id: string) => void;
  onUpdateDebtTerms: (
    id: string,
    patch: { annualInterestRate?: number; minimumPayment?: number }
  ) => void;
  onClaimDebtStrategyBonus: () => void;
  onDeleteDebt: (id: string) => void;
}

export function WalletView({
  state,
  onOpenAddTx,
  onEditTx,
  onDeleteTx,
  onUpdateBudget,
  onAddDebt,
  onPayDebt,
  onToggleDebtSettled,
  onUpdateDebtTerms,
  onClaimDebtStrategyBonus,
  onDeleteDebt,
}: WalletViewProps) {
  const { t, lang, formatMoney, formatDate, tr, categoryLabel } = useI18n();
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'all'>('month');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [walletTab, setWalletTab] = useState<'transactions' | 'budgets' | 'debts'>('transactions');

  // Pro budget quick editor state
  const [budgetCat, setBudgetCat] = useState<ExpenseCategory>('Snacks & Drinks');
  const [budgetInput, setBudgetInput] = useState('120000');
  const [budgetError, setBudgetError] = useState<string | null>(null);

  // Debt / Receivable form state
  const [debtKind, setDebtKind] = useState<'debt' | 'receivable'>('debt');
  const [debtPerson, setDebtPerson] = useState('');
  const [debtAmountRaw, setDebtAmountRaw] = useState('');
  const [debtAprRaw, setDebtAprRaw] = useState('12');
  const [debtMinPayRaw, setDebtMinPayRaw] = useState('');
  const [debtNote, setDebtNote] = useState('');
  const [debtError, setDebtError] = useState<string | null>(null);
  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);
  const [payAmountRaw, setPayAmountRaw] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  const today = getTodayISO();
  const balance = calculateBalance(state.transactions);
  const summary = summarizePeriod(state.transactions, period, today);

  const allCategories = useMemo(() => [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES], []);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...state.transactions]
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (q) {
          const translatedCat = categoryLabel(tx.category);
          const hay = `${tx.note} ${tx.category} ${translatedCat} ${tx.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [state.transactions, searchQuery, typeFilter, categoryFilter, categoryLabel]);

  const monthExpensesByCat = useMemo(() => {
    const prefix = today.slice(0, 7);
    const map = new Map<string, number>();
    for (const tx of state.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(prefix)) {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    return map;
  }, [state.transactions, today]);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseIDRInput(budgetInput);
    const check = validateAmount(parsed, 1_000_000_000, t, lang);
    if (!check.valid || parsed === null) {
      setBudgetError(check.error ?? t.validation.invalidAmount);
      return;
    }
    setBudgetError(null);
    onUpdateBudget({ category: budgetCat, limitAmount: parsed });
  };

  const handleSaveDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (debtPerson.trim().length < 2) {
      setDebtError(t.validation.personNameShort);
      return;
    }
    const parsed = parseIDRInput(debtAmountRaw);
    const check = validateAmount(parsed, 1_000_000_000, t, lang);
    if (!check.valid || parsed === null) {
      setDebtError(check.error ?? t.validation.invalidAmount);
      return;
    }

    const aprParsed = Number(debtAprRaw);
    const annualInterestRate =
      debtKind === 'debt' && Number.isFinite(aprParsed)
        ? Math.max(0, Math.min(200, aprParsed))
        : undefined;
    const minParsed = debtKind === 'debt' ? parseIDRInput(debtMinPayRaw) : null;

    setDebtError(null);
    onAddDebt({
      kind: debtKind,
      personName: debtPerson.trim(),
      amount: parsed,
      originalAmount: parsed,
      annualInterestRate,
      minimumPayment: minParsed && minParsed > 0 ? Math.min(parsed, minParsed) : undefined,
      note: debtNote.trim(),
    });
    setDebtPerson('');
    setDebtAmountRaw('');
    setDebtMinPayRaw('');
    setDebtNote('');
  };

  const handleConfirmDebtPayment = (debt: DebtRecord) => {
    const parsed = parseIDRInput(payAmountRaw);
    const check = validateAmount(parsed, debt.amount, t, lang);
    if (!check.valid || parsed === null) {
      setPayError(check.error ?? t.validation.invalidAmount);
      return;
    }
    setPayError(null);
    onPayDebt(debt.id, parsed);
    setPayingDebtId(null);
    setPayAmountRaw('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.wallet.balanceLabel}
            </p>
            <h2
              data-testid="wallet-balance"
              className="text-2xl sm:text-3xl font-extrabold font-money text-[#0F1E3D] dark:text-white mt-0.5"
            >
              {formatMoney(balance)}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenAddTx('income')}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t.wallet.addIncome}
            </button>
            <button
              type="button"
              onClick={() => onOpenAddTx('expense')}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t.wallet.addExpense}
            </button>
          </div>
        </div>

        {/* Period Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1528]"
            role="tablist"
            aria-label={t.wallet.balanceLabel}
          >
            {(
              [
                { id: 'today', label: t.wallet.periods.today },
                { id: 'week', label: t.wallet.periods.week },
                { id: 'month', label: t.wallet.periods.month },
                { id: 'all', label: t.wallet.periods.all },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  period === p.id
                    ? 'bg-white dark:bg-[#132242] text-[#0F1E3D] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.incomeLabel} </span>
              <span className="font-money font-bold text-emerald-700 dark:text-emerald-300">
                {formatMoney(summary.income)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.expenseLabel} </span>
              <span className="font-money font-bold text-amber-700 dark:text-amber-300">
                {formatMoney(summary.expense)}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.wallet.netLabel} </span>
              <span className="font-money font-bold text-[#0F1E3D] dark:text-white">
                {formatMoney(summary.net)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Wallet Sub-navigation (Transactions / Budgets / Debt & Receivables) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            {
              id: 'transactions',
              label: tr(t.wallet.tabs.transactions, { count: state.transactions.length }),
            },
            { id: 'budgets', label: t.wallet.tabs.budgets },
            {
              id: 'debts',
              label: tr(t.wallet.tabs.debts, { count: state.debts.length }),
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setWalletTab(tab.id)}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 border transition-colors ${
              walletTab === tab.id
                ? 'bg-[#0F1E3D] text-white border-[#0F1E3D] dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-[#132242] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {walletTab === 'transactions' && (
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <label htmlFor="wallet-search" className="sr-only">
                {t.wallet.searchPlaceholder}
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="wallet-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.wallet.searchPlaceholder}
                className="w-full min-h-[44px] ps-10 pe-4 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="wallet-type-filter" className="sr-only">
                {t.wallet.allTypes}
              </label>
              <select
                id="wallet-type-filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">{t.wallet.allTypes}</option>
                <option value="income">{t.wallet.incomeOnly}</option>
                <option value="expense">{t.wallet.expensesOnly}</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="wallet-category-filter" className="sr-only">
                {t.wallet.allCategories}
              </label>
              <select
                id="wallet-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">{t.wallet.allCategories}</option>
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transaction List */}
          {filteredTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.wallet.noTxMatch}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t.wallet.noTxMatchHint}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="transaction-list">
              {filteredTransactions.map((tx) => {
                const catDisplay = categoryLabel(tx.category);
                return (
                  <li
                    key={tx.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowDownLeft className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#0F1E3D] dark:text-white truncate">
                          {tx.note || catDisplay}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {catDisplay} · {formatDate(tx.date)}
                          {tx.type === 'expense' && tx.isNeed !== undefined
                            ? tx.isNeed
                              ? ` · ${t.common.needTag}`
                              : ` · ${t.common.wantTag}`
                            : ''}
                          {tx.isDemo ? ` · ${t.common.sampleTag}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 ps-13 sm:ps-0">
                      <span
                        className={`font-money text-sm sm:text-base font-bold ${
                          tx.type === 'income'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[#0F1E3D] dark:text-amber-300'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatMoney(tx.amount)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onEditTx(tx)}
                        aria-label={`${t.common.edit} ${tx.note || catDisplay}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F1E3D] dark:hover:text-white"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {confirmDeleteId === tx.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTx(tx.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                          >
                            {t.common.confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tx.id)}
                          aria-label={`${t.common.delete} ${tx.note || catDisplay}`}
                          className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {walletTab === 'budgets' && (
        <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.wallet.budgetsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.wallet.budgetsDesc}
            </p>
          </div>

          <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label htmlFor="budget-cat" className="block text-xs font-semibold mb-1">
                {t.wallet.categoryLabel}
              </label>
              <select
                id="budget-cat"
                value={budgetCat}
                onChange={(e) => setBudgetCat(e.target.value as ExpenseCategory)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="budget-limit" className="block text-xs font-semibold mb-1">
                {t.wallet.monthlyLimitLabel}
              </label>
              <input
                id="budget-limit"
                type="text"
                inputMode="numeric"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-sm font-bold"
              >
                {t.wallet.setBudgetBtn}
              </button>
            </div>
          </form>
          {budgetError && <p className="text-xs font-semibold text-rose-600">{budgetError}</p>}

          <div className="space-y-3 pt-2">
            {state.budgets.map((b) => {
              const spent = monthExpensesByCat.get(b.category) ?? 0;
              const pct = Math.min(100, Math.round((spent / Math.max(1, b.limitAmount)) * 100));
              const over = spent > b.limitAmount;
              return (
                <div
                  key={b.category}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-bold text-[#0F1E3D] dark:text-white">
                      {categoryLabel(b.category)}
                    </span>
                    <span
                      className={`font-money font-bold ${
                        over ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {formatMoney(spent)} / {formatMoney(b.limitAmount)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${over ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {over
                      ? tr(t.wallet.overLimitBy, { amount: formatMoney(spent - b.limitAmount) })
                      : tr(t.wallet.remainingThisMonth, {
                          amount: formatMoney(b.limitAmount - spent),
                        })}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {walletTab === 'debts' && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                {t.wallet.debtsTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.wallet.debtsDesc}
              </p>
            </div>

            <form onSubmit={handleSaveDebt} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label htmlFor="debt-kind" className="block text-xs font-semibold mb-1">
                  {t.wallet.recordTypeLabel}
                </label>
                <select
                  id="debt-kind"
                  value={debtKind}
                  onChange={(e) => setDebtKind(e.target.value as 'debt' | 'receivable')}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                >
                  <option value="debt">{t.wallet.debtOption}</option>
                  <option value="receivable">{t.wallet.receivableOption}</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="debt-person" className="block text-xs font-semibold mb-1">
                  {t.wallet.personLabel}
                </label>
                <input
                  id="debt-person"
                  type="text"
                  value={debtPerson}
                  onChange={(e) => setDebtPerson(e.target.value)}
                  placeholder={t.wallet.personPlaceholder}
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="debt-amount" className="block text-xs font-semibold mb-1">
                  {t.wallet.amountIdrLabel}
                </label>
                <input
                  id="debt-amount"
                  type="text"
                  inputMode="numeric"
                  value={debtAmountRaw}
                  onChange={(e) => setDebtAmountRaw(e.target.value)}
                  placeholder="200000"
                  className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-sm font-bold"
                >
                  {t.wallet.addRecordBtn}
                </button>
              </div>

              {debtKind === 'debt' && (
                <>
                  <div className="sm:col-span-4">
                    <label htmlFor="debt-apr" className="block text-xs font-semibold mb-1">
                      {t.wallet.aprPercentLabel}
                    </label>
                    <input
                      id="debt-apr"
                      type="number"
                      min={0}
                      max={200}
                      step={0.5}
                      value={debtAprRaw}
                      onChange={(e) => setDebtAprRaw(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="debt-min-pay" className="block text-xs font-semibold mb-1">
                      {t.wallet.minMonthlyPaymentLabel}
                    </label>
                    <input
                      id="debt-min-pay"
                      type="text"
                      inputMode="numeric"
                      value={debtMinPayRaw}
                      onChange={(e) => setDebtMinPayRaw(e.target.value)}
                      placeholder="30000"
                      className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="debt-note" className="block text-xs font-semibold mb-1">
                      {t.txModal.noteLabel}
                    </label>
                    <input
                      id="debt-note"
                      type="text"
                      value={debtNote}
                      onChange={(e) => setDebtNote(e.target.value)}
                      placeholder={t.txModal.notePlaceholder}
                      className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  </div>
                </>
              )}
            </form>
            {debtError && <p className="text-xs font-semibold text-rose-600">{debtError}</p>}

            {state.debts.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                {t.wallet.noDebts}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="debt-list">
                {state.debts.map((d) => {
                  const orig = Math.max(d.originalAmount ?? d.amount, d.amount);
                  const paid = d.settled ? orig : Math.max(0, orig - d.amount);
                  const pct = orig > 0 ? Math.min(100, Math.round((paid / orig) * 100)) : 0;
                  const isPaying = payingDebtId === d.id;

                  return (
                    <li key={d.id} className="py-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className={`font-bold text-sm ${
                              d.settled ? 'line-through text-slate-400' : 'text-[#0F1E3D] dark:text-white'
                            }`}
                          >
                            {d.personName} · {d.kind === 'receivable' ? t.wallet.owesYou : t.wallet.youOwe}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {d.note || t.wallet.noNote}
                            {d.kind === 'debt' && d.annualInterestRate !== undefined
                              ? ` · ${tr(t.wallet.aprTag, { rate: d.annualInterestRate })}`
                              : ''}
                            {' · '}
                            {d.settled ? t.wallet.settledLabel : t.wallet.openLabel}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-money tabular-nums font-bold text-sm">
                            {formatMoney(d.amount)}
                          </span>

                          {!d.settled && d.kind === 'debt' && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingDebtId(isPaying ? null : d.id);
                                setPayAmountRaw(String(Math.min(d.amount, d.minimumPayment ?? 25_000)));
                                setPayError(null);
                              }}
                              className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1"
                            >
                              <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                              {t.wallet.payBtn}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onToggleDebtSettled(d.id)}
                            className="min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            {d.settled ? t.wallet.reopenBtn : t.wallet.markSettledBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDebt(d.id)}
                            aria-label={`${t.common.delete} ${d.personName}`}
                            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {d.kind === 'debt' && orig > 0 && (
                        <div className="space-y-1">
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-[11px] font-money tabular-nums text-slate-500 dark:text-slate-400">
                            {tr(t.wallet.paidProgressLabel, {
                              paid: formatMoney(paid),
                              total: formatMoney(orig),
                              pct,
                            })}
                          </p>
                        </div>
                      )}

                      {isPaying && !d.settled && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${t.wallet.payBtn} ${d.personName}`}
                            placeholder={t.wallet.payAmountPlaceholder}
                            value={payAmountRaw}
                            onChange={(e) => setPayAmountRaw(e.target.value)}
                            className="min-h-[40px] w-40 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                          />
                          <button
                            type="button"
                            onClick={() => handleConfirmDebtPayment(d)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold"
                          >
                            {t.wallet.payConfirmBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPayingDebtId(null);
                              setPayError(null);
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                          >
                            {t.common.cancel}
                          </button>
                          {payError && (
                            <p className="w-full text-xs font-semibold text-rose-600">{payError}</p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <DebtInterestCalculator
            debts={state.debts}
            xp={state.gamification.xp}
            strategyBonusClaimed={Boolean(state.gamification.debtStrategyBonusClaimed)}
            onUpdateDebtTerms={onUpdateDebtTerms}
            onClaimStrategyBonus={onClaimDebtStrategyBonus}
          />
        </div>
      )}
    </div>
  );
}
