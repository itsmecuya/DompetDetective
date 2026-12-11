package com.dompetdetective.domain

import com.dompetdetective.data.local.TransactionEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EditTransactionPreservesCreatedAtTest {

    @Test
    fun editingExistingTransaction_preservesOriginalCreatedAtIsoAcrossClockChanges() {
        val original = TransactionEntity(
            id = "tx-existing-1",
            type = "expense",
            amountIdr = 25_000L,
            categoryKey = "Food & Meals",
            note = "Original note",
            dateIso = "2026-11-15",
            isNeed = true,
            createdAtIso = "2026-11-15T07:45:12.123Z",
            isDemo = false,
            walletId = TransactionEntity.DEFAULT_WALLET_ID
        )

        val planned = TransactionSavePlanner.planSave(
            id = original.id,
            type = "expense",
            amountIdr = 42_000L,
            categoryKey = "Snacks & Drinks",
            note = "Edited note",
            dateIso = "2026-11-16",
            isNeed = false,
            walletId = "wallet-cash",
            existingTx = original,
            availableWalletIds = setOf(TransactionEntity.DEFAULT_WALLET_ID, "wallet-cash"),
            nowInstantIso = "2026-12-11T18:00:00Z",
            fallbackDateIso = "2026-12-11"
        )

        assertNotNull(planned)
        assertFalse(planned!!.isNew)
        assertEquals("tx-existing-1", planned.entity.id)
        assertEquals("2026-11-15T07:45:12.123Z", planned.entity.createdAtIso)
        assertEquals(42_000L, planned.entity.amountIdr)
        assertEquals("Snacks & Drinks", planned.entity.categoryKey)
        assertEquals("Edited note", planned.entity.note)
        assertEquals("2026-11-16", planned.entity.dateIso)
        assertEquals(false, planned.entity.isNeed)
        assertEquals("wallet-cash", planned.entity.walletId)
        assertFalse(planned.entity.isDemo)
    }

    @Test
    fun creatingNewTransaction_setsNewCreatedAtIsoAndMarksIsNew() {
        val planned = TransactionSavePlanner.planSave(
            id = null,
            type = "income",
            amountIdr = 150_000L,
            categoryKey = "Allowance",
            note = "Monthly pocket money",
            dateIso = "2026-12-11",
            isNeed = true,
            walletId = "missing-wallet",
            existingTx = null,
            availableWalletIds = setOf(TransactionEntity.DEFAULT_WALLET_ID),
            nowInstantIso = "2026-12-11T09:10:00Z",
            fallbackDateIso = "2026-12-11",
            generatedId = "tx-new-fixed"
        )

        assertNotNull(planned)
        assertTrue(planned!!.isNew)
        assertEquals("tx-new-fixed", planned.entity.id)
        assertEquals("2026-12-11T09:10:00Z", planned.entity.createdAtIso)
        assertNull(planned.entity.isNeed) // income clears isNeed
        assertEquals(TransactionEntity.DEFAULT_WALLET_ID, planned.entity.walletId)
    }

    @Test
    fun editingTransactionWithBlankCreatedAt_fallsBackSafelyAndRejectsInvalidInputs() {
        val legacyBlank = TransactionEntity(
            id = "tx-legacy-1",
            type = "expense",
            amountIdr = 10_000L,
            categoryKey = "Transport",
            note = "Bus",
            dateIso = "2026-12-01",
            isNeed = true,
            createdAtIso = "",
            isDemo = true
        )

        val recovered = TransactionSavePlanner.planSave(
            id = legacyBlank.id,
            type = "expense",
            amountIdr = 12_000L,
            categoryKey = "Transport",
            note = "Bus fare",
            dateIso = "2026-12-01",
            isNeed = true,
            walletId = TransactionEntity.DEFAULT_WALLET_ID,
            existingTx = legacyBlank,
            availableWalletIds = setOf(TransactionEntity.DEFAULT_WALLET_ID),
            nowInstantIso = "2026-12-11T10:00:00Z"
        )

        assertNotNull(recovered)
        assertFalse(recovered!!.isNew)
        assertEquals("2026-12-11T10:00:00Z", recovered.entity.createdAtIso)
        assertFalse(recovered.entity.isDemo)

        assertNull(
            TransactionSavePlanner.planSave(
                id = null,
                type = "expense",
                amountIdr = 0L,
                categoryKey = "Transport",
                note = "",
                dateIso = "2026-12-11",
                isNeed = true,
                walletId = TransactionEntity.DEFAULT_WALLET_ID,
                existingTx = null,
                availableWalletIds = setOf(TransactionEntity.DEFAULT_WALLET_ID)
            )
        )
    }
}
