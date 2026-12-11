import { useEffect, useState } from 'react';
import mascotHappy from '../assets/images/mascot_happy_1796005577040.jpg';
import { APP_CHANGELOG, APP_PRIVACY_AUDIT } from '../data/changelog';
import { FOUNDER_IDENTITY, QRIS_CONFIG } from '../founder/founderConfig';
import { AppAnnouncement, FOUNDER_AUTH_POLICY } from '../founder/founderDashboardArchitecture';
import { useFirebase } from '../contexts/FirebaseContext';
import { subscribeAnnouncements } from '../services/firestoreService';
import {
  UpdateCheckResult,
  checkForAppUpdate,
  formatBytesLabel,
  isTrustedGitHubReleaseAssetUrl,
} from '../services/updateChecker';
import { useI18n } from '../i18n';
import { QrisViewerModal } from './QrisViewerModal';
import { SocialBrandIconsRow } from './SocialBrandIcons';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Heart,
  History,
  Layers,
  MapPin,
  Megaphone,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export interface AboutViewProps {
  onBack?: () => void;
  onOpenSupportPage?: () => void;
  onOpenQrisModal?: () => void;
  onOpenFounderDashboard?: () => void;
}

export function AboutView({
  onBack,
  onOpenSupportPage,
  onOpenQrisModal,
  onOpenFounderDashboard,
}: AboutViewProps) {
  const { t, tr } = useI18n();
  const { authReady, user } = useFirebase();
  const [internalQrisOpen, setInternalQrisOpen] = useState(false);

  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [liveAnnouncements, setLiveAnnouncements] = useState<AppAnnouncement[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }
    let cancelled = false;
    checkForAppUpdate({ force: false })
      .then((res) => {
        if (!cancelled && res.status !== 'error') {
          setUpdateResult(res);
        }
      })
      .catch(() => {
        // Silent ignore for automatic background mount check
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setLiveAnnouncements([]);
      return;
    }
    const unsub = subscribeAnnouncements(
      (items) => setLiveAnnouncements(items.filter((a) => a.active)),
      () => {
        // Ignore network/offline errors silently in public feed
      }
    );
    return () => unsub();
  }, [authReady, user]);

  const handleOpenQris = () => {
    if (onOpenQrisModal) {
      onOpenQrisModal();
    } else {
      setInternalQrisOpen(true);
    }
  };

  const handleCheckUpdate = async (force = true) => {
    setCheckingUpdate(true);
    try {
      const res = await checkForAppUpdate({ force });
      setUpdateResult(res);
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="about-view">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {onBack ? (
          <button
            type="button"
            data-testid="about-back-btn"
            onClick={onBack}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132242] text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.about.backToProfile}</span>
          </button>
        ) : (
          <div />
        )}
        <h2 className="text-base sm:text-xl font-extrabold font-display text-[#0F1E3D] dark:text-white">
          {t.about.pageTitle}
        </h2>
      </div>

      {/* App Identity, Official Developer Profile & Categorized Channels */}
      <section className="rounded-3xl bg-[#0F1E3D] text-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 rounded-3xl overflow-hidden border-2 border-amber-300/70 bg-white shrink-0">
            <img
              src={mascotHappy}
              alt={FOUNDER_IDENTITY.productName}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <h3 className="text-2xl font-extrabold font-display tracking-tight text-white">
              {FOUNDER_IDENTITY.productName}
            </h3>
            <p className="text-sm font-semibold text-emerald-300">
              {t.app.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 pt-1">
              <span>
                {t.about.versionLabel}:{' '}
                <strong className="text-white">v{FOUNDER_IDENTITY.appVersion}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.about.yearLabel}:{' '}
                <strong className="text-white">{FOUNDER_IDENTITY.developmentYear}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-semibold">
                {FOUNDER_IDENTITY.copyrightNotice}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-slate-400">{t.about.founderLabel}</p>
            <p className="text-sm font-extrabold text-white mt-0.5">
              {FOUNDER_IDENTITY.founderName}
            </p>
          </div>
          <div>
            <p className="text-slate-400">{t.about.brandLabel}</p>
            <p className="text-sm font-extrabold text-emerald-300 mt-0.5">
              {FOUNDER_IDENTITY.brandHandle}
            </p>
          </div>
          <div>
            <p className="text-slate-400">{t.about.roleLabel}</p>
            <p className="text-sm font-bold text-amber-300 mt-0.5">
              {FOUNDER_IDENTITY.role}
            </p>
          </div>
          <div>
            <p className="text-slate-400">{t.ext.locationLabel}</p>
            <p className="text-sm font-bold text-white mt-0.5 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
              <span>{FOUNDER_IDENTITY.locationLabel}</span>
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <p className="text-xs font-semibold text-slate-300">
            {t.about.officialChannelsTitle}
          </p>
          <SocialBrandIconsRow
            variant="categorized"
            instagramAria={t.about.instagramAria}
            tiktokAria={t.about.tiktokAria}
            whatsappAria={t.about.whatsappAria}
            groupLabels={{
              social: t.ext.socialLabel,
              website: t.ext.websiteLabel,
              support: t.ext.supportChannelsLabel,
              contact: t.ext.contactLabel,
            }}
            onOpenQris={handleOpenQris}
            qrisLabel={t.support.supportViaQrisBtn}
          />
        </div>
      </section>

      {/* Update Checker (GitHub Releases) */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {t.ext.updatesTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.ext.updatesSub}
            </p>
          </div>

          <button
            type="button"
            data-testid="check-updates-btn"
            disabled={checkingUpdate}
            onClick={() => void handleCheckUpdate(true)}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{checkingUpdate ? t.ext.checkingUpdate : t.ext.checkUpdateBtn}</span>
          </button>
        </div>

        {updateResult && (
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`font-bold ${
                  updateResult.status === 'update_available'
                    ? 'text-amber-600 dark:text-amber-300'
                    : updateResult.status === 'error'
                    ? 'text-rose-600 dark:text-rose-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {updateResult.status === 'update_available'
                  ? tr(t.ext.updateAvailableStatus, {
                      version: updateResult.latestVersion ?? '',
                    })
                  : updateResult.status === 'up_to_date'
                  ? tr(t.ext.upToDateStatus, { version: updateResult.currentVersion })
                  : updateResult.status === 'no_releases'
                  ? t.ext.noReleaseStatus
                  : t.ext.updateErrorStatus}
              </span>
              <a
                href={updateResult.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 hover:underline"
              >
                <span>{t.ext.openReleaseBtn}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
            {isTrustedGitHubReleaseAssetUrl(updateResult.apkAssetUrl) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <a
                  href={updateResult.apkAssetUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t.ext.downloadApkBtn} ({updateResult.apkAssetName}
                    {updateResult.apkAssetSizeBytes
                      ? ` · ${formatBytesLabel(updateResult.apkAssetSizeBytes)}`
                      : ''}
                    )
                  </span>
                </a>
                {updateResult.minAndroidSdk ? (
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Android API {updateResult.minAndroidSdk}+
                  </span>
                ) : null}
              </div>
            )}
            {(updateResult.publishedAtIso || updateResult.apkSha256) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {updateResult.publishedAtIso && (
                  <span>{updateResult.publishedAtIso.slice(0, 10)}</span>
                )}
                {updateResult.apkSha256 && (
                  <span>SHA-256: {updateResult.apkSha256.slice(0, 16)}…</span>
                )}
              </div>
            )}
            {updateResult.releaseNotes && (
              <p className="text-slate-600 dark:text-slate-300 whitespace-pre-line pt-1">
                {updateResult.releaseNotes}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Live Announcements (Visible when signed in & online) */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
          <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
            {t.ext.liveNoticesTitle}
          </h3>
        </div>
        {liveAnnouncements.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.ext.liveNoticesOfflineNote}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {liveAnnouncements.map((item) => (
              <li
                key={item.id}
                className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 text-xs"
              >
                <p className="font-bold text-[#0F1E3D] dark:text-white">{item.title}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* In-App Changelog & Privacy Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {t.ext.changelogTitle}
            </h3>
          </div>
          <div className="space-y-3">
            {APP_CHANGELOG.map((entry) => (
              <article
                key={entry.version}
                className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                    v{entry.version} · {entry.title}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{entry.date}</span>
                </div>
                <ul className="list-disc ps-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {entry.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {t.ext.privacyAuditTitle}
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc ps-4 leading-relaxed">
            {APP_PRIVACY_AUDIT.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Voluntary Support Development & QRIS Summary */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                {t.support.entryTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xl leading-relaxed">
                {t.support.bodyParagraph3}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenSupportPage && (
              <button
                type="button"
                data-testid="about-open-support-btn"
                onClick={onOpenSupportPage}
                className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t.support.openSupportBtn}
              </button>
            )}
            <button
              type="button"
              data-testid="about-open-qris-btn"
              onClick={handleOpenQris}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              <span>{t.support.supportViaQrisBtn}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">{t.support.recipientNameLabel}</p>
            <p className="font-extrabold text-[#0F1E3D] dark:text-white mt-0.5">
              {QRIS_CONFIG.recipientName}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">{t.support.ownerLabel}</p>
            <p className="font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {QRIS_CONFIG.ownerName}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">{t.support.methodLabel}</p>
            <p className="font-bold text-[#0F1E3D] dark:text-amber-300 mt-0.5">
              {QRIS_CONFIG.method}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">{t.support.nmidLabel}</p>
            <p className="font-mono font-semibold text-slate-700 dark:text-slate-200 mt-0.5 truncate">
              {QRIS_CONFIG.nmid}
            </p>
          </div>
        </div>
      </section>

      {/* Founder Dashboard Architecture Foundation */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {t.about.founderDashboardTitle}
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t.about.founderDashboardStatus}
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.about.founderDashboardDesc}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
              {t.about.founderCapabilitiesTitle}
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc ps-4">
              {t.about.founderCapabilities.map((cap, i) => (
                <li key={i}>{cap}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] p-4 space-y-2">
            <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{t.about.founderSecurityTitle}</span>
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc ps-4">
              {t.about.founderSecurityRules.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ul>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              RBAC: {FOUNDER_AUTH_POLICY.rbacRoleRequired}
            </p>
          </div>
        </div>

        {onOpenFounderDashboard && (
          <div className="pt-1">
            <button
              type="button"
              data-testid="open-founder-dashboard-btn"
              onClick={onOpenFounderDashboard}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 hover:opacity-95 text-white text-xs font-bold"
            >
              {t.about.openFounderDashboardBtn}
            </button>
          </div>
        )}
      </section>

      {!onOpenQrisModal && (
        <QrisViewerModal
          open={internalQrisOpen}
          onClose={() => setInternalQrisOpen(false)}
        />
      )}
    </div>
  );
}

export default AboutView;
