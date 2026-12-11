package com.dompetdetective.domain

import com.dompetdetective.data.local.DebtEntity
import java.time.LocalDate
import java.time.temporal.ChronoUnit

data class ReminderEvaluation(
    val approachingDebtsCount: Int,
    val overdueDebtsCount: Int,
    val expiredCoolingItems: List<CoolingVaultItem>,
    val shouldSendDebtReminder: Boolean,
    val shouldSendCoolingReminder: Boolean,
    val shouldSendDailyReminder: Boolean
) {
    val hasAnyReminder: Boolean
        get() = shouldSendDebtReminder || shouldSendCoolingReminder || shouldSendDailyReminder
}

/**
 * Pure-Kotlin offline reminder evaluator.
 * Privacy-by-design: computes reminder triggers locally without network calls or financial amount leaks.
 */
object ReminderEvaluator {
    const val DEBT_REMINDER_HORIZON_DAYS = 3L

    fun evaluate(
        remindersEnabled: Boolean,
        reminderHour: Int,
        currentHour: Int,
        today: LocalDate,
        nowMs: Long,
        debts: List<DebtEntity>,
        coolingItems: List<CoolingVaultItem>,
        lastRealActivityDateIso: String,
        lastDebtReminderDateIso: String,
        lastDailyReminderDateIso: String,
        notifiedCoolingIds: Set<String>
    ): ReminderEvaluation {
        if (!remindersEnabled) {
            return ReminderEvaluation(
                approachingDebtsCount = 0,
                overdueDebtsCount = 0,
                expiredCoolingItems = emptyList(),
                shouldSendDebtReminder = false,
                shouldSendCoolingReminder = false,
                shouldSendDailyReminder = false
            )
        }

        val todayIso = today.toString()
        var overdueCount = 0
        var approachingCount = 0

        for (debt in debts) {
            if (debt.settled || debt.dueDateIso.isNullOrBlank()) continue
            val dueDate = runCatching { LocalDate.parse(debt.dueDateIso.trim()) }.getOrNull() ?: continue
            val daysUntil = ChronoUnit.DAYS.between(today, dueDate)
            when {
                daysUntil < 0L -> overdueCount++
                daysUntil in 0L..DEBT_REMINDER_HORIZON_DAYS -> approachingCount++
            }
        }

        val expiredUnnotifiedCooling = coolingItems.filter {
            CoolingVaultEngine.isReadyForDecision(it, nowMs) && !notifiedCoolingIds.contains(it.id)
        }

        val debtTotalDue = overdueCount + approachingCount
        val shouldDebt = debtTotalDue > 0 && lastDebtReminderDateIso != todayIso
        val shouldCooling = expiredUnnotifiedCooling.isNotEmpty()
        val shouldDaily = currentHour >= reminderHour.coerceIn(7, 22) &&
            lastRealActivityDateIso != todayIso &&
            lastDailyReminderDateIso != todayIso

        return ReminderEvaluation(
            approachingDebtsCount = approachingCount,
            overdueDebtsCount = overdueCount,
            expiredCoolingItems = expiredUnnotifiedCooling,
            shouldSendDebtReminder = shouldDebt,
            shouldSendCoolingReminder = shouldCooling,
            shouldSendDailyReminder = shouldDaily
        )
    }
}
