package com.dompetdetective.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CoolingVaultEngineTest {

    @Test
    fun createItemValidatesNameAndAmountAndSupports48hCooldown() {
        assertNull(CoolingVaultEngine.createItem("A", 10_000L, "Shopping", 24, 1_000L))
        assertNull(CoolingVaultEngine.createItem("Mouse", 0L, "Shopping", 24, 1_000L))

        val now = 1_700_000_000_000L
        val item = CoolingVaultEngine.createItem("Mechanical Keyboard", 450_000L, "Shopping", 48, now)
        assertNotNull(item)
        item!!
        assertEquals(CoolingVaultEngine.STATUS_COOLING, item.status)
        assertEquals(48, item.coolingHours)
        assertEquals(now + 48L * 3600_000L, item.unlockAtMs)
        assertFalse(CoolingVaultEngine.isReadyForDecision(item, now + 47L * 3600_000L))
        assertTrue(CoolingVaultEngine.isReadyForDecision(item, now + 48L * 3600_000L))
    }

    @Test
    fun serializeAndParseRoundTripAndResilienceAgainstMalformedJson() {
        val now = 1_700_000_000_000L
        val a = CoolingVaultEngine.createItem("Boba", 28_000L, "Snacks & Drinks", 24, now)!!
        val b = CoolingVaultEngine.createItem("Game Pass", 120_000L, "Games & Hobbies", 72, now)!!
        val raw = CoolingVaultEngine.serializeList(listOf(a, b))

        val parsed = CoolingVaultEngine.parseList(raw)
        assertEquals(2, parsed.size)
        assertEquals("Boba", parsed[0].itemName)
        assertEquals(120_000L, parsed[1].amountIdr)

        assertTrue(CoolingVaultEngine.parseList("not-json").isEmpty())
        assertTrue(CoolingVaultEngine.parseList("").isEmpty())
    }

    @Test
    fun markStatusAndRemoveItemUpdateListCleanly() {
        val now = 1_700_000_000_000L
        val item = CoolingVaultEngine.createItem("Jacket", 300_000L, "Shopping", 24, now)!!
        val updated = CoolingVaultEngine.markStatus(listOf(item), item.id, CoolingVaultEngine.STATUS_SKIPPED)
        assertEquals(1, updated.size)
        assertEquals(CoolingVaultEngine.STATUS_SKIPPED, updated[0].status)
        assertEquals(0L, CoolingVaultEngine.remainingMs(updated[0], now))

        val deleted = CoolingVaultEngine.removeItem(updated, item.id)
        assertTrue(deleted.isEmpty())
    }
}
