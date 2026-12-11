import { AppState } from '../types/dompet';

export type FounderChannelCategory = 'social' | 'website' | 'support' | 'contact';

export interface SocialChannel {
  id:
    | 'github'
    | 'instagram'
    | 'tiktok'
    | 'youtube'
    | 'website'
    | 'saweria'
    | 'trakteer'
    | 'whatsapp';
  category: FounderChannelCategory;
  label: string;
  handle: string;
  url: string;
}

export const FOUNDER_IDENTITY = {
  founderName: 'SURYA ALFARIZKY',
  displayName: 'Surya Alfarizky',
  locationLabel: 'Bandar Lampung, Indonesia',
  brandHandle: 'ITSME.CUYA',
  githubHandle: '@itsmecuya',
  githubUrl: 'https://github.com/itsmecuya',
  githubRepoUrl: 'https://github.com/itsmecuya/DompetDetective',
  repoOwner: 'itsmecuya',
  repoName: 'DompetDetective',
  instagramHandle: '@itsme.cuya',
  instagramUrl: 'https://www.instagram.com/itsme.cuya',
  tiktokHandle: '@itsme.cuya',
  tiktokUrl: 'https://www.tiktok.com/@itsme.cuya',
  youtubeHandle: '@ITSME-CUYA',
  youtubeUrl: 'https://youtube.com/@ITSME-CUYA',
  websiteDisplay: 'itsmecuya.vercel.app',
  websiteUrl: 'https://itsmecuya.vercel.app/',
  saweriaUrl: 'https://saweria.co/halocuya',
  trakteerUrl: 'https://trakteer.id/itsme.cuya',
  whatsappDisplay: '08172300004',
  whatsappUrl:
    'https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0',
  role: 'Founder & Creator',
  productName: 'DOMPET DETECTIVE',
  tagline: 'Misi Kecil, Keuangan Lebih Pintar!',
  developmentYear: 2026,
  appVersion: '2.0.0',
  copyrightNotice: '© 2026 SURYA ALFARIZKY',
} as const;

export const FOUNDER_SOCIAL_CHANNELS: readonly SocialChannel[] = [
  {
    id: 'github',
    category: 'social',
    label: 'GitHub',
    handle: FOUNDER_IDENTITY.githubHandle,
    url: FOUNDER_IDENTITY.githubUrl,
  },
  {
    id: 'instagram',
    category: 'social',
    label: 'Instagram',
    handle: FOUNDER_IDENTITY.instagramHandle,
    url: FOUNDER_IDENTITY.instagramUrl,
  },
  {
    id: 'tiktok',
    category: 'social',
    label: 'TikTok',
    handle: FOUNDER_IDENTITY.tiktokHandle,
    url: FOUNDER_IDENTITY.tiktokUrl,
  },
  {
    id: 'youtube',
    category: 'social',
    label: 'YouTube',
    handle: FOUNDER_IDENTITY.youtubeHandle,
    url: FOUNDER_IDENTITY.youtubeUrl,
  },
];

export const FOUNDER_WEBSITE_CHANNEL: SocialChannel = {
  id: 'website',
  category: 'website',
  label: 'Website',
  handle: FOUNDER_IDENTITY.websiteDisplay,
  url: FOUNDER_IDENTITY.websiteUrl,
};

export const FOUNDER_DONATION_CHANNELS: readonly SocialChannel[] = [
  {
    id: 'saweria',
    category: 'support',
    label: 'Saweria',
    handle: 'saweria.co/halocuya',
    url: FOUNDER_IDENTITY.saweriaUrl,
  },
  {
    id: 'trakteer',
    category: 'support',
    label: 'Trakteer',
    handle: 'trakteer.id/itsme.cuya',
    url: FOUNDER_IDENTITY.trakteerUrl,
  },
];

export const FOUNDER_CONTACT_CHANNELS: readonly SocialChannel[] = [
  {
    id: 'whatsapp',
    category: 'contact',
    label: 'WhatsApp',
    handle: FOUNDER_IDENTITY.whatsappDisplay,
    url: FOUNDER_IDENTITY.whatsappUrl,
  },
];


export const QRIS_CONFIG = {
  recipientName: 'PapSky',
  ownerName: FOUNDER_IDENTITY.founderName,
  method: 'QRIS',
  nmid: 'ID1022193763185',
  expectedOriginalFilename: 'qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg',
  candidatePublicPaths: [
    '/qris/qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg',
    '/qris/qris_papsky.jpeg',
    '/qris/qris_papsky.jpg',
    '/qris/qris_papsky.png',
  ],
} as const;

export const SUPPORT_SNOOZE_DURATION_MS = 3 * 24 * 60 * 60 * 1000; // 3 days cooldown
export const SUPPORT_PROMPT_COOLDOWN_MS = 24 * 60 * 60 * 1000; // at most 1 gentle prompt / 24h

export interface SupportPreferences {
  dismissedPermanently: boolean;
  snoozedUntilEpochMs: number;
  lastShownEpochMs: number;
}

export const DEFAULT_SUPPORT_PREFERENCES: SupportPreferences = {
  dismissedPermanently: false,
  snoozedUntilEpochMs: 0,
  lastShownEpochMs: 0,
};

/**
 * Pure, deterministic evaluator enforcing ethical voluntary support prompt rules:
 * - Never shown on onboarding or on first launch with low activity
 * - Respects "Don't show again" permanently
 * - Respects "Maybe later" snooze cooldown
 * - Limits frequency so users are never nagged or guilted
 */
export function shouldShowSupportPrompt(
  state: Pick<AppState, 'profile' | 'transactions' | 'gamification'> & {
    supportPreferences?: SupportPreferences;
  },
  nowEpochMs: number = Date.now()
): boolean {
  if (!state.profile.onboarded) return false;

  const prefs = state.supportPreferences ?? DEFAULT_SUPPORT_PREFERENCES;
  if (prefs.dismissedPermanently) return false;
  if (prefs.snoozedUntilEpochMs > nowEpochMs) return false;
  if (prefs.lastShownEpochMs > 0 && nowEpochMs - prefs.lastShownEpochMs < SUPPORT_PROMPT_COOLDOWN_MS) {
    return false;
  }

  // Require real usage beyond seeded demo / first launch before ever showing a gentle invitation
  const userRealTransactions = state.transactions.filter((tx) => !tx.isDemo).length;
  const completedMissionsCount = state.gamification.missions.filter((m) => m.claimed).length;
  const completedQuizzesCount = state.gamification.completedQuizIds.length;

  return userRealTransactions >= 2 || completedMissionsCount + completedQuizzesCount >= 2;
}

export function applySupportSnooze(
  prefs: SupportPreferences = DEFAULT_SUPPORT_PREFERENCES,
  nowEpochMs: number = Date.now()
): SupportPreferences {
  return {
    ...prefs,
    snoozedUntilEpochMs: nowEpochMs + SUPPORT_SNOOZE_DURATION_MS,
    lastShownEpochMs: nowEpochMs,
  };
}

export function applySupportPermanentDismiss(
  prefs: SupportPreferences = DEFAULT_SUPPORT_PREFERENCES,
  nowEpochMs: number = Date.now()
): SupportPreferences {
  return {
    ...prefs,
    dismissedPermanently: true,
    lastShownEpochMs: nowEpochMs,
  };
}
