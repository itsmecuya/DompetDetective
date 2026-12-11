import { AppState } from '../types/dompet';
import {
  computeFinancialDna,
  computeSafeToSpend,
  detectAnomalies,
} from '../utils/detectiveIntelligence';

const SESSION_KEY_STORAGE = 'dompet_detective_byok_session_key';

export interface ZeroPiiCoachPayload {
  mode: AppState['profile']['mode'];
  language: string;
  savingsRatePercent: number;
  needsSharePercent: number;
  safeToSpendStatus: 'healthy' | 'caution' | 'critical';
  dnaOverallScore: number;
  dnaWeakestAxis: string;
  dnaArchetype: string;
  activeGoalCount: number;
  activeDebtCount: number;
  openAnomalyKinds: string[];
  topCategoryRankOrder: string[];
}

export function getSessionAiCoachKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(SESSION_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setSessionAiCoachKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (!clean) {
      window.sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } else {
      window.sessionStorage.setItem(SESSION_KEY_STORAGE, clean);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Builds strictly Zero-Financial-PII aggregate ratio payload for optional BYOK coaching.
 * NEVER includes Rupiah currency numbers, account balances, personal names, notes, or transaction IDs.
 */
export function buildZeroPiiCoachPayload(state: AppState): ZeroPiiCoachPayload {
  const safe = computeSafeToSpend(state);
  const dna = computeFinancialDna(state);
  const anomalies = detectAnomalies(state.transactions, state.dismissedAlerts ?? []);

  const realTxs = state.transactions.filter((t) => !t.isDemo);
  const income = realTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = realTxs.filter((t) => t.type === 'expense');
  const expenseTotal = expenses.reduce((s, t) => s + t.amount, 0);
  const savingsRatePercent =
    income > 0 ? Math.round(((income - expenseTotal) / income) * 100) : 0;

  const needs = expenses.filter((t) => t.isNeed === true).reduce((s, t) => s + t.amount, 0);
  const wants = expenses.filter((t) => t.isNeed === false).reduce((s, t) => s + t.amount, 0);
  const needsSharePercent = needs + wants > 0 ? Math.round((needs / (needs + wants)) * 100) : 50;

  const catCounts = new Map<string, number>();
  for (const tx of expenses) {
    catCounts.set(tx.category, (catCounts.get(tx.category) ?? 0) + tx.amount);
  }
  const topCategoryRankOrder = Array.from(catCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat]) => cat);

  return {
    mode: state.profile.mode,
    language: state.profile.languagePreference ?? 'auto',
    savingsRatePercent,
    needsSharePercent,
    safeToSpendStatus: safe.status,
    dnaOverallScore: dna.overallScore,
    dnaWeakestAxis: dna.weakestAxis,
    dnaArchetype: dna.archetype,
    activeGoalCount: state.goals.filter((g) => g.currentAmount < g.targetAmount).length,
    activeDebtCount: state.debts.filter((d) => d.kind === 'debt' && !d.settled).length,
    openAnomalyKinds: Array.from(new Set(anomalies.map((a) => a.kind))),
    topCategoryRankOrder,
  };
}

export async function requestByokCoachAdvice(params: {
  state: AppState;
  endpointUrl: string;
  model: string;
  apiKey: string;
}): Promise<{ ok: boolean; advice: string; error?: string }> {
  const { state, endpointUrl, model, apiKey } = params;
  if (!state.profile.aiCoach?.enabled) {
    return { ok: false, advice: '', error: 'AI Coach is disabled in settings.' };
  }
  if (!endpointUrl.trim() || !apiKey.trim()) {
    return { ok: false, advice: '', error: 'Missing endpoint URL or session API key.' };
  }

  const zeroPiiSummary = buildZeroPiiCoachPayload(state);
  try {
    const res = await fetch(endpointUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: model.trim() || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You are a concise, educational personal finance coach. Give 2-3 practical habit suggestions based strictly on these anonymous percentage metrics. Do not ask for currency amounts.',
          },
          {
            role: 'user',
            content: JSON.stringify(zeroPiiSummary),
          },
        ],
        max_tokens: 220,
      }),
    });

    if (!res.ok) {
      return { ok: false, advice: '', error: `Endpoint returned HTTP ${res.status}` };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content?.trim() ?? '';
    if (!content) {
      return { ok: false, advice: '', error: 'Empty coach response.' };
    }
    return { ok: true, advice: content };
  } catch (err) {
    return {
      ok: false,
      advice: '',
      error: err instanceof Error ? err.message : 'Network error calling BYOK endpoint.',
    };
  }
}
