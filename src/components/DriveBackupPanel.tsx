import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, SyncHistoryAction, SyncHistoryStatus } from '../types/dompet';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import { useI18n } from '../i18n';
import { useFirebase } from '../contexts/FirebaseContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  createDriveBackup,
  deleteDriveBackup,
  downloadDriveBackup,
  DriveAuthError,
  DriveBackupFile,
  DriveNetworkError,
  listDompetBackups,
  updateDriveBackup,
} from '../services/googleDriveService';
import {
  deleteDriveBackupMeta,
  recordDriveBackupMeta,
  upsertUserProfileDoc,
} from '../services/firestoreService';
import { BackupValidationError, ParsedDriveBackup } from '../services/driveBackupValidator';
import {
  appendSyncHistory,
  applyVaultMerge,
  computeVaultDiffPlan,
  ConflictResolutionChoice,
  previewRestoreFromBackup,
  RestoreMode,
  SyncConflictItem,
  VaultDiffPlan,
} from '../services/driveSyncEngine';
import {
  loadPreRestoreSnapshot,
  PreRestoreSnapshot,
  savePreRestoreSnapshot,
} from '../storage/localDb';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudUpload,
  Download,
  HardDrive,
  History,
  LogOut,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';

interface DriveBackupPanelProps {
  state: AppState;
  onRestoreBackupState: (restored: AppState) => void;
  onMutateVaultState?: (updater: (prev: AppState) => AppState) => void;
}

type PendingAction =
  | { kind: 'overwrite'; file: DriveBackupFile }
  | { kind: 'restore'; file: DriveBackupFile; preview: ParsedDriveBackup; mode: RestoreMode }
  | { kind: 'delete'; file: DriveBackupFile };

interface PendingConflictSession {
  source: 'sync' | 'restore';
  file: DriveBackupFile;
  preview: ParsedDriveBackup;
  plan: VaultDiffPlan;
  resolutions: Record<string, ConflictResolutionChoice>;
  expandedKeys: Record<string, boolean>;
}

