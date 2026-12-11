import { AppState } from '../types/dompet';
import { PreRestoreSnapshot } from '../storage/localDb';
import {
  BackupCryptoError,
  DEFAULT_PBKDF2_ITERATIONS,
  decryptBackupEnvelope,
  encryptBackupPlaintext,
  isEncryptedBackupEnvelope,
} from './backupCrypto';
import {
  BackupValidationError,
  ParsedDriveBackup,
  buildDriveBackupFileName,
  parseBackupJsonText,
  serializeBackupPayload,
} from './driveBackupValidator';
import {
  ConflictResolutionChoice,
  MergeApplyResult,
  RestoreMode,
  RestorePreviewSummary,
  applyVaultMerge,
  previewRestoreFromBackup,
} from './driveSyncEngine';

export interface LocalBackupExportResult {
  encrypted: boolean;
  fileName: string;
  content: string;
  selfTestVerified: boolean;
  transactionCount: number;
  goalCount: number;
  budgetCount: number;
  debtCount: number;
}

export type LocalBackupInspectResult =
  | { status: 'needs_passphrase'; isEncrypted: true }
  | {
      status: 'ready';
      wasEncrypted: boolean;
      parsed: ParsedDriveBackup;
    }
  | {
      status: 'error';
      code: string;
      message: string;
    };

export async function prepareLocalBackupExport(
  appState: AppState,
  appVersion: string,
  options: {
    encrypt: boolean;
    passphrase?: string;
    nowDate?: Date;
    iterations?: number;
  }
): Promise<LocalBackupExportResult> {
  const nowDate = options.nowDate ?? new Date();
  const payload = serializeBackupPayload(appState, appVersion, nowDate.toISOString());
  const plainJson = JSON.stringify(payload, null, 2);
  const baseName = buildDriveBackupFileName(nowDate);

  if (!options.encrypt) {
    return {
      encrypted: false,
      fileName: baseName,
      content: plainJson,
      selfTestVerified: true,
      transactionCount: payload.summary.transactionCount,
      goalCount: payload.summary.goalCount,
      budgetCount: payload.summary.budgetCount,
      debtCount: payload.summary.debtCount,
    };
  }

  const cleanPass = (options.passphrase ?? '').trim();
  const iterations = options.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const encryptedJson = await encryptBackupPlaintext(plainJson, cleanPass, iterations);
  // Mandatory self-test verification before presenting export file to user
  const verifiedPlain = await decryptBackupEnvelope(encryptedJson, cleanPass);
  if (verifiedPlain !== plainJson) {
    throw new BackupCryptoError(
      'WRONG_PASSPHRASE_OR_TAMPERED',
      'Backup encryption self-test mismatch.'
    );
  }

  return {
    encrypted: true,
    fileName: baseName.replace(/\.json$/i, '.encrypted.json'),
    content: encryptedJson,
    selfTestVerified: true,
    transactionCount: payload.summary.transactionCount,
    goalCount: payload.summary.goalCount,
    budgetCount: payload.summary.budgetCount,
    debtCount: payload.summary.debtCount,
  };
}

export async function inspectLocalBackupText(
  rawText: string,
  passphrase?: string
): Promise<LocalBackupInspectResult> {
  if (!rawText || rawText.trim().length === 0) {
    return {
      status: 'error',
      code: 'EMPTY_PAYLOAD',
      message: 'Backup file is empty.',
    };
  }

  const encrypted = isEncryptedBackupEnvelope(rawText);
  let plainText = rawText;

  if (encrypted) {
    const cleanPass = (passphrase ?? '').trim();
    if (!cleanPass) {
      return { status: 'needs_passphrase', isEncrypted: true };
    }
    try {
      plainText = await decryptBackupEnvelope(rawText, cleanPass);
    } catch (err) {
      if (err instanceof BackupCryptoError) {
        return {
          status: 'error',
          code: err.code,
          message: err.message,
        };
      }
      return {
        status: 'error',
        code: 'DECRYPT_FAILED',
        message: 'Failed to decrypt encrypted backup file.',
      };
    }
  }

  try {
    const parsed = parseBackupJsonText(plainText);
    return {
      status: 'ready',
      wasEncrypted: encrypted,
      parsed,
    };
  } catch (err) {
    if (err instanceof BackupValidationError) {
      return {
        status: 'error',
        code: err.code,
        message: err.message,
      };
    }
    return {
      status: 'error',
      code: 'INVALID_JSON',
      message: 'Invalid Dompet Detective backup structure.',
    };
  }
}

export function previewLocalBackupRestore(
  localState: AppState,
  parsed: ParsedDriveBackup,
  mode: RestoreMode
): RestorePreviewSummary {
  return previewRestoreFromBackup({
    localState,
    cloudState: parsed.appState,
    cloudExportedAtIso: parsed.exportedAtIso,
    mode,
  });
}

export function createPreRestoreSnapshotRecord(
  localState: AppState,
  sourceFileName: string,
  nowIso = new Date().toISOString()
): PreRestoreSnapshot {
  const cloned = JSON.parse(JSON.stringify(localState)) as AppState;
  return {
    createdAtIso: nowIso,
    reason: 'restore',
    sourceFileName: sourceFileName || 'local-backup.json',
    appState: cloned,
  };
}

export function applyLocalBackupRestore(params: {
  localState: AppState;
  parsed: ParsedDriveBackup;
  mode: RestoreMode;
  resolutions?: Record<string, ConflictResolutionChoice>;
}): MergeApplyResult {
  const preview = previewLocalBackupRestore(params.localState, params.parsed, params.mode);
  return applyVaultMerge({
    localState: params.localState,
    cloudState: params.parsed.appState,
    plan: preview.plan,
    resolutions: params.resolutions,
    mode: params.mode,
  });
}
