import { useEffect, useRef, useState } from 'react';
import { FOUNDER_IDENTITY, QRIS_CONFIG } from '../founder/founderConfig';
import { useI18n } from '../i18n';
import {
  ArrowLeft,
  Download,
  ImagePlus,
  RotateCcw,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface QrisViewerModalProps {
  open: boolean;
  onClose: () => void;
}

export function QrisViewerModal({ open, onClose }: QrisViewerModalProps) {
  const { t } = useI18n();
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [assetMissing, setAssetMissing] = useState(false);
  const [localAttachedUrl, setLocalAttachedUrl] = useState<string | null>(null);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localAttachedUrl) {
        URL.revokeObjectURL(localAttachedUrl);
      }
    };
  }, [localAttachedUrl]);

  if (!open) return null;

  const activeSrc =
    localAttachedUrl ??
    (!assetMissing ? QRIS_CONFIG.candidatePublicPaths[candidateIdx] : null);

  const handleImageError = () => {
    if (localAttachedUrl) return;
    if (candidateIdx + 1 < QRIS_CONFIG.candidatePublicPaths.length) {
      setCandidateIdx((prev) => prev + 1);
    } else {
      setAssetMissing(true);
    }
  };

  const handleSelectLocalOriginal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localAttachedUrl) {
      URL.revokeObjectURL(localAttachedUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setLocalFile(file);
    setLocalAttachedUrl(objUrl);
    setAssetMissing(false);
    setZoom(1);
  };

  const handleSaveOriginal = async () => {
    if (!activeSrc) return;
    const filename = localFile?.name || QRIS_CONFIG.expectedOriginalFilename;
    if (localFile) {
      const a = document.createElement('a');
      a.href = activeSrc;
      a.download = filename;
      a.click();
      setNotice(t.support.qrisSavedNotice);
      setTimeout(() => setNotice(null), 2500);
      return;
    }

    try {
      const resp = await fetch(activeSrc);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(blobUrl);
      setNotice(t.support.qrisSavedNotice);
      setTimeout(() => setNotice(null), 2500);
    } catch {
      const a = document.createElement('a');
      a.href = activeSrc;
      a.download = filename;
      a.click();
    }
  };

  const handleShareOriginal = async () => {
    const shareText = `${FOUNDER_IDENTITY.productName} · QRIS ${QRIS_CONFIG.recipientName} (${QRIS_CONFIG.ownerName}) · ${t.support.nmidLabel}: ${QRIS_CONFIG.nmid}`;
    if (navigator.share) {
      try {
        if (localFile && navigator.canShare?.({ files: [localFile] })) {
          await navigator.share({
            title: t.support.qrisModalTitle,
            text: shareText,
            files: [localFile],
          });
          return;
        }
        await navigator.share({
          title: t.support.qrisModalTitle,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or file share unsupported; fallback gracefully
      }
    }
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // Ignore clipboard restrictions
    }
    setNotice(t.support.qrisShareCopiedNotice);
    setTimeout(() => setNotice(null), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qris-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
        {/* Modal Header with Back & Close */}
        <div className="px-5 py-4 bg-[#0F1E3D] text-white flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.support.qrisBackBtn}</span>
          </button>

          <h2 id="qris-modal-title" className="text-sm sm:text-base font-extrabold text-center truncate">
            {t.support.qrisModalTitle}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.support.qrisCloseBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Recipient Card */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.support.recipientNameLabel}
              </p>
              <p className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                {QRIS_CONFIG.recipientName}
              </p>
            </div>
            <div className="text-end">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.support.ownerLabel} · {QRIS_CONFIG.method}
              </p>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {QRIS_CONFIG.ownerName} · {t.support.nmidLabel}: {QRIS_CONFIG.nmid}
              </p>
            </div>
          </div>

          {/* QRIS Original Image Viewport — Never cropped or aspect-distorted */}
          {activeSrc ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white border border-slate-200 p-3 overflow-auto max-h-[58vh] flex items-center justify-center">
                <img
                  src={activeSrc}
                  alt={`${QRIS_CONFIG.method} ${QRIS_CONFIG.recipientName} - ${QRIS_CONFIG.ownerName}`}
                  onError={handleImageError}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="max-w-full w-auto h-auto max-h-[52vh] object-contain transition-transform duration-150 select-none"
                />
              </div>

              {/* Zoom Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                    disabled={zoom <= 1}
                    aria-label={t.support.qrisZoomOut}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <ZoomOut className="w-4 h-4" aria-hidden="true" />
                    <span>{t.support.qrisZoomOut}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                    disabled={zoom >= 2.5}
                    aria-label={t.support.qrisZoomIn}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                    <span>{t.support.qrisZoomIn} ({zoom}x)</span>
                  </button>
                  {zoom > 1 && (
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label={t.support.qrisResetZoom}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.support.qrisResetZoom}</span>
                    </button>
                  )}
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveOriginal}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{t.support.qrisSaveBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareOriginal}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t.support.qrisShareBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/60 p-5 text-center space-y-3">
              <p className="text-sm font-extrabold text-[#0F1E3D] dark:text-white">
                {t.support.qrisMissingTitle}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
                {t.support.qrisMissingDesc}
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                public/qris/{QRIS_CONFIG.expectedOriginalFilename}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={handleSelectLocalOriginal}
                className="sr-only"
                aria-label={t.support.qrisAttachLocalBtn}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>{t.support.qrisAttachLocalBtn}</span>
              </button>
            </div>
          )}

          {notice && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 text-center">
              {notice}
            </p>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center">
            {t.support.qrisManualNote}
          </p>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-[#0F1E3D] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t.support.qrisCloseBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
