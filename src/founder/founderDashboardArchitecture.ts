import { SupportedLanguage } from '../i18n/types';
import { ExperienceMode } from '../types/dompet';

/**
 * Architectural Foundation for the future separate Founder Dashboard.
 *
 * SECURITY & PRIVACY GUARANTEES:
 * 1. No admin credentials, API tokens, or private signing keys are stored in client/APK code.
 * 2. Founder access MUST be verified on the server via OAuth/JWT + RBAC role claims (never username matching).
 * 3. No fabricated/mock dashboard statistics are generated offline.
 * 4. Personal financial data (balances, transactions, goals, debts, receivables, notes)
 *    MUST NEVER be included in aggregate analytics payloads.
 */

export type EditionTier = 'free' | 'pro';

export interface FounderAuthPolicy {
  requireServerVerifiedSession: true;
  requireMfaForAdminActions: true;
  allowUsernameOnlyAuthorization: false;
  embedSecretsInClientBundleOrApk: false;
  rbacRoleRequired: 'founder_admin';
}

export const FOUNDER_AUTH_POLICY: FounderAuthPolicy = {
  requireServerVerifiedSession: true,
  requireMfaForAdminActions: true,
  allowUsernameOnlyAuthorization: false,
  embedSecretsInClientBundleOrApk: false,
  rbacRoleRequired: 'founder_admin',
};

export interface AggregateFounderMetricsContract {
  backendStatus: 'not_configured_offline_first';
  totalUsers: number | null;
  dailyActiveUsers: number | null;
  monthlyActiveUsers: number | null;
  userGrowthPercent30d: number | null;
  languageDistribution: Partial<Record<SupportedLanguage, number>>;
  regionDistribution: Record<string, number>;
  popularFeatures: Record<string, number>;
  appVersionDistribution: Record<string, number>;
  editionDistribution: Record<EditionTier, number | null>;
}

export interface FeedbackReportDraft {
  id: string;
  category: 'feedback' | 'bug_report';
  appVersion: string;
  language: SupportedLanguage;
  mode: ExperienceMode;
  message: string;
  createdAtIso: string;
  consentedToSend: boolean;
}

export interface AppAnnouncement {
  id: string;
  title: string;
  body: string;
  targetMinVersion?: string;
  publishedAtIso: string;
  active: boolean;
}

export interface OptInTelemetryEvent {
  anonymousInstallHash: string;
  appVersion: string;
  language: SupportedLanguage;
  countryCode?: string;
  regionLabel?: string;
  featureName: string;
  edition: EditionTier;
  timestampIso: string;
}

const FORBIDDEN_FINANCIAL_KEYS = new Set([
  'balance',
  'balanceIdr',
  'transactions',
  'amount',
  'amountIdr',
  'debts',
  'receivables',
  'goals',
  'targetAmount',
  'currentAmount',
  'note',
  'notes',
  'personName',
]);

/**
 * Runtime & test privacy boundary guaranteeing no personal financial fields ever enter
 * opt-in aggregate founder analytics payloads.
 */
export function sanitizeOptInAggregatePayload(
  raw: Record<string, unknown>
): Partial<OptInTelemetryEvent> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (FORBIDDEN_FINANCIAL_KEYS.has(key)) continue;
    if (
      key === 'anonymousInstallHash' ||
      key === 'appVersion' ||
      key === 'language' ||
      key === 'countryCode' ||
      key === 'regionLabel' ||
      key === 'featureName' ||
      key === 'edition' ||
      key === 'timestampIso'
    ) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<OptInTelemetryEvent>;
}

export const INITIAL_FOUNDER_DASHBOARD_CONTRACT: AggregateFounderMetricsContract = {
  backendStatus: 'not_configured_offline_first',
  totalUsers: null,
  dailyActiveUsers: null,
  monthlyActiveUsers: null,
  userGrowthPercent30d: null,
  languageDistribution: {},
  regionDistribution: {},
  popularFeatures: {},
  appVersionDistribution: {},
  editionDistribution: { free: null, pro: null },
};
