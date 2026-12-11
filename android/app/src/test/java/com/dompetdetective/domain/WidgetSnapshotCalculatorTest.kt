package com.dompetdetective.domain

import com.dompetdetective.data.local.DompetPreferences
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

class WidgetSnapshotCalculatorTest {
    private val today = LocalDate.of(2026, 4, 15)

    @Test
    fun calculatesUnmaskedTotalsAndTodaySpendCorrectly() {
        val wallets = listOf(WalletAccountEntity("w1", "Main", 100_000L, "2026-04-01", true))
        val txs = listOf(
            TransactionEntity("t1", "income", 200_000L, "Allowance", "Allowance", "2026-04-14", null, "2026-04-14T10:00:00Z"),
            TransactionEntity("t2", "expense", 45_000L, "Food & Meals", "Lunch", "2026-04-15", true, "2026-04-15T12:00:00Z")
        )
        val cooling = CoolingVaultEngine.createItem("Cap", 80_000L, "Shopping", 24, 1_700_000_000_000L)!!
        val prefs = DompetPreferences(
            privacyMaskEnabled = false,
            realStreakDays = 5,
            coolingVaultJson = CoolingVaultEngine.serializeList(listOf(cooling))
        )

        val snapshot = WidgetSnapshotCalculator.calculate(wallets, txs, prefs, Locale.US, today)
        assertEquals(255_000L, snapshot.totalBalanceIdr)
        assertEquals("Rp255,000", snapshot.totalBalanceFormatted)
        assertEquals("Rp45,000", snapshot.todayExpenseFormatted)
        assertEquals(1, snapshot.todayTxCount)
        assertEquals(5, snapshot.streakDays)
        assertEquals(1, snapshot.activeCoolingCount)
        assertFalse(snapshot.privacyMasked)
    }

    @Test
    fun masksWidgetAmountsWhenPrivacyMaskEnabled() {
        val wallets = listOf(WalletAccountEntity("w1", "Main", 500_000L, "2026-04-01", true))
        val prefs = DompetPreferences(privacyMaskEnabled = true)

        val snapshot = WidgetSnapshotCalculator.calculate(wallets, emptyList(), prefs, Locale.US, today)
        assertEquals("Rp ••••••", snapshot.totalBalanceFormatted)
        assertEquals("Rp ••••••", snapshot.todayExpenseFormatted)
        assertTrue(snapshot.privacyMasked)
    }
}
