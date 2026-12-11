package com.dompetdetective.domain

import com.dompetdetective.data.local.DebtEntity
import com.dompetdetective.reminders.ReminderNotificationContract
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class ReminderEvaluatorTest {
    private val today = LocalDate.of(2026, 4, 15)
    private val nowMs = 1_700_000_100_000L

    @Test
    fun returnsAllFalseWhenRemindersDisabled() {
        val debt = DebtEntity("d1", "debt", "Budi", 50_000L, "Lunch", "2026-04-15", false, "2026-04-10T00:00:00Z")
        val cooling = CoolingVaultEngine.createItem("Shoes", 500_000L, "Shopping", 24, nowMs - 90_000_000L)!!
        val eval = ReminderEvaluator.evaluate(
            remindersEnabled = false,
            reminderHour = 19,
            currentHour = 20,
            today = today,
            nowMs = nowMs,
            debts = listOf(debt),
            coolingItems = listOf(cooling),
            lastRealActivityDateIso = "",
            lastDebtReminderDateIso = "",
            lastDailyReminderDateIso = "",
            notifiedCoolingIds = emptySet()
        )
        assertFalse(eval.hasAnyReminder)
    }

    @Test
    fun detectsDueAndOverdueDebtsExpiredCoolingAndDailyStreakReminder() {
        val overdue = DebtEntity("d1", "debt", "Andi", 30_000L, "Print", "2026-04-12", false, "2026-04-01T00:00:00Z")
        val soon = DebtEntity("d2", "receivable", "Siti", 20_000L, "Snack", "2026-04-18", false, "2026-04-10T00:00:00Z")
        val settled = DebtEntity("d3", "debt", "Raka", 15_000L, "Done", "2026-04-14", true, "2026-04-01T00:00:00Z")
        val farFuture = DebtEntity("d4", "debt", "Dina", 90_000L, "Later", "2026-05-01", false, "2026-04-10T00:00:00Z")

        val expiredCooling = CoolingVaultEngine.createItem("Headset", 250_000L, "Shopping", 24, nowMs - 90_000_000L)!!
        val notifiedCooling = CoolingVaultEngine.createItem("Already Alerted", 50_000L, "Shopping", 24, nowMs - 90_000_000L)!!

        val eval = ReminderEvaluator.evaluate(
            remindersEnabled = true,
            reminderHour = 19,
            currentHour = 19,
            today = today,
            nowMs = nowMs,
            debts = listOf(overdue, soon, settled, farFuture),
            coolingItems = listOf(expiredCooling, notifiedCooling),
            lastRealActivityDateIso = "2026-04-14",
            lastDebtReminderDateIso = "2026-04-14",
            lastDailyReminderDateIso = "",
            notifiedCoolingIds = setOf(notifiedCooling.id)
        )

        assertEquals(1, eval.overdueDebtsCount)
        assertEquals(1, eval.approachingDebtsCount)
        assertEquals(listOf(expiredCooling), eval.expiredCoolingItems)
        assertTrue(eval.shouldSendDebtReminder)
        assertTrue(eval.shouldSendCoolingReminder)
        assertTrue(eval.shouldSendDailyReminder)
    }

    @Test
    fun suppressesSameDayDuplicatesAndSkipsDailyReminderAfterActivityToday() {
        val eval = ReminderEvaluator.evaluate(
            remindersEnabled = true,
            reminderHour = 19,
            currentHour = 21,
            today = today,
            nowMs = nowMs,
            debts = listOf(DebtEntity("d1", "debt", "Budi", 25_000L, "Note", "2026-04-15", false, "2026-04-01T00:00:00Z")),
            coolingItems = emptyList(),
            lastRealActivityDateIso = today.toString(),
            lastDebtReminderDateIso = today.toString(),
            lastDailyReminderDateIso = "",
            notifiedCoolingIds = emptySet()
        )
        assertFalse(eval.hasAnyReminder)
    }

    @Test
    fun reminderDispatchAndDeliveryMarkingRequirePermissionAndSuccessfulPost() {
        assertFalse(
            ReminderNotificationContract.canDispatchReminderNotification(
                remindersEnabled = false,
                sdkInt = 35,
                isPostNotificationsGranted = true,
                notificationsEnabled = true
            )
        )
        assertFalse(
            ReminderNotificationContract.canDispatchReminderNotification(
                remindersEnabled = true,
                sdkInt = 33,
                isPostNotificationsGranted = false,
                notificationsEnabled = true
            )
        )
        assertFalse(
            ReminderNotificationContract.canDispatchReminderNotification(
                remindersEnabled = true,
                sdkInt = 35,
                isPostNotificationsGranted = true,
                notificationsEnabled = false
            )
        )
        assertTrue(
            ReminderNotificationContract.canDispatchReminderNotification(
                remindersEnabled = true,
                sdkInt = 36,
                isPostNotificationsGranted = true,
                notificationsEnabled = true
            )
        )
        assertFalse(ReminderNotificationContract.shouldRecordReminderDelivered(false))
        assertTrue(ReminderNotificationContract.shouldRecordReminderDelivered(true))
    }
}
