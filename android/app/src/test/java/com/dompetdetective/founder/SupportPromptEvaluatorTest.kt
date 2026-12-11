package com.dompetdetective.founder

import com.dompetdetective.data.local.MissionEntity
import com.dompetdetective.data.local.TransactionEntity
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SupportPromptEvaluatorTest {

    private fun realTx(id: String) = TransactionEntity(
        id = id,
        type = "expense",
        amountIdr = 10_000L,
        categoryKey = "Food & Meals",
        note = "",
        dateIso = "2026-12-01",
        isNeed = true,
        createdAtIso = "2026-12-01T00:00:00Z",
        isDemo = false
    )

    @Test
    fun suppressedDuringOnboardingAndWhenPermanentlyDismissed() {
        val realTxs = listOf(realTx("1"), realTx("2"))
        assertFalse(
            SupportPromptEvaluator.shouldShowGentlePrompt(
                onboarded = false,
                dismissedPermanently = false,
                snoozedUntilEpochMs = 0L,
                lastShownEpochMs = 0L,
                transactions = realTxs,
                missions = emptyList<MissionEntity>(),
                completedQuizzesCount = 0,
                nowEpochMs = 10_000_000L
            )
        )
        assertFalse(
            SupportPromptEvaluator.shouldShowGentlePrompt(
                onboarded = true,
                dismissedPermanently = true,
                snoozedUntilEpochMs = 0L,
                lastShownEpochMs = 0L,
                transactions = realTxs,
                missions = emptyList<MissionEntity>(),
                completedQuizzesCount = 0,
                nowEpochMs = 10_000_000L
            )
        )
    }

    @Test
    fun respectsSnoozeAndRequiresMinimumEngagement() {
        val now = 1_000_000_000L
        assertFalse(
            SupportPromptEvaluator.shouldShowGentlePrompt(
                onboarded = true,
                dismissedPermanently = false,
                snoozedUntilEpochMs = now + 60_000L,
                lastShownEpochMs = 0L,
                transactions = listOf(realTx("1"), realTx("2")),
                missions = emptyList(),
                completedQuizzesCount = 0,
                nowEpochMs = now
            )
        )

        assertTrue(
            SupportPromptEvaluator.shouldShowGentlePrompt(
                onboarded = true,
                dismissedPermanently = false,
                snoozedUntilEpochMs = 0L,
                lastShownEpochMs = 0L,
                transactions = listOf(realTx("1"), realTx("2")),
                missions = emptyList(),
                completedQuizzesCount = 0,
                nowEpochMs = now
            )
        )
    }

    @Test
    fun securityPolicyForbidsUsernameOnlyAuthAndApkSecrets() {
        assertFalse(FounderAuthSecurityPolicy.ALLOW_USERNAME_ONLY_AUTH)
        assertFalse(FounderAuthSecurityPolicy.EMBED_SECRETS_IN_APK)
        assertTrue(FounderAuthSecurityPolicy.REQUIRE_SERVER_VERIFIED_SESSION)
        assertTrue(FounderAuthSecurityPolicy.REQUIRE_MFA_FOR_ADMIN_ACTIONS)

        val sanitized = FounderAnalyticsSanitizer.sanitizeOptInPayload(
            mapOf(
                "appVersion" to "1.0.0",
                "languageTag" to "id",
                "balanceIdr" to 9_999_999L,
                "transactions" to listOf("secret"),
                "note" to "private"
            )
        )
        assertEqualsSizeAndSafeKeys(sanitized)
    }

    private fun assertEqualsSizeAndSafeKeys(sanitized: Map<String, Any?>) {
        assertTrue(sanitized.containsKey("appVersion"))
        assertTrue(sanitized.containsKey("languageTag"))
        assertFalse(sanitized.containsKey("balanceIdr"))
        assertFalse(sanitized.containsKey("transactions"))
        assertFalse(sanitized.containsKey("note"))
    }
}
