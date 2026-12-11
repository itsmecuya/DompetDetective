package com.dompetdetective.reminders

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.dompetdetective.MainActivity
import com.dompetdetective.R
import com.dompetdetective.data.local.DompetDatabase
import com.dompetdetective.data.local.DompetPreferencesDataStore
import com.dompetdetective.domain.CoolingVaultEngine
import com.dompetdetective.domain.ReminderEvaluator
import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.update.UpdateNotificationManager
import kotlinx.coroutines.flow.first
import java.time.LocalDate
import java.time.LocalTime
import java.util.concurrent.TimeUnit

object ReminderNotificationContract {
    const val CHANNEL_ID = "dompet_local_reminders"
    const val EXTRA_OPEN_TAB = "dompet_open_tab"
    const val EXTRA_INVESTIGATE_SUBTAB = "dompet_investigate_subtab"

    const val NOTIF_ID_DEBT = 3001
    const val NOTIF_ID_COOLING = 3002
    const val NOTIF_ID_DAILY = 3003

    private const val PREFS_NAME = "dompet_local_reminder_state"
    private const val KEY_LAST_DEBT_DATE = "last_debt_reminder_date"
    private const val KEY_LAST_DAILY_DATE = "last_daily_reminder_date"
    private const val KEY_NOTIFIED_COOLING_IDS = "notified_cooling_ids"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                ?: return
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    context.getString(R.string.reminders_channel_name),
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = context.getString(R.string.reminders_channel_desc)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    internal fun prefs(context: Context) =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    internal fun getLastDebtDate(context: Context): String =
        prefs(context).getString(KEY_LAST_DEBT_DATE, "") ?: ""

    internal fun getLastDailyDate(context: Context): String =
        prefs(context).getString(KEY_LAST_DAILY_DATE, "") ?: ""

    internal fun getNotifiedCoolingIds(context: Context): Set<String> =
        prefs(context).getStringSet(KEY_NOTIFIED_COOLING_IDS, emptySet()) ?: emptySet()

    internal fun markDebtNotifiedToday(context: Context, todayIso: String) {
        prefs(context).edit().putString(KEY_LAST_DEBT_DATE, todayIso).apply()
    }

    internal fun markDailyNotifiedToday(context: Context, todayIso: String) {
        prefs(context).edit().putString(KEY_LAST_DAILY_DATE, todayIso).apply()
    }

    internal fun markCoolingIdsNotified(context: Context, ids: List<String>) {
        val next = (getNotifiedCoolingIds(context) + ids).toList().takeLast(60).toSet()
        prefs(context).edit().putStringSet(KEY_NOTIFIED_COOLING_IDS, next).apply()
    }
}

object ReminderScheduler {
    private const val PERIODIC_WORK_NAME = "dompet_offline_periodic_reminders"
    private const val COOLING_WORK_NAME = "dompet_offline_cooling_expiry"

    fun syncPeriodicSchedule(context: Context, enabled: Boolean) {
        val manager = WorkManager.getInstance(context.applicationContext)
        if (!enabled) {
            manager.cancelUniqueWork(PERIODIC_WORK_NAME)
            manager.cancelUniqueWork(COOLING_WORK_NAME)
            return
        }
        val request = PeriodicWorkRequestBuilder<DompetReminderWorker>(
            12,
            TimeUnit.HOURS
        ).build()

        manager.enqueueUniquePeriodicWork(
            PERIODIC_WORK_NAME,
            ExistingPeriodicWorkPolicy.UPDATE,
            request
        )
    }

    fun scheduleCoolingCheck(context: Context, delayMs: Long) {
        val manager = WorkManager.getInstance(context.applicationContext)
        val request = OneTimeWorkRequestBuilder<DompetReminderWorker>()
            .setInitialDelay(delayMs.coerceAtLeast(60_000L), TimeUnit.MILLISECONDS)
            .build()

        manager.enqueueUniqueWork(
            COOLING_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request
        )
    }

    fun triggerImmediateCheck(context: Context) {
        val manager = WorkManager.getInstance(context.applicationContext)
        val request = OneTimeWorkRequestBuilder<DompetReminderWorker>().build()
        manager.enqueue(request)
    }
}

class DompetReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val ctx = applicationContext
        val prefs = DompetPreferencesDataStore(ctx).preferencesFlow.first()
        if (!prefs.remindersEnabled || !UpdateNotificationManager.hasNotificationPermission(ctx)) {
            return Result.success()
        }

        val lang = LocaleManager.resolveEffectiveLanguage(ctx, prefs.languagePreference)
        val localizedCtx = LocaleManager.localizedContext(ctx, lang)
        ReminderNotificationContract.ensureChannel(localizedCtx)

        val dao = DompetDatabase.getInstance(ctx).dompetDao()
        val debts = dao.getDebtsOnce()
        val coolingItems = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
        val today = LocalDate.now()
        val todayIso = today.toString()
        val nowMs = System.currentTimeMillis()
        val currentHour = LocalTime.now().hour

        val evaluation = ReminderEvaluator.evaluate(
            remindersEnabled = prefs.remindersEnabled,
            reminderHour = prefs.reminderHour,
            currentHour = currentHour,
            today = today,
            nowMs = nowMs,
            debts = debts,
            coolingItems = coolingItems,
            lastRealActivityDateIso = prefs.lastRealActivityDateIso,
            lastDebtReminderDateIso = ReminderNotificationContract.getLastDebtDate(ctx),
            lastDailyReminderDateIso = ReminderNotificationContract.getLastDailyDate(ctx),
            notifiedCoolingIds = ReminderNotificationContract.getNotifiedCoolingIds(ctx)
        )

        if (evaluation.shouldSendCoolingReminder) {
            val count = evaluation.expiredCoolingItems.size
            val firstTitle = evaluation.expiredCoolingItems.firstOrNull()?.itemName.orEmpty()
            postNotification(
                ctx = localizedCtx,
                notificationId = ReminderNotificationContract.NOTIF_ID_COOLING,
                title = localizedCtx.getString(R.string.reminders_cooling_notif_title),
                body = if (count == 1 && firstTitle.isNotBlank()) {
                    localizedCtx.getString(R.string.reminders_cooling_notif_single, firstTitle)
                } else {
                    localizedCtx.getString(R.string.reminders_cooling_notif_multi, count)
                },
                targetTab = "investigate",
                investigateSubTab = 3
            )
            ReminderNotificationContract.markCoolingIdsNotified(
                ctx,
                evaluation.expiredCoolingItems.map { it.id }
            )
        }

        if (evaluation.shouldSendDebtReminder) {
            val totalDue = evaluation.overdueDebtsCount + evaluation.approachingDebtsCount
            postNotification(
                ctx = localizedCtx,
                notificationId = ReminderNotificationContract.NOTIF_ID_DEBT,
                title = localizedCtx.getString(R.string.reminders_debt_notif_title),
                body = localizedCtx.getString(R.string.reminders_debt_notif_body, totalDue),
                targetTab = "wallet",
                investigateSubTab = -1
            )
            ReminderNotificationContract.markDebtNotifiedToday(ctx, todayIso)
        }

        if (evaluation.shouldSendDailyReminder) {
            postNotification(
                ctx = localizedCtx,
                notificationId = ReminderNotificationContract.NOTIF_ID_DAILY,
                title = localizedCtx.getString(R.string.reminders_daily_notif_title),
                body = localizedCtx.getString(R.string.reminders_daily_notif_body),
                targetTab = "home",
                investigateSubTab = -1
            )
            ReminderNotificationContract.markDailyNotifiedToday(ctx, todayIso)
        }

        return Result.success()
    }

    private fun postNotification(
        ctx: Context,
        notificationId: Int,
        title: String,
        body: String,
        targetTab: String,
        investigateSubTab: Int
    ) {
        if (!UpdateNotificationManager.hasNotificationPermission(ctx)) return
        val tapIntent = Intent(ctx, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(ReminderNotificationContract.EXTRA_OPEN_TAB, targetTab)
            if (investigateSubTab >= 0) {
                putExtra(ReminderNotificationContract.EXTRA_INVESTIGATE_SUBTAB, investigateSubTab)
            }
        }
        val pendingIntent = PendingIntent.getActivity(
            ctx,
            notificationId,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(ctx, ReminderNotificationContract.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher_round)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        runCatching {
            NotificationManagerCompat.from(ctx).notify(notificationId, notification)
        }
    }
}
