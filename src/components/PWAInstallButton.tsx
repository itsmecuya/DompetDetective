import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n';

interface PWAInstallButtonProps {
  compact?: boolean;
  showInstalledBadge?: boolean;
}

export function PWAInstallButton({
  compact = false,
  showInstalledBadge = false,
}: PWAInstallButtonProps) {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (!showInstalledBadge) return null;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
        <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t.ext.pwaInstalledBadge}</span>
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0'
            : 'min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-xs font-bold inline-flex items-center gap-2 shadow-xs'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t.ext.pwaInstallBtn}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0'
              : 'min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-slate-100 inline-flex items-center gap-2'
          }
        >
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.ext.pwaInstallBtn}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 id="ios-pwa-title" className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                  {t.ext.pwaIosTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.common.close}
                  className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal ps-4">
                <li>{t.ext.pwaIosStep1}</li>
                <li>{t.ext.pwaIosStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[40px] rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
