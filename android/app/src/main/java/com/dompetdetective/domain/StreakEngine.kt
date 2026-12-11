package com.dompetdetective.domain

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

enum class StreakUpdateReason {
    INITIALIZED,
    SAME_DAY_NOOP,
    INCREMENTED,
    RESET_AFTER_GAP,
    PAST_DATE_IGNORED,
    INVALID_DATE
}

data class StreakState(
    val streakDays: Int,
    val lastActivityDateIso: String
)

data class StreakUpdateResult(
    val state: StreakState,
    val updated: Boolean,
    val reason: StreakUpdateReason
)

/**
 * Pure, timezone-safe daily activity streak engine for Android.
 * Mirrors Web `streakEngine.ts` semantics exactly:
 * - Local calendar dates (`YYYY-MM-DD`) determine daily continuity, never UTC timestamp slicing.
 * - Multiple valid activities on the same local date increment the streak at most once.
 * - Missing 1+ calendar days resets the streak to 1 on the next valid activity.
 * - Past dates (< lastActivityDateIso) are safely ignored (anti-exploit & west-travel safe).
 * - Post-wipe or legacy `streakDays <= 0` initializes cleanly to 1 even if `lastActivityDateIso == today`.
 */
object StreakEngine {
    private val CALENDAR_ISO_REGEX = Regex("""^\d{4}-\d{2}-\d{2}$""")

    fun parseCalendarDateIso(raw: String?): LocalDate? {
        if (raw.isNullOrBlank()) return null
        val trimmed = raw.trim()
        if (!CALENDAR_ISO_REGEX.matches(trimmed)) return null
        return try {
            LocalDate.parse(trimmed)
        } catch (_: Exception) {
            null
        }
    }

    fun isValidCalendarDateIso(raw: String?): Boolean = parseCalendarDateIso(raw) != null

    fun getLocalCalendarDateIso(
        instant: Instant = Instant.now(),
        zoneId: ZoneId = ZoneId.systemDefault()
    ): String {
        return instant.atZone(zoneId).toLocalDate().toString()
    }

    fun diffCalendarDaysIso(fromDateIso: String?, toDateIso: String?): Long? {
        val from = parseCalendarDateIso(fromDateIso) ?: return null
        val to = parseCalendarDateIso(toDateIso) ?: return null
        return ChronoUnit.DAYS.between(from, to)
    }

    fun updateStreakOnActivity(
        currentStreakDays: Int,
        lastActivityDateIso: String?,
        activityDateIso: String
    ): StreakUpdateResult {
        val prevStreak = currentStreakDays.coerceAtLeast(0)
        val parsedLastDate = parseCalendarDateIso(lastActivityDateIso)
        val normalizedLastDate = parsedLastDate?.toString().orEmpty()
        val parsedActivityDate = parseCalendarDateIso(activityDateIso)
            ?: return StreakUpdateResult(
                state = StreakState(streakDays = prevStreak, lastActivityDateIso = normalizedLastDate),
                updated = false,
                reason = StreakUpdateReason.INVALID_DATE
            )

        val normalizedActivityDate = parsedActivityDate.toString()

        if (prevStreak <= 0 || parsedLastDate == null) {
            return StreakUpdateResult(
                state = StreakState(streakDays = 1, lastActivityDateIso = normalizedActivityDate),
                updated = true,
                reason = StreakUpdateReason.INITIALIZED
            )
        }

        val deltaDays = ChronoUnit.DAYS.between(parsedLastDate, parsedActivityDate)
        return when {
            deltaDays < 0L -> StreakUpdateResult(
                state = StreakState(streakDays = prevStreak, lastActivityDateIso = normalizedLastDate),
                updated = false,
                reason = StreakUpdateReason.PAST_DATE_IGNORED
            )
            deltaDays == 0L -> StreakUpdateResult(
                state = StreakState(streakDays = prevStreak, lastActivityDateIso = normalizedLastDate),
                updated = false,
                reason = StreakUpdateReason.SAME_DAY_NOOP
            )
            deltaDays == 1L -> StreakUpdateResult(
                state = StreakState(streakDays = prevStreak + 1, lastActivityDateIso = normalizedActivityDate),
                updated = true,
                reason = StreakUpdateReason.INCREMENTED
            )
            else -> StreakUpdateResult(
                state = StreakState(streakDays = 1, lastActivityDateIso = normalizedActivityDate),
                updated = true,
                reason = StreakUpdateReason.RESET_AFTER_GAP
            )
        }
    }
}
