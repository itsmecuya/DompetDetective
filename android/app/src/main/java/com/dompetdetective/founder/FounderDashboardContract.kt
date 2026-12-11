package com.dompetdetective.founder

import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.data.local.MissionEntity
import com.dompetdetective.data.local.TransactionEntity

object FounderIdentity {
    const val FOUNDER_NAME = "SURYA ALFARIZKY"
    const val LOCATION = "Bandar Lampung, Indonesia"
    const val BRAND_HANDLE = "ITSME.CUYA"
    const val REPO_OWNER = "itsmecuya"
    const val REPO_NAME = "DompetDetective"
    const val GITHUB_HANDLE = "@itsmecuya"
    const val GITHUB_URL = "https://github.com/itsmecuya"
    const val GITHUB_REPO_URL = "https://github.com/itsmecuya/DompetDetective"
    const val INSTAGRAM_HANDLE = "@itsme.cuya"
    const val INSTAGRAM_URL = "https://www.instagram.com/itsme.cuya"
    const val TIKTOK_HANDLE = "@itsme.cuya"
    const val TIKTOK_URL = "https://www.tiktok.com/@itsme.cuya"
    const val YOUTUBE_HANDLE = "@ITSME-CUYA"
    const val YOUTUBE_URL = "https://youtube.com/@ITSME-CUYA"
    const val WEBSITE_DISPLAY = "itsmecuya.vercel.app"
    const val WEBSITE_URL = "https://itsmecuya.vercel.app/"
    const val SAWERIA_HANDLE = "saweria.co/halocuya"
    const val SAWERIA_URL = "https://saweria.co/halocuya"
    const val TRAKTEER_HANDLE = "trakteer.id/itsme.cuya"
    const val TRAKTEER_URL = "https://trakteer.id/itsme.cuya"
    const val WHATSAPP_DISPLAY = "08172300004"
    const val WHATSAPP_URL = "https://api.whatsapp.com/send/?phone=628172300004&text&type=phone_number&app_absent=0"
    const val ROLE = "Founder & Creator"
    const val PRODUCT_NAME = "DOMPET DETECTIVE"
    const val TAGLINE = "Misi Kecil, Keuangan Lebih Pintar!"
    const val DEVELOPMENT_YEAR = 2026
    const val APP_VERSION = "2.0.0"
    const val COPYRIGHT_NOTICE = "© 2026 SURYA ALFARIZKY"
}

object QrisConfig {
    const val RECIPIENT_NAME = "PapSky"
    const val OWNER_NAME = FounderIdentity.FOUNDER_NAME
    const val METHOD = "QRIS"
    const val NMID = "ID1022193763185"
    const val EXPECTED_FILENAME = "qris_papsky.jpg"
    val CANDIDATE_ASSET_PATHS = listOf(
        "qris/qris_papsky.jpg",
        "qris/qris_papsky.jpeg",
        "qris/qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg",
        "qris/qris_papsky.png"
    )
}

/**
 * Ethical voluntary support prompt evaluator:
 * - Never shown during onboarding or first app launch
 * - Respects permanent dismissal ("Don't show again")
 * - Respects 3-day snooze cooldown ("Maybe later")
 * - Never gates or restricts any financial feature
 */
object SupportPromptEvaluator {
    const val SNOOZE_DURATION_MS = 3L * 24L * 60L * 60L * 1000L
    const val MIN_COOLDOWN_MS = 24L * 60L * 60L * 1000L

    fun shouldShowGentlePrompt(
        onboarded: Boolean,
        dismissedPermanently: Boolean,
        snoozedUntilEpochMs: Long,
        lastShownEpochMs: Long,
        transactions: List<TransactionEntity>,
        missions: List<MissionEntity>,
        completedQuizzesCount: Int,
        nowEpochMs: Long = System.currentTimeMillis()
    ): Boolean {
        if (!onboarded || dismissedPermanently) return false
        if (snoozedUntilEpochMs > nowEpochMs) return false
        if (lastShownEpochMs > 0L && (nowEpochMs - lastShownEpochMs) < MIN_COOLDOWN_MS) return false

        val realTxCount = transactions.count { !it.isDemo }
        val claimedMissionsCount = missions.count { it.claimed }
        return realTxCount >= 2 || (claimedMissionsCount + completedQuizzesCount) >= 2
    }
}

/**
 * Architectural foundation for future separate Founder Dashboard.
 * Security & privacy mandates:
 * - Server-side Auth & RBAC verification only (no username-only admin bypass)
 * - Zero admin credentials/tokens/private keys bundled inside the APK
 * - Zero fabricated metrics offline
 * - Personal financial records (balances, transactions, goals, debts, notes) never leave the device
 */
object FounderAuthSecurityPolicy {
    const val REQUIRE_SERVER_VERIFIED_SESSION = true
    const val REQUIRE_MFA_FOR_ADMIN_ACTIONS = true
    const val ALLOW_USERNAME_ONLY_AUTH = false
    const val EMBED_SECRETS_IN_APK = false
    const val REQUIRED_RBAC_CLAIM = "founder_admin"
}

enum class EditionTier(val key: String) {
    FREE("free"),
    PRO("pro")
}

data class AggregateFounderMetricsSchema(
    val backendStatus: String = "not_configured_offline_first",
    val totalUsers: Long? = null,
    val dailyActiveUsers: Long? = null,
    val monthlyActiveUsers: Long? = null,
    val userGrowthPercent30d: Double? = null,
    val languageDistribution: Map<String, Long> = emptyMap(),
    val regionDistribution: Map<String, Long> = emptyMap(),
    val popularFeatures: Map<String, Long> = emptyMap(),
    val appVersionDistribution: Map<String, Long> = emptyMap(),
    val editionDistribution: Map<EditionTier, Long?> = mapOf(EditionTier.FREE to null, EditionTier.PRO to null)
)

data class FeedbackSubmissionContract(
    val id: String,
    val category: String,
    val appVersion: String,
    val languageTag: String,
    val mode: ExperienceMode,
    val message: String,
    val createdAtIso: String,
    val consentedToSend: Boolean
)

data class AppAnnouncementContract(
    val id: String,
    val title: String,
    val body: String,
    val targetMinVersion: String? = null,
    val publishedAtIso: String,
    val active: Boolean
)

object FounderAnalyticsSanitizer {
    private val FORBIDDEN_FINANCIAL_KEYS = setOf(
        "balance", "balanceIdr", "transactions", "amount", "amountIdr",
        "debts", "receivables", "goals", "targetAmountIdr", "currentAmountIdr",
        "note", "notes", "personName"
    )

    private val ALLOWED_AGGREGATE_KEYS = setOf(
        "anonymousInstallHash", "appVersion", "languageTag",
        "countryCode", "regionLabel", "featureName", "edition", "timestampIso"
    )

    fun sanitizeOptInPayload(raw: Map<String, Any?>): Map<String, Any?> {
        return raw.filterKeys { key ->
            !FORBIDDEN_FINANCIAL_KEYS.contains(key) && ALLOWED_AGGREGATE_KEYS.contains(key)
        }
    }
}