export function DriveBackupPanel({
  state,
  onRestoreBackupState,
  onMutateVaultState,
}: DriveBackupPanelProps) {
  const { t, tr, formatDate } = useI18n();
  const {
    user,
    accessToken,
    hasDriveToken,
    signingIn,
    authError,
    signInWithGoogle,
    connectDriveAccess,
    signOutUser,
    clearAuthError,
    invalidateDriveToken,
  } = useFirebase();

  const [backups, setBackups] = useState<DriveBackupFile[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingConflicts, setPendingConflicts] = useState<PendingConflictSession | null>(null);
  const [preRestoreSnapshot, setPreRestoreSnapshot] = useState<PreRestoreSnapshot | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const backupListRef = useRef<HTMLDivElement | null>(null);
  const actionLockRef = useRef(false);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const commitState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      if (onMutateVaultState) {
        onMutateVaultState(updater);
      } else {
        onRestoreBackupState(updater(latestStateRef.current));
      }
    },
    [onMutateVaultState, onRestoreBackupState]
  );

  const runSingleFlight = useCallback(async (task: () => Promise<void>) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyAction(true);
    try {
      await task();
    } finally {
      actionLockRef.current = false;
      setBusyAction(false);
    }
  }, []);

  useEffect(() => {
    void loadPreRestoreSnapshot().then((snap) => {
      if (snap) setPreRestoreSnapshot(snap);
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const formatDateTimeShort = useCallback(
    (iso?: string): string => {
      if (!iso) return t.cloudDrive.neverLabel;
      const datePart = formatDate(iso.slice(0, 10));
      const parsed = new Date(iso);
      if (Number.isNaN(parsed.getTime())) return datePart;
      const hh = String(parsed.getHours()).padStart(2, '0');
      const mm = String(parsed.getMinutes()).padStart(2, '0');
      return `${datePart} ${hh}:${mm}`;
    },
    [formatDate, t.cloudDrive.neverLabel]
  );

  const mapDriveError = useCallback(
    (err: unknown, fallbackMessage: string): string => {
      if (err instanceof DriveAuthError) {
        invalidateDriveToken();
        return t.cloudDrive.errorTokenExpired;
      }
      if (err instanceof DriveNetworkError || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        return t.cloudDrive.errorOffline;
      }
      if (err instanceof BackupValidationError) {
        return `${t.cloudDrive.errorPreviewBackup} (${err.message})`;
      }
      return err instanceof Error ? err.message : fallbackMessage;
    },
    [invalidateDriveToken, t.cloudDrive.errorOffline, t.cloudDrive.errorPreviewBackup, t.cloudDrive.errorTokenExpired]
  );

  const loadBackups = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride ?? accessToken;
      if (!token) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setErrorMessage(t.cloudDrive.errorOffline);
        return;
      }
      setLoadingList(true);
      setErrorMessage(null);
      try {
        const files = await listDompetBackups(token);
        setBackups(files);
      } catch (err) {
        setErrorMessage(mapDriveError(err, t.cloudDrive.errorListBackups));
      } finally {
        setLoadingList(false);
      }
    },
    [accessToken, mapDriveError, t.cloudDrive.errorListBackups, t.cloudDrive.errorOffline]
  );

  // Sync user profile doc cleanly on sign-in & fetch Drive backups when token is in memory
  useEffect(() => {
    if (!user) {
      setBackups([]);
      return;
    }
    void upsertUserProfileDoc(user, state.profile).catch((err) => {
      setErrorMessage(err instanceof Error ? err.message : t.cloudDrive.errorProfileSync);
    });
  }, [
    user,
    state.profile.mode,
    state.profile.theme,
    state.profile.languagePreference,
    state.profile.nickname,
    t.cloudDrive.errorProfileSync,
  ]);

  useEffect(() => {
    if (user && accessToken) {
      void loadBackups(accessToken);
    }
  }, [user, accessToken, loadBackups]);

  const handleGoogleSignIn = async () => {
    clearAuthError();
    setErrorMessage(null);
    setStatusMessage(null);
    const result = await signInWithGoogle({ includeDriveScopes: true });
    if (result?.accessToken) {
      await loadBackups(result.accessToken);
    }
  };

  const handleReconnectDrive = async () => {
    clearAuthError();
    setErrorMessage(null);
    setStatusMessage(null);
    const result = await connectDriveAccess();
    if (result?.accessToken) {
      await loadBackups(result.accessToken);
    }
  };

  const resolveActiveBackupFile = useCallback((): DriveBackupFile | null => {
    if (backups.length === 0) return null;
    const preferredId = latestStateRef.current.driveSync?.activeFileId;
    if (preferredId) {
      const matched = backups.find((f) => f.id === preferredId);
      if (matched) return matched;
    }
    return backups[0] ?? null;
  }, [backups]);

  const handleCreateBackup = async () => {
    if (!user || !accessToken) return;
    if (!isOnline) {
      setErrorMessage(t.cloudDrive.errorOffline);
      return;
    }
    await runSingleFlight(async () => {
      const snapshotState = latestStateRef.current;
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        const created = await createDriveBackup(
          accessToken,
          snapshotState,
          FOUNDER_IDENTITY.appVersion
        );
        await recordDriveBackupMeta(
          user.uid,
          created,
          snapshotState,
          FOUNDER_IDENTITY.appVersion
        );
        commitState((prev) => ({
          ...prev,
          driveSync: appendSyncHistory(prev.driveSync, {
            action: 'backup_create',
            status: 'success',
            fileId: created.id,
            fileName: created.name,
            addedCount: prev.transactions.length + prev.goals.length + prev.debts.length,
            uploadedAfterSync: true,
            updateLastBackup: true,
            message: t.cloudDrive.backupSuccess,
          }),
        }));
        setStatusMessage(t.cloudDrive.backupSuccess);
        await loadBackups(accessToken);
      } catch (err) {
        const msg = mapDriveError(err, t.cloudDrive.errorCreateBackup);
        setErrorMessage(msg);
        commitState((prev) => ({
          ...prev,
          driveSync: appendSyncHistory(prev.driveSync, {
            action: 'backup_create',
            status: 'failed',
            message: msg,
          }),
        }));
      }
    });
  };

  const handlePrepareRestore = async (file: DriveBackupFile) => {
    if (!accessToken) return;
    if (!isOnline) {
      setErrorMessage(t.cloudDrive.errorOffline);
      return;
    }
    await runSingleFlight(async () => {
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        const preview = await downloadDriveBackup(accessToken, file.id);
        setPendingAction({ kind: 'restore', file, preview, mode: 'merge' });
      } catch (err) {
        setErrorMessage(mapDriveError(err, t.cloudDrive.errorPreviewBackup));
      }
    });
  };

  const handleRestoreFromMenu = async () => {
    const target = resolveActiveBackupFile();
    if (target) {
      await handlePrepareRestore(target);
      return;
    }
    backupListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    await loadBackups();
  };

  const executeRestoreApply = async (
    file: DriveBackupFile,
    preview: ParsedDriveBackup,
    mode: RestoreMode,
    plan: VaultDiffPlan,
    resolutions: Record<string, ConflictResolutionChoice>
  ) => {
    const snapshotState = latestStateRef.current;
    const snap: PreRestoreSnapshot = {
      createdAtIso: new Date().toISOString(),
      reason: 'restore',
      sourceFileName: file.name,
      appState: snapshotState,
    };
    await savePreRestoreSnapshot(snap);
    setPreRestoreSnapshot(snap);

    const mergeResult = applyVaultMerge({
      localState: snapshotState,
      cloudState: preview.appState,
      plan,
      resolutions,
      mode,
    });

    const summaryMsg = tr(t.cloudDrive.restoreResultSummary, {
      added: mergeResult.addedCount,
      updated: mergeResult.updatedCount,
      skipped: mergeResult.skippedCount,
      preserved: mergeResult.preservedCount,
    });

    commitState((prev) => {
      const reapplied = applyVaultMerge({
        localState: prev,
        cloudState: preview.appState,
        plan,
        resolutions,
        mode,
      });
      return {
        ...reapplied.nextState,
        driveSync: appendSyncHistory(prev.driveSync, {
          action: mode === 'replace' ? 'restore_replace' : 'restore_merge',
          status:
            reapplied.conflictResolvedCount > 0 ? 'conflict_resolved' : 'success',
          fileId: file.id,
          fileName: file.name,
          addedCount: reapplied.addedCount,
          updatedCount: reapplied.updatedCount,
          skippedCount: reapplied.skippedCount,
          preservedCount: reapplied.preservedCount,
          conflictCount: reapplied.conflictResolvedCount,
          uploadedAfterSync: false,
          updateLastSync: true,
          cloudExportedAtIso: preview.exportedAtIso,
          message: summaryMsg,
        }),
      };
    });

    setStatusMessage(summaryMsg);
  };

  const executeTwoWaySync = async (
    file: DriveBackupFile,
    preview: ParsedDriveBackup,
    plan: VaultDiffPlan,
    resolutions: Record<string, ConflictResolutionChoice>
  ) => {
    if (!user || !accessToken) return;
    if (!isOnline) {
      setErrorMessage(t.cloudDrive.errorOffline);
      return;
    }

    const snapshotState = latestStateRef.current;
    const snap: PreRestoreSnapshot = {
      createdAtIso: new Date().toISOString(),
      reason: 'sync',
      sourceFileName: file.name,
      appState: snapshotState,
    };
    await savePreRestoreSnapshot(snap);
    setPreRestoreSnapshot(snap);

    const mergeResult = applyVaultMerge({
      localState: snapshotState,
      cloudState: preview.appState,
      plan,
      resolutions,
      mode: 'merge',
    });

    let uploaded = false;
    let updatedDriveFile = file;
    const isNoOp =
      mergeResult.addedCount === 0 &&
      mergeResult.updatedCount === 0 &&
      mergeResult.conflictResolvedCount === 0 &&
      !mergeResult.needsCloudUpload;

    if (mergeResult.needsCloudUpload) {
      updatedDriveFile = await updateDriveBackup(
        accessToken,
        file.id,
        mergeResult.nextState,
        FOUNDER_IDENTITY.appVersion,
        file.name
      );
      await recordDriveBackupMeta(
        user.uid,
        updatedDriveFile,
        mergeResult.nextState,
        FOUNDER_IDENTITY.appVersion
      );
      uploaded = true;
    }

    const summaryMsg = isNoOp
      ? t.cloudDrive.syncNoDiff
      : tr(t.cloudDrive.syncSuccessSummary, {
          added: mergeResult.addedCount,
          updated: mergeResult.updatedCount,
          skipped: mergeResult.skippedCount,
          preserved: mergeResult.preservedCount,
          conflicts: mergeResult.conflictResolvedCount,
        });

    commitState((prev) => {
      const reapplied = applyVaultMerge({
        localState: prev,
        cloudState: preview.appState,
        plan,
        resolutions,
        mode: 'merge',
      });
      return {
        ...reapplied.nextState,
        driveSync: appendSyncHistory(prev.driveSync, {
          action: 'sync_manual',
          status:
            reapplied.conflictResolvedCount > 0 ? 'conflict_resolved' : 'success',
          fileId: updatedDriveFile.id,
          fileName: updatedDriveFile.name,
          addedCount: reapplied.addedCount,
          updatedCount: reapplied.updatedCount,
          skippedCount: reapplied.skippedCount,
          preservedCount: reapplied.preservedCount,
          conflictCount: reapplied.conflictResolvedCount,
          uploadedAfterSync: uploaded,
          updateLastSync: true,
          cloudExportedAtIso: new Date().toISOString(),
          message: summaryMsg,
        }),
      };
    });

    setStatusMessage(summaryMsg);
    if (uploaded) {
      await loadBackups(accessToken);
    }
  };

  const handleManualSync = async (targetFileOverride?: DriveBackupFile) => {
    if (!user || !accessToken) return;
    if (!isOnline) {
      setErrorMessage(t.cloudDrive.errorOffline);
      return;
    }
    await runSingleFlight(async () => {
      const snapshotState = latestStateRef.current;
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        let targetFile = targetFileOverride ?? resolveActiveBackupFile();
        if (!targetFile) {
          const latestFiles = await listDompetBackups(accessToken);
          setBackups(latestFiles);
          targetFile = latestFiles[0] ?? null;
        }

        // If user has no backup on Drive yet, create initial synced backup cleanly
        if (!targetFile) {
          const created = await createDriveBackup(
            accessToken,
            snapshotState,
            FOUNDER_IDENTITY.appVersion
          );
          await recordDriveBackupMeta(
            user.uid,
            created,
            snapshotState,
            FOUNDER_IDENTITY.appVersion
          );
          commitState((prev) => ({
            ...prev,
            driveSync: appendSyncHistory(prev.driveSync, {
              action: 'sync_manual',
              status: 'success',
              fileId: created.id,
              fileName: created.name,
              addedCount: 0,
              updatedCount: 0,
              skippedCount: 0,
              preservedCount:
                prev.transactions.length + prev.goals.length + prev.debts.length,
              uploadedAfterSync: true,
              updateLastSync: true,
              updateLastBackup: true,
              message: t.cloudDrive.backupSuccess,
            }),
          }));
          setStatusMessage(t.cloudDrive.backupSuccess);
          await loadBackups(accessToken);
          return;
        }

        const preview = await downloadDriveBackup(accessToken, targetFile.id);
        const plan = computeVaultDiffPlan({
          localState: snapshotState,
          cloudState: preview.appState,
          cloudExportedAtIso: preview.exportedAtIso,
          lastSyncAtIso: snapshotState.driveSync?.lastSyncAtIso,
          purpose: 'sync',
        });

        if (plan.conflicts.length > 0) {
          const defaultResolutions: Record<string, ConflictResolutionChoice> = {};
          for (const c of plan.conflicts) {
            defaultResolutions[c.conflictKey] = 'local';
          }
          setPendingConflicts({
            source: 'sync',
            file: targetFile,
            preview,
            plan,
            resolutions: defaultResolutions,
            expandedKeys: {},
          });
          return;
        }

        await executeTwoWaySync(targetFile, preview, plan, {});
      } catch (err) {
        const msg = mapDriveError(err, t.cloudDrive.errorOperationFailed);
        setErrorMessage(msg);
        commitState((prev) => ({
          ...prev,
          driveSync: appendSyncHistory(prev.driveSync, {
            action: 'sync_manual',
            status: 'failed',
            message: msg,
          }),
        }));
      }
    });
  };

  const restoreModalPreview = useMemo(() => {
    if (!pendingAction || pendingAction.kind !== 'restore') return null;
    return previewRestoreFromBackup({
      localState: state,
      cloudState: pendingAction.preview.appState,
      cloudExportedAtIso: pendingAction.preview.exportedAtIso,
      mode: pendingAction.mode,
    });
  }, [pendingAction, state]);

  const handleConfirmPendingAction = async () => {
    if (!pendingAction || !user) return;
    const action = pendingAction;
    await runSingleFlight(async () => {
      const snapshotState = latestStateRef.current;
      setErrorMessage(null);
      setStatusMessage(null);

      try {
        if (action.kind === 'restore') {
          const summary = previewRestoreFromBackup({
            localState: snapshotState,
            cloudState: action.preview.appState,
            cloudExportedAtIso: action.preview.exportedAtIso,
            mode: action.mode,
          });

          if (action.mode === 'merge' && summary.plan.conflicts.length > 0) {
            const defaultResolutions: Record<string, ConflictResolutionChoice> = {};
            for (const c of summary.plan.conflicts) {
              defaultResolutions[c.conflictKey] = 'local';
            }
            setPendingAction(null);
            setPendingConflicts({
              source: 'restore',
              file: action.file,
              preview: action.preview,
              plan: summary.plan,
              resolutions: defaultResolutions,
              expandedKeys: {},
            });
            return;
          }

          await executeRestoreApply(
            action.file,
            action.preview,
            action.mode,
            summary.plan,
            {}
          );
          setPendingAction(null);
          return;
        }

        if (!accessToken) {
          setPendingAction(null);
          return;
        }
        if (!isOnline) {
          setErrorMessage(t.cloudDrive.errorOffline);
          setPendingAction(null);
          return;
        }

        if (action.kind === 'overwrite') {
          const updated = await updateDriveBackup(
            accessToken,
            action.file.id,
            snapshotState,
            FOUNDER_IDENTITY.appVersion,
            action.file.name
          );
          await recordDriveBackupMeta(
            user.uid,
            updated,
            snapshotState,
            FOUNDER_IDENTITY.appVersion
          );
          commitState((prev) => ({
            ...prev,
            driveSync: appendSyncHistory(prev.driveSync, {
              action: 'backup_update',
              status: 'success',
              fileId: updated.id,
              fileName: updated.name,
              updatedCount: prev.transactions.length + prev.goals.length + prev.debts.length,
              uploadedAfterSync: true,
              updateLastBackup: true,
              message: t.cloudDrive.overwriteSuccess,
            }),
          }));
          setStatusMessage(t.cloudDrive.overwriteSuccess);
          setPendingAction(null);
          await loadBackups(accessToken);
        } else if (action.kind === 'delete') {
          await deleteDriveBackup(accessToken, action.file.id);
          await deleteDriveBackupMeta(user.uid, action.file.id);
          setStatusMessage(t.cloudDrive.deleteSuccess);
          setPendingAction(null);
          await loadBackups(accessToken);
        }
      } catch (err) {
        setErrorMessage(mapDriveError(err, t.cloudDrive.errorOperationFailed));
        setPendingAction(null);
      }
    });
  };

  const handleApplyConflicts = async () => {
    if (!pendingConflicts) return;
    const session = pendingConflicts;
    await runSingleFlight(async () => {
      setErrorMessage(null);
      setStatusMessage(null);

      try {
        if (session.source === 'restore') {
          await executeRestoreApply(
            session.file,
            session.preview,
            'merge',
            session.plan,
            session.resolutions
          );
        } else {
          await executeTwoWaySync(
            session.file,
            session.preview,
            session.plan,
            session.resolutions
          );
        }
        setPendingConflicts(null);
      } catch (err) {
        setErrorMessage(mapDriveError(err, t.cloudDrive.errorOperationFailed));
      }
    });
  };

  const handleCancelRestoreOrSync = () => {
    if (pendingAction?.kind === 'restore') {
      const cancelledFile = pendingAction.file;
      commitState((prev) => ({
        ...prev,
        driveSync: appendSyncHistory(prev.driveSync, {
          action: pendingAction.mode === 'replace' ? 'restore_replace' : 'restore_merge',
          status: 'cancelled',
          fileId: cancelledFile.id,
          fileName: cancelledFile.name,
          message: t.common.cancel,
        }),
      }));
    }
    setPendingAction(null);
  };

  const handleCancelConflicts = () => {
    if (pendingConflicts) {
      const session = pendingConflicts;
      commitState((prev) => ({
        ...prev,
        driveSync: appendSyncHistory(prev.driveSync, {
          action: session.source === 'restore' ? 'restore_merge' : 'sync_manual',
          status: 'cancelled',
          fileId: session.file.id,
          fileName: session.file.name,
          conflictCount: session.plan.conflicts.length,
          message: t.common.cancel,
        }),
      }));
    }
    setPendingConflicts(null);
  };

  const handleRollbackPreRestoreSnapshot = async () => {
    if (!preRestoreSnapshot) return;
    setErrorMessage(null);
    setStatusMessage(null);
    commitState((prev) => ({
      ...preRestoreSnapshot.appState,
      driveSync: appendSyncHistory(prev.driveSync, {
        action: 'restore_rollback',
        status: 'success',
        fileName: preRestoreSnapshot.sourceFileName,
        message: t.cloudDrive.snapshotRollbackDone,
      }),
    }));
    setStatusMessage(t.cloudDrive.snapshotRollbackDone);
  };

  const actionLabelForHistory = (action: SyncHistoryAction): string => {
    switch (action) {
      case 'backup_create':
        return t.cloudDrive.historyActionBackupCreate;
      case 'backup_update':
        return t.cloudDrive.historyActionBackupUpdate;
      case 'restore_merge':
        return t.cloudDrive.historyActionRestoreMerge;
      case 'restore_replace':
        return t.cloudDrive.historyActionRestoreReplace;
      case 'restore_rollback':
        return t.cloudDrive.historyActionRollback;
      case 'sync_manual':
        return t.cloudDrive.historyActionSyncManual;
    }
  };

  const statusLabelForHistory = (status: SyncHistoryStatus): string => {
    switch (status) {
      case 'conflict_resolved':
        return t.cloudDrive.historyStatusConflict;
      case 'cancelled':
        return t.cloudDrive.historyStatusCancelled;
      case 'failed':
        return t.cloudDrive.historyStatusFailed;
      default:
        return t.cloudDrive.historyStatusSuccess;
    }
  };

  const syncHistory = state.driveSync?.history ?? [];

  const statusBadge = !isOnline
    ? {
        label: t.cloudDrive.statusOfflineBadge,
        classes:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      }
    : user && hasDriveToken
    ? {
        label: t.cloudDrive.driveConnectedBadge,
        classes:
          'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      }
    : user && !hasDriveToken
    ? {
        label: t.cloudDrive.statusExpiredBadge,
        classes:
          'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      }
    : {
        label: t.cloudDrive.statusDisconnectedBadge,
        classes:
          'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };

  return (
    <section
      data-testid="google-drive-backup-panel"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-[#0F1E3D] dark:text-white">
              {t.profile.driveBackupTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.profile.driveBackupSub}
            </p>
          </div>
        </div>

        <span
          data-testid="drive-status-badge"
          className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border whitespace-nowrap ${statusBadge.classes}`}
        >
          {statusBadge.label}
        </span>
      </div>

      {/* Status Google Drive Card */}
      <div
        data-testid="drive-status-card"
        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
            {t.cloudDrive.statusSectionTitle}
          </p>
          {state.driveSync?.activeFileName && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              {t.cloudDrive.activeFileLabel}: {state.driveSync.activeFileName}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.cloudDrive.lastBackupLabel}
            </p>
            <p className="font-bold text-[#0F1E3D] dark:text-white mt-0.5">
              {formatDateTimeShort(state.driveSync?.lastBackupAtIso)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#132242] border border-slate-200/80 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.cloudDrive.lastSyncLabel}
            </p>
            <p className="font-bold text-[#0F1E3D] dark:text-white mt-0.5">
              {formatDateTimeShort(state.driveSync?.lastSyncAtIso)}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.cloudDrive.manualSyncNote}
        </p>
      </div>

      {/* Signed-out state */}
      {!user && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {t.cloudDrive.tokenNeededNotice}
          </p>
          <GoogleSignInButton
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            testId="drive-google-signin-btn"
          />
        </div>
      )}

      {/* Signed-in state */}
      {user && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F1E3D] dark:text-white truncate">
                {tr(t.cloudDrive.signedInAs, {
                  email: user.email || user.displayName || 'Google',
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!hasDriveToken && (
                <GoogleSignInButton
                  onClick={handleReconnectDrive}
                  disabled={signingIn}
                  label={t.cloudDrive.reconnectDriveBtn}
                  testId="drive-reconnect-btn"
                />
              )}
              <button
                type="button"
                onClick={signOutUser}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.cloudDrive.signOutBtn}</span>
              </button>
            </div>
          </div>

          {hasDriveToken && (
            <>
              {/* Primary Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="drive-backup-now-btn"
                  onClick={handleCreateBackup}
                  disabled={busyAction}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CloudUpload className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cloudDrive.backupNowBtn}</span>
                </button>

                <button
                  type="button"
                  data-testid="drive-restore-menu-btn"
                  onClick={() => void handleRestoreFromMenu()}
                  disabled={busyAction || loadingList}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cloudDrive.restoreMenuBtn}</span>
                </button>

                <button
                  type="button"
                  data-testid="drive-sync-now-btn"
                  onClick={() => void handleManualSync()}
                  disabled={busyAction || loadingList}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-emerald-600 dark:border-emerald-400 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 disabled:opacity-60 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cloudDrive.syncNowBtn}</span>
                </button>

                <button
                  type="button"
                  data-testid="drive-refresh-btn"
                  onClick={() => loadBackups()}
                  disabled={loadingList || busyAction}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t.cloudDrive.refreshListBtn}</span>
                </button>
              </div>

              {/* Backups List */}
              <div ref={backupListRef} className="space-y-2">
                {loadingList ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.cloudDrive.loadingBackups}
                  </p>
                ) : backups.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.cloudDrive.noBackupsYet}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {backups.map((file) => (
                      <li
                        key={file.id}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <HardDrive
                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0F1E3D] dark:text-white truncate">
                              {file.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatDateTimeShort(file.modifiedTime)}
                              {file.size
                                ? ` · ${Math.max(1, Math.round(Number(file.size) / 1024))} KB`
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => void handlePrepareRestore(file)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#0F1E3D] dark:bg-amber-400 text-white dark:text-[#0F1E3D] text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            <span>{t.cloudDrive.restoreBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => void handleManualSync(file)}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl border border-emerald-500/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                            <span>{t.cloudDrive.syncFileBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => setPendingAction({ kind: 'overwrite', file })}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl border border-slate-300 dark:border-slate-700 text-[11px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {t.cloudDrive.overwriteBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => setPendingAction({ kind: 'delete', file })}
                            aria-label={`${t.cloudDrive.deleteBtn} ${file.name}`}
                            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>{t.cloudDrive.deleteBtn}</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Pre-Restore Local Snapshot Rollback Button */}
      {preRestoreSnapshot && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            data-testid="drive-rollback-snapshot-btn"
            disabled={busyAction}
            onClick={() => void handleRollbackPreRestoreSnapshot()}
            className="min-h-[38px] px-3.5 py-1.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.cloudDrive.snapshotRollbackBtn}</span>
          </button>
        </div>
      )}

      {/* Sync History Section */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
        <button
          type="button"
          data-testid="drive-history-toggle-btn"
          onClick={() => setHistoryOpen((prev) => !prev)}
          className="w-full min-h-[38px] flex items-center justify-between gap-2 text-xs font-bold text-[#0F1E3D] dark:text-white"
        >
          <span className="inline-flex items-center gap-1.5">
            <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {t.cloudDrive.historyTitle} ({syncHistory.length})
            </span>
          </span>
          {historyOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {historyOpen && (
          <div data-testid="drive-sync-history-list" className="mt-2 space-y-2">
            {syncHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.cloudDrive.historyEmpty}
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-60 overflow-y-auto pe-1">
                {syncHistory.slice(0, 10).map((item) => (
                  <li
                    key={item.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-bold text-[#0F1E3D] dark:text-white">
                        {actionLabelForHistory(item.action)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg font-semibold ${
                          item.status === 'failed'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : item.status === 'cancelled'
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {statusLabelForHistory(item.status)}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-snug">
                      {item.message}
                    </p>
                    <p className="text-slate-400 dark:text-slate-500">
                      {formatDateTimeShort(item.timestampIso)}
                      {item.fileName ? ` · ${item.fileName}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {statusMessage && (
        <div
          role="status"
          data-testid="drive-status-message"
          className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {(errorMessage || authError) && (
        <div
          role="alert"
          data-testid="drive-error-message"
          className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-800 dark:text-rose-200 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage || authError}</span>
        </div>
      )}

      {/* Explicit Confirmation Modal for Restore / Update / Delete */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-6 shadow-xl space-y-4">
            <h4
              id="drive-confirm-title"
              className="text-base font-extrabold text-[#0F1E3D] dark:text-white"
            >
              {pendingAction.kind === 'overwrite'
                ? t.cloudDrive.confirmOverwriteTitle
                : pendingAction.kind === 'restore'
                ? t.cloudDrive.confirmRestoreTitle
                : t.cloudDrive.confirmDeleteTitle}
            </h4>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {pendingAction.kind === 'overwrite'
                ? tr(t.cloudDrive.confirmOverwriteDesc, { fileName: pendingAction.file.name })
                : pendingAction.kind === 'restore'
                ? tr(t.cloudDrive.confirmRestoreDesc, { fileName: pendingAction.file.name })
                : tr(t.cloudDrive.confirmDeleteDesc, { fileName: pendingAction.file.name })}
            </p>

            {pendingAction.kind === 'restore' && restoreModalPreview && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <p className="text-xs font-bold text-[#0F1E3D] dark:text-amber-300">
                    {tr(t.cloudDrive.restoreSummaryLabel, {
                      txCount: pendingAction.preview.summary.transactionCount,
                      goalCount: pendingAction.preview.summary.goalCount,
                      debtCount: pendingAction.preview.summary.debtCount,
                    })}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {tr(t.cloudDrive.restorePreviewCounts, {
                      addCount: restoreModalPreview.toAddCount,
                      updateCount: restoreModalPreview.toUpdateCount,
                      skipCount: restoreModalPreview.skippedDuplicateCount,
                      keepCount: restoreModalPreview.preservedLocalCount,
                    })}
                  </p>
                </div>

                {/* Safe Merge vs Full Replace choice */}
                <div className="space-y-2 text-xs">
                  <label className="flex items-start gap-2 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      checked={pendingAction.mode === 'merge'}
                      onChange={() =>
                        setPendingAction({ ...pendingAction, mode: 'merge' })
                      }
                      className="mt-0.5"
                    />
                    <span className="font-semibold text-[#0F1E3D] dark:text-white">
                      {t.cloudDrive.restoreModeMergeLabel}
                    </span>
                  </label>
                  <label className="flex items-start gap-2 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      checked={pendingAction.mode === 'replace'}
                      onChange={() =>
                        setPendingAction({ ...pendingAction, mode: 'replace' })
                      }
                      className="mt-0.5"
                    />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {t.cloudDrive.restoreModeReplaceLabel}
                    </span>
                  </label>
                </div>

                {pendingAction.mode === 'merge' && restoreModalPreview.conflictCount > 0 && (
                  <p className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    {tr(t.cloudDrive.restoreConflictWarning, {
                      count: restoreModalPreview.conflictCount,
                    })}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={handleCancelRestoreOrSync}
                className="min-h-[40px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleConfirmPendingAction}
                className={`min-h-[40px] px-4 py-2 rounded-2xl text-white text-xs font-bold ${
                  pendingAction.kind === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {t.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conflict Resolution Modal (Never Silently Overwrites) */}
      {pendingConflicts && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-conflict-title"
          data-testid="drive-conflict-modal"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-700 p-6 shadow-xl space-y-4">
            <h4
              id="drive-conflict-title"
              className="text-base font-extrabold text-[#0F1E3D] dark:text-white"
            >
              {tr(t.cloudDrive.conflictModalTitle, {
                count: pendingConflicts.plan.conflicts.length,
              })}
            </h4>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.cloudDrive.conflictModalDesc}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, ConflictResolutionChoice> = {};
                  for (const c of pendingConflicts.plan.conflicts) {
                    next[c.conflictKey] = 'local';
                  }
                  setPendingConflicts({ ...pendingConflicts, resolutions: next });
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {t.cloudDrive.conflictChooseAllLocal}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, ConflictResolutionChoice> = {};
                  for (const c of pendingConflicts.plan.conflicts) {
                    next[c.conflictKey] = 'cloud';
                  }
                  setPendingConflicts({ ...pendingConflicts, resolutions: next });
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {t.cloudDrive.conflictChooseAllCloud}
              </button>
            </div>

            <div className="space-y-3">
              {pendingConflicts.plan.conflicts.map((conflict: SyncConflictItem) => {
                const chosen =
                  pendingConflicts.resolutions[conflict.conflictKey] ?? 'local';
                const expanded = Boolean(
                  pendingConflicts.expandedKeys[conflict.conflictKey]
                );
                return (
                  <div
                    key={conflict.conflictKey}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
                        {conflict.label}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingConflicts({
                            ...pendingConflicts,
                            expandedKeys: {
                              ...pendingConflicts.expandedKeys,
                              [conflict.conflictKey]: !expanded,
                            },
                          })
                        }
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 underline"
                      >
                        {expanded
                          ? t.cloudDrive.conflictHideDetailsBtn
                          : t.cloudDrive.conflictReviewBothBtn}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setPendingConflicts({
                            ...pendingConflicts,
                            resolutions: {
                              ...pendingConflicts.resolutions,
                              [conflict.conflictKey]: 'local',
                            },
                          })
                        }
                        className={`text-start p-3 rounded-2xl border transition-colors space-y-1 ${
                          chosen === 'local'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500'
                            : 'bg-white dark:bg-[#132242] border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          {t.cloudDrive.conflictKeepLocalBtn} · {t.cloudDrive.conflictLocalTitle}
                        </p>
                        <p className="font-semibold text-[#0F1E3D] dark:text-white">
                          {conflict.localSummary}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {formatDateTimeShort(conflict.localUpdatedAtIso)}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPendingConflicts({
                            ...pendingConflicts,
                            resolutions: {
                              ...pendingConflicts.resolutions,
                              [conflict.conflictKey]: 'cloud',
                            },
                          })
                        }
                        className={`text-start p-3 rounded-2xl border transition-colors space-y-1 ${
                          chosen === 'cloud'
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500'
                            : 'bg-white dark:bg-[#132242] border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <p className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300">
                          {t.cloudDrive.conflictKeepCloudBtn} · {t.cloudDrive.conflictCloudTitle}
                        </p>
                        <p className="font-semibold text-[#0F1E3D] dark:text-white">
                          {conflict.cloudSummary}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {formatDateTimeShort(conflict.cloudUpdatedAtIso)}
                        </p>
                      </button>
                    </div>

                    {expanded && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono bg-white dark:bg-[#132242] p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
                        <pre className="whitespace-pre-wrap break-all">
                          {JSON.stringify(conflict.localRecord, null, 2)}
                        </pre>
                        <pre className="whitespace-pre-wrap break-all">
                          {JSON.stringify(conflict.cloudRecord, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={handleCancelConflicts}
                className="min-h-[40px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void handleApplyConflicts()}
                className="min-h-[40px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {t.cloudDrive.conflictApplyBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
