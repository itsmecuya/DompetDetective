import { useState } from 'react';
import { AppState, ExpenseCategory } from '../types/dompet';
import { EXPENSE_CATEGORIES, parseIDRInput, validateAmount } from '../utils/currency';
import { isImpulseUnlocked } from '../utils/impulseVault';
import { useI18n } from '../i18n';
import { Check, Clock, Plus, ShoppingBag, Snowflake } from 'lucide-react';

interface ImpulseVaultSectionProps {
  state: AppState;
  onAddImpulseItem: (input: {
    itemName: string;
    amount: number;
    category: ExpenseCategory;
    coolingHours: 24 | 48 | 72;
    goalId?: string;
  }) => void;
  onResolveImpulseItem: (
    itemId: string,
    decision: 'skipped' | 'purchased',
    depositToGoal?: boolean
  ) => void;
}

export function ImpulseVaultSection({
  state,
  onAddImpulseItem,
  onResolveImpulseItem,
}: ImpulseVaultSectionProps) {
  const { t, lang, tr, formatMoney, categoryLabel } = useI18n();
  const p = t.extended.phase36;

  const [itemName, setItemName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Shopping');
  const [coolingHours, setCoolingHours] = useState<24 | 48 | 72>(48);
  const [goalId, setGoalId] = useState(state.goals[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);

  const items = state.impulseVault ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (itemName.trim().length < 2) {
      setError(t.validation.goalNameShort);
      return;
    }
    const parsed = parseIDRInput(amountRaw);
    const check = validateAmount(parsed, 1_000_000_000, t, lang);
    if (!check.valid || parsed === null) {
      setError(check.error ?? t.validation.invalidAmount);
      return;
    }
    setError(null);
    onAddImpulseItem({
      itemName: itemName.trim(),
      amount: parsed,
      category,
      coolingHours,
      goalId: goalId || undefined,
    });
    setItemName('');
    setAmountRaw('');
  };

  return (
    <section
      data-testid="impulse-vault-section"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <Snowflake className="w-5 h-5 text-sky-500 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
            {p.impulseTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{p.impulseSubtitle}</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 items-end"
      >
        <div className="sm:col-span-4">
          <label htmlFor="impulse-name" className="block text-[11px] font-semibold mb-1">
            {p.impulseItemLabel}
          </label>
          <input
            id="impulse-name"
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder={p.impulseItemPlaceholder}
            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="impulse-amount" className="block text-[11px] font-semibold mb-1">
            {t.wallet.amountIdrLabel}
          </label>
          <input
            id="impulse-amount"
            type="text"
            inputMode="numeric"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            placeholder="75000"
            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs font-money"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="impulse-cat" className="block text-[11px] font-semibold mb-1">
            {t.txModal.categoryLabel}
          </label>
          <select
            id="impulse-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full min-h-[40px] px-2 py-1.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-1">
          <label htmlFor="impulse-hours" className="block text-[11px] font-semibold mb-1">
            {p.impulseCooldownLabel}
          </label>
          <select
            id="impulse-hours"
            value={coolingHours}
            onChange={(e) => setCoolingHours(Number(e.target.value) as 24 | 48 | 72)}
            className="w-full min-h-[40px] px-2 py-1.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs font-money"
          >
            <option value={24}>24h</option>
            <option value={48}>48h</option>
            <option value={72}>72h</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{p.impulseAddBtn}</span>
          </button>
        </div>
        {state.goals.length > 0 && (
          <div className="sm:col-span-12 flex items-center gap-2 text-xs">
            <label htmlFor="impulse-goal" className="font-semibold text-slate-500">
              {t.investigate.selectGoalLabel}:
            </label>
            <select
              id="impulse-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs"
            >
              <option value="">—</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {error && <p className="sm:col-span-12 text-xs font-semibold text-rose-600">{error}</p>}
      </form>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{p.impulseEmpty}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.slice(0, 8).map((item) => {
            const ready = isImpulseUnlocked(item);
            const unlockTimeText = new Date(item.unlockAtIso).toLocaleString();
            return (
              <li
                key={item.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-[#0F1E3D] dark:text-white truncate">
                      {item.itemName}
                    </p>
                    <span className="font-money text-xs font-extrabold text-amber-700 dark:text-amber-300">
                      {formatMoney(item.amount)}
                    </span>
                    {item.status !== 'cooling' && (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                          item.status === 'skipped'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {item.status === 'skipped' ? p.impulseSkippedTag : p.impulsePurchasedTag}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {item.status === 'cooling'
                      ? ready
                        ? p.impulseReadyNow
                        : tr(p.impulseCoolingActive, { time: unlockTimeText })
                      : categoryLabel(item.category)}
                  </p>
                </div>

                {item.status === 'cooling' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResolveImpulseItem(item.id, 'skipped', Boolean(item.goalId))}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{p.impulseResistBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveImpulseItem(item.id, 'purchased', false)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{p.impulseBoughtBtn}</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
