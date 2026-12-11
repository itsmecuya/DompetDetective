package com.dompetdetective.domain

import com.dompetdetective.data.local.DompetPreferences
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import java.time.LocalDate
import java.util.Locale

data class WidgetSnapshot(
    val totalBalanceIdr: Long,
    val totalBalanceFormatted: String,
    val todayExpenseFormatted: String,
    val todayTxCount: Int,
    val streakDays: Int,
    val activeCoolingCount: Int,
    val privacyMasked: Boolean
)

/**
 * Pure-Kotlin snapshot calculator for the Home Screen Widget.
 * Strictly respects privacyMaskEnabled so locked/masked balances stay hidden on the launcher.
 */
object WidgetSnapshotCalculator {
    fun calculate(
        wallets: List<WalletAccountEntity>,
        transactions: List<TransactionEntity>,
        prefs: DompetPreferences,
        locale: Locale,
        today: LocalDate = LocalDate.now()
    ): WidgetSnapshot {
        val initialSum = wallets.sumOf { it.initialBalanceIdr }
        val totalBalance = initialSum + FinanceMath.calculateBalance(transactions)
        val todaySummary = FinanceMath.summarizePeriod(transactions, "today", today)
        val todayIso = today.toString()
        val todayTxCount = transactions.count { it.dateIso == todayIso }
        val coolingCount = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
            .count { it.status == CoolingVaultEngine.STATUS_COOLING }
        val masked = prefs.privacyMaskEnabled

        return WidgetSnapshot(
            totalBalanceIdr = totalBalance,
            totalBalanceFormatted = FinanceMath.formatIdr(totalBalance, locale, masked = masked),
            todayExpenseFormatted = FinanceMath.formatIdr(todaySummary.expenseIdr, locale, masked = masked),
            todayTxCount = todayTxCount,
            streakDays = prefs.displayedStreakDays,
            activeCoolingCount = coolingCount,
            privacyMasked = masked
        )
    }
}
