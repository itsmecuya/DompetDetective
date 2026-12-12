package com.dompetdetective.i18n

import android.content.Context
import android.content.ContextWrapper
import android.content.res.AssetManager
import android.content.res.Configuration
import android.content.res.Resources
import android.os.Build
import android.os.LocaleList
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import com.dompetdetective.R
import java.util.Locale

enum class SupportedAppLanguage(
    val languageTag: String,
    val nativeName: String,
    val isRtl: Boolean = false
) {
    INDONESIAN("id", "Bahasa Indonesia"),
    ENGLISH("en", "English"),
    MALAY("ms", "Bahasa Melayu"),
    ARABIC("ar", "العربية", isRtl = true),
    SPANISH("es", "Español"),
    PORTUGUESE("pt", "Português"),
    FRENCH("fr", "Français"),
    GERMAN("de", "Deutsch"),
    JAPANESE("ja", "日本語"),
    KOREAN("ko", "한국어"),
    CHINESE_SIMPLIFIED("zh-CN", "简体中文"),
    HINDI("hi", "हिन्दी");

    companion object {
        private val byTag = entries.associateBy { it.languageTag.lowercase(Locale.ROOT) }

        fun fromTag(tag: String?): SupportedAppLanguage? {
            if (tag.isNullOrBlank()) return null
            val normalized = tag.trim().replace('_', '-').lowercase(Locale.ROOT)
            if (normalized == "in" || normalized.startsWith("in-")) return INDONESIAN
            if (normalized == "zh-cn" || normalized.startsWith("zh-cn-") ||
                normalized == "zh-sg" || normalized.startsWith("zh-hans")
            ) {
                return CHINESE_SIMPLIFIED
            }
            byTag[normalized]?.let { return it }
            val primary = normalized.substringBefore('-')
            return byTag[primary]
        }

        fun fromLocale(locale: Locale?): SupportedAppLanguage? {
            if (locale == null) return null
            fromTag(locale.toLanguageTag())?.let { return it }
            val langCountry = if (locale.country.isNotBlank()) {
                "${locale.language}-${locale.country}"
            } else {
                locale.language
            }
            return fromTag(langCountry) ?: fromTag(locale.language)
        }
    }
}

/**
 * Manages automatic device-locale resolution, Android 13+ per-app language preferences
 * (AppCompatDelegate.setApplicationLocales + android.app.LocaleManager), synchronous
 * SharedPreferences persistence, and verified Context/Configuration wrappers so Activity,
 * ViewModel, dialogs, widgets, and Compose UI always resolve the exact active language resources.
 */
object LocaleManager {
    private const val PREFS_NAME = "dompet_detective_locale_prefs"
    private const val KEY_LANGUAGE_PREF = "language_preference" // "auto" or BCP-47 tag
    private const val ENGLISH_ANCHOR_TITLE = "Home"
    const val PREF_AUTO = "auto"

    fun hasSavedPreference(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.contains(KEY_LANGUAGE_PREF)
    }

    fun getSavedPreference(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getString(KEY_LANGUAGE_PREF, PREF_AUTO) ?: PREF_AUTO
    }

    fun syncSavedPreferenceIfNeeded(context: Context, prefTag: String) {
        val normalized = prefTag.ifBlank { PREF_AUTO }
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (prefs.getString(KEY_LANGUAGE_PREF, PREF_AUTO) != normalized) {
            prefs.edit().putString(KEY_LANGUAGE_PREF, normalized).commit()
        }
    }

    fun preferredJavaLocales(language: SupportedAppLanguage): List<Locale> {
        return when (language) {
            SupportedAppLanguage.INDONESIAN -> listOf(
                Locale.forLanguageTag("id"),
                Locale.Builder().setLanguage("in").build(),
                Locale.forLanguageTag("id-ID"),
                Locale.Builder().setLanguage("in").setRegion("ID").build()
            ).distinct()
            else -> listOf(Locale.forLanguageTag(language.languageTag))
        }
    }

    fun isAnchorResourceValidForLanguage(
        language: SupportedAppLanguage,
        resolvedNavHome: String?
    ): Boolean {
        if (resolvedNavHome == null) return true
        if (language == SupportedAppLanguage.ENGLISH) {
            return resolvedNavHome.isNotBlank()
        }
        return resolvedNavHome != ENGLISH_ANCHOR_TITLE
    }

