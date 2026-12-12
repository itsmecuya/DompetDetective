package com.dompetdetective.i18n

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Locale

class LocaleManagerTest {

    @Test
    fun fromTag_mapsLegacyAndRegionalAliases() {
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromTag("id"))
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromTag("id-ID"))
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromTag("in"))
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromTag("in_ID"))
        assertEquals(SupportedAppLanguage.CHINESE_SIMPLIFIED, SupportedAppLanguage.fromTag("zh-CN"))
        assertEquals(SupportedAppLanguage.CHINESE_SIMPLIFIED, SupportedAppLanguage.fromTag("zh_Hans_SG"))
        assertEquals(SupportedAppLanguage.ARABIC, SupportedAppLanguage.fromTag("ar-SA"))
        assertTrue(SupportedAppLanguage.ARABIC.isRtl)
        assertNull(SupportedAppLanguage.fromTag("tlh-Klingon"))
    }

    @Test
    fun fromLocale_mapsIndonesianJavaLocaleInstances() {
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromLocale(Locale.forLanguageTag("id-ID")))
        assertEquals(SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.fromLocale(Locale.forLanguageTag("in-ID")))
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            SupportedAppLanguage.fromLocale(Locale.Builder().setLanguage("id").setRegion("ID").build())
        )
        assertEquals(SupportedAppLanguage.ENGLISH, SupportedAppLanguage.fromLocale(Locale.US))
    }

    @Test
    fun resolveEffectiveLanguageFromTags_autoFollowsIndonesianSystemLocales() {
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("in-ID", "en-US")
            )
        )
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("id-ID")
            )
        )
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("in")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_manualIndonesianOverridesEnglishSystemLocale() {
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = "id",
                systemConfiguredAppTag = "en-US",
                deviceLocaleTags = listOf("en-US")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_respectsAndroid13PerAppLocaleWhenAuto() {
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = "in-ID",
                deviceLocaleTags = listOf("en-US")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_returningToAutoUsesDeviceLocaleWithoutStaleManual() {
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("id-ID")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_switchingSequenceAutoIdEnAuto() {
        // 1. Automatic on Indonesian OS -> INDONESIAN
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("id-ID", "en-US")
            )
        )
        // 2. Manual English override while OS is Indonesian -> ENGLISH
        assertEquals(
            SupportedAppLanguage.ENGLISH,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = SupportedAppLanguage.ENGLISH.languageTag,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("id-ID", "en-US")
            )
        )
        // 3. Manual Indonesian override while OS is English -> INDONESIAN
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = SupportedAppLanguage.INDONESIAN.languageTag,
                systemConfiguredAppTag = "en-US",
                deviceLocaleTags = listOf("en-US")
            )
        )
        // 4. Returning to Automatic cleanly follows OS language again (English OS -> ENGLISH)
        assertEquals(
            SupportedAppLanguage.ENGLISH,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("en-US")
            )
        )
        // 5. Returning to Automatic on Indonesian OS (even legacy in_ID) -> INDONESIAN
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("in-ID")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_blankPreferenceTreatsAsAutomatic() {
        assertEquals(
            SupportedAppLanguage.INDONESIAN,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = "   ",
                systemConfiguredAppTag = "",
                deviceLocaleTags = listOf("id-ID")
            )
        )
    }

    @Test
    fun resolveEffectiveLanguageFromTags_fallsBackToEnglishWhenUnsupported() {
        assertEquals(
            SupportedAppLanguage.ENGLISH,
            LocaleManager.resolveEffectiveLanguageFromTags(
                preferenceTag = LocaleManager.PREF_AUTO,
                systemConfiguredAppTag = null,
                deviceLocaleTags = listOf("tlh-Klingon")
            )
        )
    }

    @Test
    fun fromTag_andFromLocale_mapAllTwelveSupportedLanguages() {
        for (lang in SupportedAppLanguage.entries) {
            assertEquals(lang, SupportedAppLanguage.fromTag(lang.languageTag))
            assertEquals(lang, SupportedAppLanguage.fromLocale(Locale.forLanguageTag(lang.languageTag)))
        }
    }

    @Test
    fun supportedLanguagesCountIsTwelveAndOnlyArabicIsRtl() {
        assertEquals(12, SupportedAppLanguage.entries.size)
        val rtlLanguages = SupportedAppLanguage.entries.filter { it.isRtl }
        assertEquals(listOf(SupportedAppLanguage.ARABIC), rtlLanguages)
    }

    @Test
    fun preferredJavaLocales_includesIndonesianLegacyInFallbacks() {
        val locales = LocaleManager.preferredJavaLocales(SupportedAppLanguage.INDONESIAN)
        assertTrue(locales.size >= 2)
        assertTrue(locales.all { SupportedAppLanguage.fromLocale(it) == SupportedAppLanguage.INDONESIAN })
        // JDK 17 normalizes "in" -> "id" while pre-JDK 17 / Android libcore may report "in"; accept both valid ISO forms
        assertTrue(locales.all { it.language == "id" || it.language == "in" })
        assertTrue(locales.any { it.country.isEmpty() && it.toLanguageTag() == "id" })
        assertTrue(locales.any { it.country == "ID" && it.toLanguageTag() == "id-ID" })

        val aliasLocales = listOf(
            Locale.forLanguageTag("id"),
            Locale.forLanguageTag("id-ID"),
            Locale.forLanguageTag("in"),
            Locale.forLanguageTag("in-ID"),
            Locale.Builder().setLanguage("in").build(),
            Locale.Builder().setLanguage("in").setRegion("ID").build()
        )
        assertTrue(aliasLocales.all { SupportedAppLanguage.fromLocale(it) == SupportedAppLanguage.INDONESIAN })
        assertTrue(
            listOf("id", "id-ID", "in", "in-ID").all {
                SupportedAppLanguage.fromTag(it) == SupportedAppLanguage.INDONESIAN
            }
        )
    }

    @Test
    fun shouldUseWrappedContext_detectsStaleEnglishStringsEvenWhenLocaleMatchesIndonesian() {
        // Simulates Activity Context whose configuration says "id" yet Resources still resolves English "Home"
        assertTrue(
            LocaleManager.shouldUseWrappedContext(
                currentLocaleLang = SupportedAppLanguage.INDONESIAN,
                targetLanguage = SupportedAppLanguage.INDONESIAN,
                currentAnchorTitle = "Home",
                expectedAnchorTitle = "Beranda"
            )
        )
        // Once resources genuinely return "Beranda", wrapping is unnecessary
        assertTrue(
            !LocaleManager.shouldUseWrappedContext(
                currentLocaleLang = SupportedAppLanguage.INDONESIAN,
                targetLanguage = SupportedAppLanguage.INDONESIAN,
                currentAnchorTitle = "Beranda",
                expectedAnchorTitle = "Beranda"
            )
        )
        // English default/fallback remains valid with "Home"
        assertTrue(
            !LocaleManager.shouldUseWrappedContext(
                currentLocaleLang = SupportedAppLanguage.ENGLISH,
                targetLanguage = SupportedAppLanguage.ENGLISH,
                currentAnchorTitle = "Home",
                expectedAnchorTitle = "Home"
            )
        )
    }

    @Test
    fun isAnchorResourceValidForLanguage_rejectsEnglishHomeForIndonesian() {
        assertTrue(LocaleManager.isAnchorResourceValidForLanguage(SupportedAppLanguage.INDONESIAN, "Beranda"))
        assertTrue(!LocaleManager.isAnchorResourceValidForLanguage(SupportedAppLanguage.INDONESIAN, "Home"))
        assertTrue(LocaleManager.isAnchorResourceValidForLanguage(SupportedAppLanguage.ENGLISH, "Home"))
        // Null resource anchor (pure JVM test context without Android Resources) does not reject
        assertTrue(LocaleManager.isAnchorResourceValidForLanguage(SupportedAppLanguage.INDONESIAN, null))
    }
}
