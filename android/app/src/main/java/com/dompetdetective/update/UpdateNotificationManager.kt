package com.dompetdetective.update

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.dompetdetective.MainActivity
import com.dompetdetective.R

/**
 * Handles Android system update notifications safely:
 * - Creates dedicated NotificationChannel on API 26+
 * - Checks Android 13+ POST_NOTIFICATIONS permission gracefully (no crash if denied)
 * - De-duplicates alerts per version and respects user "Later" snooze cooldown
 */
object UpdateNotificationManager {
    const val CHANNEL_ID = "dompet_app_updates"
    private const val NOTIFICATION_ID = 2005
    private const val PREFS_NAME = "dompet_detective_update_prefs"
    private const val KEY_LAST_NOTIFIED_VERSION = "last_notified_version"
    private const val KEY_SNOOZED_VERSION = "snoozed_version"
    private const val KEY_SNOOZED_UNTIL_MS = "snoozed_until_ms"
    const val EXTRA_OPEN_UPDATE_DIALOG = "dompet_open_update_dialog"

    fun hasNotificationPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return false
        }
        return runCatching {
            NotificationManagerCompat.from(context).areNotificationsEnabled()
        }.getOrDefault(false)
    }

    fun ensureUpdateNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                ?: return
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    context.getString(R.string.update_channel_name),
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = context.getString(R.string.update_channel_desc)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    fun shouldPostSystemNotification(
        status: UpdateCheckStatus,
        latestVersion: String?,
        currentVersion: String,
        lastNotifiedVersion: String?,
        snoozedVersion: String?,
        snoozedUntilMs: Long,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        if (status != UpdateCheckStatus.UPDATE_AVAILABLE || latestVersion.isNullOrBlank()) {
            return false
        }
        if (AndroidUpdateChecker.compareSemver(latestVersion, currentVersion) <= 0) {
            return false
        }
        if (!lastNotifiedVersion.isNullOrBlank() &&
            AndroidUpdateChecker.compareSemver(latestVersion, lastNotifiedVersion) <= 0
        ) {
            return false
        }
        if (!snoozedVersion.isNullOrBlank() && nowMs < snoozedUntilMs) {
            return AndroidUpdateChecker.compareSemver(latestVersion, snoozedVersion) > 0
        }
        return true
    }

    fun maybePostUpdateNotification(
        context: Context,
        metadata: ReleaseMetadata,
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val lastNotified = prefs.getString(KEY_LAST_NOTIFIED_VERSION, null)
        val snoozedVersion = prefs.getString(KEY_SNOOZED_VERSION, null)
        val snoozedUntil = prefs.getLong(KEY_SNOOZED_UNTIL_MS, 0L)

        val shouldPost = shouldPostSystemNotification(
            status = metadata.status,
            latestVersion = metadata.latestVersion,
            currentVersion = metadata.currentVersion,
            lastNotifiedVersion = lastNotified,
            snoozedVersion = snoozedVersion,
            snoozedUntilMs = snoozedUntil,
            nowMs = nowMs
        )
        if (!shouldPost || !hasNotificationPermission(context)) {
            return false
        }

        ensureUpdateNotificationChannel(context)

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_OPEN_UPDATE_DIALOG, true)
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            NOTIFICATION_ID,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val latestLabel = metadata.latestVersion.orEmpty()
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher_round)
            .setContentTitle(context.getString(R.string.update_notif_title, latestLabel))
            .setContentText(context.getString(R.string.update_notif_body, metadata.currentVersion, latestLabel))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        return runCatching {
            NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, notification)
            prefs.edit().putString(KEY_LAST_NOTIFIED_VERSION, latestLabel).apply()
            true
        }.getOrDefault(false)
    }
}
