import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BackupCryptoError,
  DDENC2_AAD,
  DDENC2_CIPHER,
  DDENC2_FORMAT,
  DDENC2_KDF,
  DDENC2_VERSION,
  decryptBackupEnvelope,
  encryptBackupPlaintext,
  generateRecoveryKey,
  isEncryptedBackupEnvelope,
  runEncryptedBackupSelfTest,
} from './backupCrypto.ts';

test('encryptBackupPlaintext & decryptBackupEnvelope round-trips UTF-8 vault JSON', async () => {
  const sampleVault = JSON.stringify({
    format: 'dompet-detective-backup',
    schemaVersion: 2,
    transactions: [{ id: 'tx-1', title: 'Kopi Susu — Café', amountIdr: 28500 }],
  });
  const encrypted = await encryptBackupPlaintext(sampleVault, 'brankas-rahasia-2026', 10_000);
  assert.equal(isEncryptedBackupEnvelope(encrypted), true);

  const parsed = JSON.parse(encrypted);
  assert.equal(parsed.format, DDENC2_FORMAT);
  assert.equal(parsed.version, DDENC2_VERSION);
  assert.equal(parsed.kdf, DDENC2_KDF);
  assert.equal(parsed.cipher, DDENC2_CIPHER);
  assert.equal(parsed.aad, DDENC2_AAD);
  assert.equal(parsed.iterations, 10_000);

  const decrypted = await decryptBackupEnvelope(encrypted, 'brankas-rahasia-2026');
  assert.equal(decrypted, sampleVault);
});

test('encryptBackupPlaintext rejects empty/whitespace passphrase', async () => {
  await assert.rejects(
    () => encryptBackupPlaintext('{"ok":true}', '   ', 10_000),
    (err: unknown) => err instanceof BackupCryptoError && err.code === 'EMPTY_PASSPHRASE'
  );
});

test('decryptBackupEnvelope rejects wrong passphrase without returning partial plaintext', async () => {
  const encrypted = await encryptBackupPlaintext('{"secret":"vault"}', 'correct-passphrase', 10_000);
  await assert.rejects(
    () => decryptBackupEnvelope(encrypted, 'wrong-passphrase'),
    (err: unknown) =>
      err instanceof BackupCryptoError && err.code === 'WRONG_PASSPHRASE_OR_TAMPERED'
  );
});

test('decryptBackupEnvelope rejects tampered AAD or modified ciphertext bytes', async () => {
  const encrypted = await encryptBackupPlaintext('{"secret":"vault"}', 'pass-1234', 10_000);
  const parsed = JSON.parse(encrypted);

  const tamperedAad = JSON.stringify({ ...parsed, aad: 'TAMPERED_AAD' });
  await assert.rejects(
    () => decryptBackupEnvelope(tamperedAad, 'pass-1234'),
    (err: unknown) =>
      err instanceof BackupCryptoError && err.code === 'WRONG_PASSPHRASE_OR_TAMPERED'
  );

  const cipherBytes = Buffer.from(parsed.ciphertextB64, 'base64');
  cipherBytes[0] = cipherBytes[0] ^ 0xff;
  const tamperedCipher = JSON.stringify({
    ...parsed,
    ciphertextB64: cipherBytes.toString('base64'),
  });
  await assert.rejects(
    () => decryptBackupEnvelope(tamperedCipher, 'pass-1234'),
    (err: unknown) =>
      err instanceof BackupCryptoError && err.code === 'WRONG_PASSPHRASE_OR_TAMPERED'
  );
});

test('isEncryptedBackupEnvelope distinguishes plain vault JSON from DDENC2', () => {
  assert.equal(
    isEncryptedBackupEnvelope(JSON.stringify({ format: 'dompet-detective-backup', schemaVersion: 2 })),
    false
  );
  assert.equal(isEncryptedBackupEnvelope('not json'), false);
});

test('generateRecoveryKey creates properly formatted unique DDVK recovery keys', () => {
  const keyA = generateRecoveryKey();
  const keyB = generateRecoveryKey();
  assert.match(keyA, /^DDVK-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.match(keyB, /^DDVK-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.notEqual(keyA, keyB);
});

test('runEncryptedBackupSelfTest validates WebCrypto round-trip cleanly', async () => {
  const ok = await runEncryptedBackupSelfTest('{"format":"dompet-detective-backup"}', 'self-test-key');
  assert.equal(ok, true);
});
