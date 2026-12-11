import { useEffect, useState } from 'react';
import { AppAnnouncement } from '../founderDashboardArchitecture';
import { useI18n } from '../../i18n';
import { useFirebase } from '../../contexts/FirebaseContext';
import {
  publishAnnouncement,
  removeAnnouncement,
  subscribeAnnouncements,
  toggleAnnouncementActive,
} from '../../services/firestoreService';
import { Megaphone, Trash2 } from 'lucide-react';

interface AnnouncementsStubCardProps {
  announcements?: AppAnnouncement[];
}

export function AnnouncementsStubCard({ announcements: initialAnnouncements = [] }: AnnouncementsStubCardProps) {
  const { t } = useI18n();
  const { authReady, user, isAdmin } = useFirebase();

  const [liveAnnouncements, setLiveAnnouncements] = useState<AppAnnouncement[]>(initialAnnouncements);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user) {
      setLiveAnnouncements(initialAnnouncements);
      return;
    }
    const unsub = subscribeAnnouncements(
      (items) => setLiveAnnouncements(items),
      (err) => setFeedbackError(err.message)
    );
    return () => unsub();
  }, [authReady, user, initialAnnouncements]);

  const handlePublish = async () => {
    if (!user || !isAdmin) return;
    setSubmitting(true);
    setFeedbackError(null);
    try {
      await publishAnnouncement(user.uid, { title, body });
      setTitle('');
      setBody('');
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : t.cloudDrive.errorPublishAnnouncement);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="founder-announcements-heading"
      data-testid="founder-announcements-stub"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-[#0B1528] text-[#0F1E3D] dark:text-amber-300 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="founder-announcements-heading"
              className="text-base font-extrabold text-[#0F1E3D] dark:text-white"
            >
              {t.founderAdmin.announcementsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.founderAdmin.announcementsSub}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-xl self-start sm:self-center">
          {user && isAdmin
            ? t.cloudDrive.liveAnnouncementsTitle
            : t.founderAdmin.awaitingBackendLabel}
        </span>
      </div>

      {feedbackError && (
        <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">
          {feedbackError}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Announcement Draft Form: active strictly when verified founder admin is signed in */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div>
            <label
              htmlFor="founder-announcement-title-stub"
              className="sr-only"
            >
              {t.founderAdmin.announcementTitlePlaceholder}
            </label>
            <input
              id="founder-announcement-title-stub"
              type="text"
              disabled={!isAdmin || submitting}
              maxLength={140}
              value={isAdmin ? title : ''}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.founderAdmin.announcementTitlePlaceholder}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label
              htmlFor="founder-announcement-body-stub"
              className="sr-only"
            >
              {t.founderAdmin.announcementBodyPlaceholder}
            </label>
            <textarea
              id="founder-announcement-body-stub"
              rows={3}
              disabled={!isAdmin || submitting}
              maxLength={2000}
              value={isAdmin ? body : ''}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.founderAdmin.announcementBodyPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed resize-none"
            />
          </div>
          <button
            type="button"
            disabled={!isAdmin || submitting || !title.trim() || !body.trim()}
            onClick={handlePublish}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold ${
              isAdmin
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-60'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            {isAdmin ? t.cloudDrive.publishLiveBtn : t.founderAdmin.publishServerOnlyBtn}
          </button>
        </div>

        {/* Published Announcements Queue */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-center">
          {liveAnnouncements.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-sm leading-relaxed">
              {t.founderAdmin.announcementsEmpty}
            </p>
          ) : (
            <ul className="w-full space-y-2 text-xs">
              {liveAnnouncements.map((item) => (
                <li
                  key={item.id}
                  className="p-3 rounded-xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-[#0F1E3D] dark:text-white">{item.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{item.body}</p>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void toggleAnnouncementActive(item.id, !item.active)}
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold"
                      >
                        {item.active ? t.cloudDrive.archiveBtn : t.cloudDrive.activateBtn}
                      </button>
                      <button
                        type="button"
                        aria-label={t.common.delete}
                        onClick={() => void removeAnnouncement(item.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
