import { SupportedLanguage } from '../i18n/types';
import { ExperienceMode } from '../types/dompet';
import { FeedbackReportDraft } from '../founder/founderDashboardArchitecture';

export type FeedbackValidationErrorCode =
  | 'OFFLINE'
  | 'AUTH_REQUIRED'
  | 'CONSENT_REQUIRED'
  | 'MESSAGE_TOO_SHORT';

export type FeedbackBuildResult =
  | {
      ok: true;
      draft: Omit<FeedbackReportDraft, 'id' | 'createdAtIso'>;
      containsFinancialHint: boolean;
    }
  | {
      ok: false;
      errorCode: FeedbackValidationErrorCode;
    };

/**
 * Checks whether a user-typed feedback message appears to contain Rupiah amounts or
 * long bank/card numbers so the UI can warn them before submission.
 */
export function containsSensitiveFinancialTokens(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) return false;
  if (/(?:^|\b)Rp\s?\d[\d.,]*/i.test(normalized)) return true;
  if (/(?<!\d)\d{10,19}(?!\d)/.test(normalized.replace(/[-\s]/g, ''))) return true;
  return false;
}

/**
 * Pure, deterministic feedback payload builder guaranteeing zero financial PII
 * (no balances, transactions, goals, debts, wallets, or local file paths)
 * and matching Firestore security rules for `/feedback/{feedbackId}`.
 */
export function buildSanitizedFeedbackDraft(params: {
  category: 'feedback' | 'bug_report';
  message: string;
  consentedToSend: boolean;
  appVersion: string;
  language: SupportedLanguage;
  mode: ExperienceMode;
  isOnline: boolean;
  authorUid: string | null | undefined;
  emailVerified: boolean;
}): FeedbackBuildResult {
  if (!params.isOnline) {
    return { ok: false, errorCode: 'OFFLINE' };
  }
  if (!params.authorUid || !params.emailVerified) {
    return { ok: false, errorCode: 'AUTH_REQUIRED' };
  }
  if (!params.consentedToSend) {
    return { ok: false, errorCode: 'CONSENT_REQUIRED' };
  }
  const cleanedMessage = params.message.trim().slice(0, 2000);
  if (cleanedMessage.length < 3) {
    return { ok: false, errorCode: 'MESSAGE_TOO_SHORT' };
  }

  return {
    ok: true,
    containsFinancialHint: containsSensitiveFinancialTokens(cleanedMessage),
    draft: {
      category: params.category === 'bug_report' ? 'bug_report' : 'feedback',
      appVersion: params.appVersion.trim().slice(0, 32) || '1.0.0',
      language: params.language,
      mode: params.mode,
      message: cleanedMessage,
      consentedToSend: true,
    },
  };
}
