package com.dompetdetective.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.dompetdetective.i18n.LocaleManager
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dompetPrefsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "dompet_detective_preferences"
)

data class DompetPreferences(
    val onboarded: Boolean = false,
    val nickname: String = "Detective",
    val mode: ExperienceMode = ExperienceMode.TEEN,
    val darkTheme: Boolean = false,
    val languagePreference: String = LocaleManager.PREF_AUTO,
    val demoSeedInitialized: Boolean = false,
    val demoActive: Boolean = false,
    // Separate real user XP/streak from sample demo XP/streak so demo progress never pretends to be real progress
    val realXp: Int = 0,
    val realStreakDays: Int = 0,
    val lastRealActivityDateIso: String = "",
    val solvedCaseIds: Set<String> = emptySet(),
    val completedQuizIds: Set<String> = emptySet(),
    val escapeRoomSolved: Boolean = false,
    val miniBusinessBestProfitIdr: Long = 0L,
    val supportDismissedPermanently: Boolean = false,
    val supportSnoozedUntilMs: Long = 0L,
    val supportLastShownMs: Long = 0L,
    val lastBackupIso: String = "",
    val privacyMaskEnabled: Boolean = false,
    val appLockPinHash: String = "",
    val appLockPinSalt: String = "",
    val remindersEnabled: Boolean = false,
    val reminderHour: Int = 19,
    val coolingVaultJson: String = ""
) {
    val hasAppLockPin: Boolean
        get() = appLockPinHash.isNotBlank() && appLockPinSalt.isNotBlank()

    /**
     * Effective XP shown in UI: includes sample baseline (+185) ONLY while demo mode is active;
     * clearing demo data leaves pure realXp earned from valid transactions, mysteries, and academy activities.
     */
    val displayedXp: Int
        get() = realXp + if (demoActive) DemoSeedFactory.DEMO_BASELINE_XP else 0

    val displayedStreakDays: Int
        get() = if (realStreakDays > 0) realStreakDays else if (demoActive) DemoSeedFactory.DEMO_BASELINE_STREAK else 0
}

class DompetPreferencesDataStore(private val context: Context) {
    private object Keys {
        val ONBOARDED = booleanPreferencesKey("onboarded")
        val NICKNAME = stringPreferencesKey("nickname")
        val MODE = stringPreferencesKey("experience_mode")
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val LANGUAGE_PREF = stringPreferencesKey("language_preference")
        val DEMO_SEED_INITIALIZED = booleanPreferencesKey("demo_seed_initialized")
        val DEMO_ACTIVE = booleanPreferencesKey("demo_active")
        val REAL_XP = intPreferencesKey("real_xp")
        val REAL_STREAK_DAYS = intPreferencesKey("real_streak_days")
        val LAST_REAL_ACTIVITY_DATE = stringPreferencesKey("last_real_activity_date")
        val SOLVED_CASES = stringSetPreferencesKey("solved_cases")
        val COMPLETED_QUIZZES = stringSetPreferencesKey("completed_quizzes")
        val ESCAPE_SOLVED = booleanPreferencesKey("escape_room_solved")
        val MINI_BIZ_BEST = longPreferencesKey("mini_biz_best_profit")
        val SUPPORT_DISMISSED = booleanPreferencesKey("support_dismissed")
        val SUPPORT_SNOOZED_UNTIL = longPreferencesKey("support_snoozed_until")
        val SUPPORT_LAST_SHOWN = longPreferencesKey("support_last_shown")
        val LAST_BACKUP_ISO = stringPreferencesKey("last_backup_iso")
        val PRIVACY_MASK_ENABLED = booleanPreferencesKey("privacy_mask_enabled")
        val APP_LOCK_PIN_HASH = stringPreferencesKey("app_lock_pin_hash")
        val APP_LOCK_PIN_SALT = stringPreferencesKey("app_lock_pin_salt")
        val REMINDERS_ENABLED = booleanPreferencesKey("reminders_enabled")
        val REMINDER_HOUR = intPreferencesKey("reminder_hour")
        val COOLING_VAULT_JSON = stringPreferencesKey("cooling_vault_json")
    }

