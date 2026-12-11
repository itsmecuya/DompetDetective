import { FOUNDER_DONATION_CHANNELS, QRIS_CONFIG } from '../founder/founderConfig';
import { useI18n } from '../i18n';
import { ArrowLeft, ExternalLink, Heart, QrCode } from 'lucide-react';

interface SupportDevelopmentViewProps {
  onBack: () => void;
  onOpenQrisModal: () => void;
}

export function SupportDevelopmentView({
  onBack,
  onOpenQrisModal,
}: SupportDevelopmentViewProps) {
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
          <span>{t.support.backBtn}</span>
        </button>
        <h2 className="text-lg sm:text-xl font-extrabold font-display text-[#0F1E3D] dark:text-white truncate">
          {t.support.pageTitle}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-extrabold font-display text-[#0F1E3D] dark:text-white">
              {t.support.headline}
            </h3>
          </div>

          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            <p>{t.support.bodyParagraph1}</p>
            <p>{t.support.bodyParagraph2}</p>
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              {t.support.bodyParagraph3}
            </p>
            <p className="text-slate-600 dark:text-slate-300 font-medium">
              {t.support.bodyParagraph4}
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenQrisModal}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-xs transition-colors"
            >
              <QrCode className="w-5 h-5" aria-hidden="true" />
              <span>{t.support.supportViaQrisBtn}</span>
            </button>

            {FOUNDER_DONATION_CHANNELS.map((ch) => (
              <a
                key={ch.id}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1528] text-xs font-extrabold text-[#0F1E3D] dark:text-white hover:border-emerald-500 inline-flex items-center gap-1.5"
              >
                <span>{ch.label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-[#0F1E3D] text-white p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-amber-300">
              {t.support.recipientCardTitle}
            </p>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-2 pb-2 border-b border-white/10">
                <span className="text-slate-300">{t.support.recipientNameLabel}</span>
                <span className="font-extrabold text-white">{QRIS_CONFIG.recipientName}</span>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-white/10">
                <span className="text-slate-300">{t.support.ownerLabel}</span>
                <span className="font-bold text-emerald-300">{QRIS_CONFIG.ownerName}</span>
              </div>
              <div className="flex justify-between gap-2 pb-2 border-b border-white/10">
                <span className="text-slate-300">{t.support.methodLabel}</span>
                <span className="font-bold text-amber-300">{QRIS_CONFIG.method}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-300">{t.support.nmidLabel}</span>
                <span className="font-mono text-xs text-slate-200">{QRIS_CONFIG.nmid}</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-white/10">
            {t.support.qrisManualNote}
          </p>
        </section>
      </div>
    </div>
  );
}
