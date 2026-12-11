package com.dompetdetective.domain

import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * Salted PBKDF2-HMAC-SHA256 local App Lock PIN verifier.
 * Stores zero plaintext PINs; constant-time verification via MessageDigest.isEqual.
 */
object PinLockEngine {
    private const val PBKDF2_ITERATIONS = 50_000
    private const val HASH_BITS = 256
    private const val SALT_BYTES = 16

    fun isValidPin(pin: String): Boolean = pin.length in 4..6 && pin.all { it.isDigit() }

    fun generateSaltB64(random: SecureRandom = SecureRandom()): String {
        val bytes = ByteArray(SALT_BYTES)
        random.nextBytes(bytes)
        return Base64.getEncoder().encodeToString(bytes)
    }

    fun hashPin(pin: String, saltB64: String): String {
        require(isValidPin(pin)) { "PIN must be 4-6 digits." }
        val salt = Base64.getDecoder().decode(saltB64)
        require(salt.size >= 8) { "Invalid salt." }
        val spec = PBEKeySpec(pin.toCharArray(), salt, PBKDF2_ITERATIONS, HASH_BITS)
        val factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
        val derived = factory.generateSecret(spec).encoded
        return Base64.getEncoder().encodeToString(derived)
    }

    fun verifyPin(candidatePin: String, saltB64: String, expectedHashB64: String): Boolean {
        if (!isValidPin(candidatePin) || saltB64.isBlank() || expectedHashB64.isBlank()) {
            return false
        }
        return runCatching {
            val expectedBytes = Base64.getDecoder().decode(expectedHashB64)
            val actualBytes = Base64.getDecoder().decode(hashPin(candidatePin, saltB64))
            MessageDigest.isEqual(expectedBytes, actualBytes)
        }.getOrDefault(false)
    }
}
