package com.dompetdetective.domain

import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PinLockEngineTest {

    @Test
    fun isValidPin_acceptsFourToSixDigitsOnly() {
        assertTrue(PinLockEngine.isValidPin("1234"))
        assertTrue(PinLockEngine.isValidPin("042918"))
        assertFalse(PinLockEngine.isValidPin("123"))
        assertFalse(PinLockEngine.isValidPin("1234567"))
        assertFalse(PinLockEngine.isValidPin("12ab"))
        assertFalse(PinLockEngine.isValidPin(""))
    }

    @Test
    fun hashAndVerifyPin_succeedsForExactPinAndRejectsWrongPin() {
        val saltA = PinLockEngine.generateSaltB64()
        val saltB = PinLockEngine.generateSaltB64()
        assertNotEquals(saltA, saltB)

        val hashA = PinLockEngine.hashPin("4829", saltA)
        val hashB = PinLockEngine.hashPin("4829", saltB)
        assertNotEquals(hashA, hashB)

        assertTrue(PinLockEngine.verifyPin("4829", saltA, hashA))
        assertFalse(PinLockEngine.verifyPin("0000", saltA, hashA))
        assertFalse(PinLockEngine.verifyPin("4829", saltB, hashA))
        assertFalse(PinLockEngine.verifyPin("", saltA, hashA))
    }
}
