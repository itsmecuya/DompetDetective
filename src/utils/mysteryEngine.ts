import { SupportedLanguage, TranslationDictionary } from '../i18n/types';
import { formatCurrencyLocale, formatTemplate } from '../i18n/localeUtils';
import { en } from '../i18n/translations/en';
import { InvestigationCase, Transaction, TransactionCategory } from '../types/dompet';

/**
 * Computes real detective Money Mystery cases strictly from stored local transactions.
 * Never fabricates numbers or categories.
 * Category identifiers stored on transactions remain canonical English keys;
 * only display strings are translated using the active TranslationDictionary.
 */
export function generateMoneyMysteries(
  transactions: Transaction[],
  t: TranslationDictionary = en,
  lang: SupportedLanguage = 'en',
  privacyMasked = false
): InvestigationCase[] {
  const expenses = transactions.filter((tx) => tx.type === 'expense');
  if (expenses.length === 0) {
    return [];
  }

  const fmt = (amount: number): string =>
    privacyMasked ? 'Rp ••••••' : formatCurrencyLocale(amount, lang);

  const cases: InvestigationCase[] = [];
  const totalExpense = expenses.reduce((sum, tx) => sum + tx.amount, 0);

  const catLabel = (cat: string) =>
    t.categories[cat as TransactionCategory] ?? cat;

  // Aggregate by canonical category identifier
  const byCategory = new Map<string, { total: number; count: number; items: Transaction[] }>();
  for (const tx of expenses) {
    const entry = byCategory.get(tx.category) ?? { total: 0, count: 0, items: [] };
    entry.total += tx.amount;
    entry.count += 1;
    entry.items.push(tx);
    byCategory.set(tx.category, entry);
  }

  // 1. Largest spending category
  const sortedByTotal = [...byCategory.entries()].sort((a, b) => b[1].total - a[1].total);
  if (sortedByTotal.length > 0) {
    const [topCat, topStats] = sortedByTotal[0];
    const displayCat = catLabel(topCat);
    const share = Math.round((topStats.total / totalExpense) * 100);
    cases.push({
      id: `case-largest-${topCat}`,
      title: t.investigate.cases.largestTitle,
      headline: formatTemplate(t.investigate.cases.largestHeadline, {
        category: displayCat,
        amount: fmt(topStats.total),
      }),
      detail: formatTemplate(t.investigate.cases.largestDetail, {
        category: displayCat,
        share,
        count: topStats.count,
      }),
      clueType: 'largest_category',
      amountInvolved: topStats.total,
      potentialMonthlySavings: Math.round(topStats.total * 0.15),
      severity: share >= 45 ? 'alert' : 'clue',
    });
  }

  // 2. Most frequent spending category (if multiple transactions)
  const sortedByCount = [...byCategory.entries()].sort((a, b) => b[1].count - a[1].count);
  if (sortedByCount.length > 0 && sortedByCount[0][1].count >= 2) {
    const [freqCat, freqStats] = sortedByCount[0];
    const displayCat = catLabel(freqCat);
    const avgTicket = Math.round(freqStats.total / freqStats.count);
    cases.push({
      id: `case-frequent-${freqCat}`,
      title: t.investigate.cases.frequentTitle,
      headline: formatTemplate(t.investigate.cases.frequentHeadline, {
        category: displayCat,
        count: freqStats.count,
        avg: fmt(avgTicket),
      }),
      detail: formatTemplate(t.investigate.cases.frequentDetail, {
        category: displayCat,
        savings: fmt(avgTicket * 4),
      }),
      clueType: 'most_frequent',
      amountInvolved: freqStats.total,
      potentialMonthlySavings: avgTicket * 4,
      severity: 'clue',
    });
  }

  // 3. Small recurring expenses (<= Rp35.000 appearing >= 2 times)
  const smallExpenses = expenses.filter((tx) => tx.amount <= 35_000);
  if (smallExpenses.length >= 2) {
    const smallTotal = smallExpenses.reduce((s, tx) => s + tx.amount, 0);
    cases.push({
      id: 'case-small-leaks',
      title: t.investigate.cases.smallLeaksTitle,
      headline: formatTemplate(t.investigate.cases.smallLeaksHeadline, {
        amount: fmt(smallTotal),
        count: smallExpenses.length,
      }),
      detail: formatTemplate(t.investigate.cases.smallLeaksDetail, {
        threshold: fmt(35_000),
        share: Math.round((smallTotal / totalExpense) * 100),
      }),
      clueType: 'small_recurring',
      amountInvolved: smallTotal,
      potentialMonthlySavings: Math.round(smallTotal * 0.3),
      severity: 'clue',
    });
  }

  // 4. Unusual spending spike (>= 2x median expense)
  if (expenses.length >= 3) {
    const sortedAmounts = expenses.map((e) => e.amount).sort((a, b) => a - b);
    const mid = Math.floor(sortedAmounts.length / 2);
    const median =
      sortedAmounts.length % 2 === 0
        ? (sortedAmounts[mid - 1] + sortedAmounts[mid]) / 2
        : sortedAmounts[mid];
    const largestTx = [...expenses].sort((a, b) => b.amount - a.amount)[0];
    if (largestTx && median > 0 && largestTx.amount >= median * 2) {
      const ratio = (largestTx.amount / median).toFixed(1);
      cases.push({
        id: `case-spike-${largestTx.id}`,
        title: t.investigate.cases.spikeTitle,
        headline: formatTemplate(t.investigate.cases.spikeHeadline, {
          amount: fmt(largestTx.amount),
          label: largestTx.note || catLabel(largestTx.category),
        }),
        detail: formatTemplate(t.investigate.cases.spikeDetail, {
          ratio,
          median: fmt(median),
        }),
        clueType: 'unusual_spike',
        amountInvolved: largestTx.amount,
        severity: 'alert',
      });
    }
  }

  // 5. Spending trend (Needs vs Wants if tagged)
  const taggedWants = expenses.filter((tx) => tx.isNeed === false);
  const taggedNeeds = expenses.filter((tx) => tx.isNeed === true);
  if (taggedWants.length > 0 && taggedNeeds.length > 0) {
    const wantsTotal = taggedWants.reduce((s, t) => s + t.amount, 0);
    const wantsPct = Math.round((wantsTotal / totalExpense) * 100);
    cases.push({
      id: 'case-needs-vs-wants',
      title: t.investigate.cases.needsWantsTitle,
      headline: formatTemplate(t.investigate.cases.needsWantsHeadline, {
        pct: wantsPct,
        amount: fmt(wantsTotal),
      }),
      detail:
        wantsPct > 40
          ? formatTemplate(t.investigate.cases.needsWantsDetailHigh, {
              savings: fmt(Math.round(wantsTotal * 0.2)),
            })
          : t.investigate.cases.needsWantsDetailGood,
      clueType: 'savings_opportunity',
      amountInvolved: wantsTotal,
      potentialMonthlySavings: Math.round(wantsTotal * 0.2),
      severity: wantsPct > 40 ? 'alert' : 'info',
    });
  }

  return cases;
}