    fun shouldUseWrappedContext(
        currentLocaleLang: SupportedAppLanguage?,
        targetLanguage: SupportedAppLanguage,
        currentAnchorTitle: String?,
        expectedAnchorTitle: String?
    ): Boolean {
        if (currentLocaleLang != targetLanguage) return true
        if (currentAnchorTitle != null &&
            expectedAnchorTitle != null &&
            currentAnchorTitle != expectedAnchorTitle
        ) {
            return true
        }
        return !isAnchorResourceValidForLanguage(targetLanguage, currentAnchorTitle)
    }

    private fun resolveAnchorTitle(context: Context): String? {
        return runCatching { context.resources.getString(R.string.nav_home) }.getOrNull()
    }

    fun resolveEffectiveLanguageFromTags(
        preferenceTag: String?,
        systemConfiguredAppTag: String?,
        deviceLocaleTags: List<String>
    ): SupportedAppLanguage {
        val pref = preferenceTag?.takeIf { it.isNotBlank() } ?: PREF_AUTO
        if (pref == PREF_AUTO) {
            SupportedAppLanguage.fromTag(systemConfiguredAppTag)?.let { return it }
        } else {
            SupportedAppLanguage.fromTag(pref)?.let { return it }
        }
        for (tag in deviceLocaleTags) {
            SupportedAppLanguage.fromTag(tag)?.let { return it }
        }
        return SupportedAppLanguage.ENGLISH
    }

    fun resolveDeviceLanguage(): SupportedAppLanguage {
        val deviceLocales = Resources.getSystem().configuration.locales
        for (i in 0 until deviceLocales.size()) {
            val match = SupportedAppLanguage.fromLocale(deviceLocales[i])
            if (match != null) return match
        }
        if (deviceLocales.isEmpty) {
            val defaultLocales = LocaleList.getDefault()
            for (i in 0 until defaultLocales.size()) {
                val match = SupportedAppLanguage.fromLocale(defaultLocales[i])
                if (match != null) return match
            }
        }
        return SupportedAppLanguage.ENGLISH
    }

    fun readSystemConfiguredAppLanguage(context: Context? = null): SupportedAppLanguage? {
        val currentLocales = AppCompatDelegate.getApplicationLocales()
        if (!currentLocales.isEmpty) {
            return SupportedAppLanguage.fromLocale(currentLocales[0])
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && context != null) {
            val platformLocales = runCatching {
                context.getSystemService(android.app.LocaleManager::class.java)?.applicationLocales
            }.getOrNull()
            if (platformLocales != null && !platformLocales.isEmpty) {
                for (i in 0 until platformLocales.size()) {
                    val match = SupportedAppLanguage.fromLocale(platformLocales[i])
                    if (match != null) return match
                }
            }
        }
        return null
    }

    fun resolveEffectiveLanguage(
        context: Context,
        preferenceOverride: String? = null
    ): SupportedAppLanguage {
        val pref = preferenceOverride ?: getSavedPreference(context)
        if (pref == PREF_AUTO) {
            // Respect Android 13 OS App-Language Settings if set, else follow device system locale
            return readSystemConfiguredAppLanguage(context) ?: resolveDeviceLanguage()
        }
        return SupportedAppLanguage.fromTag(pref) ?: resolveDeviceLanguage()
    }

    fun applyInitialLocaleIfNeeded(context: Context) {
        val pref = getSavedPreference(context)
        val target = resolveEffectiveLanguage(context, pref)
        Locale.setDefault(Locale.forLanguageTag(target.languageTag))

        // In PREF_AUTO mode, leave AppCompatDelegate.getApplicationLocales() untouched/empty
        // so Android 13 natively tracks system language changes and OS per-app language settings.
        if (pref != PREF_AUTO) {
            val configured = readSystemConfiguredAppLanguage(context)
            if (configured != target) {
                AppCompatDelegate.setApplicationLocales(
                    LocaleListCompat.forLanguageTags(target.languageTag)
                )
            }
        }
    }

