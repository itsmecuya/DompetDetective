package com.dompetdetective.domain

import android.content.Context
import androidx.annotation.StringRes
import com.dompetdetective.R
import com.dompetdetective.data.local.CanonicalCategories
import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import java.text.NumberFormat
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.roundToInt

data class PeriodSummary(
    val incomeIdr: Long,
    val expenseIdr: Long,
    val netIdr: Long
)

data class DetectiveLevelInfo(
    val level: Int,
    @StringRes val titleRes: Int,
    val currentXp: Int,
    val minXp: Int,
    val nextLevelXp: Int?,
    val progressPercent: Int
)

data class DailyBarPoint(
    val dateIso: String,
    val dayOfWeekIndex: Int, // 0 = Sunday .. 6 = Saturday
    val incomeIdr: Long,
    val expenseIdr: Long
)

data class TimeMachineScenario(
    @StringRes val labelRes: Int,
    val dailyAmountIdr: Long,
    val daysToGoal: Int,
    val estimatedDateIso: String
)

object DetectiveXpRules {
    const val TRANSACTION_XP = 15
    const val GOAL_CREATE_XP = 25
    const val GOAL_DEPOSIT_XP = 20
    const val GOAL_HIT_XP = 60
    const val CASE_SOLVED_XP = 30
    const val COOLING_SKIP_XP = 40
    const val ESCAPE_ROOM_FIRST_XP = 100
}

object FinanceMath {
    private val levelThresholds = listOf(
        1 to (0 to R.string.levels_1),
        2 to (150 to R.string.levels_2),
        3 to (400 to R.string.levels_3),
        4 to (800 to R.string.levels_4),
        5 to (1400 to R.string.levels_5)
    )

    fun formatIdr(
        amountIdr: Long,
        locale: Locale = Locale.getDefault(),
        masked: Boolean = false
    ): String {
        if (masked) return "Rp ••••••"
        val formatter = NumberFormat.getIntegerInstance(locale)
        val sign = if (amountIdr < 0L) "-" else ""
        return "${sign}Rp${formatter.format(abs(amountIdr))}"
    }

