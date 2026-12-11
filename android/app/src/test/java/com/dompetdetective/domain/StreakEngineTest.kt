package com.dompetdetective.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

class StreakEngineTest {

    @Test
    fun updateStreakOnActivity_firstValidActivityOrPostWipe_initializesStreakToOne() {
        val fresh = StreakEngine.updateStreakOnActivity(
            currentStreakDays = 0,
            lastActivityDateIso = "",
            activityDateIso = "2026-12-11"
        )
        assertTrue(fresh.updated)
        assertEquals(StreakUpdateReason.INITIALIZED, fresh.reason)
        assertEquals(1, fresh.state.streakDays)
        assertEquals("2026-12-11", fresh.state.lastActivityDateIso)

        // Post-wipe edge case: streakDays reset to 0 while lastActivityDateIso was still today
        val postWipe = StreakEngine.updateStreakOnActivity(
            currentStreakDays = 0,
            lastActivityDateIso = "2026-12-11",
            activityDateIso = "2026-12-11"
        )
        assertTrue(postWipe.updated)
        assertEquals(StreakUpdateReason.INITIALIZED, postWipe.reason)
        assertEquals(1, postWipe.state.streakDays)
        assertEquals("2026-12-11", postWipe.state.lastActivityDateIso)
    }

    @Test
    fun updateStreakOnActivity_sameLocalCalendarDay_isIdempotentNoop() {
        val first = StreakEngine.updateStreakOnActivity(1, "2026-12-11", "2026-12-11")
        assertFalse(first.updated)
        assertEquals(StreakUpdateReason.SAME_DAY_NOOP, first.reason)
        assertEquals(1, first.state.streakDays)
        assertEquals("2026-12-11", first.state.lastActivityDateIso)

        val repeated = StreakEngine.updateStreakOnActivity(5, "2026-12-11", "2026-12-11")
        assertFalse(repeated.updated)
        assertEquals(StreakUpdateReason.SAME_DAY_NOOP, repeated.reason)
        assertEquals(5, repeated.state.streakDays)
        assertEquals("2026-12-11", repeated.state.lastActivityDateIso)
    }

    @Test
    fun updateStreakOnActivity_consecutiveNextCalendarDay_incrementsStreak() {
        val nextDay = StreakEngine.updateStreakOnActivity(
            currentStreakDays = 3,
            lastActivityDateIso = "2026-12-10",
            activityDateIso = "2026-12-11"
        )
        assertTrue(nextDay.updated)
        assertEquals(StreakUpdateReason.INCREMENTED, nextDay.reason)
        assertEquals(4, nextDay.state.streakDays)
        assertEquals("2026-12-11", nextDay.state.lastActivityDateIso)
    }

    @Test
    fun updateStreakOnActivity_gapOfOneOrMoreDays_resetsStreakToOne() {
        val afterGap = StreakEngine.updateStreakOnActivity(
            currentStreakDays = 7,
            lastActivityDateIso = "2026-12-09",
            activityDateIso = "2026-12-11"
        )
        assertTrue(afterGap.updated)
        assertEquals(StreakUpdateReason.RESET_AFTER_GAP, afterGap.reason)
        assertEquals(1, afterGap.state.streakDays)
        assertEquals("2026-12-11", afterGap.state.lastActivityDateIso)
    }

    @Test
    fun updateStreakOnActivity_pastDateOrWestTravel_ignoresWithoutResettingOrIncrementing() {
        val past = StreakEngine.updateStreakOnActivity(
            currentStreakDays = 5,
            lastActivityDateIso = "2026-12-11",
            activityDateIso = "2026-12-10"
        )
        assertFalse(past.updated)
        assertEquals(StreakUpdateReason.PAST_DATE_IGNORED, past.reason)
        assertEquals(5, past.state.streakDays)
        assertEquals("2026-12-11", past.state.lastActivityDateIso)
    }

    @Test
    fun updateStreakOnActivity_invalidOrCorruptDates_handleGracefully() {
        val invalidActivity = StreakEngine.updateStreakOnActivity(4, "2026-12-10", "2026-02-30")
        assertFalse(invalidActivity.updated)
        assertEquals(StreakUpdateReason.INVALID_DATE, invalidActivity.reason)
        assertEquals(4, invalidActivity.state.streakDays)
        assertEquals("2026-12-10", invalidActivity.state.lastActivityDateIso)

        val timestampRejected = StreakEngine.updateStreakOnActivity(4, "2026-12-10", "2026-12-11T08:00:00Z")
        assertFalse(timestampRejected.updated)
        assertEquals(StreakUpdateReason.INVALID_DATE, timestampRejected.reason)

        val corruptLastDateRecovered = StreakEngine.updateStreakOnActivity(5, "corrupt-date", "2026-12-11")
        assertTrue(corruptLastDateRecovered.updated)
        assertEquals(StreakUpdateReason.INITIALIZED, corruptLastDateRecovered.reason)
        assertEquals(1, corruptLastDateRecovered.state.streakDays)
        assertEquals("2026-12-11", corruptLastDateRecovered.state.lastActivityDateIso)

        assertNull(StreakEngine.parseCalendarDateIso("2026-13-01"))
        assertNull(StreakEngine.diffCalendarDaysIso("bad", "2026-12-11"))
    }

    @Test
    fun getLocalCalendarDateIso_respectsNonWibTimezonesAndDstBoundaries() {
        // 2026-03-08 06:30 UTC:
        // In New York (EST/EDT spring-forward day, UTC-5 before 2am): 2026-03-08 01:30 -> 2026-03-08
        // In Honolulu (HST, UTC-10): 2026-03-07 20:30 -> 2026-03-07
        // In Jayapura (WIT, UTC+9): 2026-03-08 15:30 -> 2026-03-08
        val springMoment = Instant.parse("2026-03-08T06:30:00Z")
        val nyZone = ZoneId.of("America/New_York")
        val hawaiiZone = ZoneId.of("Pacific/Honolulu")
        val witZone = ZoneId.of("Asia/Jayapura")

        assertEquals("2026-03-08", StreakEngine.getLocalCalendarDateIso(springMoment, nyZone))
        assertEquals("2026-03-07", StreakEngine.getLocalCalendarDateIso(springMoment, hawaiiZone))
        assertEquals("2026-03-08", StreakEngine.getLocalCalendarDateIso(springMoment, witZone))

        // Across 23-hour DST spring-forward day in New York, civil day difference is still exactly 1 day
        val nextDayInNy = Instant.parse("2026-03-09T05:30:00Z") // 01:30 EDT on 2026-03-09
        val day1Ny = StreakEngine.getLocalCalendarDateIso(springMoment, nyZone)
        val day2Ny = StreakEngine.getLocalCalendarDateIso(nextDayInNy, nyZone)
        assertEquals(1L, StreakEngine.diffCalendarDaysIso(day1Ny, day2Ny))

        val streakAfterDst = StreakEngine.updateStreakOnActivity(2, day1Ny, day2Ny)
        assertTrue(streakAfterDst.updated)
        assertEquals(StreakUpdateReason.INCREMENTED, streakAfterDst.reason)
        assertEquals(3, streakAfterDst.state.streakDays)
    }
}