    val preferencesFlow: Flow<DompetPreferences> = context.dompetPrefsDataStore.data.map { prefs ->
        DompetPreferences(
            onboarded = prefs[Keys.ONBOARDED] ?: false,
            nickname = prefs[Keys.NICKNAME] ?: "Detective",
            mode = ExperienceMode.fromKey(prefs[Keys.MODE]),
            darkTheme = prefs[Keys.DARK_THEME] ?: false,
            languagePreference = prefs[Keys.LANGUAGE_PREF] ?: LocaleManager.PREF_AUTO,
            demoSeedInitialized = prefs[Keys.DEMO_SEED_INITIALIZED] ?: false,
            demoActive = prefs[Keys.DEMO_ACTIVE] ?: false,
            realXp = prefs[Keys.REAL_XP] ?: 0,
            realStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
            lastRealActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
            solvedCaseIds = prefs[Keys.SOLVED_CASES] ?: emptySet(),
            completedQuizIds = prefs[Keys.COMPLETED_QUIZZES] ?: emptySet(),
            escapeRoomSolved = prefs[Keys.ESCAPE_SOLVED] ?: false,
            miniBusinessBestProfitIdr = prefs[Keys.MINI_BIZ_BEST] ?: 0L,
            supportDismissedPermanently = prefs[Keys.SUPPORT_DISMISSED] ?: false,
            supportSnoozedUntilMs = prefs[Keys.SUPPORT_SNOOZED_UNTIL] ?: 0L,
            supportLastShownMs = prefs[Keys.SUPPORT_LAST_SHOWN] ?: 0L,
            lastBackupIso = prefs[Keys.LAST_BACKUP_ISO] ?: "",
            privacyMaskEnabled = prefs[Keys.PRIVACY_MASK_ENABLED] ?: false,
            appLockPinHash = prefs[Keys.APP_LOCK_PIN_HASH] ?: "",
            appLockPinSalt = prefs[Keys.APP_LOCK_PIN_SALT] ?: "",
            remindersEnabled = prefs[Keys.REMINDERS_ENABLED] ?: false,
            reminderHour = (prefs[Keys.REMINDER_HOUR] ?: 19).coerceIn(7, 22),
            coolingVaultJson = prefs[Keys.COOLING_VAULT_JSON] ?: ""
        )
    }