    fun formatDateLocalized(isoDate: String, locale: Locale = Locale.getDefault()): String {
        return try {
            val date = LocalDate.parse(isoDate)
            date.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale))
        } catch (_: Exception) {
            isoDate
        }
    }

    fun calculateBalance(transactions: List<TransactionEntity>): Long {
        var balance = 0L
        for (tx in transactions) {
            when (tx.type) {
                "income" -> balance += tx.amountIdr
                "expense" -> balance -= tx.amountIdr
            }
        }
        return balance
    }

    fun summarizePeriod(
        transactions: List<TransactionEntity>,
        period: String, // "today" | "week" | "month" | "all"
        today: LocalDate = LocalDate.now()
    ): PeriodSummary {
        val weekStart = today.minusDays(6).toString()
        val monthPrefix = today.toString().substring(0, 7)
        val todayIso = today.toString()

        var income = 0L
        var expense = 0L
        for (tx in transactions) {
            val matches = when (period) {
                "today" -> tx.dateIso == todayIso
                "week" -> tx.dateIso in weekStart..todayIso
                "month" -> tx.dateIso.startsWith(monthPrefix)
                else -> true
            }
            if (matches) {
                when (tx.type) {
                    "income" -> income += tx.amountIdr
                    "expense" -> expense += tx.amountIdr
                }
            }
        }
        return PeriodSummary(income, expense, income - expense)
    }

    fun weeklyBreakdown(
        transactions: List<TransactionEntity>,
        today: LocalDate = LocalDate.now()
    ): List<DailyBarPoint> {
        return (6 downTo 0).map { offset ->
            val date = today.minusDays(offset.toLong())
            val iso = date.toString()
            val dayTxs = transactions.filter { it.dateIso == iso }
            val inc = dayTxs.filter { it.type == "income" }.sumOf { it.amountIdr }
            val exp = dayTxs.filter { it.type == "expense" }.sumOf { it.amountIdr }
            // DayOfWeek.value: Mon=1..Sun=7 -> Sun=0..Sat=6
            val sunBasedIndex = date.dayOfWeek.value % 7
            DailyBarPoint(iso, sunBasedIndex, inc, exp)
        }
    }

    fun detectiveLevel(xp: Int): DetectiveLevelInfo {
        val safeXp = xp.coerceAtLeast(0)
        var currentIdx = 0
        for (i in levelThresholds.indices) {
            if (safeXp >= levelThresholds[i].second.first) {
                currentIdx = i
            }
        }
        val (lvl, pair) = levelThresholds[currentIdx]
        val minXp = pair.first
        val titleRes = pair.second
        val nextXp = levelThresholds.getOrNull(currentIdx + 1)?.second?.first
        val pct = if (nextXp == null) {
            100
        } else {
            (((safeXp - minXp).toDouble() / (nextXp - minXp).toDouble()) * 100.0).roundToInt().coerceIn(0, 100)
        }
        return DetectiveLevelInfo(lvl, titleRes, safeXp, minXp, nextXp, pct)
    }

    fun goalProgressPercent(goal: SavingsGoalEntity): Int {
        if (goal.targetAmountIdr <= 0L) return 0
        return ((goal.currentAmountIdr.toDouble() / goal.targetAmountIdr.toDouble()) * 100.0)
            .roundToInt()
            .coerceIn(0, 100)
    }

    fun simulateTimeMachine(
        remainingAmountIdr: Long,
        customDailyIdr: Long,
        today: LocalDate = LocalDate.now()
    ): List<TimeMachineScenario> {
        val safeCustom = max(1_000L, customDailyIdr)
        val specs = listOf(
            R.string.investigate_scenarios_gentle to max(2_000L, (safeCustom * 0.5).roundToInt().toLong()),
            R.string.investigate_scenarios_steady to safeCustom,
            R.string.investigate_scenarios_turbo to max(5_000L, safeCustom * 2L)
        )
        return specs.map { (labelRes, daily) ->
            val days = if (remainingAmountIdr <= 0L) 0 else ceil(remainingAmountIdr.toDouble() / daily.toDouble()).toInt()
            val eta = today.plusDays(days.toLong()).toString()
            TimeMachineScenario(labelRes, daily, days, eta)
        }
    }

    fun buildPrivacySafeCsv(context: Context? = null, transactions: List<TransactionEntity>): String {
        val header = context?.getString(R.string.csv_export_header)
            ?: "Date,Type,CategoryKey,Amount_IDR,Needs_Or_Wants,Note"
        fun csvCell(raw: String): String = "\"${raw.replace("\"", "\"\"")}\""
        val rows = transactions.map { tx ->
            val typeLabel = if (context != null) {
                when (tx.type) {
                    "income" -> context.getString(R.string.tx_modal_income_tab)
                    "expense" -> context.getString(R.string.tx_modal_expense_tab)
                    else -> tx.type
                }
            } else {
                tx.type
            }
            val categoryLabel = if (context != null) {
                csvCell(context.getString(CanonicalCategories.labelRes(tx.categoryKey)))
            } else {
                tx.categoryKey
            }
            val needTag = when (tx.isNeed) {
                true -> context?.getString(R.string.common_need_tag) ?: "Need"
                false -> context?.getString(R.string.common_want_tag) ?: "Want"
                null -> context?.getString(R.string.csv_unspecified_tag) ?: "Unspecified"
            }
            val safeNote = csvCell(tx.note)
            "${tx.dateIso},${csvCell(typeLabel).takeIf { context != null } ?: typeLabel},$categoryLabel,${tx.amountIdr},${csvCell(needTag).takeIf { context != null } ?: needTag},$safeNote"
        }
        return (listOf(header) + rows).joinToString("\n")
    }
}
