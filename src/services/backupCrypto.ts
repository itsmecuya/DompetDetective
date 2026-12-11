export const DDENC2_FORMAT = 'DDENC2';
export const DDENC2_VERSION = 2;
export const DDENC2_KDF = 'PBKDF2-HMAC-SHA256';
export const DDENC2_CIPHER = 'AES-256-GCM';
export const DDENC2_AAD = 'DOMPET_DETECTIVE_VAULT_V2';
export const DEFAULT_PBKDF2_ITERATIONS = 210_000;
export const MIN_PBKDF2_ITERATIONS = 10_000;
export const MAX_PBKDF2_ITERATIONS = 1_000_000;

export interface EncryptedBackupEnvelope {
  format: typeof DDENC2_FORMAT;
  version: typeof DDENC2_VERSION;
  kdf: typeof DDENC2_KDF;
  iterations: number;
  cipher: typeof DDENC2_CIPHER;
  saltB64: string;
  ivB64: string;
  aad: string;
  ciphertextB64: string;
}

export type BackupCryptoErrorCode =
  | 'CRYPTO_UNAVAILABLE'
  | 'EMPTY_PASSPHRASE'
  | 'INVALID_ENVELOPE'
  | 'UNSUPPORTED_ALGORITHM'
  | 'WRONG_PASSPHRASE_OR_TAMPERED';

export class BackupCryptoError extends Error {
  readonly code: BackupCryptoErrorCode;

  constructor(code: BackupCryptoErrorCode, message: string) {
    super(message);
    this.name = 'BackupCryptoError';
    this.code = code;
  }
}

const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function getCryptoApi(): Crypto {
  const c = globalThis.crypto;
  if (!c || !c.subtle || typeof c.getRandomValues !== 'function') {
    throw new BackupCryptoError(
      'CRYPTO_UNAVAILABLE',
      'Web Crypto API is unavailable in this environment.'
    );
  }
  return c;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof b64 !== 'string' || b64.trim().length === 0) {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Missing Base64 payload.');
  }
  try {
    if (typeof Buffer !== 'undefined') {
      const normalized = b64.trim();
      if (!/^[A-Za-z0-9+/=]+$/.test(normalized) || normalized.length % 4 !== 0) {
        throw new Error('Malformed base64');
      }
      return new Uint8Array(Buffer.from(normalized, 'base64'));
    }
    const binary = atob(b64.trim());
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Invalid Base64 encoding in encrypted backup.');
  }
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}

async function deriveAesGcmKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const cryptoApi = getCryptoApi();
  const encoder = new TextEncoder();
  const baseKey = await cryptoApi.subtle.importKey(
    'raw',
    toArrayBuffer(encoder.encode(passphrase)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return cryptoApi.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

export function isEncryptedBackupEnvelope(rawText: string): boolean {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) return false;
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    return (
      Boolean(parsed) &&
      typeof parsed === 'object' &&
      parsed.format === DDENC2_FORMAT &&
      parsed.version === DDENC2_VERSION &&
      typeof parsed.ciphertextB64 === 'string'
    );
  } catch {
    return false;
  }
}

export function generateRecoveryKey(): string {
  const cryptoApi = getCryptoApi();
  const randomBytes = new Uint8Array(20);
  cryptoApi.getRandomValues(randomBytes);
  let chars = '';
  for (let i = 0; i < randomBytes.length; i += 1) {
    chars += RECOVERY_ALPHABET[randomBytes[i] % RECOVERY_ALPHABET.length];
  }
  return [
    'DDVK',
    chars.slice(0, 4),
    chars.slice(4, 8),
    chars.slice(8, 12),
    chars.slice(12, 16),
    chars.slice(16, 20),
  ].join('-');
}

