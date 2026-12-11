import { FOUNDER_IDENTITY } from '../founder/founderConfig';

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  content_type?: string;
}

export interface GitHubReleaseApiPayload {
  tag_name?: string;
  name?: string;
  html_url?: string;
  published_at?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

export interface UpdateCheckResult {
  status: 'up_to_date' | 'update_available' | 'no_releases' | 'error';
  currentVersion: string;
  latestVersion: string | null;
  releaseName?: string;
  releaseUrl: string;
  publishedAtIso?: string;
  releaseNotes?: string;
  apkAssetUrl?: string | null;
  apkAssetName?: string | null;
  apkAssetSizeBytes?: number | null;
  apkSha256?: string | null;
  minAndroidSdk?: number;
  checkedAtIso: string;
  fromCache: boolean;
  errorMessage?: string;
}

const CACHE_KEY = 'dompet_detective_update_check_v2';
const SNOOZE_KEY = 'dompet_detective_update_dismiss_v1';
export const UPDATE_CHECK_THROTTLE_MS = 12 * 60 * 60 * 1000; // 12 hours
export const UPDATE_SNOOZE_MS = 24 * 60 * 60 * 1000; // 24 hours
const DEFAULT_MIN_ANDROID_SDK = 26;

export interface SnoozedUpdateRecord {
  version: string;
  snoozedUntilMs: number;
}

export function isValidSemverTag(tag: string | null | undefined): boolean {
  if (!tag || typeof tag !== 'string') return false;
  return /^v?\d+(?:\.\d+){1,2}(?:-[0-9A-Za-z.-]+)?$/.test(tag.trim());
}

export function isPrereleaseTag(tag: string | null | undefined): boolean {
  if (!tag || typeof tag !== 'string') return false;
  return /^v?\d+(?:\.\d+){1,2}-[0-9A-Za-z.-]+$/.test(tag.trim());
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => {
        const parsed = parseInt(n, 10);
        return Number.isFinite(parsed) ? parsed : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isTrustedGitHubReleaseAssetUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const allowedHosts = new Set([
      'github.com',
      'objects.githubusercontent.com',
      'release-assets.githubusercontent.com',
    ]);
    if (!allowedHosts.has(parsed.hostname.toLowerCase())) return false;
    if (parsed.hostname.toLowerCase() === 'github.com') {
      const expectedPrefix = `/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/`.toLowerCase();
      return parsed.pathname.toLowerCase().startsWith(expectedPrefix);
    }
    return parsed.pathname.toLowerCase().includes('.apk');
  } catch {
    return false;
  }
}

export function extractSha256FromText(text: string | undefined | null): string | null {
  if (!text) return null;
  const labeled = text.match(/sha-?256\s*[:=]\s*([0-9a-f]{64})/i);
  if (labeled?.[1]) return labeled[1].toLowerCase();
  const hexMatch = text.match(/\b([0-9a-f]{64})\b/i);
  return hexMatch?.[1] ? hexMatch[1].toLowerCase() : null;
}

export function extractMinAndroidSdkFromText(text: string | undefined | null): number {
  if (!text) return DEFAULT_MIN_ANDROID_SDK;
  const match = text.match(/min(?:Sdk|AndroidSdk)\s*[:=]\s*(\d{2})/i);
  if (!match?.[1]) return DEFAULT_MIN_ANDROID_SDK;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 21 && parsed <= 40 ? parsed : DEFAULT_MIN_ANDROID_SDK;
}

export function formatBytesLabel(bytes: number | null | undefined): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function parseGitHubReleasePayload(
  data: GitHubReleaseApiPayload,
  currentVersion: string = FOUNDER_IDENTITY.appVersion,
  nowIso: string = new Date().toISOString()
): UpdateCheckResult {
  const fallbackReleaseUrl = `${FOUNDER_IDENTITY.githubRepoUrl}/releases`;
  if (!data || typeof data !== 'object') {
    return {
      status: 'error',
      currentVersion,
      latestVersion: null,
      releaseUrl: fallbackReleaseUrl,
      checkedAtIso: nowIso,
      fromCache: false,
      errorMessage: 'Malformed GitHub release payload',
    };
  }

  const rawTag = typeof data.tag_name === 'string' ? data.tag_name.trim() : '';
  if (!isValidSemverTag(rawTag)) {
    return {
      status: 'error',
      currentVersion,
      latestVersion: null,
      releaseUrl: data.html_url || fallbackReleaseUrl,
      checkedAtIso: nowIso,
      fromCache: false,
      errorMessage: 'Invalid or missing release version tag',
    };
  }

  if (data.draft === true || data.prerelease === true || isPrereleaseTag(rawTag)) {
    return {
      status: 'no_releases',
      currentVersion,
      latestVersion: currentVersion,
      releaseName: data.name || rawTag,
      releaseUrl: data.html_url || fallbackReleaseUrl,
      publishedAtIso: data.published_at,
      releaseNotes: '',
      apkAssetUrl: null,
      apkAssetName: null,
      apkAssetSizeBytes: null,
      apkSha256: null,
      minAndroidSdk: DEFAULT_MIN_ANDROID_SDK,
      checkedAtIso: nowIso,
      fromCache: false,
    };
  }

  const latestVersion = rawTag.replace(/^v/i, '');
  const assets = Array.isArray(data.assets) ? data.assets : [];

  const apkAsset =
    assets.find(
      (a) =>
        a.name?.toLowerCase().endsWith('.apk') &&
        isTrustedGitHubReleaseAssetUrl(a.browser_download_url)
    ) ?? null;

  const cmp = compareSemver(latestVersion, currentVersion);
  const bodyNotes = (data.body || '').trim();

  return {
    status: cmp > 0 ? 'update_available' : 'up_to_date',
    currentVersion,
    latestVersion,
    releaseName: data.name || rawTag,
    releaseUrl: data.html_url || fallbackReleaseUrl,
    publishedAtIso: data.published_at,
    releaseNotes: bodyNotes.slice(0, 1200),
    apkAssetUrl: apkAsset ? apkAsset.browser_download_url : null,
    apkAssetName: apkAsset ? apkAsset.name : null,
    apkAssetSizeBytes: apkAsset && Number.isFinite(apkAsset.size) ? apkAsset.size : null,
    apkSha256: extractSha256FromText(bodyNotes),
    minAndroidSdk: extractMinAndroidSdkFromText(bodyNotes),
    checkedAtIso: nowIso,
    fromCache: false,
  };
}

function getStorage(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return null;
}

export function readDismissedUpdate(
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): SnoozedUpdateRecord | null {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(SNOOZE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SnoozedUpdateRecord;
    if (!parsed || typeof parsed.version !== 'string' || typeof parsed.snoozedUntilMs !== 'number') {
      return null;
    }
    if (nowMs >= parsed.snoozedUntilMs) {
      store.removeItem(SNOOZE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function dismissUpdateLater(
  version: string,
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): SnoozedUpdateRecord | null {
  if (!version.trim()) return null;
  const record: SnoozedUpdateRecord = {
    version: version.trim().replace(/^v/i, ''),
    snoozedUntilMs: nowMs + UPDATE_SNOOZE_MS,
  };
  const store = getStorage(storage);
  if (store) {
    try {
      store.setItem(SNOOZE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota issues cleanly
    }
  }
  return record;
}

export function clearUpdateDismissal(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.removeItem(SNOOZE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function shouldShowUpdateNotification(
  result: UpdateCheckResult | null | undefined,
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): boolean {
  if (!result || result.status !== 'update_available' || !result.latestVersion) {
    return false;
  }
  if (compareSemver(result.latestVersion, result.currentVersion) <= 0) {
    return false;
  }
  const dismissed = readDismissedUpdate(nowMs, storage);
  if (!dismissed) return true;
  // Re-notify immediately if a newer version than the snoozed version is released
  return compareSemver(result.latestVersion, dismissed.version) > 0;
}

export function readCachedUpdateResult(
  nowMs: number = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): UpdateCheckResult | null {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCheckResult;
    if (!parsed || !parsed.checkedAtIso || parsed.status === 'error') return null;
    const ageMs = nowMs - Date.parse(parsed.checkedAtIso);
    if (ageMs >= 0 && ageMs < UPDATE_CHECK_THROTTLE_MS) {
      return { ...parsed, fromCache: true };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedResult(
  result: UpdateCheckResult,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
): void {
  if (result.status === 'error') return;
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function getLatestReleasesApiUrl(): string {
  return `https://api.github.com/repos/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/latest`;
}

export async function checkForAppUpdate(
  options: {
    force?: boolean;
    fetchImpl?: typeof fetch;
    nowMs?: number;
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  } = {}
): Promise<UpdateCheckResult> {
  const currentVersion = FOUNDER_IDENTITY.appVersion;
  const fallbackReleaseUrl = `${FOUNDER_IDENTITY.githubRepoUrl}/releases`;
  const fetchFn = options.fetchImpl ?? fetch;
  const nowMs = options.nowMs ?? Date.now();

  if (!options.force) {
    const cached = readCachedUpdateResult(nowMs, options.storage);
    if (cached && cached.currentVersion === currentVersion) {
      return cached;
    }
  }

  const nowIso = new Date(nowMs).toISOString();

  try {
    const response = await fetchFn(getLatestReleasesApiUrl(), {
      headers: { Accept: 'application/vnd.github+json' },
    });

    if (response.status === 404) {
      const noRel: UpdateCheckResult = {
        status: 'no_releases',
        currentVersion,
        latestVersion: currentVersion,
        releaseUrl: fallbackReleaseUrl,
        checkedAtIso: nowIso,
        fromCache: false,
      };
      writeCachedResult(noRel, options.storage);
      return noRel;
    }

    if (!response.ok) {
      return {
        status: 'error',
        currentVersion,
        latestVersion: null,
        releaseUrl: fallbackReleaseUrl,
        checkedAtIso: nowIso,
        fromCache: false,
        errorMessage: `GitHub API returned HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as GitHubReleaseApiPayload;
    const result = parseGitHubReleasePayload(data, currentVersion, nowIso);
    if (result.status !== 'error') {
      writeCachedResult(result, options.storage);
    }
    return result;
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      latestVersion: null,
      releaseUrl: fallbackReleaseUrl,
      checkedAtIso: nowIso,
      fromCache: false,
      errorMessage: err instanceof Error ? err.message : 'Network error checking releases',
    };
  }
}
