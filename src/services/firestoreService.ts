import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppState, UserProfile } from '../types/dompet';
import { AppAnnouncement, FeedbackReportDraft } from '../founder/founderDashboardArchitecture';
import { buildPrivacySafeBackupMetadata, sanitizeFirestoreDocId } from './driveBackupValidator';
import { DriveBackupFile } from './googleDriveService';

export const FOUNDER_ADMIN_EMAIL = 'kontakcuya@gmail.com';

export function isFounderEmailUser(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email === FOUNDER_ADMIN_EMAIL);
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === FOUNDER_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    // Non-admin read attempt on admins collection returns permission-denied cleanly
    return false;
  }
}

export async function upsertUserProfileDoc(user: User, profile: UserProfile): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (user.displayName || profile.nickname || 'Detective').slice(0, 120);
  const safeEmail = (user.email || '').slice(0, 254);
  const safePhotoUrl =
    user.photoURL && user.photoURL.startsWith('https://') ? user.photoURL.slice(0, 1024) : '';
  const safeLang = (profile.languagePreference || 'auto').slice(0, 10);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhotoUrl,
        mode: profile.mode,
        theme: profile.theme,
        languagePreference: safeLang,
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhotoUrl,
        mode: profile.mode,
        theme: profile.theme,
        languagePreference: safeLang,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordDriveBackupMeta(
  ownerId: string,
  driveFile: DriveBackupFile,
  appState: AppState,
  appVersion: string
): Promise<void> {
  const meta = buildPrivacySafeBackupMetadata(
    ownerId,
    driveFile.id,
    driveFile.name,
    appState,
    appVersion
  );
  const path = `users/${ownerId}/driveBackups/${meta.id}`;
  const ref = doc(db, 'users', ownerId, 'driveBackups', meta.id);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ...meta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fileName: meta.fileName,
        transactionCount: meta.transactionCount,
        goalCount: meta.goalCount,
        budgetCount: meta.budgetCount,
        debtCount: meta.debtCount,
        appVersion: meta.appVersion,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDriveBackupMeta(ownerId: string, driveFileId: string): Promise<void> {
  const docId = sanitizeFirestoreDocId(`drive_${driveFileId}`, 128);
  const path = `users/${ownerId}/driveBackups/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'driveBackups', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function subscribeAnnouncements(
  onData: (items: AppAnnouncement[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppAnnouncement[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          targetMinVersion:
            typeof data.targetMinVersion === 'string' ? data.targetMinVersion : undefined,
          publishedAtIso: toIsoString(data.createdAt),
          active: Boolean(data.active),
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) {
        try {
          handleFirestoreError(error, OperationType.LIST, 'announcements');
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      } else {
        handleFirestoreError(error, OperationType.LIST, 'announcements');
      }
    }
  );
}

export async function publishAnnouncement(
  authorId: string,
  input: { title: string; body: string; targetMinVersion?: string }
): Promise<void> {
  const id = sanitizeFirestoreDocId(`ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `announcements/${id}`;
  const title = input.title.trim().slice(0, 140);
  const body = input.body.trim().slice(0, 2000);
  if (!title || !body) {
    throw new Error('Announcement title and body are required.');
  }
  try {
    await setDoc(doc(db, 'announcements', id), {
      id,
      authorId,
      title,
      body,
      targetMinVersion: (input.targetMinVersion ?? '').trim().slice(0, 32),
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAnnouncementActive(
  announcementId: string,
  nextActive: boolean
): Promise<void> {
  const path = `announcements/${announcementId}`;
  try {
    await updateDoc(doc(db, 'announcements', announcementId), {
      active: nextActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAnnouncement(announcementId: string): Promise<void> {
  const path = `announcements/${announcementId}`;
  try {
    await deleteDoc(doc(db, 'announcements', announcementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitFeedbackReport(
  authorId: string,
  draft: Omit<FeedbackReportDraft, 'id' | 'createdAtIso'>
): Promise<void> {
  if (!draft.consentedToSend) {
    throw new Error('Explicit user consent is required before sending feedback.');
  }
  const message = draft.message.trim().slice(0, 2000);
  if (message.length < 3) {
    throw new Error('Feedback message must be at least 3 characters.');
  }
  const id = sanitizeFirestoreDocId(`fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `feedback/${id}`;

  try {
    await setDoc(doc(db, 'feedback', id), {
      id,
      authorId,
      category: draft.category,
      appVersion: draft.appVersion.slice(0, 32),
      language: draft.language.slice(0, 10),
      mode: draft.mode,
      message,
      consentedToSend: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
