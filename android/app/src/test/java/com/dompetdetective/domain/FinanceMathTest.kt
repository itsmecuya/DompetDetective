package com.dompetdetective.domain

import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

class FinanceMathTest {

    private fun tx(
        id: String,
        type: String,
        amount: Long,
        dateIso: String = "2026-12-01",
        isNeed: Boolean? = true,
        note: String = ""
    ) = TransactionEntity(
        id = id,
        type = type,
        amountIdr = amount,
        categoryKey = "Food & Meals",
        note = note,
        dateIso = dateIso,
        isNeed = isNeed,
        createdAtIso = "${dateIso}T08:00:00Z",
        isDemo = false
    )

    @Test
    fun calculateBalance_ignoresTransferNoiseAndComputesNet() {
        val list = listOf(
            tx("1", "income", 150_000L),
            tx("2", "expense", 45_000L),
            tx("3", "transfer", 30_000L),
            tx("4", "expense", 5_000L)
        )
        assertEquals(100_000L, FinanceMath.calculateBalance(list))
    }

    @Test
    fun summarizePeriod_filtersTodayWeekMonthAndAll() {
        val today = LocalDate.of(2026, 12, 10)
        val list = listOf(
            tx("1", "income", 100_000L, "2026-12-10"),
            tx("2", "expense", 20_000L, "2026-12-10"),
            tx("3", "expense", 30_000L, "2026-12-06"), // inside 7-day window & month
            tx("4", "income", 50_000L, "2026-12-01"),  // outside 7-day window, inside month
            tx("5", "expense", 10_000L, "2026-11-15")  // previous month
        )

        val todaySummary = FinanceMath.summarizePeriod(list, "today", today)
        assertEquals(100_000L, todaySummary.incomeIdr)
        assertEquals(20_000L, todaySummary.expenseIdr)
        assertEquals(80_000L, todaySummary.netIdr)

        val weekSummary = FinanceMath.summarizePeriod(list, "week", today)
        assertEquals(100_000L, weekSummary.incomeIdr)
        assertEquals(50_000L, weekSummary.expenseIdr)

        val monthSummary = FinanceMath.summarizePeriod(list, "month", today)
        assertEquals(150_000L, monthSummary.incomeIdr)
        assertEquals(50_000L, monthSummary.expenseIdr)

        val allSummary = FinanceMath.summarizePeriod(list, "all", today)
        assertEquals(150_000L, allSummary.incomeIdr)
        assertEquals(60_000L, allSummary.expenseIdr)
        assertEquals(90_000L, allSummary.netIdr)
    }

    @Test
    fun weeklyBreakdown_returnsSevenOrderedDays() {
        val today = LocalDate.of(2026, 12, 10)
        val bars = FinanceMath.weeklyBreakdown(
            listOf(tx("1", "income", 25_000L, "2026-12-10")),
            today
        )
        assertEquals(7, bars.size)
        assertEquals("2026-12-04", bars.first().dateIso)
        assertEquals("2026-12-10", bars.last().dateIso)
        assertEquals(25_000L, bars.last().incomeIdr)
    }

    @Test
    fun detectiveLevel_mapsThresholdsAndMaxRank() {
        val lvl1 = FinanceMath.detectiveLevel(0)
        assertEquals(1, lvl1.level)
        assertEquals(0, lvl1.minXp)
        assertEquals(150, lvl1.nextLevelXp)

        val boundaryBelow2 = FinanceMath.detectiveLevel(149)
        assertEquals(1, boundaryBelow2.level)

        val lvl2 = FinanceMath.detectiveLevel(185)
        assertEquals(2, lvl2.level)
        assertEquals(150, lvl2.minXp)
        assertEquals(400, lvl2.nextLevelXp)

        val lvl3 = FinanceMath.detectiveLevel(400)
        assertEquals(3, lvl3.level)
        assertEquals(800, lvl3.nextLevelXp)

        val lvl4 = FinanceMath.detectiveLevel(800)
        assertEquals(4, lvl4.level)
        assertEquals(1400, lvl4.nextLevelXp)

        val lvl5 = FinanceMath.detectiveLevel(1400)
        assertEquals(5, lvl5.level)
        assertNull(lvl5.nextLevelXp)
        assertEquals(100, lvl5.progressPercent)

        assertEquals(100, DetectiveXpRules.ESCAPE_ROOM_FIRST_XP)
        assertEquals(25, DetectiveXpRules.GOAL_CREATE_XP)
        assertEquals(20, DetectiveXpRules.GOAL_DEPOSIT_XP)
        assertEquals(60, DetectiveXpRules.GOAL_HIT_XP)
    }

    @Test
    fun goalProgressAndTimeMachine_behaveAccurately() {
        val goal = SavingsGoalEntity(
            id = "g1",
            name = "Book",
            targetAmountIdr = 200_000L,
            currentAmountIdr = 50_000L,
            createdAtIso = "2026-12-01T00:00:00Z"
        )
        assertEquals(25, FinanceMath.goalProgressPercent(goal))

        val scenarios = FinanceMath.simulateTimeMachine(
            remainingAmountIdr = 150_000L,
            customDailyIdr = 10_000L,
            today = LocalDate.of(2026, 12, 1)
        )
        assertEquals(3, scenarios.size)
        assertEquals(30, scenarios[0].daysToGoal) // gentle: 5,000/day
        assertEquals(15, scenarios[1].daysToGoal) // steady: 10,000/day
        assertEquals(8, scenarios[2].daysToGoal)  // turbo: 20,000/day -> ceil(7.5) = 8
    }

    @Test
    fun buildPrivacySafeCsv_escapesQuotesAndExcludesDeviceIds() {
        val csv = FinanceMath.buildPrivacySafeCsv(
            transactions = listOf(tx("secret-id-1", "expense", 15_000L, note = "Nasi \"Padang\""))
        )
        assertTrue(csv.startsWith("Date,Type,CategoryKey,Amount_IDR,Needs_Or_Wants,Note"))
        assertTrue(csv.contains("\"Nasi \"\"Padang\"\"\""))
        assertFalse(csv.contains("secret-id-1"))
    }

    @Test
    fun formatIdr_respectsIndonesianAndEnglishGroupingSeparators() {
        assertEquals("Rp10.000", FinanceMath.formatIdr(10_000L, Locale.forLanguageTag("id-ID")))
        assertEquals("Rp10,000", FinanceMath.formatIdr(10_000L, Locale.US))
        assertEquals("-Rp25.000", FinanceMath.formatIdr(-25_000L, Locale.forLanguageTag("id-ID")))
    }
}
