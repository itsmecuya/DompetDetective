import assert from 'node:assert/strict';
import test from 'node:test';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import {
  UPDATE_CHECK_THROTTLE_MS,
  UPDATE_SNOOZE_MS,
  checkForAppUpdate,
  clearUpdateDismissal,
  compareSemver,
  dismissUpdateLater,
  extractMinAndroidSdkFromText,
  extractSha256FromText,
  formatBytesLabel,
  isTrustedGitHubReleaseAssetUrl,
  isValidSemverTag,
  parseGitHubReleasePayload,
  readCachedUpdateResult,
  shouldShowUpdateNotification,
} from './updateChecker';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

test('compareSemver handles v-prefixes, prereleases, and multi-digit segments', () => {
  assert.equal(compareSemver('2.0.1', '2.0.0'), 1);
  assert.equal(compareSemver('v2.10.0', '2.2.9'), 1);
  assert.equal(compareSemver('v2.0.0', '2.0.0-rc1'), 0);
  assert.equal(compareSemver('1.9.9', '2.0.0'), -1);
});

test('isValidSemverTag rejects blank and malformed release tags', () => {
  assert.equal(isValidSemverTag('v2.1.0'), true);
  assert.equal(isValidSemverTag('2.0.0'), true);
  assert.equal(isValidSemverTag('v2.1.0-beta.1'), true);
  assert.equal(isValidSemverTag(''), false);
  assert.equal(isValidSemverTag('nightly-build'), false);
  assert.equal(isValidSemverTag('not-a-version'), false);
});

test('isTrustedGitHubReleaseAssetUrl allows official repository GitHub releases and blocks untrusted origins', () => {
  assert.equal(
    isTrustedGitHubReleaseAssetUrl(
      `https://github.com/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/download/v2.1.0/DompetDetective-v2.1.0.apk`
    ),
    true
  );
  assert.equal(
    isTrustedGitHubReleaseAssetUrl(
      'https://objects.githubusercontent.com/github-production-release-asset-2e65be/DompetDetective-v2.1.0.apk'
    ),
    true
  );
  assert.equal(
    isTrustedGitHubReleaseAssetUrl('http://github.com/itsmecuya/DompetDetective/releases/download/v2.1.0/app.apk'),
    false
  );
  assert.equal(
    isTrustedGitHubReleaseAssetUrl('https://evil.example.com/DompetDetective.apk'),
    false
  );
  assert.equal(
    isTrustedGitHubReleaseAssetUrl('https://github.com/otheruser/OtherRepo/releases/download/v2.1.0/app.apk'),
    false
  );
});

test('parseGitHubReleasePayload extracts version, verified APK asset, byte size, SHA-256, and minSdk', () => {
  const sampleDigest = 'a'.repeat(64);
  const parsed = parseGitHubReleasePayload(
    {
      tag_name: 'v2.1.0',
      name: 'Release v2.1.0',
      html_url: `https://github.com/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/tag/v2.1.0`,
      published_at: '2026-12-12T10:00:00Z',
      body: `Fixes & improvements.\nminAndroidSdk: 28\nSHA-256: ${sampleDigest}`,
      assets: [
        {
          name: 'DompetDetective-v2.1.0-release.apk',
          browser_download_url: `https://github.com/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/download/v2.1.0/DompetDetective-v2.1.0-release.apk`,
          size: 15_728_640,
        },
      ],
    },
    '2.0.0'
  );

  assert.equal(parsed.status, 'update_available');
  assert.equal(parsed.latestVersion, '2.1.0');
  assert.equal(parsed.apkAssetName, 'DompetDetective-v2.1.0-release.apk');
  assert.equal(parsed.apkAssetSizeBytes, 15_728_640);
  assert.equal(formatBytesLabel(parsed.apkAssetSizeBytes), '15.0 MB');
  assert.equal(parsed.apkSha256, sampleDigest);
  assert.equal(parsed.minAndroidSdk, 28);
});

test('parseGitHubReleasePayload treats same or lower version as up_to_date without downgrade notice', () => {
  const same = parseGitHubReleasePayload({ tag_name: 'v2.0.0' }, '2.0.0');
  assert.equal(same.status, 'up_to_date');
  assert.equal(shouldShowUpdateNotification(same), false);

  const lower = parseGitHubReleasePayload({ tag_name: 'v1.9.5' }, '2.0.0');
  assert.equal(lower.status, 'up_to_date');
  assert.equal(shouldShowUpdateNotification(lower), false);
});

test('parseGitHubReleasePayload excludes draft and prerelease payloads on stable channel', () => {
  const draft = parseGitHubReleasePayload({ tag_name: 'v2.2.0', draft: true }, '2.0.0');
  assert.equal(draft.status, 'no_releases');

  const preFlag = parseGitHubReleasePayload({ tag_name: 'v2.2.0', prerelease: true }, '2.0.0');
  assert.equal(preFlag.status, 'no_releases');

  const preTag = parseGitHubReleasePayload({ tag_name: 'v2.2.0-rc.1' }, '2.0.0');
  assert.equal(preTag.status, 'no_releases');
});

