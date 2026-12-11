import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOUNDER_CONTACT_CHANNELS,
  FOUNDER_DONATION_CHANNELS,
  FOUNDER_IDENTITY,
  FOUNDER_SOCIAL_CHANNELS,
  FOUNDER_WEBSITE_CHANNEL,
  QRIS_CONFIG,
  SUPPORT_SNOOZE_DURATION_MS,
  applySupportPermanentDismiss,
  applySupportSnooze,
  shouldShowSupportPrompt,
} from './founderConfig';
import {
  FOUNDER_AUTH_POLICY,
  INITIAL_FOUNDER_DASHBOARD_CONTRACT,
  sanitizeOptInAggregatePayload,
} from './founderDashboardArchitecture';
import { createDemoSeedState } from '../data/seedData';

test('Founder & QRIS official identity constants match specification exactly', () => {
  assert.equal(FOUNDER_IDENTITY.founderName, 'SURYA ALFARIZKY');
  assert.equal(FOUNDER_IDENTITY.locationLabel, 'Bandar Lampung, Indonesia');
  assert.equal(FOUNDER_IDENTITY.brandHandle, 'ITSME.CUYA');
  assert.equal(FOUNDER_IDENTITY.role, 'Founder & Creator');
  assert.equal(FOUNDER_IDENTITY.productName, 'DOMPET DETECTIVE');
  assert.equal(FOUNDER_IDENTITY.tagline, 'Misi Kecil, Keuangan Lebih Pintar!');
  assert.equal(FOUNDER_IDENTITY.developmentYear, 2026);
  assert.equal(FOUNDER_IDENTITY.appVersion, '2.0.0');
  assert.equal(FOUNDER_IDENTITY.copyrightNotice, '© 2026 SURYA ALFARIZKY');
  assert.deepEqual(
    FOUNDER_SOCIAL_CHANNELS.map((c) => [c.id, c.url]),
    [
      ['github', 'https://github.com/itsmecuya'],
      ['instagram', 'https://www.instagram.com/itsme.cuya'],
      ['tiktok', 'https://www.tiktok.com/@itsme.cuya'],
      ['youtube', 'https://youtube.com/@ITSME-CUYA'],
    ]
  );
  assert.equal(FOUNDER_WEBSITE_CHANNEL.url, 'https://itsmecuya.vercel.app/');
  assert.deepEqual(
    FOUNDER_DONATION_CHANNELS.map((c) => [c.id, c.url]),
    [
      ['saweria', 'https://saweria.co/halocuya'],
      ['trakteer', 'https://trakteer.id/itsme.cuya'],
    ]
  );
  assert.deepEqual(
    FOUNDER_CONTACT_CHANNELS.map((c) => [c.id, c.url]),
    [
      ['whatsapp', 'https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0'],
    ]
  );
  assert.equal(QRIS_CONFIG.recipientName, 'PapSky');
  assert.equal(QRIS_CONFIG.ownerName, 'SURYA ALFARIZKY');
  assert.equal(QRIS_CONFIG.method, 'QRIS');
  assert.equal(QRIS_CONFIG.nmid, 'ID1022193763185');
});

test('Voluntary support prompt never triggers during onboarding or first launch and respects snooze & permanent dismiss', () => {
  const seed = createDemoSeedState('teen');
  const now = 1_800_000_000_000;

  // Onboarding: never show
  assert.equal(shouldShowSupportPrompt(seed, now), false);

  // Just finished onboarding with only seeded demo transactions: never show
  const onboardedOnly = {
    ...seed,
    profile: { ...seed.profile, onboarded: true },
  };
  assert.equal(shouldShowSupportPrompt(onboardedOnly, now), false);

  // After user records 2 real transactions: eligible to appear gently
  const activeUser = {
    ...onboardedOnly,
    transactions: [
      { ...seed.transactions[0], id: 'real-1', isDemo: false },
      { ...seed.transactions[0], id: 'real-2', isDemo: false },
      ...seed.transactions,
    ],
  };
  assert.equal(shouldShowSupportPrompt(activeUser, now), true);

  // "Nanti saja" snoozes for 3 days
  const snoozedPrefs = applySupportSnooze(undefined, now);
  assert.equal(
    shouldShowSupportPrompt({ ...activeUser, supportPreferences: snoozedPrefs }, now + 60_000),
    false
  );
  assert.equal(
    shouldShowSupportPrompt(
      { ...activeUser, supportPreferences: snoozedPrefs },
      now + SUPPORT_SNOOZE_DURATION_MS + 1000
    ),
    true
  );

  // "Jangan tampilkan lagi" hides permanently even after snooze window passes
  const dismissedPrefs = applySupportPermanentDismiss(snoozedPrefs, now);
  assert.equal(
    shouldShowSupportPrompt(
      { ...activeUser, supportPreferences: dismissedPrefs },
      now + SUPPORT_SNOOZE_DURATION_MS * 10
    ),
    false
  );
});

test('Founder Dashboard architecture enforces server RBAC, zero fake metrics, and strips financial data', () => {
  assert.equal(FOUNDER_AUTH_POLICY.requireServerVerifiedSession, true);
  assert.equal(FOUNDER_AUTH_POLICY.allowUsernameOnlyAuthorization, false);
  assert.equal(FOUNDER_AUTH_POLICY.embedSecretsInClientBundleOrApk, false);

  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.backendStatus, 'not_configured_offline_first');
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.totalUsers, null);
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.dailyActiveUsers, null);
  assert.equal(INITIAL_FOUNDER_DASHBOARD_CONTRACT.monthlyActiveUsers, null);

  const sanitized = sanitizeOptInAggregatePayload({
    anonymousInstallHash: 'hash_123',
    appVersion: '1.0.0',
    language: 'id',
    countryCode: 'ID',
    featureName: 'money_mystery',
    edition: 'free',
    timestampIso: '2026-11-30T00:00:00Z',
    balance: 500000,
    balanceIdr: 500000,
    transactions: [{ amount: 25000 }],
    debts: [{ personName: 'A', amount: 10000 }],
    goals: [{ currentAmount: 100000 }],
    note: 'Private dinner',
  });

  assert.deepEqual(sanitized, {
    anonymousInstallHash: 'hash_123',
    appVersion: '1.0.0',
    language: 'id',
    countryCode: 'ID',
    featureName: 'money_mystery',
    edition: 'free',
    timestampIso: '2026-11-30T00:00:00Z',
  });
});
