import { useState } from 'react';
import { AppState, ExpenseCategory } from '../types/dompet';
import { EXPENSE_CATEGORIES, parseIDRInput, validateAmount } from '../utils/currency';
import { getImpulseRemainingMs } from '../utils/detectiveIntelligence';
import { useI18n } from '../i18n';
import { Clock, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';

interface ImpulseVaultSectionProps {
  state: AppState;
  onAddImpulseItem: (input: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    coolHours: 24 | 48 | 72;
    walletId?: string;
  }) => void;
  onResolveImpulseItem: (
    itemId: string,
    decision: 'skipped' | 'bought',
    saveToGoalId?: string
  ) => void;
}

export function ImpulseVaultSection({
  state,
  onAddImpulseItem,
  onResolveImpulseItem,
}: ImpulseVaultSectionProps) {
  const { t, lang, formatMoney, tr, categoryLabel } = useI18n();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Shopping');
  const [amountRaw, setAmountRaw] = useState('75000');
  const [coolHours, setCoolHours] = useState<24 | 48 | 72>(24);
  const [saveToGoalId, setSaveToGoalId] = useState(state.goals[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);

  const items = state.impulseVault ?? [];
  const coolingItems = items.filter((i) => i.status === 'cooling');
  const resolvedItems = items.filter((i) => i.status !== 'cooling').slice(0, 4);

  const handlePark = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseIDRInput(amountRaw);
    const check = validateAmount(parsed, 1_000_000_000, t, lang);
    if (!title.trim() || !check.valid || parsed === null) {
      setError(check.error ?? t.validation.invalidAmount);
      return;
    }
    setError(null);
    onAddImpulseItem({
      title: title.trim(),
      category,
      amount: parsed,
      coolHours,
    });
    setTitle('');
    setAmountRaw('50000');
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" aria-hidden="true" />
            <span>{t.ext.vaultTitle}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.ext.vaultSub}</p>
        </div>
      </div>

      <form onSubmit={handlePark} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-4">
          <label htmlFor="imp-title" className="block text-xs font-semibold mb-1">
            {t.ext.itemName}
          </label>
          <input
            id="imp-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Wireless Earbuds"
            className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="imp-cat" className="block text-xs font-semibold mb-1">
            {t.txModal.categoryLabel}
          </label>
          <select
            id="imp-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="imp-amt" className="block text-xs font-semibold mb-1">
            {t.txModal.amountLabel}
          </label>
          <input
            id="imp-amt"
            type="text"
            inputMode="numeric"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-sm font-money"
          />
        </div>
        <div className="sm:col-span-1">
          <label htmlFor="imp-hours" className="block text-xs font-semibold mb-1">
            {t.ext.coolPeriod}
          </label>
          <select
            id="imp-hours"
            value={coolHours}
            onChange={(e) => setCoolHours(Number(e.target.value) as 24 | 48 | 72)}
            className="w-full min-h-[42px] px-2 py-2 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs font-bold"
          >
            <option value={24}>24h</option>
            <option value={48}>48h</option>
            <option value={72}>72h</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-xs font-extrabold"
          >
            {t.ext.parkBtn}
          </button>
        </div>
      </form>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

      {state.goals.length > 0 && coolingItems.length > 0 && (
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="imp-goal-target" className="font-semibold text-slate-600 dark:text-slate-300">
            {t.ext.saveToGoalLabel}:
          </label>
          <select
            id="imp-goal-target"
            value={saveToGoalId}
            onChange={(e) => setSaveToGoalId(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs"
          >
            <option value="">{t.ext.noneOption}</option>
            {state.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {coolingItems.length > 0 && (
        <ul className="space-y-2.5">
          {coolingItems.map((item) => {
            const remMs = getImpulseRemainingMs(item);
            const remHours = Math.ceil(remMs / 3_600_000);
            return (
              <li
                key={item.id}
                className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-sm text-[#0F1E3D] dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {categoryLabel(item.category)} · <span className="font-money font-bold">{formatMoney(item.amount)}</span> ·{' '}
                    {remMs === 0 ? t.ext.readyToDecide : tr(t.ext.hoursLeft, { hours: remHours })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onResolveImpulseItem(item.id, 'skipped', saveToGoalId || undefined)
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.ext.resistSaveBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveImpulseItem(item.id, 'bought')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.ext.buyAnywayBtn}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {resolvedItems.length > 0 && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
          {resolvedItems.map((item) => (
            <span
              key={item.id}
              className={`px-3 py-1 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 ${
                item.status === 'skipped'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {item.title} · {item.status === 'skipped' ? t.ext.resistedStatus : t.ext.boughtStatus}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
