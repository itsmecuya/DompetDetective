import { FOUNDER_IDENTITY } from '../founder/founderConfig';

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  content_type?: string;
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
  checkedAtIso: string;
  fromCache: boolean;
  errorMessage?: string;
}

const CACHE_KEY = 'dompet_detective_update_check_v1';
const CHECK_THROTTLE_MS = 12 * 60 * 60 * 1000; // 12 hours

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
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

function readCachedResult(): UpdateCheckResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCheckResult;
    if (!parsed || !parsed.checkedAtIso) return null;
    const ageMs = Date.now() - Date.parse(parsed.checkedAtIso);
    if (ageMs >= 0 && ageMs < CHECK_THROTTLE_MS) {
      return { ...parsed, fromCache: true };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedResult(result: UpdateCheckResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function getLatestReleasesApiUrl(): string {
  return `https://api.github.com/repos/${FOUNDER_IDENTITY.repoOwner}/${FOUNDER_IDENTITY.repoName}/releases/latest`;
}

export async function checkForAppUpdate(options: { force?: boolean } = {}): Promise<UpdateCheckResult> {
  const currentVersion = FOUNDER_IDENTITY.appVersion;
  const fallbackReleaseUrl = `${FOUNDER_IDENTITY.githubRepoUrl}/releases`;

  if (!options.force) {
    const cached = readCachedResult();
    if (cached && cached.currentVersion === currentVersion) {
      return cached;
    }
  }

  const nowIso = new Date().toISOString();

  try {
    const response = await fetch(getLatestReleasesApiUrl(), {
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
      writeCachedResult(noRel);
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

    const data = (await response.json()) as {
      tag_name?: string;
      name?: string;
      html_url?: string;
      published_at?: string;
      body?: string;
      assets?: GitHubReleaseAsset[];
    };

    const tag = (data.tag_name ?? currentVersion).trim();
    const latestVersion = tag.replace(/^v/i, '');
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkAsset = assets.find((a) => a.name?.toLowerCase().endsWith('.apk')) ?? null;

    const cmp = compareSemver(latestVersion, currentVersion);
    const result: UpdateCheckResult = {
      status: cmp > 0 ? 'update_available' : 'up_to_date',
      currentVersion,
      latestVersion,
      releaseName: data.name || tag,
      releaseUrl: data.html_url || fallbackReleaseUrl,
      publishedAtIso: data.published_at,
      releaseNotes: (data.body || '').slice(0, 1200),
      apkAssetUrl: apkAsset?.browser_download_url ?? null,
      apkAssetName: apkAsset?.name ?? null,
      checkedAtIso: nowIso,
      fromCache: false,
    };

    writeCachedResult(result);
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