    fun saveManualLanguagePreference(context: Context, language: SupportedAppLanguage) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LANGUAGE_PREF, language.languageTag)
            .commit()
        Locale.setDefault(Locale.forLanguageTag(language.languageTag))
    }

    fun applyAppCompatManualLocale(language: SupportedAppLanguage) {
        AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(language.languageTag))
    }

    fun setManualLanguage(context: Context, language: SupportedAppLanguage) {
        saveManualLanguagePreference(context, language)
        applyAppCompatManualLocale(language)
    }

    fun saveAutomaticLanguagePreference(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LANGUAGE_PREF, PREF_AUTO)
            .commit()
        val resolved = resolveDeviceLanguage()
        Locale.setDefault(Locale.forLanguageTag(resolved.languageTag))
    }

    fun clearAppCompatLocale() {
        AppCompatDelegate.setApplicationLocales(LocaleListCompat.getEmptyLocaleList())
    }

    fun returnToAutomaticLanguage(context: Context) {
        saveAutomaticLanguagePreference(context)
        clearAppCompatLocale()
    }

    fun localizedConfigurationForLocale(baseConfig: Configuration, targetLocale: Locale): Configuration {
        return Configuration(baseConfig).apply {
            setLocales(LocaleList(targetLocale))
            setLocale(targetLocale)
            setLayoutDirection(targetLocale)
        }
    }

    fun localizedConfiguration(baseConfig: Configuration, language: SupportedAppLanguage): Configuration {
        val targetLocale = Locale.forLanguageTag(language.languageTag)
        return localizedConfigurationForLocale(baseConfig, targetLocale)
    }

    fun localizedContext(context: Context, language: SupportedAppLanguage): Context {
        val candidates = preferredJavaLocales(language)
        var fallbackCandidate: Context? = null
        for (locale in candidates) {
            val config = localizedConfigurationForLocale(context.resources.configuration, locale)
            val created = context.createConfigurationContext(config)
            if (fallbackCandidate == null) {
                fallbackCandidate = created
            }
            val resolvedTitle = resolveAnchorTitle(created)
            if (isAnchorResourceValidForLanguage(language, resolvedTitle)) {
                return created
            }
        }
        return fallbackCandidate ?: context.createConfigurationContext(
            localizedConfiguration(context.resources.configuration, language)
        )
    }

    fun wrapBaseContext(base: Context): Context {
        val target = resolveEffectiveLanguage(base)
        Locale.setDefault(Locale.forLanguageTag(target.languageTag))
        val localized = localizedContext(base, target)
        val currentLocale = if (base.resources.configuration.locales.isEmpty) {
            null
        } else {
            base.resources.configuration.locales[0]
        }
        val currentLang = SupportedAppLanguage.fromLocale(currentLocale)
        val needResourceSwap = shouldUseWrappedContext(
            currentLocaleLang = currentLang,
            targetLanguage = target,
            currentAnchorTitle = resolveAnchorTitle(base),
            expectedAnchorTitle = resolveAnchorTitle(localized)
        )
        val anchor = if (needResourceSwap) localized else base
        val resolvedLocale = if (!anchor.resources.configuration.locales.isEmpty) {
            anchor.resources.configuration.locales[0]
        } else {
            Locale.forLanguageTag(target.languageTag)
        }
        // Always guard createConfigurationContext so AppCompatDelegate Night/Day overrides
        // during Activity attachment cannot reset the active app locale back to English.
        return object : ContextWrapper(anchor) {
            override fun getResources(): Resources = anchor.resources
            override fun getAssets(): AssetManager = anchor.assets
            override fun createConfigurationContext(overrideConfiguration: Configuration): Context {
                return base.createConfigurationContext(
                    localizedConfigurationForLocale(overrideConfiguration, resolvedLocale)
                )
            }
        }
    }

    fun wrapContextIfLocaleMismatches(base: Context, language: SupportedAppLanguage): Context {
        val localized = localizedContext(base, language)
        val currentLocale = if (base.resources.configuration.locales.isEmpty) {
            null
        } else {
            base.resources.configuration.locales[0]
        }
        val currentLang = SupportedAppLanguage.fromLocale(currentLocale)
        if (!shouldUseWrappedContext(
                currentLocaleLang = currentLang,
                targetLanguage = language,
                currentAnchorTitle = resolveAnchorTitle(base),
                expectedAnchorTitle = resolveAnchorTitle(localized)
            )
        ) {
            return base
        }
        val resolvedLocale = if (!localized.resources.configuration.locales.isEmpty) {
            localized.resources.configuration.locales[0]
        } else {
            Locale.forLanguageTag(language.languageTag)
        }
        return object : ContextWrapper(base) {
            override fun getResources(): Resources = localized.resources
            override fun getAssets(): AssetManager = localized.assets
            override fun createConfigurationContext(overrideConfiguration: Configuration): Context {
                return base.createConfigurationContext(
                    localizedConfigurationForLocale(overrideConfiguration, resolvedLocale)
                )
            }
        }
    }
}
