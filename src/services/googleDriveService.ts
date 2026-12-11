import { AppState } from '../types/dompet';
import {
  buildDriveBackupFileName,
  parseBackupJsonText,
  ParsedDriveBackup,
  serializeBackupPayload,
} from './driveBackupValidator';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface DriveRequestOptions {
  fetchFn?: FetchLike;
  timeoutMs?: number;
}

export interface DriveBackupFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: string;
}

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in with Google again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export class DriveNetworkError extends Error {
  constructor(
    message = 'Network connection to Google Drive failed. Please check your internet connection and try again.'
  ) {
    super(message);
    this.name = 'DriveNetworkError';
  }
}

async function performDriveFetch(
  url: string,
  init: RequestInit,
  actionLabel: string,
  options?: DriveRequestOptions
): Promise<Response> {
  const fetchFn: FetchLike = options?.fetchFn ?? globalThis.fetch.bind(globalThis);
  const timeoutMs = options?.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchFn(url, {
      ...init,
      signal: controller.signal,
    });
    return res;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new DriveNetworkError(
        `Google Drive request timed out while trying to ${actionLabel}. Please check your connection and try again.`
      );
    }
    throw new DriveNetworkError(
      `Unable to reach Google Drive while trying to ${actionLabel}. Check your internet connection.`
    );
  } finally {
    clearTimeout(timer);
  }
}

async function ensureOkResponse(res: Response, actionLabel: string): Promise<Response> {
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError(
      `Google Drive authorization expired or permission was revoked (${res.status}) while trying to ${actionLabel}. Please reconnect Google Drive.`
    );
  }
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(
      `Google Drive ${actionLabel} failed (${res.status}): ${bodyText.slice(0, 200) || res.statusText}`
    );
  }
  return res;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  contentJson: string
): { body: string; boundary: string } {
  const boundary = `dompet_detective_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    contentJson,
    `--${boundary}--`,
  ].join('\r\n');
  return { body, boundary };
}

export async function listDompetBackups(
  accessToken: string,
  options?: DriveRequestOptions
): Promise<DriveBackupFile[]> {
  if (!accessToken.trim()) {
    throw new DriveAuthError();
  }
  const query = encodeURIComponent(
    "trashed = false and (appProperties has { key='app' and value='dompet-detective' } or name contains 'dompet-detective-backup')"
  );
  const fields = encodeURIComponent('files(id,name,mimeType,modifiedTime,size)');
  const url = `${DRIVE_FILES_API}?q=${query}&orderBy=modifiedTime desc&pageSize=25&fields=${fields}`;

  const res = await performDriveFetch(
    url,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    'list backups',
    options
  );
  await ensureOkResponse(res, 'list backups');
  const data = (await res.json()) as { files?: DriveBackupFile[] };
  return data.files ?? [];
}

export async function createDriveBackup(
  accessToken: string,
  appState: AppState,
  appVersion: string,
  customFileName?: string,
  options?: DriveRequestOptions
): Promise<DriveBackupFile> {
  if (!accessToken.trim()) {
    throw new DriveAuthError();
  }
  const fileName = customFileName || buildDriveBackupFileName();
  const payload = serializeBackupPayload(appState, appVersion);
  const { body, boundary } = buildMultipartBody(
    {
      name: fileName,
      mimeType: 'application/json',
      description: 'Dompet Detective offline vault backup',
      appProperties: {
        app: 'dompet-detective',
        schemaVersion: String(payload.schemaVersion),
      },
    },
    JSON.stringify(payload, null, 2)
  );

  const fields = encodeURIComponent('id,name,mimeType,modifiedTime,size');
  const res = await performDriveFetch(
    `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=${fields}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
    'upload backup',
    options
  );

  await ensureOkResponse(res, 'upload backup');
  return (await res.json()) as DriveBackupFile;
}

export async function updateDriveBackup(
  accessToken: string,
  fileId: string,
  appState: AppState,
  appVersion: string,
  fileName?: string,
  options?: DriveRequestOptions
): Promise<DriveBackupFile> {
  if (!accessToken.trim()) {
    throw new DriveAuthError();
  }
  const payload = serializeBackupPayload(appState, appVersion);
  const metadata: Record<string, unknown> = {
    mimeType: 'application/json',
    appProperties: {
      app: 'dompet-detective',
      schemaVersion: String(payload.schemaVersion),
    },
  };
  if (fileName) {
    metadata.name = fileName;
  }

  const { body, boundary } = buildMultipartBody(metadata, JSON.stringify(payload, null, 2));
  const fields = encodeURIComponent('id,name,mimeType,modifiedTime,size');
  const safeId = encodeURIComponent(fileId);

  const res = await performDriveFetch(
    `${DRIVE_UPLOAD_API}/${safeId}?uploadType=multipart&fields=${fields}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
    'overwrite backup',
    options
  );

  await ensureOkResponse(res, 'overwrite backup');
  return (await res.json()) as DriveBackupFile;
}

export async function downloadDriveBackup(
  accessToken: string,
  fileId: string,
  options?: DriveRequestOptions
): Promise<ParsedDriveBackup> {
  if (!accessToken.trim()) {
    throw new DriveAuthError();
  }
  const safeId = encodeURIComponent(fileId);
  const res = await performDriveFetch(
    `${DRIVE_FILES_API}/${safeId}?alt=media`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    'download backup',
    options
  );
  await ensureOkResponse(res, 'download backup');
  const rawText = await res.text();
  return parseBackupJsonText(rawText);
}

export async function deleteDriveBackup(
  accessToken: string,
  fileId: string,
  options?: DriveRequestOptions
): Promise<void> {
  if (!accessToken.trim()) {
    throw new DriveAuthError();
  }
  const safeId = encodeURIComponent(fileId);
  const res = await performDriveFetch(
    `${DRIVE_FILES_API}/${safeId}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    'delete backup',
    options
  );
  if (res.status === 204 || res.status === 200) {
    return;
  }
  await ensureOkResponse(res, 'delete backup');
}
