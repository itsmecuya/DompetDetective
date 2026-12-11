package com.dompetdetective.update

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Pure JVM tests covering all 14 update detection, security, throttling,
 * snooze, and notification deduplication scenarios for AndroidUpdateChecker
 * and UpdateNotificationManager.
 */
class UpdateCheckerTest {

    // Scenario 1: Server version lower than installed -> no update / up_to_date
    @Test
    fun lowerServerVersionReturnsUpToDateAndNoNotification() {
        val json = """{"tag_name":"v1.9.0","name":"Old Release"}"""
        val meta = AndroidUpdateChecker.parseReleaseJson(json, currentVersion = "2.0.0", deviceSdkInt = 34)
        assertEquals(UpdateCheckStatus.UP_TO_DATE, meta.status)
        assertFalse(AndroidUpdateChecker.shouldShowBannerForRelease(meta, null, 0L))
    }

    // Scenario 2: Server version equal to installed -> up_to_date
    @Test
    fun equalServerVersionReturnsUpToDate() {
        val json = """{"tag_name":"v2.0.0","name":"Current"}"""
        val meta = AndroidUpdateChecker.parseReleaseJson(json, currentVersion = "2.0.0", deviceSdkInt = 34)
        assertEquals(UpdateCheckStatus.UP_TO_DATE, meta.status)
        assertFalse(AndroidUpdateChecker.shouldShowBannerForRelease(meta, null, 0L))
    }

    // Scenario 3: Server version higher than installed -> update_available + trusted APK extracted
    @Test
    fun higherServerVersionWithTrustedApkReturnsUpdateAvailable() {
        val digest = "a".repeat(64)
        val json = """
            {
              "tag_name": "v2.1.0",
              "name": "Dompet Detective v2.1.0",
              "html_url": "https://github.com/itsmecuya/DompetDetective/releases/tag/v2.1.0",
              "published_at": "2026-12-12T08:00:00Z",
              "body": "Performance upgrades\nminAndroidSdk: 26\nSHA-256: $digest",
              "assets": [
                {
                  "name": "DompetDetective-v2.1.0-release.apk",
                  "browser_download_url": "https://github.com/itsmecuya/DompetDetective/releases/download/v2.1.0/DompetDetective-v2.1.0-release.apk",
                  "size": 14500000
                }
              ]
            }
        """.trimIndent()
        val meta = AndroidUpdateChecker.parseReleaseJson(json, currentVersion = "2.0.0", deviceSdkInt = 34)
        assertEquals(UpdateCheckStatus.UPDATE_AVAILABLE, meta.status)
        assertEquals("2.1.0", meta.latestVersion)
        assertEquals(digest, meta.expectedSha256)
        assertEquals("DompetDetective-v2.1.0-release.apk", meta.apkAssetName)
        assertTrue(AndroidUpdateChecker.shouldShowBannerForRelease(meta, null, 0L))
    }

    // Scenario 4 & 5: Malformed JSON or invalid version tag -> error without crashing
    @Test
    fun invalidJsonAndInvalidTagReturnErrorStatusGracefully() {
        val malformed = AndroidUpdateChecker.parseReleaseJson("{invalid json", currentVersion = "2.0.0")
        assertEquals(UpdateCheckStatus.ERROR, malformed.status)

        val badTag = AndroidUpdateChecker.parseReleaseJson("""{"tag_name":"nightly-build"}""", currentVersion = "2.0.0")
        assertEquals(UpdateCheckStatus.ERROR, badTag.status)

        val blankTag = AndroidUpdateChecker.parseReleaseJson("""{"name":"Missing tag"}""", currentVersion = "2.0.0")
        assertEquals(UpdateCheckStatus.ERROR, blankTag.status)
    }

    // Scenario 6: Release exists without valid APK asset (missing/untrusted) -> still notifies Web release safely without broken APK link
    @Test
    fun releaseWithMissingOrUntrustedApkFallsBackSafely() {
        val json = """
            {
              "tag_name": "v2.1.0",
              "html_url": "https://github.com/itsmecuya/DompetDetective/releases/tag/v2.1.0",
              "assets": [
                {
                  "name": "spoof.apk",
                  "browser_download_url": "https://evil.example.net/spoof.apk",
                  "size": 5000
                }
              ]
            }
        """.trimIndent()
        val meta = AndroidUpdateChecker.parseReleaseJson(json, currentVersion = "2.0.0", deviceSdkInt = 34)
        assertEquals(UpdateCheckStatus.UPDATE_AVAILABLE, meta.status)
        assertNull(meta.apkAssetUrl)
        assertNull(meta.apkAssetName)
    }

    // Scenario 7: Draft and prerelease payloads ignored on stable channel
    @Test
    fun draftAndPrereleaseAreIgnoredOnStableChannel() {
        val draft = AndroidUpdateChecker.parseReleaseJson(
            """{"tag_name":"v2.3.0","draft":true}""",
            currentVersion = "2.0.0"
        )
        assertEquals(UpdateCheckStatus.NO_RELEASES, draft.status)

        val prereleaseFlag = AndroidUpdateChecker.parseReleaseJson(
            """{"tag_name":"v2.3.0","prerelease":true}""",
            currentVersion = "2.0.0"
        )
        assertEquals(UpdateCheckStatus.NO_RELEASES, prereleaseFlag.status)

        val prereleaseTag = AndroidUpdateChecker.parseReleaseJson(
            """{"tag_name":"v2.3.0-rc1"}""",
            currentVersion = "2.0.0"
        )
        assertEquals(UpdateCheckStatus.NO_RELEASES, prereleaseTag.status)
    }