    suspend fun markDemoSeeded() {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.DEMO_SEED_INITIALIZED] = true
            prefs[Keys.DEMO_ACTIVE] = true
        }
    }

    suspend fun clearDemoActive() {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.DEMO_ACTIVE] = false
        }
    }

    suspend fun completeOnboarding(nickname: String, mode: ExperienceMode) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.ONBOARDED] = true
            prefs[Keys.NICKNAME] = nickname.trim().ifBlank { "Detective" }
            prefs[Keys.MODE] = mode.key
        }
    }

    suspend fun setLanguagePreference(prefTag: String) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.LANGUAGE_PREF] = prefTag
        }
    }

    suspend fun setMode(mode: ExperienceMode) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.MODE] = mode.key
        }
    }

    suspend fun setNickname(nickname: String) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.NICKNAME] = nickname.trim().ifBlank { "Detective" }
        }
    }

    suspend fun toggleDarkTheme() {
        context.dompetPrefsDataStore.edit { prefs ->
            val current = prefs[Keys.DARK_THEME] ?: false
            prefs[Keys.DARK_THEME] = !current
        }
    }

    suspend fun awardRealXpOnly(xpDelta: Int) {
        if (xpDelta <= 0) return
        context.dompetPrefsDataStore.edit { prefs ->
            val prevXp = prefs[Keys.REAL_XP] ?: 0
            prefs[Keys.REAL_XP] = (prevXp + xpDelta).coerceAtLeast(0)
        }
    }

    suspend fun recordRealActivityStreak(
        todayIso: String = com.dompetdetective.domain.StreakEngine.getLocalCalendarDateIso()
    ) {
        context.dompetPrefsDataStore.edit { prefs ->
            val streakUpdate = com.dompetdetective.domain.StreakEngine.updateStreakOnActivity(
                currentStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
                lastActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
                activityDateIso = todayIso
            )
            if (streakUpdate.updated) {
                prefs[Keys.REAL_STREAK_DAYS] = streakUpdate.state.streakDays
                prefs[Keys.LAST_REAL_ACTIVITY_DATE] = streakUpdate.state.lastActivityDateIso
            }
        }
    }

    suspend fun awardRealXpAndUpdateStreak(
        xpDelta: Int,
        todayIso: String = com.dompetdetective.domain.StreakEngine.getLocalCalendarDateIso(),
        @Suppress("UNUSED_PARAMETER") yesterdayIso: String = ""
    ) {
        context.dompetPrefsDataStore.edit { prefs ->
            val prevXp = prefs[Keys.REAL_XP] ?: 0
            prefs[Keys.REAL_XP] = (prevXp + xpDelta.coerceAtLeast(0)).coerceAtLeast(0)

            val streakUpdate = com.dompetdetective.domain.StreakEngine.updateStreakOnActivity(
                currentStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
                lastActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
                activityDateIso = todayIso
            )
            if (streakUpdate.updated) {
                prefs[Keys.REAL_STREAK_DAYS] = streakUpdate.state.streakDays
                prefs[Keys.LAST_REAL_ACTIVITY_DATE] = streakUpdate.state.lastActivityDateIso
            }
        }
    }

    suspend fun markCaseSolved(
        caseId: String,
        xpReward: Int,
        todayIso: String = com.dompetdetective.domain.StreakEngine.getLocalCalendarDateIso(),
        @Suppress("UNUSED_PARAMETER") yesterdayIso: String = ""
    ) {
        if (caseId.isBlank()) return
        context.dompetPrefsDataStore.edit { prefs ->
            val current = prefs[Keys.SOLVED_CASES] ?: emptySet()
            if (!current.contains(caseId)) {
                prefs[Keys.SOLVED_CASES] = current + caseId
                prefs[Keys.REAL_XP] = (prefs[Keys.REAL_XP] ?: 0) + xpReward.coerceAtLeast(0)
                val streakUpdate = com.dompetdetective.domain.StreakEngine.updateStreakOnActivity(
                    currentStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
                    lastActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
                    activityDateIso = todayIso
                )
                if (streakUpdate.updated) {
                    prefs[Keys.REAL_STREAK_DAYS] = streakUpdate.state.streakDays
                    prefs[Keys.LAST_REAL_ACTIVITY_DATE] = streakUpdate.state.lastActivityDateIso
                }
            }
        }
    }

    suspend fun markQuizCompleted(
        quizId: String,
        xpReward: Int,
        todayIso: String = com.dompetdetective.domain.StreakEngine.getLocalCalendarDateIso()
    ) {
        if (quizId.isBlank()) return
        context.dompetPrefsDataStore.edit { prefs ->
            val current = prefs[Keys.COMPLETED_QUIZZES] ?: emptySet()
            if (!current.contains(quizId)) {
                prefs[Keys.COMPLETED_QUIZZES] = current + quizId
                prefs[Keys.REAL_XP] = (prefs[Keys.REAL_XP] ?: 0) + xpReward.coerceAtLeast(0)
                val streakUpdate = com.dompetdetective.domain.StreakEngine.updateStreakOnActivity(
                    currentStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
                    lastActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
                    activityDateIso = todayIso
                )
                if (streakUpdate.updated) {
                    prefs[Keys.REAL_STREAK_DAYS] = streakUpdate.state.streakDays
                    prefs[Keys.LAST_REAL_ACTIVITY_DATE] = streakUpdate.state.lastActivityDateIso
                }
            }
        }
    }

    suspend fun markEscapeRoomSolved(
        xpReward: Int,
        todayIso: String = com.dompetdetective.domain.StreakEngine.getLocalCalendarDateIso()
    ) {
        context.dompetPrefsDataStore.edit { prefs ->
            if (prefs[Keys.ESCAPE_SOLVED] != true) {
                prefs[Keys.ESCAPE_SOLVED] = true
                prefs[Keys.REAL_XP] = (prefs[Keys.REAL_XP] ?: 0) + xpReward.coerceAtLeast(0)
            }
            val streakUpdate = com.dompetdetective.domain.StreakEngine.updateStreakOnActivity(
                currentStreakDays = prefs[Keys.REAL_STREAK_DAYS] ?: 0,
                lastActivityDateIso = prefs[Keys.LAST_REAL_ACTIVITY_DATE] ?: "",
                activityDateIso = todayIso
            )
            if (streakUpdate.updated) {
                prefs[Keys.REAL_STREAK_DAYS] = streakUpdate.state.streakDays
                prefs[Keys.LAST_REAL_ACTIVITY_DATE] = streakUpdate.state.lastActivityDateIso
            }
        }
    }

    suspend fun snoozeSupport(untilEpochMs: Long, nowEpochMs: Long) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.SUPPORT_SNOOZED_UNTIL] = untilEpochMs
            prefs[Keys.SUPPORT_LAST_SHOWN] = nowEpochMs
        }
    }

    suspend fun dismissSupportPermanently(nowEpochMs: Long) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.SUPPORT_DISMISSED] = true
            prefs[Keys.SUPPORT_LAST_SHOWN] = nowEpochMs
        }
    }

    suspend fun setLastBackupIso(iso: String) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.LAST_BACKUP_ISO] = iso
        }
    }

    suspend fun togglePrivacyMask() {
        context.dompetPrefsDataStore.edit { prefs ->
            val current = prefs[Keys.PRIVACY_MASK_ENABLED] ?: false
            prefs[Keys.PRIVACY_MASK_ENABLED] = !current
        }
    }

    suspend fun setAppLockPin(pin: String) {
        val salt = com.dompetdetective.domain.PinLockEngine.generateSaltB64()
        val hash = com.dompetdetective.domain.PinLockEngine.hashPin(pin, salt)
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.APP_LOCK_PIN_SALT] = salt
            prefs[Keys.APP_LOCK_PIN_HASH] = hash
        }
    }

    suspend fun clearAppLockPin() {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.APP_LOCK_PIN_SALT] = ""
            prefs[Keys.APP_LOCK_PIN_HASH] = ""
        }
    }

    suspend fun setRemindersEnabled(enabled: Boolean) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.REMINDERS_ENABLED] = enabled
        }
    }

    suspend fun setReminderHour(hour: Int) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.REMINDER_HOUR] = hour.coerceIn(7, 22)
        }
    }

    suspend fun saveCoolingVaultJson(json: String) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.COOLING_VAULT_JSON] = json
        }
    }

    suspend fun resetAllForWipe() {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.DEMO_ACTIVE] = false
            prefs[Keys.DEMO_SEED_INITIALIZED] = true
            prefs[Keys.REAL_XP] = 0
            prefs[Keys.REAL_STREAK_DAYS] = 0
            prefs[Keys.LAST_REAL_ACTIVITY_DATE] = ""
            prefs[Keys.SOLVED_CASES] = emptySet()
            prefs[Keys.COMPLETED_QUIZZES] = emptySet()
            prefs[Keys.ESCAPE_SOLVED] = false
            prefs[Keys.MINI_BIZ_BEST] = 0L
            prefs[Keys.COOLING_VAULT_JSON] = ""
        }
    }

    suspend fun applyRestoredMetadata(
        nickname: String,
        mode: ExperienceMode,
        realXp: Int,
        realStreakDays: Int,
        solvedCases: Set<String>,
        completedQuizzes: Set<String>,
        escapeSolved: Boolean,
        lastRealActivityDateIso: String = ""
    ) {
        context.dompetPrefsDataStore.edit { prefs ->
            prefs[Keys.ONBOARDED] = true
            prefs[Keys.NICKNAME] = nickname.trim().ifBlank { "Detective" }
            prefs[Keys.MODE] = mode.key
            prefs[Keys.DEMO_ACTIVE] = false
            prefs[Keys.DEMO_SEED_INITIALIZED] = true
            prefs[Keys.REAL_XP] = realXp.coerceAtLeast(0)
            prefs[Keys.REAL_STREAK_DAYS] = realStreakDays.coerceAtLeast(0)
            prefs[Keys.LAST_REAL_ACTIVITY_DATE] = if (realStreakDays <= 0) {
                ""
            } else {
                com.dompetdetective.domain.StreakEngine.parseCalendarDateIso(lastRealActivityDateIso)?.toString().orEmpty()
            }
            prefs[Keys.SOLVED_CASES] = solvedCases
            prefs[Keys.COMPLETED_QUIZZES] = completedQuizzes
            prefs[Keys.ESCAPE_SOLVED] = escapeSolved
        }
    }
}
