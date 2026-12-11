import { useEffect, useState } from 'react';
import { ExperienceMode } from '../types/dompet';
import { useI18n } from '../i18n';
import { useFirebase } from '../contexts/FirebaseContext';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import { submitFeedbackReport } from '../services/firestoreService';
import {
  buildSanitizedFeedbackDraft,
  containsSensitiveFinancialTokens,
} from '../services/feedbackPayload';
import { GoogleSignInButton } from './GoogleSignInButton';
import { AlertTriangle, CheckCircle2, MessageSquarePlus, ShieldCheck, X } from 'lucide-react';

interface FeedbackModalProps {
  open: boolean;
  mode: ExperienceMode;
  onClose: () => void;
}

export function FeedbackModal({ open, mode, onClose }: FeedbackModalProps) {
  const { t, lang, isRtl } = useI18n();
  const { user, signInWithGoogle, signingIn } = useFirebase();

  const [category, setCategory] = useState<'feedback' | 'bug_report'>('feedback');
  const [message, setMessage] = useState('');
  const [consentedToSend, setConsentedToSend] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentOk, setSentOk] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSentOk(false);
  }, [open]);

  if (!open) return null;

  const hasSensitiveHint = containsSensitiveFinancialTokens(message);
  const isVerifiedSignedIn = Boolean(user && user.emailVerified);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSentOk(false);

    const built = buildSanitizedFeedbackDraft({
      category,
      message,
      consentedToSend,
      appVersion: FOUNDER_IDENTITY.appVersion,
      language: lang,
      mode,
      isOnline,
      authorUid: user?.uid,
      emailVerified: Boolean(user?.emailVerified),
    });

    if (!built.ok) {
      if (built.errorCode === 'OFFLINE') {
        setErrorMsg(t.feedback.offlineNotice);
      } else if (built.errorCode === 'AUTH_REQUIRED') {
        setErrorMsg(t.feedback.authRequiredNotice);
      } else if (built.errorCode === 'CONSENT_REQUIRED') {
        setErrorMsg(t.feedback.errorConsentRequired);
      } else {
        setErrorMsg(t.feedback.errorShortMessage);
      }
      return;
    }

    if (!user) {
      setErrorMsg(t.feedback.authRequiredNotice);
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedbackReport(user.uid, built.draft);
      setSentOk(true);
      setMessage('');
      setConsentedToSend(false);
    } catch {
      setErrorMsg(t.feedback.errorSubmitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-modal-title"
        data-testid="feedback-modal"
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <MessageSquarePlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="feedback-modal-title"
                className="text-lg font-extrabold text-[#0F1E3D] dark:text-white"
              >
                {t.feedback.modalTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {t.feedback.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!isOnline && (
          <div
            role="status"
            data-testid="feedback-offline-banner"
            className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-100"
          >
            {t.feedback.offlineNotice}
          </div>
        )}

        {!isVerifiedSignedIn && (
          <div
            data-testid="feedback-auth-notice"
            className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t.feedback.authRequiredNotice}
            </p>
            <GoogleSignInButton
              label={t.cloudDrive.signInWithGoogle}
              disabled={!isOnline || signingIn}
              onClick={() => void signInWithGoogle({ includeDriveScopes: false })}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.feedback.categoryLabel}
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              <label
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  category === 'feedback'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="feedback-category"
                  value="feedback"
                  checked={category === 'feedback'}
                  onChange={() => setCategory('feedback')}
                />
                <span>{t.feedback.categoryFeedback}</span>
              </label>

              <label
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                  category === 'bug_report'
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="feedback-category"
                  value="bug_report"
                  checked={category === 'bug_report'}
                  onChange={() => setCategory('bug_report')}
                />
                <span>{t.feedback.categoryBug}</span>
              </label>
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label
              htmlFor="feedback-message-input"
              className="block text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              {t.feedback.messageLabel}
            </label>
            <textarea
              id="feedback-message-input"
              data-testid="feedback-message-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder={t.feedback.messagePlaceholder}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1528] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t.feedback.privacyHint}</span>
            </p>
          </div>

          {hasSensitiveHint && (
            <div
              role="alert"
              data-testid="feedback-sensitive-warning"
              className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>{t.feedback.sensitiveWarning}</span>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              data-testid="feedback-consent-checkbox"
              checked={consentedToSend}
              onChange={(e) => setConsentedToSend(e.target.checked)}
              className="mt-0.5"
            />
            <span>{t.feedback.consentLabel}</span>
          </label>

          {errorMsg && (
            <p
              role="alert"
              data-testid="feedback-error-msg"
              className="text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {errorMsg}
            </p>
          )}

          {sentOk && (
            <div
              role="status"
              data-testid="feedback-success-msg"
              className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.feedback.successNotice}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              {t.common.close}
            </button>
            <button
              type="submit"
              data-testid="feedback-submit-btn"
              disabled={submitting || !isOnline || !isVerifiedSignedIn || !consentedToSend || message.trim().length < 3}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold"
            >
              {submitting ? t.feedback.submittingBtn : t.feedback.submitBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
