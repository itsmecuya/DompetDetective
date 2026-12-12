import { SupportedLanguage, TranslationDictionary } from '../i18n/types';
import { formatCurrencyLocale, formatTemplate } from '../i18n/localeUtils';
import { en } from '../i18n/translations/en';
import { TransactionCategory, TransactionType } from '../types/dompet';

export const EXPENSE_CATEGORIES = [
  'Snacks & Drinks',
  'Food & Meals',
  'Transport',
  'School & Books',
  'Games & Hobbies',
  'Shopping',
  'Bills & Data',
  'Savings Transfer',
  'Other Expense',
] as const;

export const INCOME_CATEGORIES = [
  'Allowance',
  'Pocket Money',
  'Gift & Bonus',
  'Part-Time & Freelance',
  'Mini Business',
  'Salary',
  'Other Income',
] as const;

export function formatIDR(amount: number): string {
  if (!Number.isFinite(amount)) {
    return 'Rp0';
  }
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatIDRCompact(amount: number): string {
  if (!Number.isFinite(amount)) {
    return 'Rp0';
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  }
  if (abs >= 10_000) {
    return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  }
  return formatIDR(amount);
}

export function parseIDRInput(raw: string): number | null {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return null;
  const num = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateAmount(
  amount: number | null,
  maxAllowed = 1_000_000_000,
  t: TranslationDictionary = en,
  lang: SupportedLanguage = 'en'
): ValidationResult {
  if (amount === null || !Number.isFinite(amount)) {
    return { valid: false, error: t.validation.invalidAmount };
  }
  if (amount <= 0) {
    return { valid: false, error: t.validation.amountPositive };
  }
  if (!Number.isInteger(amount)) {
    return { valid: false, error: t.validation.wholeRupiah };
  }
  if (amount > maxAllowed) {
    return {
      valid: false,
      error: formatTemplate(t.validation.amountMax, {
        max: formatCurrencyLocale(maxAllowed, lang),
      }),
    };
  }
  return { valid: true };
}

export function validateTransactionInput(
  input: {
    type: TransactionType;
    amount: number | null;
    category: TransactionCategory;
    note: string;
    date: string;
  },
  t: TranslationDictionary = en,
  lang: SupportedLanguage = 'en'
): ValidationResult {
  const amtCheck = validateAmount(input.amount, 1_000_000_000, t, lang);
  if (!amtCheck.valid) return amtCheck;

  if (!input.category) {
    return { valid: false, error: t.validation.selectCategory };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { valid: false, error: t.validation.invalidDate };
  }
  if (input.note.trim().length > 120) {
    return { valid: false, error: t.validation.noteTooLong };
  }
  return { valid: true };
}

export function validateGoalInput(
  input: {
    name: string;
    targetAmount: number | null;
    currentAmount: number | null;
  },
  t: TranslationDictionary = en,
  lang: SupportedLanguage = 'en'
): ValidationResult {
  const trimmed = input.name.trim();
  if (trimmed.length < 2) {
    return { valid: false, error: t.validation.goalNameShort };
  }
  if (trimmed.length > 50) {
    return { valid: false, error: t.validation.goalNameLong };
  }
  const targetCheck = validateAmount(input.targetAmount, 1_000_000_000, t, lang);
  if (!targetCheck.valid) {
    return { valid: false, error: targetCheck.error || t.validation.invalidAmount };
  }
  if (input.currentAmount !== null && input.currentAmount < 0) {
    return { valid: false, error: t.validation.negativeSavings };
  }
  return { valid: true };
}

export function validateGoalMilestones(
  milestones: ReadonlyArray<{ title: string; targetAmount: number | null }>,
  goalTargetAmount: number,
  t: TranslationDictionary = en,
  lang: SupportedLanguage = 'en'
): ValidationResult {
  if (milestones.length === 0) {
    return { valid: false, error: t.ext.milestoneEmptyCustomErr };
  }
  const seenAmounts = new Set<number>();
  for (const m of milestones) {
    const cleanTitle = m.title.trim();
    if (cleanTitle.length < 1 || cleanTitle.length > 40) {
      return { valid: false, error: t.ext.milestoneTitleRequiredErr };
    }
    const amtCheck = validateAmount(m.targetAmount, 1_000_000_000, t, lang);
    if (!amtCheck.valid || m.targetAmount === null) {
      return { valid: false, error: amtCheck.error || t.validation.invalidAmount };
    }
    if (m.targetAmount > goalTargetAmount) {
      return {
        valid: false,
        error: formatTemplate(t.ext.milestoneExceedsTargetErr, {
          max: formatCurrencyLocale(goalTargetAmount, lang),
        }),
      };
    }
    const rounded = Math.round(m.targetAmount);
    if (seenAmounts.has(rounded)) {
      return { valid: false, error: t.ext.milestoneDuplicateErr };
    }
    seenAmounts.add(rounded);
  }
  return { valid: true };
}
