package com.dompetdetective.data.backup

import org.json.JSONObject
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

/**
 * Cross-platform AES-256-GCM + PBKDF2-HMAC-SHA256 (DDENC2) encryption engine.
 * Byte-for-byte interoperable with Web `src/services/backupCrypto.ts`.
 * Uses Java built-in JCA/Base64 (API 26+) so both Android runtime and JVM unit tests work cleanly.
 */
object BackupCrypto {
    const val FORMAT = "DDENC2"
    const val VERSION = 2
    const val KDF = "PBKDF2-HMAC-SHA256"
    const val CIPHER_NAME = "AES-256-GCM"
    const val AAD = "DOMPET_DETECTIVE_VAULT_V2"
    const val DEFAULT_ITERATIONS = 210_000
    const val MIN_ITERATIONS = 10_000
    const val MAX_ITERATIONS = 1_000_000

    private const val KEY_LENGTH_BITS = 256
    private const val GCM_TAG_LENGTH_BITS = 128
    private const val SALT_BYTES = 16
    private const val IV_BYTES = 12
    private const val RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

    enum class CryptoErrorCode {
        EMPTY_PASSPHRASE,
        INVALID_ENVELOPE,
        UNSUPPORTED_ALGORITHM,
        WRONG_PASSPHRASE_OR_TAMPERED
    }

    sealed class CryptoResult {
        data class Success(val text: String) : CryptoResult()
        data class Failure(
            val code: CryptoErrorCode,
            val message: String
        ) : CryptoResult()
    }

    fun isEncryptedEnvelope(rawText: String): Boolean {
        if (rawText.isBlank()) return false
        return try {
            val obj = JSONObject(rawText)
            obj.optString("format") == FORMAT &&
                obj.optInt("version", -1) == VERSION &&
                obj.optString("ciphertextB64").isNotBlank()
        } catch (_: Exception) {
            false
        }
    }

    fun generateRecoveryKey(random: SecureRandom = SecureRandom()): String {
        val bytes = ByteArray(20)
        random.nextBytes(bytes)
        val chars = buildString(20) {
            for (b in bytes) {
                val idx = (b.toInt() and 0xFF) % RECOVERY_ALPHABET.length
                append(RECOVERY_ALPHABET[idx])
            }
        }
        return listOf(
            "DDVK",
            chars.substring(0, 4),
            chars.substring(4, 8),
            chars.substring(8, 12),
            chars.substring(12, 16),
            chars.substring(16, 20)
        ).joinToString("-")
    }

    fun encrypt(
        plaintextJson: String,
        passphrase: String,
        iterations: Int = DEFAULT_ITERATIONS,
        random: SecureRandom = SecureRandom()
    ): CryptoResult {
        val cleanPass = passphrase.trim()
        if (cleanPass.isEmpty()) {
            return CryptoResult.Failure(
                CryptoErrorCode.EMPTY_PASSPHRASE,
                "Encryption passphrase cannot be empty."
            )
        }
        if (iterations !in MIN_ITERATIONS..MAX_ITERATIONS) {
            return CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                "Invalid PBKDF2 iteration count."
            )
        }

        return try {
            val salt = ByteArray(SALT_BYTES).also { random.nextBytes(it) }
            val iv = ByteArray(IV_BYTES).also { random.nextBytes(it) }
            val keySpec = deriveKey(cleanPass, salt, iterations)

            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, keySpec, GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv))
            cipher.updateAAD(AAD.toByteArray(Charsets.UTF_8))
            val ciphertext = cipher.doFinal(plaintextJson.toByteArray(Charsets.UTF_8))

            val encoder = Base64.getEncoder()
            val envelope = JSONObject().apply {
                put("format", FORMAT)
                put("version", VERSION)
                put("kdf", KDF)
                put("iterations", iterations)
                put("cipher", CIPHER_NAME)
                put("saltB64", encoder.encodeToString(salt))
                put("ivB64", encoder.encodeToString(iv))
                put("aad", AAD)
                put("ciphertextB64", encoder.encodeToString(ciphertext))
            }
            CryptoResult.Success(envelope.toString(2))
        } catch (ex: Exception) {
            CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                ex.message ?: "Encryption failed."
            )
        }
    }

    fun decrypt(rawEnvelopeText: String, passphrase: String): CryptoResult {
        val cleanPass = passphrase.trim()
        if (cleanPass.isEmpty()) {
            return CryptoResult.Failure(
                CryptoErrorCode.EMPTY_PASSPHRASE,
                "Decryption passphrase cannot be empty."
            )
        }

        val env = try {
            JSONObject(rawEnvelopeText)
        } catch (_: Exception) {
            return CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                "Malformed encrypted backup JSON."
            )
        }

        if (env.optString("format") != FORMAT || env.optInt("version", -1) != VERSION) {
            return CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                "Unsupported encrypted backup header."
            )
        }
        if (env.optString("kdf") != KDF || env.optString("cipher") != CIPHER_NAME) {
            return CryptoResult.Failure(
                CryptoErrorCode.UNSUPPORTED_ALGORITHM,
                "Unsupported encryption cipher or key derivation function."
            )
        }
        val iterations = env.optInt("iterations", -1)
        if (iterations !in MIN_ITERATIONS..MAX_ITERATIONS) {
            return CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                "Invalid PBKDF2 iteration count in envelope."
            )
        }
        if (env.optString("aad") != AAD) {
            return CryptoResult.Failure(
                CryptoErrorCode.WRONG_PASSPHRASE_OR_TAMPERED,
                "Authenticated metadata mismatch (AAD tampered)."
            )
        }

        val decoder = Base64.getDecoder()
        val salt = runCatching { decoder.decode(env.getString("saltB64").trim()) }.getOrNull()
        val iv = runCatching { decoder.decode(env.getString("ivB64").trim()) }.getOrNull()
        val ciphertext = runCatching { decoder.decode(env.getString("ciphertextB64").trim()) }.getOrNull()

        if (salt == null || iv == null || ciphertext == null ||
            salt.size < 12 || iv.size != IV_BYTES || ciphertext.size < 17
        ) {
            return CryptoResult.Failure(
                CryptoErrorCode.INVALID_ENVELOPE,
                "Corrupt salt, IV, or ciphertext length."
            )
        }

        return try {
            val keySpec = deriveKey(cleanPass, salt, iterations)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, keySpec, GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv))
            cipher.updateAAD(AAD.toByteArray(Charsets.UTF_8))
            val plaintextBytes = cipher.doFinal(ciphertext)
            CryptoResult.Success(String(plaintextBytes, Charsets.UTF_8))
        } catch (_: AEADBadTagException) {
            CryptoResult.Failure(
                CryptoErrorCode.WRONG_PASSPHRASE_OR_TAMPERED,
                "Wrong passphrase or tampered/corrupted encrypted backup file."
            )
        } catch (ex: Exception) {
            CryptoResult.Failure(
                CryptoErrorCode.WRONG_PASSPHRASE_OR_TAMPERED,
                ex.message ?: "Decryption failed."
            )
        }
    }

    private fun deriveKey(passphrase: String, salt: ByteArray, iterations: Int): SecretKeySpec {
        val factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
        val spec = PBEKeySpec(passphrase.toCharArray(), salt, iterations, KEY_LENGTH_BITS)
        val secret = factory.generateSecret(spec)
        return SecretKeySpec(secret.encoded, "AES")
    }
}
