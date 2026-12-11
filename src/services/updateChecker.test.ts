import assert from 'node:assert/strict';
import test from 'node:test';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import {
  checkForAppUpdate,
  compareSemver,
  extractMinAndroidSdkFromText,
  extractSha256FromText,
  formatBytesLabel,
  isTrustedGitHubReleaseAssetUrl,
  parseGitHubReleasePayload,
} from './updateChecker';

test('compareSemver handles v-prefixes, prereleases, and multi-digit segments', () => {
  assert.equal(compareSemver('2.0.1', '2.0.0'), 1);
  assert.equal(compareSemver('v2.10.0', '2.2.9'), 1);
  assert.equal(compareSemver('v2.0.0', '2.0.0-rc1'), 0);
  assert.equal(compareSemver('1.9.9', '2.0.0'), -1);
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

test('checkForAppUpdate handles 404 (no published releases yet) gracefully', async () => {
  const mockFetch = (async () =>
    ({
      status: 404,
      ok: false,
    }) as Response) as typeof fetch;

  const result = await checkForAppUpdate({ force: true, fetchImpl: mockFetch });
  assert.equal(result.status, 'no_releases');
  assert.equal(result.currentVersion, FOUNDER_IDENTITY.appVersion);
});
