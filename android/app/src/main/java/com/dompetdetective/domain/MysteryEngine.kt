package com.dompetdetective.domain

import android.content.Context
import com.dompetdetective.R
import com.dompetdetective.data.local.CanonicalCategories
import com.dompetdetective.data.local.TransactionEntity
import java.util.Locale
import kotlin.math.roundToInt

enum class MysterySeverity {
    INFO,
    CLUE,
    ALERT
}

data class InvestigationCase(
    val id: String,
    val title: String,
    val headline: String,
    val detail: String,
    val amountInvolvedIdr: Long,
    val potentialMonthlySavingsIdr: Long? = null,
    val severity: MysterySeverity = MysterySeverity.CLUE
)

/**
 * Computes real detective Money Mystery cases strictly from stored Room TransactionEntity items.
 * Stored category identifiers remain canonical English keys; only rendered labels use strings.xml.
 */
object MysteryEngine {
    fun analyze(
        context: Context,
        transactions: List<TransactionEntity>,
        locale: Locale = Locale.getDefault(),
        privacyMasked: Boolean = false
    ): List<InvestigationCase> {
        val expenses = transactions.filter { it.type == "expense" }
        if (expenses.isEmpty()) return emptyList()

        val totalExpense = expenses.sumOf { it.amountIdr }.coerceAtLeast(1L)
        val cases = mutableListOf<InvestigationCase>()

        fun catDisplay(canonicalKey: String): String =
            context.getString(CanonicalCategories.labelRes(canonicalKey))

        val byCat = expenses.groupBy { it.categoryKey }

        // 1. Largest spending category
        val topCatEntry = byCat.maxByOrNull { (_, list) -> list.sumOf { it.amountIdr } }
        if (topCatEntry != null) {
            val catTotal = topCatEntry.value.sumOf { it.amountIdr }
            val catLabel = catDisplay(topCatEntry.key)
            val share = ((catTotal.toDouble() / totalExpense.toDouble()) * 100.0).roundToInt()
            cases.add(
                InvestigationCase(
                    id = "case-largest-${topCatEntry.key}",
                    title = context.getString(R.string.investigate_cases_largest_title),
                    headline = context.getString(
                        R.string.investigate_cases_largest_headline,
                        catLabel,
                        FinanceMath.formatIdr(catTotal, locale, masked = privacyMasked)
                    ),
                    detail = context.getString(
                        R.string.investigate_cases_largest_detail,
                        catLabel,
                        share.toString(),
                        topCatEntry.value.size.toString()
                    ),
                    amountInvolvedIdr = catTotal,
                    potentialMonthlySavingsIdr = (catTotal * 0.15).roundToInt().toLong(),
                    severity = if (share >= 45) MysterySeverity.ALERT else MysterySeverity.CLUE
                )
            )
        }

        // 2. Most frequent spending category
        val freqEntry = byCat.maxByOrNull { it.value.size }
        if (freqEntry != null && freqEntry.value.size >= 2) {
            val catLabel = catDisplay(freqEntry.key)
            val freqTotal = freqEntry.value.sumOf { it.amountIdr }
            val avg = freqTotal / freqEntry.value.size
            cases.add(
                InvestigationCase(
                    id = "case-frequent-${freqEntry.key}",
                    title = context.getString(R.string.investigate_cases_frequent_title),
                    headline = context.getString(
                        R.string.investigate_cases_frequent_headline,
                        catLabel,
                        freqEntry.value.size.toString(),
                        FinanceMath.formatIdr(avg, locale, masked = privacyMasked)
                    ),
                    detail = context.getString(
                        R.string.investigate_cases_frequent_detail,
                        catLabel,
                        FinanceMath.formatIdr(avg * 4L, locale, masked = privacyMasked)
                    ),
                    amountInvolvedIdr = freqTotal,
                    potentialMonthlySavingsIdr = avg * 4L,
                    severity = MysterySeverity.CLUE
                )
            )
        }

        // 3. Small recurring coin leaks
        val smallTxs = expenses.filter { it.amountIdr <= 35_000L }
        if (smallTxs.size >= 2) {
            val smallTotal = smallTxs.sumOf { it.amountIdr }
            val share = ((smallTotal.toDouble() / totalExpense.toDouble()) * 100.0).roundToInt()
            cases.add(
                InvestigationCase(
                    id = "case-small-leaks",
                    title = context.getString(R.string.investigate_cases_small_leaks_title),
                    headline = context.getString(
                        R.string.investigate_cases_small_leaks_headline,
                        FinanceMath.formatIdr(smallTotal, locale, masked = privacyMasked),
                        smallTxs.size.toString()
                    ),
                    detail = context.getString(
                        R.string.investigate_cases_small_leaks_detail,
                        FinanceMath.formatIdr(35_000L, locale, masked = privacyMasked),
                        share.toString()
                    ),
                    amountInvolvedIdr = smallTotal,
                    potentialMonthlySavingsIdr = (smallTotal * 0.30).roundToInt().toLong(),
                    severity = MysterySeverity.CLUE
                )
            )
        }

        // 4. Unusual spending spike (>= 2x median)
        if (expenses.size >= 3) {
            val sorted = expenses.map { it.amountIdr }.sorted()
            val mid = sorted.size / 2
            val median = if (sorted.size % 2 == 0) {
                (sorted[mid - 1] + sorted[mid]) / 2L
            } else {
                sorted[mid]
            }
            val largestTx = expenses.maxByOrNull { it.amountIdr }
            if (largestTx != null && median > 0L && largestTx.amountIdr >= median * 2L) {
                val ratio = String.format(locale, "%.1f", largestTx.amountIdr.toDouble() / median.toDouble())
                val label = largestTx.note.ifBlank { catDisplay(largestTx.categoryKey) }
                cases.add(
                    InvestigationCase(
                        id = "case-spike-${largestTx.id}",
                        title = context.getString(R.string.investigate_cases_spike_title),
                        headline = context.getString(
                            R.string.investigate_cases_spike_headline,
                            FinanceMath.formatIdr(largestTx.amountIdr, locale, masked = privacyMasked),
                            label
                        ),
                        detail = context.getString(
                            R.string.investigate_cases_spike_detail,
                            ratio,
                            FinanceMath.formatIdr(median, locale, masked = privacyMasked)
                        ),
                        amountInvolvedIdr = largestTx.amountIdr,
                        severity = MysterySeverity.ALERT
                    )
                )
            }
        }

        // 5. Needs vs. Wants balance
        val taggedWants = expenses.filter { it.isNeed == false }
        val taggedNeeds = expenses.filter { it.isNeed == true }
        if (taggedWants.isNotEmpty() && taggedNeeds.isNotEmpty()) {
            val wantsTotal = taggedWants.sumOf { it.amountIdr }
            val wantsPct = ((wantsTotal.toDouble() / totalExpense.toDouble()) * 100.0).roundToInt()
            val detail = if (wantsPct > 40) {
                context.getString(
                    R.string.investigate_cases_needs_wants_detail_high,
                    FinanceMath.formatIdr((wantsTotal * 0.20).roundToInt().toLong(), locale, masked = privacyMasked)
                )
            } else {
                context.getString(R.string.investigate_cases_needs_wants_detail_good)
            }
            cases.add(
                InvestigationCase(
                    id = "case-needs-vs-wants",
                    title = context.getString(R.string.investigate_cases_needs_wants_title),
                    headline = context.getString(
                        R.string.investigate_cases_needs_wants_headline,
                        wantsPct.toString(),
                        FinanceMath.formatIdr(wantsTotal, locale, masked = privacyMasked)
                    ),
                    detail = detail,
                    amountInvolvedIdr = wantsTotal,
                    potentialMonthlySavingsIdr = (wantsTotal * 0.20).roundToInt().toLong(),
                    severity = if (wantsPct > 40) MysterySeverity.ALERT else MysterySeverity.INFO
                )
            )
        }

        return cases
    }
}
