import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSanitizedFeedbackDraft,
  containsSensitiveFinancialTokens,
} from './feedbackPayload';

test('buildSanitizedFeedbackDraft rejects offline, unauthenticated, unconsented, and short messages', () => {
  const base = {
    category: 'bug_report' as const,
    message: 'Calendar filter button clips on narrow screen',
    consentedToSend: true,
    appVersion: '2.0.0',
    language: 'en' as const,
    mode: 'teen' as const,
    isOnline: true,
    authorUid: 'user-123',
    emailVerified: true,
  };

  assert.deepEqual(buildSanitizedFeedbackDraft({ ...base, isOnline: false }), {
    ok: false,
    errorCode: 'OFFLINE',
  });
  assert.deepEqual(buildSanitizedFeedbackDraft({ ...base, authorUid: null }), {
    ok: false,
    errorCode: 'AUTH_REQUIRED',
  });
  assert.deepEqual(buildSanitizedFeedbackDraft({ ...base, emailVerified: false }), {
    ok: false,
    errorCode: 'AUTH_REQUIRED',
  });
  assert.deepEqual(buildSanitizedFeedbackDraft({ ...base, consentedToSend: false }), {
    ok: false,
    errorCode: 'CONSENT_REQUIRED',
  });
  assert.deepEqual(buildSanitizedFeedbackDraft({ ...base, message: 'hi' }), {
    ok: false,
    errorCode: 'MESSAGE_TOO_SHORT',
  });
});

test('buildSanitizedFeedbackDraft emits strictly whitelisted non-PII fields and flags accidental Rupiah hints', () => {
  const clean = buildSanitizedFeedbackDraft({
    category: 'feedback',
    message: 'Dark mode contrast on wallet tabs is great!',
    consentedToSend: true,
    appVersion: '2.0.0',
    language: 'id',
    mode: 'pro',
    isOnline: true,
    authorUid: 'user-456',
    emailVerified: true,
  });

  assert.equal(clean.ok, true);
  if (clean.ok) {
    assert.equal(clean.containsFinancialHint, false);
    assert.deepEqual(Object.keys(clean.draft).sort(), [
      'appVersion',
      'category',
      'consentedToSend',
      'language',
      'message',
      'mode',
    ]);
  }

  assert.equal(containsSensitiveFinancialTokens('My balance shows Rp150.000 incorrectly'), true);
  assert.equal(containsSensitiveFinancialTokens('Card 4111222233334444 failed'), true);
  assert.equal(containsSensitiveFinancialTokens('Export button needs larger touch target'), false);
});
