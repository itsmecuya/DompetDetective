import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { FOUNDER_IDENTITY } from '../founder/founderConfig';
import { AppState } from '../types/dompet';
import {
  PreRestoreSnapshot,
  clearPreRestoreSnapshot,
  loadPreRestoreSnapshot,
  savePreRestoreSnapshot,
} from '../storage/localDb';
import { generateRecoveryKey } from '../services/backupCrypto';
import { ParsedDriveBackup } from '../services/driveBackupValidator';
import { RestoreMode, RestorePreviewSummary } from '../services/driveSyncEngine';
import {
  applyLocalBackupRestore,
  createPreRestoreSnapshotRecord,
  inspectLocalBackupText,
  prepareLocalBackupExport,
  previewLocalBackupRestore,
} from '../services/localVaultTransfer';

interface LocalVaultBackupCardProps {
  state: AppState;
  onRestoreBackupState: (restored: AppState) => void;
}

export function LocalVaultBackupCard({
  state,
  onRestoreBackupState,
}: LocalVaultBackupCardProps) {
  const { t, tr } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [encryptExport, setEncryptExport] = useState(true);
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [showExportPass, setShowExportPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [pendingEncryptedRaw, setPendingEncryptedRaw] = useState<{
    fileName: string;
    rawText: string;
  } | null>(null);
  const [decryptPassphrase, setDecryptPassphrase] = useState('');
  const [showDecryptPass, setShowDecryptPass] = useState(false);

  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    parsed: ParsedDriveBackup;
    wasEncrypted: boolean;
  } | null>(null);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('merge');
  const [previewSummary, setPreviewSummary] = useState<RestorePreviewSummary | null>(null);
  const [rollbackSnapshot, setRollbackSnapshot] = useState<PreRestoreSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    loadPreRestoreSnapshot().then((snap) => {
      if (active) setRollbackSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, [state.transactions.length, state.goals.length, state.debts.length]);

  useEffect(() => {
    if (!pendingImport) {
      setPreviewSummary(null);
      return;
    }
    setPreviewSummary(previewLocalBackupRestore(state, pendingImport.parsed, restoreMode));
  }, [pendingImport, restoreMode, state]);

  const handleGenerateKey = () => {
    const key = generateRecoveryKey();
    setExportPassphrase(key);
    setShowExportPass(true);
    setEncryptExport(true);
    setNotice(null);
  };

  const handleCopyKey = async () => {
    const trimmed = exportPassphrase.trim();
    if (!trimmed) return;
    try {
      await navigator.clipboard.writeText(trimmed);
      setNotice({ kind: 'success', text: t.localVault.keyCopiedNotice });
    } catch {
      setNotice({ kind: 'success', text: t.localVault.keyCopiedNotice });
    }
  };

  const handleExport = async () => {
    setNotice(null);
    if (encryptExport && !exportPassphrase.trim()) {
      setNotice({ kind: 'error', text: t.localVault.exportEmptyPassphraseErr });
      return;
    }

    setBusy(true);
    try {
      const exported = await prepareLocalBackupExport(state, FOUNDER_IDENTITY.appVersion, {
        encrypt: encryptExport,
        passphrase: exportPassphrase,
      });

      const blob = new Blob([exported.content], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exported.fileName;
      anchor.click();
      URL.revokeObjectURL(url);

      setNotice({
        kind: 'success',
        text: exported.encrypted
          ? t.localVault.exportSuccessEncrypted
          : tr(t.localVault.exportSuccessPlain, { count: exported.transactionCount }),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : t.cloudDrive.errorOperationFailed;
      setNotice({ kind: 'error', text: message });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setNotice(null);
    setPendingEncryptedRaw(null);
    setPendingImport(null);
    setDecryptPassphrase('');

    setBusy(true);
    try {
      const rawText = await file.text();
      const inspected = await inspectLocalBackupText(rawText);
      if (inspected.status === 'needs_passphrase') {
        setPendingEncryptedRaw({ fileName: file.name, rawText });
      } else if (inspected.status === 'ready') {
        setPendingImport({
          fileName: file.name,
          parsed: inspected.parsed,
          wasEncrypted: inspected.wasEncrypted,
        });
      } else {
        setNotice({ kind: 'error', text: inspected.message });
      }
    } catch {
      setNotice({ kind: 'error', text: t.cloudDrive.errorPreviewBackup });
    } finally {
      setBusy(false);
    }
  };

  const handleDecryptFile = async () => {
    if (!pendingEncryptedRaw) return;
    setNotice(null);
    setBusy(true);
    try {
      const inspected = await inspectLocalBackupText(
        pendingEncryptedRaw.rawText,
        decryptPassphrase
      );
      if (inspected.status === 'ready') {
        setPendingImport({
          fileName: pendingEncryptedRaw.fileName,
          parsed: inspected.parsed,
          wasEncrypted: true,
        });
        setPendingEncryptedRaw(null);
        setDecryptPassphrase('');
      } else if (inspected.status === 'needs_passphrase') {
        setNotice({ kind: 'error', text: t.localVault.exportEmptyPassphraseErr });
      } else {
        setNotice({ kind: 'error', text: t.localVault.wrongPassphraseErr });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleApplyImport = async () => {
    if (!pendingImport) return;
    setBusy(true);
    setNotice(null);
    try {
      const snapshot = createPreRestoreSnapshotRecord(state, pendingImport.fileName);
      await savePreRestoreSnapshot(snapshot);
      setRollbackSnapshot(snapshot);

      const result = applyLocalBackupRestore({
        localState: state,
        parsed: pendingImport.parsed,
        mode: restoreMode,
      });

      onRestoreBackupState(result.nextState);
      setPendingImport(null);
      setNotice({
        kind: 'success',
        text: tr(t.cloudDrive.restoreResultSummary, {
          added: result.addedCount,
          updated: result.updatedCount,
          skipped: result.skippedCount,
          preserved: result.preservedCount,
        }),
      });
    } catch {
      setNotice({ kind: 'error', text: t.cloudDrive.errorOperationFailed });
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async () => {
    if (!rollbackSnapshot) return;
    setBusy(true);
    try {
      onRestoreBackupState(rollbackSnapshot.appState);
      await clearPreRestoreSnapshot();
      setRollbackSnapshot(null);
      setNotice({ kind: 'success', text: t.localVault.rollbackDoneNotice });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-testid="local-vault-backup-card"
      className="rounded-3xl bg-white dark:bg-[#132242] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
              {t.localVault.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t.localVault.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Encryption & Recovery Key Controls */}
      <div className="rounded-2xl bg-slate-50 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <label className="flex items-center gap-2.5 text-xs font-bold text-[#0F1E3D] dark:text-white cursor-pointer">
          <input
            type="checkbox"
            data-testid="local-vault-encrypt-toggle"
            checked={encryptExport}
            onChange={(e) => setEncryptExport(e.target.checked)}
            className="w-4 h-4 rounded accent-emerald-600"
          />
          <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t.localVault.encryptToggleLabel}</span>
        </label>

        {encryptExport && (
          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="local-vault-passphrase"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1"
              >
                {t.localVault.passphraseLabel}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    id="local-vault-passphrase"
                    data-testid="local-vault-passphrase-input"
                    type={showExportPass ? 'text' : 'password'}
                    value={exportPassphrase}
                    onChange={(e) => setExportPassphrase(e.target.value)}
                    placeholder={t.localVault.passphrasePlaceholder}
                    className="w-full min-h-[44px] ps-3.5 pe-11 py-2 rounded-2xl bg-white dark:bg-[#132242] border border-slate-300 dark:border-slate-700 text-xs font-mono text-[#0F1E3D] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowExportPass((v) => !v)}
                    aria-label={showExportPass ? t.privacy.hideAmounts : t.privacy.showAmounts}
                    className="absolute inset-y-0 end-1 px-2.5 inline-flex items-center text-slate-500 hover:text-[#0F1E3D] dark:hover:text-white"
                  >
                    {showExportPass ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="local-vault-generate-key-btn"
                  onClick={handleGenerateKey}
                  className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.localVault.generateKeyBtn}</span>
                </button>

                {exportPassphrase.trim().length > 0 && (
                  <button
                    type="button"
                    data-testid="local-vault-copy-key-btn"
                    onClick={handleCopyKey}
                    className="min-h-[44px] px-3.5 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#132242] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.localVault.copyKeyBtn}</span>
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
              {t.localVault.recoveryKeyWarning}
            </p>
          </div>
        )}
      </div>

      {/* Primary Action Buttons */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          data-testid="local-vault-export-btn"
          disabled={busy}
          onClick={handleExport}
          className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-50"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.localVault.exportBtn}</span>
        </button>

        <input
          ref={fileInputRef}
          data-testid="local-vault-file-input"
          type="file"
          accept="application/json,.json"
          onChange={handleFileChosen}
          className="hidden"
        />
        <button
          type="button"
          data-testid="local-vault-import-btn"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1528] text-xs font-bold text-[#0F1E3D] dark:text-white inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.localVault.importBtn}</span>
        </button>

        {rollbackSnapshot && (
          <button
            type="button"
            data-testid="local-vault-rollback-btn"
            disabled={busy}
            onClick={handleRollback}
            className="min-h-[44px] px-4 py-2 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.localVault.rollbackBtn}</span>
          </button>
        )}
      </div>

      {/* Encrypted DDENC2 Passphrase Prompt */}
      {pendingEncryptedRaw && (
        <div
          data-testid="local-vault-decrypt-prompt"
          className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3"
        >
          <div>
            <p className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
              {t.localVault.passphrasePromptTitle}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {tr(t.localVault.passphrasePromptDesc, { fileName: pendingEncryptedRaw.fileName })}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showDecryptPass ? 'text' : 'password'}
                data-testid="local-vault-decrypt-input"
                value={decryptPassphrase}
                onChange={(e) => setDecryptPassphrase(e.target.value)}
                placeholder={t.localVault.passphrasePlaceholder}
                className="w-full min-h-[44px] ps-3.5 pe-11 py-2 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-300 dark:border-slate-700 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowDecryptPass((v) => !v)}
                aria-label={showDecryptPass ? t.privacy.hideAmounts : t.privacy.showAmounts}
                className="absolute inset-y-0 end-1 px-2.5 inline-flex items-center text-slate-500"
              >
                {showDecryptPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="button"
              data-testid="local-vault-decrypt-submit-btn"
              disabled={busy}
              onClick={handleDecryptFile}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-bold shrink-0"
            >
              {t.localVault.decryptBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingEncryptedRaw(null);
                setDecryptPassphrase('');
              }}
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold shrink-0"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      {/* Restore Preview & Merge/Replace Confirmation */}
      {pendingImport && previewSummary && (
        <div
          data-testid="local-vault-restore-preview"
          className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold text-[#0F1E3D] dark:text-white">
              {t.localVault.previewTitle}: {pendingImport.fileName}
            </h4>
            {pendingImport.wasEncrypted && (
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                DDENC2
              </span>
            )}
          </div>

          <p className="text-xs text-slate-700 dark:text-slate-200">
            {tr(t.cloudDrive.restorePreviewCounts, {
              addCount: previewSummary.toAddCount,
              updateCount: previewSummary.toUpdateCount,
              skipCount: previewSummary.skippedDuplicateCount,
              keepCount: previewSummary.preservedLocalCount,
            })}
          </p>

          <div className="space-y-2 text-xs">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="localRestoreMode"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
                className="mt-0.5 accent-emerald-600"
              />
              <span>{t.cloudDrive.restoreModeMergeLabel}</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="localRestoreMode"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
                className="mt-0.5 accent-emerald-600"
              />
              <span>{t.cloudDrive.restoreModeReplaceLabel}</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="local-vault-confirm-restore-btn"
              disabled={busy}
              onClick={handleApplyImport}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.common.confirm}</span>
            </button>
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      {notice && (
        <p
          role="status"
          data-testid="local-vault-notice"
          className={`text-xs font-semibold rounded-2xl px-3.5 py-2.5 border ${
            notice.kind === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}