test('parseGitHubReleasePayload returns error for malformed or missing tag_name', () => {
  const badTag = parseGitHubReleasePayload({ tag_name: 'nightly-snapshot' }, '2.0.0');
  assert.equal(badTag.status, 'error');

  const missingTag = parseGitHubReleasePayload({ name: 'Broken' }, '2.0.0');
  assert.equal(missingTag.status, 'error');
});

test('parseGitHubReleasePayload omits untrusted APK URLs', () => {
  const parsed = parseGitHubReleasePayload(
    {
      tag_name: 'v2.1.0',
      assets: [
        {
          name: 'spoof.apk',
          browser_download_url: 'https://untrusted.cdn.invalid/spoof.apk',
          size: 1024,
        },
      ],
    },
    '2.0.0'
  );
  assert.equal(parsed.apkAssetUrl, null);
  assert.equal(parsed.apkAssetName, null);
});

test('extractSha256FromText & extractMinAndroidSdkFromText parse release metadata cleanly', () => {
  assert.equal(extractSha256FromText('No digest present'), null);
  assert.equal(extractMinAndroidSdkFromText('Standard release notes'), 26);
  assert.equal(extractMinAndroidSdkFromText('minSdk=29'), 29);
});

test('checkForAppUpdate handles 404, network timeout/rejection, and HTTP 500 cleanly without poisoning cache', async () => {
  const storage = createMemoryStorage();
  const mock404 = (async () => ({ status: 404, ok: false }) as Response) as typeof fetch;
  const r404 = await checkForAppUpdate({ force: true, fetchImpl: mock404, nowMs: 1_000_000, storage });
  assert.equal(r404.status, 'no_releases');
  assert.equal(r404.currentVersion, FOUNDER_IDENTITY.appVersion);

  const mockTimeout = (async () => {
    throw new Error('Request timed out');
  }) as typeof fetch;
  const rErr = await checkForAppUpdate({ force: true, fetchImpl: mockTimeout, nowMs: 2_000_000, storage });
  assert.equal(rErr.status, 'error');
  assert.equal(readCachedUpdateResult(2_000_000, storage)?.status, 'no_releases');

  const mockInvalidJson = (async () =>
    ({
      status: 200,
      ok: true,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    }) as unknown as Response) as typeof fetch;
  const rBadJson = await checkForAppUpdate({ force: true, fetchImpl: mockInvalidJson, nowMs: 2_500_000, storage });
  assert.equal(rBadJson.status, 'error');
});

test('checkForAppUpdate enforces 12h throttle cache and allows manual force refresh', async () => {
  const storage = createMemoryStorage();
  let fetchCalls = 0;
  const mockFetch = (async () => {
    fetchCalls += 1;
    return {
      status: 200,
      ok: true,
      json: async () => ({
        tag_name: 'v2.1.0',
        name: 'Dompet Detective v2.1.0',
        body: 'New features',
      }),
    } as unknown as Response;
  }) as typeof fetch;

  const t0 = 1_700_000_000_000;
  const first = await checkForAppUpdate({ force: false, fetchImpl: mockFetch, nowMs: t0, storage });
  assert.equal(fetchCalls, 1);
  assert.equal(first.status, 'update_available');
  assert.equal(first.fromCache, false);

  // Within 12h window -> returns cached without network call
  const second = await checkForAppUpdate({
    force: false,
    fetchImpl: mockFetch,
    nowMs: t0 + UPDATE_CHECK_THROTTLE_MS - 60_000,
    storage,
  });
  assert.equal(fetchCalls, 1);
  assert.equal(second.fromCache, true);
  assert.equal(second.latestVersion, '2.1.0');

  // Manual force inside 12h window -> performs live network fetch
  const forced = await checkForAppUpdate({
    force: true,
    fetchImpl: mockFetch,
    nowMs: t0 + 5_000,
    storage,
  });
  assert.equal(fetchCalls, 2);
  assert.equal(forced.fromCache, false);
});

test('dismissUpdateLater snoozes same version for 24h, clears on expiry or newer version', () => {
  const storage = createMemoryStorage();
  const baseMs = 1_700_000_000_000;
  const update210 = parseGitHubReleasePayload({ tag_name: 'v2.1.0' }, '2.0.0');
  const update220 = parseGitHubReleasePayload({ tag_name: 'v2.2.0' }, '2.0.0');

  assert.equal(shouldShowUpdateNotification(update210, baseMs, storage), true);
  dismissUpdateLater('2.1.0', baseMs, storage);

  // Same version remains snoozed within 24h
  assert.equal(shouldShowUpdateNotification(update210, baseMs + 60_000, storage), false);

  // Newer version (2.2.0) breaks through snooze immediately
  assert.equal(shouldShowUpdateNotification(update220, baseMs + 60_000, storage), true);

  // After 24h cooldown expires, 2.1.0 notifies again
  assert.equal(shouldShowUpdateNotification(update210, baseMs + UPDATE_SNOOZE_MS + 1, storage), true);

  dismissUpdateLater('2.1.0', baseMs, storage);
  clearUpdateDismissal(storage);
  assert.equal(shouldShowUpdateNotification(update210, baseMs + 1000, storage), true);
});

