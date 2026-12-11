import { useMemo, useState } from 'react';
import {
  AppState,
  CategoryBudget,
  DebtRecord,
  ExpenseCategory,
  RecurringRule,
  Transaction,
  TransactionCategory,
  TransactionType,
  WalletAccount,
  WalletType,
} from '../types/dompet';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  parseIDRInput,
  validateAmount,
} from '../utils/currency';
import { getTodayISO, summarizePeriod } from '../utils/financeMath';
import {
  calculateGlobalBalance,
  calculateWalletBalance,
  evaluateBudgetAlerts,
  getDueRecurringRules,
  getEffectiveWallets,
  getPaydayCycleWindow,
} from '../utils/walletEngine';
import { ParsedCsvRow } from '../utils/csvImporter';
import { useI18n } from '../i18n';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Coins,
  FileSpreadsheet,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { DebtInterestCalculator } from './DebtInterestCalculator';
import { CsvImportModal } from './CsvImportModal';

interface WalletViewProps {
  state: AppState;
  onOpenAddTx: (type: TransactionType) => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (id: string) => void;
  onUpdateBudget: (budget: CategoryBudget) => void;
  onDeleteBudget: (category: ExpenseCategory) => void;
  onUpdateCycleStartDay: (day: number) => void;
  onUpsertWallet: (input: {
    id?: string;
    name: string;
    type: WalletType;
    initialBalanceIdr: number;
    isDefault?: boolean;
  }) => void;
  onDeleteWallet: (walletId: string) => void;
  onTransferBetweenWallets: (input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    feeIdr?: number;
    date: string;
    note?: string;
  }) => { success: boolean; error?: string };
  onUpsertRecurringRule: (
    input: Omit<RecurringRule, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  onToggleRecurringRule: (ruleId: string) => void;
  onDeleteRecurringRule: (ruleId: string) => void;
  onPostRecurringRule: (ruleId: string) => void;
  onImportCsvRows: (
    rows: ParsedCsvRow[],
    options: { walletId: string; skipDuplicates: boolean }
  ) => number;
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
  onDeleteBudget,
  onUpdateCycleStartDay,
  onUpsertWallet,
  onDeleteWallet,
  onTransferBetweenWallets,
  onUpsertRecurringRule,
  onToggleRecurringRule,
  onDeleteRecurringRule,
  onPostRecurringRule,
  onImportCsvRows,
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
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [walletTab, setWalletTab] = useState<'transactions' | 'budgets' | 'debts'>('transactions');

  // Wallet modals state
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletAccount | null>(null);
  const [walletNameInput, setWalletNameInput] = useState('');
  const [walletTypeInput, setWalletTypeInput] = useState<WalletType>('bank');
  const [walletInitRaw, setWalletInitRaw] = useState('0');
  const [walletDefaultInput, setWalletDefaultInput] = useState(false);
  const [walletNotice, setWalletNotice] = useState<string | null>(null);

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [transferAmountRaw, setTransferAmountRaw] = useState('');
  const [transferFeeRaw, setTransferFeeRaw] = useState('0');
  const [transferNote, setTransferNote] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  const [csvModalOpen, setCsvModalOpen] = useState(false);

  // Budget quick editor state
  const [budgetCat, setBudgetCat] = useState<ExpenseCategory>('Snacks & Drinks');
  const [budgetInput, setBudgetInput] = useState('120000');
  const [budgetError, setBudgetError] = useState<string | null>(null);

  // Recurring rules form state
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleType, setRuleType] = useState<TransactionType>('expense');
  const [ruleCategory, setRuleCategory] = useState<TransactionCategory>('Bills & Data');
  const [ruleAmountRaw, setRuleAmountRaw] = useState('');
  const [ruleCadence, setRuleCadence] = useState<'weekly' | 'monthly'>('monthly');
  const [ruleNextDue, setRuleNextDue] = useState(getTodayISO());
  const [ruleWalletId, setRuleWalletId] = useState('');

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
  const wallets = getEffectiveWallets(state);
  const transfers = state.transfers ?? [];
  const balance = calculateGlobalBalance(state);
  const summary = summarizePeriod(state.transactions, period, today);
  const paydayStartDay = state.profile.paydayStartDay ?? 1;
  const cycleWindow = getPaydayCycleWindow(today, paydayStartDay);
  const budgetStatuses = evaluateBudgetAlerts(
    state.budgets,
    state.transactions,
    paydayStartDay,
    today
  );
  const dueRules = getDueRecurringRules(state.recurringRules ?? [], today);

  const allCategories = useMemo(() => [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES], []);
  const walletNameMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w.name])),
    [wallets]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const defaultId = wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id;
    return [...state.transactions]
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (walletFilter !== 'all' && (tx.walletId ?? defaultId) !== walletFilter) return false;
        if (q) {
          const translatedCat = categoryLabel(tx.category);
          const hay = `${tx.note} ${tx.category} ${translatedCat} ${tx.date}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [state.transactions, searchQuery, typeFilter, categoryFilter, walletFilter, wallets, categoryLabel]);

  const openNewWalletModal = () => {
    setEditingWallet(null);
    setWalletNameInput('');
    setWalletTypeInput('ewallet');
    setWalletInitRaw('0');
    setWalletDefaultInput(false);
    setWalletModalOpen(true);
  };

  const openEditWalletModal = (w: WalletAccount) => {
    setEditingWallet(w);
    setWalletNameInput(w.name);
    setWalletTypeInput(w.type);
    setWalletInitRaw(String(w.initialBalanceIdr));
    setWalletDefaultInput(w.isDefault);
    setWalletModalOpen(true);
  };

  const handleSaveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletNameInput.trim()) return;
    const parsedInit = parseIDRInput(walletInitRaw) ?? 0;
    onUpsertWallet({
      id: editingWallet?.id,
      name: walletNameInput.trim(),
      type: walletTypeInput,
      initialBalanceIdr: Math.max(0, parsedInit),
      isDefault: walletDefaultInput,
    });
    setWalletModalOpen(false);
  };

  const openTransferModal = () => {
    setFromWalletId(wallets[0]?.id ?? '');
    setToWalletId(wallets[1]?.id ?? wallets[0]?.id ?? '');
    setTransferAmountRaw('');
    setTransferFeeRaw('0');
    setTransferNote('');
    setTransferError(null);
    setTransferModalOpen(true);
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseIDRInput(transferAmountRaw) ?? 0;
    const fee = parseIDRInput(transferFeeRaw) ?? 0;
    const res = onTransferBetweenWallets({
      fromWalletId,
      toWalletId,
      amount: amt,
      feeIdr: fee,
      date: today,
      note: transferNote.trim(),
    });
    if (!res.success) {
      setTransferError(res.error ?? t.validation.invalidAmount);
      return;
    }
    setTransferModalOpen(false);
  };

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

  const handleSaveRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseIDRInput(ruleAmountRaw);
    const check = validateAmount(amt, 1_000_000_000, t, lang);
    if (!ruleTitle.trim() || !check.valid || amt === null) return;
    onUpsertRecurringRule({
      title: ruleTitle.trim(),
      type: ruleType,
      amount: amt,
      category: ruleCategory,
      walletId: ruleWalletId || wallets[0]?.id,
      cadence: ruleCadence,
      nextDueDate: ruleNextDue || today,
      isNeed: ruleType === 'expense' ? true : undefined,
      active: true,
    });
    setRuleTitle('');
    setRuleAmountRaw('');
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
      {/* Header & Global Balance */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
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
              onClick={() => setCsvModalOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span>{t.ext.importCsvBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAddTx('income')}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t.wallet.addIncome}
            </button>
            <button
              type="button"
              onClick={() => onOpenAddTx('expense')}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {t.wallet.addExpense}
            </button>
          </div>
        </div>

        {/* Multi-Wallet Accounts Strip */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.ext.walletsTitle}</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {wallets.length >= 2 && (
                <button
                  type="button"
                  onClick={openTransferModal}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.ext.transferBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={openNewWalletModal}
                className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#0B1528] text-xs font-bold text-[#0F1E3D] dark:text-white inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.ext.addWalletBtn}</span>
              </button>
            </div>
          </div>

          {walletNotice && (
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{walletNotice}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {wallets.map((w) => {
              const bal = calculateWalletBalance(w.id, wallets, state.transactions, transfers);
              const selected = walletFilter === w.id;
              return (
                <div
                  key={w.id}
                  className={`rounded-2xl p-3 border transition-colors ${
                    selected
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-400'
                      : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setWalletFilter((prev) => (prev === w.id ? 'all' : w.id))}
                      className="text-start min-w-0 flex-1"
                    >
                      <p className="text-xs font-bold text-[#0F1E3D] dark:text-white truncate">
                        {w.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.ext.walletTypes[w.type]}
                        {w.isDefault ? ` · ${t.ext.setDefaultWallet}` : ''}
                      </p>
                      <p className="mt-1 font-money text-sm font-extrabold text-[#0F1E3D] dark:text-emerald-300">
                        {formatMoney(bal)}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditWalletModal(w)}
                        aria-label={`${t.common.edit} ${w.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F1E3D] dark:hover:text-white"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!w.isDefault && wallets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const hasLinkedTx = state.transactions.some((tx) => tx.walletId === w.id);
                            if (hasLinkedTx) {
                              setWalletNotice(t.ext.deleteWalletProtected);
                              setTimeout(() => setWalletNotice(null), 3000);
                              return;
                            }
                            onDeleteWallet(w.id);
                          }}
                          aria-label={`${t.common.delete} ${w.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Period Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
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
                const wName = tx.walletId ? walletNameMap.get(tx.walletId) : undefined;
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
                          {wName ? ` · ${wName}` : ''}
                          {tx.splitItems && tx.splitItems.length > 0
                            ? ` · ${tx.splitItems.length}x`
                            : ''}
                          {tx.linkedExpenseId ? ` · ${t.ext.refundLinkLabel}` : ''}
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
        <div className="space-y-5">
          <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
                  {t.wallet.budgetsTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.wallet.budgetsDesc} ({cycleWindow.startISO} – {cycleWindow.endISO})
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label htmlFor="budget-cycle-day" className="font-semibold text-slate-600 dark:text-slate-300">
                  {t.ext.cycleStartDayLabel}
                </label>
                <input
                  id="budget-cycle-day"
                  type="number"
                  min={1}
                  max={28}
                  value={paydayStartDay}
                  onChange={(e) =>
                    onUpdateCycleStartDay(Math.max(1, Math.min(28, Number(e.target.value) || 1)))
                  }
                  className="w-16 min-h-[38px] px-2.5 py-1 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 font-money font-bold text-center"
                />
              </div>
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
              {budgetStatuses.map((b) => {
                const pct = Math.min(100, b.ratioPercent);
                const over = b.severity === 'over_100';
                const warn80 = b.severity === 'warning_80';
                return (
                  <div
                    key={b.category}
                    className={`p-3.5 rounded-2xl border ${
                      over
                        ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800'
                        : warn80
                        ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800'
                        : 'bg-slate-50 dark:bg-[#0B1528] border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-[#0F1E3D] dark:text-white truncate">
                          {categoryLabel(b.category)}
                        </span>
                        {over && (
                          <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-bold">
                            {t.ext.budgetOver100}
                          </span>
                        )}
                        {warn80 && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-[#0F1E3D] text-[10px] font-bold">
                            {t.ext.budgetWarning80}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-money font-bold ${
                            over
                              ? 'text-rose-600 dark:text-rose-400'
                              : warn80
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {formatMoney(b.spent)} / {formatMoney(b.limitAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteBudget(b.category)}
                          aria-label={`${t.common.delete} ${categoryLabel(b.category)}`}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          over ? 'bg-rose-500' : warn80 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {over
                        ? tr(t.wallet.overLimitBy, { amount: formatMoney(b.spent - b.limitAmount) })
                        : tr(t.wallet.remainingThisMonth, {
                            amount: formatMoney(b.limitAmount - b.spent),
                          })}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recurring Bills & Allowance Rules */}
          <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
                <Repeat className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t.ext.recurringTitle}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.recurringSub}</p>
            </div>

            <form onSubmit={handleSaveRecurring} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label htmlFor="rec-title" className="block text-xs font-semibold mb-1">
                  {t.ext.ruleTitle}
                </label>
                <input
                  id="rec-title"
                  type="text"
                  value={ruleTitle}
                  onChange={(e) => setRuleTitle(e.target.value)}
                  placeholder="Internet"
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rec-type" className="block text-xs font-semibold mb-1">
                  {t.wallet.recordTypeLabel}
                </label>
                <select
                  id="rec-type"
                  value={ruleType}
                  onChange={(e) => {
                    const nt = e.target.value as TransactionType;
                    setRuleType(nt);
                    setRuleCategory(nt === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[6]);
                  }}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                >
                  <option value="expense">{t.txModal.expenseTab}</option>
                  <option value="income">{t.txModal.incomeTab}</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rec-amt" className="block text-xs font-semibold mb-1">
                  {t.txModal.amountLabel}
                </label>
                <input
                  id="rec-amt"
                  type="text"
                  inputMode="numeric"
                  value={ruleAmountRaw}
                  onChange={(e) => setRuleAmountRaw(e.target.value)}
                  placeholder="100000"
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs font-money"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rec-cadence" className="block text-xs font-semibold mb-1">
                  Cadence
                </label>
                <select
                  id="rec-cadence"
                  value={ruleCadence}
                  onChange={(e) => setRuleCadence(e.target.value as 'weekly' | 'monthly')}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                >
                  <option value="monthly">{t.ext.cadenceMonthly}</option>
                  <option value="weekly">{t.ext.cadenceWeekly}</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rec-due" className="block text-xs font-semibold mb-1">
                  {t.ext.nextDueDate}
                </label>
                <input
                  id="rec-due"
                  type="date"
                  value={ruleNextDue}
                  onChange={(e) => setRuleNextDue(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold"
                >
                  {t.ext.addRuleBtn}
                </button>
              </div>
            </form>

            {(state.recurringRules ?? []).length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {(state.recurringRules ?? []).map((rule) => {
                  const isDue = dueRules.some((d) => d.id === rule.id);
                  return (
                    <li
                      key={rule.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#0F1E3D] dark:text-white">
                            {rule.title}
                          </span>
                          {isDue && (
                            <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-[#0F1E3D] text-[10px] font-extrabold">
                              {t.ext.dueBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {categoryLabel(rule.category)} · {rule.cadence === 'weekly' ? t.ext.cadenceWeekly : t.ext.cadenceMonthly} · {t.ext.nextDueDate}: {formatDate(rule.nextDueDate)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-money font-bold text-sm">
                          {rule.type === 'income' ? '+' : '-'}
                          {formatMoney(rule.amount)}
                        </span>
                        {isDue && rule.active && (
                          <button
                            type="button"
                            onClick={() => onPostRecurringRule(rule.id)}
                            className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 text-white font-bold"
                          >
                            {t.ext.postDueBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleRecurringRule(rule.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold inline-flex items-center gap-1"
                        >
                          {rule.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{rule.active ? t.ext.pauseBtn : t.ext.resumeBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecurringRule(rule.id)}
                          aria-label={`${t.common.delete} ${rule.title}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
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

      {/* Wallet Upsert Modal */}
      {walletModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveWallet}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                {editingWallet ? t.common.edit : t.ext.addWalletBtn}
              </h3>
              <button type="button" onClick={() => setWalletModalOpen(false)} aria-label={t.common.close}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label htmlFor="w-name" className="block text-xs font-semibold mb-1">
                {t.ext.walletNameLabel}
              </label>
              <input
                id="w-name"
                type="text"
                value={walletNameInput}
                onChange={(e) => setWalletNameInput(e.target.value)}
                required
                className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="w-type" className="block text-xs font-semibold mb-1">
                  {t.ext.walletTypeLabel}
                </label>
                <select
                  id="w-type"
                  value={walletTypeInput}
                  onChange={(e) => setWalletTypeInput(e.target.value as WalletType)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
                >
                  <option value="cash">{t.ext.walletTypes.cash}</option>
                  <option value="bank">{t.ext.walletTypes.bank}</option>
                  <option value="ewallet">{t.ext.walletTypes.ewallet}</option>
                  <option value="savings">{t.ext.walletTypes.savings}</option>
                </select>
              </div>
              <div>
                <label htmlFor="w-init" className="block text-xs font-semibold mb-1">
                  {t.ext.initialBalanceLabel}
                </label>
                <input
                  id="w-init"
                  type="text"
                  inputMode="numeric"
                  value={walletInitRaw}
                  onChange={(e) => setWalletInitRaw(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={walletDefaultInput}
                onChange={(e) => setWalletDefaultInput(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <span>{t.ext.setDefaultWallet}</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold"
              >
                {t.txModal.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inter-Wallet Transfer Modal */}
      {transferModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleExecuteTransfer}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                {t.ext.transferBtn}
              </h3>
              <button type="button" onClick={() => setTransferModalOpen(false)} aria-label={t.common.close}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tr-from" className="block text-xs font-semibold mb-1">
                  {t.ext.fromWallet}
                </label>
                <select
                  id="tr-from"
                  value={fromWalletId}
                  onChange={(e) => setFromWalletId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tr-to" className="block text-xs font-semibold mb-1">
                  {t.ext.toWallet}
                </label>
                <select
                  id="tr-to"
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tr-amt" className="block text-xs font-semibold mb-1">
                  {t.ext.transferAmount}
                </label>
                <input
                  id="tr-amt"
                  type="text"
                  inputMode="numeric"
                  value={transferAmountRaw}
                  onChange={(e) => setTransferAmountRaw(e.target.value)}
                  placeholder="50000"
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                />
              </div>
              <div>
                <label htmlFor="tr-fee" className="block text-xs font-semibold mb-1">
                  {t.ext.transferFee}
                </label>
                <input
                  id="tr-fee"
                  type="text"
                  inputMode="numeric"
                  value={transferFeeRaw}
                  onChange={(e) => setTransferFeeRaw(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
                />
              </div>
            </div>
            <div>
              <label htmlFor="tr-note" className="block text-xs font-semibold mb-1">
                {t.ext.transferNote}
              </label>
              <input
                id="tr-note"
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
              />
            </div>
            {transferError && <p className="text-xs font-semibold text-rose-600">{transferError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-bold"
              >
                {t.ext.executeTransfer}
              </button>
            </div>
          </form>
        </div>
      )}

      <CsvImportModal
        open={csvModalOpen}
        wallets={wallets}
        existingTransactions={state.transactions}
        onClose={() => setCsvModalOpen(false)}
        onImportRows={onImportCsvRows}
      />
    </div>
  );
}