export async function encryptBackupPlaintext(
  plaintextJson: string,
  passphrase: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<string> {
  const cleanPass = passphrase.trim();
  if (!cleanPass) {
    throw new BackupCryptoError('EMPTY_PASSPHRASE', 'Encryption passphrase cannot be empty.');
  }
  if (
    !Number.isInteger(iterations) ||
    iterations < MIN_PBKDF2_ITERATIONS ||
    iterations > MAX_PBKDF2_ITERATIONS
  ) {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Invalid PBKDF2 iteration count.');
  }

  const cryptoApi = getCryptoApi();
  const encoder = new TextEncoder();
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const key = await deriveAesGcmKey(cleanPass, salt, iterations, ['encrypt']);

  const encryptedBuf = await cryptoApi.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(encoder.encode(DDENC2_AAD)),
      tagLength: 128,
    },
    key,
    toArrayBuffer(encoder.encode(plaintextJson))
  );

  const envelope: EncryptedBackupEnvelope = {
    format: DDENC2_FORMAT,
    version: DDENC2_VERSION,
    kdf: DDENC2_KDF,
    iterations,
    cipher: DDENC2_CIPHER,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    aad: DDENC2_AAD,
    ciphertextB64: bytesToBase64(new Uint8Array(encryptedBuf)),
  };

  return JSON.stringify(envelope, null, 2);
}

export async function decryptBackupEnvelope(
  rawEnvelopeText: string,
  passphrase: string
): Promise<string> {
  const cleanPass = passphrase.trim();
  if (!cleanPass) {
    throw new BackupCryptoError('EMPTY_PASSPHRASE', 'Decryption passphrase cannot be empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawEnvelopeText);
  } catch {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Malformed encrypted backup JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Encrypted backup must be a JSON object.');
  }
  const env = parsed as Record<string, unknown>;
  if (env.format !== DDENC2_FORMAT || env.version !== DDENC2_VERSION) {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Unsupported encrypted backup header.');
  }
  if (env.kdf !== DDENC2_KDF || env.cipher !== DDENC2_CIPHER) {
    throw new BackupCryptoError(
      'UNSUPPORTED_ALGORITHM',
      'Unsupported encryption cipher or key derivation function.'
    );
  }
  if (
    typeof env.iterations !== 'number' ||
    !Number.isInteger(env.iterations) ||
    env.iterations < MIN_PBKDF2_ITERATIONS ||
    env.iterations > MAX_PBKDF2_ITERATIONS
  ) {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Invalid PBKDF2 iteration count in envelope.');
  }
  if (env.aad !== DDENC2_AAD) {
    throw new BackupCryptoError(
      'WRONG_PASSPHRASE_OR_TAMPERED',
      'Authenticated metadata mismatch (AAD tampered).'
    );
  }

  const salt = base64ToBytes(String(env.saltB64 ?? ''));
  const iv = base64ToBytes(String(env.ivB64 ?? ''));
  const ciphertext = base64ToBytes(String(env.ciphertextB64 ?? ''));
  if (salt.byteLength < 12 || iv.byteLength !== 12 || ciphertext.byteLength < 17) {
    throw new BackupCryptoError('INVALID_ENVELOPE', 'Corrupt salt, IV, or ciphertext length.');
  }

  const cryptoApi = getCryptoApi();
  const encoder = new TextEncoder();
  const key = await deriveAesGcmKey(cleanPass, salt, env.iterations, ['decrypt']);

  try {
    const decryptedBuf = await cryptoApi.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(iv),
        additionalData: toArrayBuffer(encoder.encode(DDENC2_AAD)),
        tagLength: 128,
      },
      key,
      toArrayBuffer(ciphertext)
    );
    return new TextDecoder().decode(decryptedBuf);
  } catch {
    throw new BackupCryptoError(
      'WRONG_PASSPHRASE_OR_TAMPERED',
      'Wrong passphrase or tampered/corrupted encrypted backup file.'
    );
  }
}

export async function runEncryptedBackupSelfTest(
  plaintextJson: string,
  passphrase: string
): Promise<boolean> {
  const encrypted = await encryptBackupPlaintext(plaintextJson, passphrase);
  const decrypted = await decryptBackupEnvelope(encrypted, passphrase);
  return decrypted === plaintextJson;
}
