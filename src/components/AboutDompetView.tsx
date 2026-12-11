import mascotHappy from '../assets/images/mascot_happy_1796005577040.jpg';
import { OFFLINE_CHANGELOG } from '../data/changelog';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import { FOUNDER_AUTH_POLICY } from '../founder/founderDashboardArchitecture';
import { useI18n } from '../i18n';
import { SocialBrandIconsRow } from './SocialBrandIcons';
import { ArrowLeft, Heart, ShieldCheck, Layers } from 'lucide-react';

interface AboutDompetViewProps {
  onBack: () => void;
  onOpenSupportPage: () => void;
  onOpenQrisModal: () => void;
  onOpenFounderDashboard: () => void;
}

export function AboutDompetView({
  onBack,
  onOpenSupportPage,
  onOpenQrisModal,
  onOpenFounderDashboard,
}: AboutDompetViewProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#132242] text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t.about.backToProfile}</span>
        </button>
        <h2 className="text-lg sm:text-xl font-extrabold font-display text-[#0F1E3D] dark:text-white truncate">
          {t.about.pageTitle}
        </h2>
      </div>

      {/* App Brand & Official Founder Identity Card */}
      <section className="rounded-3xl bg-[#0F1E3D] text-white p-6 sm:p-8 shadow-sm">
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
                {t.about.versionLabel}: <strong className="text-white">{FOUNDER_IDENTITY.appVersion}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.about.yearLabel}: <strong className="text-white">{FOUNDER_IDENTITY.developmentYear}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-semibold">
                {FOUNDER_IDENTITY.copyrightNotice}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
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
          </div>

          <div className="md:col-span-5 flex flex-col sm:items-end gap-2">
            <p className="text-xs font-semibold text-slate-300">
              {t.about.officialChannelsTitle}
            </p>
            <SocialBrandIconsRow
              instagramAria={t.about.instagramAria}
              tiktokAria={t.about.tiktokAria}
              whatsappAria={t.about.whatsappAria}
            />
          </div>
        </div>
      </section>

      {/* Voluntary Support Development Highlight inside About */}
      <section className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
          <button
            type="button"
            onClick={onOpenSupportPage}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {t.support.openSupportBtn}
          </button>
          <button
            type="button"
            onClick={onOpenQrisModal}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            {t.support.supportViaQrisBtn}
          </button>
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
      </section>

      {/* Offline Release Notes & Changelog */}
      <section
        data-testid="offline-changelog-section"
        className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-3"
      >
        <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
          {t.extended.phase36.changelogTitle}
        </h3>
        <div className="space-y-3">
          {OFFLINE_CHANGELOG.map((rel) => (
            <article
              key={rel.version}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200/80 dark:border-slate-800 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-[#0F1E3D] dark:text-white">
                  v{rel.version} — {rel.title}
                </span>
                <span className="font-money text-slate-500 dark:text-slate-400">{rel.dateIso}</span>
              </div>
              <ul className="list-disc ps-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {rel.highlights.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