    // Scenario 8 & 9: Later snooze hides repeated banner for same version until expiry or newer release
    @Test
    fun laterSnoozeAndNewerVersionOverrideWorkDeterministically() {
        val now = 1_700_000_000_000L
        val meta210 = AndroidUpdateChecker.parseReleaseJson(
            """{"tag_name":"v2.1.0"}""",
            currentVersion = "2.0.0",
            deviceSdkInt = 34
        )
        val meta220 = AndroidUpdateChecker.parseReleaseJson(
            """{"tag_name":"v2.2.0"}""",
            currentVersion = "2.0.0",
            deviceSdkInt = 34
        )

        val snoozeUntil = now + AndroidUpdateChecker.SNOOZE_WINDOW_MS
        assertFalse(AndroidUpdateChecker.shouldShowBannerForRelease(meta210, "2.1.0", snoozeUntil, now + 60_000L))
        assertTrue(AndroidUpdateChecker.shouldShowBannerForRelease(meta220, "2.1.0", snoozeUntil, now + 60_000L))
        assertTrue(AndroidUpdateChecker.shouldShowBannerForRelease(meta210, "2.1.0", snoozeUntil, snoozeUntil + 1L))
    }

    // Scenario 10: Repeated notification spam guard per version
    @Test
    fun systemNotificationDeduplicatesSameVersion() {
        val now = 1_700_000_000_000L
        assertTrue(
            UpdateNotificationManager.shouldPostSystemNotification(
                status = UpdateCheckStatus.UPDATE_AVAILABLE,
                latestVersion = "2.1.0",
                currentVersion = "2.0.0",
                lastNotifiedVersion = null,
                snoozedVersion = null,
                snoozedUntilMs = 0L,
                nowMs = now
            )
        )
        assertFalse(
            UpdateNotificationManager.shouldPostSystemNotification(
                status = UpdateCheckStatus.UPDATE_AVAILABLE,
                latestVersion = "2.1.0",
                currentVersion = "2.0.0",
                lastNotifiedVersion = "2.1.0",
                snoozedVersion = null,
                snoozedUntilMs = 0L,
                nowMs = now
            )
        )
        assertTrue(
            UpdateNotificationManager.shouldPostSystemNotification(
                status = UpdateCheckStatus.UPDATE_AVAILABLE,
                latestVersion = "2.2.0",
                currentVersion = "2.0.0",
                lastNotifiedVersion = "2.1.0",
                snoozedVersion = null,
                snoozedUntilMs = 0L,
                nowMs = now
            )
        )
    }

    // Scenario 11 & 12: Incompatible minSdk detection and HTTPS-only GitHub asset host check
    @Test
    fun incompatibleMinSdkAndUntrustedHttpUrlsAreRejected() {
        val json = """{"tag_name":"v2.5.0","body":"minSdk: 33"}"""
        val meta = AndroidUpdateChecker.parseReleaseJson(json, currentVersion = "2.0.0", deviceSdkInt = 28)
        assertEquals(UpdateCheckStatus.INCOMPATIBLE_SDK, meta.status)
        assertFalse(AndroidUpdateChecker.shouldShowBannerForRelease(meta, null, 0L))

        assertFalse(AndroidUpdateChecker.isTrustedGitHubApkUrl("http://github.com/itsmecuya/DompetDetective/releases/download/v2.5.0/app.apk"))
        assertTrue(AndroidUpdateChecker.isTrustedGitHubApkUrl("https://objects.githubusercontent.com/github-production-release-asset/app.apk"))
    }

    // Scenario 13 & 14: Throttle constant check & Semver multi-segment sorting parity
    @Test
    fun throttleWindowAndSemverSortingAreAccurate() {
        assertEquals(12L * 60L * 60L * 1000L, AndroidUpdateChecker.THROTTLE_WINDOW_MS)
        assertTrue(AndroidUpdateChecker.compareSemver("2.10.0", "2.2.9") > 0)
        assertEquals(0, AndroidUpdateChecker.compareSemver("v2.0.0", "2.0.0"))
        assertTrue(AndroidUpdateChecker.compareSemver("1.9.9", "2.0.0") < 0)
    }

    // Scenario 15: Notification dispatch permission & system toggle enforcement
    @Test
    fun notificationPermissionAndEnabledGateRespectApiLevels() {
        assertFalse(UpdateNotificationManager.canDispatchNotification(sdkInt = 33, isPostNotificationsGranted = false, notificationsEnabled = true))
        assertFalse(UpdateNotificationManager.canDispatchNotification(sdkInt = 36, isPostNotificationsGranted = false, notificationsEnabled = true))
        assertFalse(UpdateNotificationManager.canDispatchNotification(sdkInt = 33, isPostNotificationsGranted = true, notificationsEnabled = false))
        assertTrue(UpdateNotificationManager.canDispatchNotification(sdkInt = 33, isPostNotificationsGranted = true, notificationsEnabled = true))
        assertTrue(UpdateNotificationManager.canDispatchNotification(sdkInt = 32, isPostNotificationsGranted = false, notificationsEnabled = true))
        assertFalse(UpdateNotificationManager.canDispatchNotification(sdkInt = 26, isPostNotificationsGranted = true, notificationsEnabled = false))
    }
}
