import { useState } from 'react';
import { Download, ExternalLink, Sparkles, X } from 'lucide-react';
import { useI18n } from '../i18n';
import {
  UpdateCheckResult,
  formatBytesLabel,
  isTrustedGitHubReleaseAssetUrl,
} from '../services/updateChecker';

interface UpdateNotificationBannerProps {
  updateResult: UpdateCheckResult;
  visible: boolean;
  onDismissLater: () => void;
}

export function UpdateNotificationBanner({
  updateResult,
  visible,
  onDismissLater,
}: UpdateNotificationBannerProps) {
  const { t, tr } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);

  if (!visible || updateResult.status !== 'update_available' || !updateResult.latestVersion) {
    return null;
  }

  const hasTrustedApk = isTrustedGitHubReleaseAssetUrl(updateResult.apkAssetUrl);

  return (
    <>
      <section
        role="status"
        aria-live="polite"
        data-testid="update-notification-banner"
        className="mb-5 rounded-3xl bg-[#0F1E3D] text-white border border-emerald-400/40 p-4 sm:px-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white leading-snug">
              {tr(t.ext.updateBannerHeadline, {
                latest: updateResult.latestVersion,
                current: updateResult.currentVersion,
              })}
            </p>
            {updateResult.releaseName && (
              <p className="text-xs text-slate-300 truncate mt-0.5">
                {updateResult.releaseName}
                {updateResult.publishedAtIso
                  ? ` · ${updateResult.publishedAtIso.slice(0, 10)}`
                  : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="update-view-details-btn"
            onClick={() => setModalOpen(true)}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1528] text-xs font-extrabold whitespace-nowrap"
          >
            {t.ext.updateViewDetailsBtn}
          </button>

          {hasTrustedApk && updateResult.apkAssetUrl ? (
            <a
              href={updateResult.apkAssetUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="update-banner-download-apk-btn"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0B1528] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.ext.downloadApkBtn}</span>
            </a>
          ) : (
            <a
              href={updateResult.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="update-banner-open-release-btn"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{t.ext.openReleaseBtn}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            data-testid="update-later-btn"
            onClick={onDismissLater}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/20 text-slate-200 hover:bg-white/10 text-xs font-semibold whitespace-nowrap"
          >
            {t.ext.updateLaterBtn}
          </button>
        </div>
      </section>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="release-detail-modal-title"
          data-testid="update-detail-modal"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="release-detail-modal-title"
                  className="text-lg font-extrabold text-[#0F1E3D] dark:text-white"
                >
                  {t.ext.updateModalTitle}
                </h3>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  {tr(t.ext.updateVersionCompare, {
                    current: updateResult.currentVersion,
                    latest: updateResult.latestVersion,
                  })}
                </p>
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setModalOpen(false)}
                className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
              {updateResult.releaseName && (
                <p className="font-bold text-[#0F1E3D] dark:text-white">
                  {updateResult.releaseName}
                </p>
              )}
              {updateResult.publishedAtIso && (
                <p className="text-slate-500 dark:text-slate-400">
                  {t.ext.updatePublishedLabel}:{' '}
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {updateResult.publishedAtIso.slice(0, 10)}
                  </span>
                </p>
              )}
              {updateResult.apkSha256 && (
                <p className="text-slate-500 dark:text-slate-400 font-mono break-all">
                  SHA-256: {updateResult.apkSha256}
                </p>
              )}
              {updateResult.releaseNotes && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto whitespace-pre-line text-slate-700 dark:text-slate-200 leading-relaxed">
                  {updateResult.releaseNotes}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  onDismissLater();
                }}
                className="min-h-[42px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t.ext.updateLaterBtn}
              </button>

              <a
                href={updateResult.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>{t.ext.openReleaseBtn}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              {hasTrustedApk && updateResult.apkAssetUrl && (
                <a
                  href={updateResult.apkAssetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t.ext.downloadApkBtn}
                    {updateResult.apkAssetSizeBytes
                      ? ` (${formatBytesLabel(updateResult.apkAssetSizeBytes)})`
                      : ''}
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
