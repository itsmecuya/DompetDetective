package com.dompetdetective.i18n

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.w3c.dom.Element
import java.io.File
import javax.xml.parsers.DocumentBuilderFactory

/**
 * Pure JVM resource integrity tests verifying all 12 supported locales, XML well-formedness,
 * English/Indonesian key & placeholder parity, lint MissingTranslation safety, and Kotlin
 * R.string/R.array reference resolution without requiring Android instrumentation.
 */
class LocalizationResourcesTest {

    private data class ParsedStringsFile(
        val strings: Map<String, String>,
        val arrays: Map<String, List<String>>,
        val missingTranslationIgnoredKeys: Set<String>
    )

    private fun locateAppModuleRoot(): File {
        val candidates = listOf(
            File("."),
            File("app"),
            File("android/app")
        )
        return candidates.firstOrNull { File(it, "src/main/res/values/strings.xml").isFile }
            ?: error("Unable to locate android/app module root from ${File(".").absolutePath}")
    }

    private fun parseStringsXml(file: File): ParsedStringsFile {
        assertTrue("Expected strings file at ${file.path}", file.isFile)
        val factory = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
        }
        val doc = factory.newDocumentBuilder().parse(file)
        val root = doc.documentElement
        val children = root.childNodes

        val strings = linkedMapOf<String, String>()
        val arrays = linkedMapOf<String, List<String>>()
        val ignored = linkedSetOf<String>()

        for (i in 0 until children.length) {
            val node = children.item(i) as? Element ?: continue
            val name = node.getAttribute("name")
            when (node.tagName) {
                "string" -> {
                    val value = node.textContent
                    assertTrue("Duplicate key $name in ${file.path}", !strings.containsKey(name))
                    assertTrue("Empty string value for $name in ${file.path}", value.isNotBlank())
                    strings[name] = value
                    val toolsIgnore = node.getAttributeNS("http://schemas.android.com/tools", "ignore")
                        .ifBlank { node.getAttribute("tools:ignore") }
                    if (toolsIgnore.contains("MissingTranslation")) {
                        ignored.add(name)
                    }
                }
                "string-array" -> {
                    val itemNodes = node.getElementsByTagName("item")
                    val items = (0 until itemNodes.length).map { idx ->
                        val itemVal = itemNodes.item(idx).textContent
                        assertTrue("Empty string-array item in $name (${file.path})", itemVal.isNotBlank())
                        itemVal
                    }
                    assertTrue("Duplicate array $name in ${file.path}", !arrays.containsKey(name))
                    arrays[name] = items
                }
            }
        }
        return ParsedStringsFile(strings, arrays, ignored)
    }

    private fun extractPlaceholders(text: String): List<String> {
        val regex = Regex("""%(?:\d+\$)?[sdfox%]""")
        return regex.findAll(text).map { it.value }.sorted().toList()
    }

    @Test
    fun allTwelveLocaleFoldersExistAndMatchLocalesConfig() {
        val appRoot = locateAppModuleRoot()
        val resDir = File(appRoot, "src/main/res")
        val expectedDirs = listOf(
            "values",
            "values-id",
            "values-ms",
            "values-ar",
            "values-es",
            "values-pt",
            "values-fr",
            "values-de",
            "values-ja",
            "values-ko",
            "values-zh-rCN",
            "values-hi"
        )
        for (dirName in expectedDirs) {
            val file = File(resDir, "$dirName/strings.xml")
            val parsed = parseStringsXml(file)
            assertTrue("Expected strings in $dirName", parsed.strings.isNotEmpty())
            assertEquals("Expected 11 string-arrays in $dirName", 11, parsed.arrays.size)
        }

        val localesConfig = File(resDir, "xml/locales_config.xml")
        assertTrue("locales_config.xml must exist", localesConfig.isFile)
        val doc = DocumentBuilderFactory.newInstance().apply {
            isNamespaceAware = true
        }.newDocumentBuilder().parse(localesConfig)
        val localeElements = doc.getElementsByTagName("locale")
        val configuredTags = (0 until localeElements.length).map { idx ->
            val el = localeElements.item(idx) as Element
            el.getAttributeNS("http://schemas.android.com/apk/res/android", "name")
                .ifBlank { el.getAttribute("android:name") }
        }
        assertEquals(
            SupportedAppLanguage.entries.map { it.languageTag }.toSet(),
            configuredTags.toSet()
        )
    }

    @Test
    fun englishAndIndonesianResourcesHaveExactKeyAndPlaceholderParity() {
        val appRoot = locateAppModuleRoot()
        val resDir = File(appRoot, "src/main/res")
        val enRes = parseStringsXml(File(resDir, "values/strings.xml"))
        val idRes = parseStringsXml(File(resDir, "values-id/strings.xml"))

        assertEquals(enRes.strings.keys, idRes.strings.keys)
        assertEquals(enRes.arrays.keys, idRes.arrays.keys)

        for (key in enRes.strings.keys) {
            val enPlaceholders = extractPlaceholders(enRes.strings.getValue(key))
            val idPlaceholders = extractPlaceholders(idRes.strings.getValue(key))
            assertEquals("Placeholder mismatch for $key", enPlaceholders, idPlaceholders)
        }

        for (arrKey in enRes.arrays.keys) {
            val enItems = enRes.arrays.getValue(arrKey)
            val idItems = idRes.arrays.getValue(arrKey)
            assertEquals("Array item count mismatch for $arrKey", enItems.size, idItems.size)
        }
    }

    @Test
    fun keysMissingInSecondaryLocalesHaveMissingTranslationLintSuppression() {
        val appRoot = locateAppModuleRoot()
        val resDir = File(appRoot, "src/main/res")
        val enRes = parseStringsXml(File(resDir, "values/strings.xml"))
        val secondaryDirs = listOf(
            "values-ms", "values-ar", "values-es", "values-pt", "values-fr",
            "values-de", "values-ja", "values-ko", "values-zh-rCN", "values-hi"
        )
        for (dirName in secondaryDirs) {
            val sec = parseStringsXml(File(resDir, "$dirName/strings.xml"))
            val missing = enRes.strings.keys - sec.strings.keys
            for (key in missing) {
                assertTrue(
                    "Key $key missing in $dirName must carry tools:ignore=\"MissingTranslation\" in values/strings.xml",
                    enRes.missingTranslationIgnoredKeys.contains(key)
                )
            }
        }
    }

    @Test
    fun criticalEnglishAndIndonesianTranslationsAreDistinctAndAccurate() {
        val appRoot = locateAppModuleRoot()
        val resDir = File(appRoot, "src/main/res")
        val enRes = parseStringsXml(File(resDir, "values/strings.xml"))
        val idRes = parseStringsXml(File(resDir, "values-id/strings.xml"))

        assertEquals("Small Missions, Smarter Finance!", enRes.strings.getValue("app_tagline"))
        assertEquals("Misi Kecil, Keuangan Lebih Pintar!", idRes.strings.getValue("app_tagline"))
        assertEquals("Main Wallet", enRes.strings.getValue("wallet_default_name"))
        assertEquals("Dompet Utama", idRes.strings.getValue("wallet_default_name"))
        assertNotEquals(
            enRes.strings.getValue("csv_export_header"),
            idRes.strings.getValue("csv_export_header")
        )
        assertNotEquals(
            enRes.strings.getValue("csv_unspecified_tag"),
            idRes.strings.getValue("csv_unspecified_tag")
        )
        assertNotEquals(
            enRes.strings.getValue("nav_home"),
            idRes.strings.getValue("nav_home")
        )
        assertNotEquals(
            enRes.strings.getValue("profile_language_section_title"),
            idRes.strings.getValue("profile_language_section_title")
        )
        assertNotEquals(
            enRes.strings.getValue("profile_language_auto_source"),
            idRes.strings.getValue("profile_language_auto_source")
        )
        assertNotEquals(
            enRes.strings.getValue("update_detail_download_btn"),
            idRes.strings.getValue("update_detail_download_btn")
        )
        assertNotEquals(
            enRes.strings.getValue("investigate_tabs_cooling"),
            idRes.strings.getValue("investigate_tabs_cooling")
        )
        assertNotEquals(
            enRes.strings.getValue("support_qris_custom_missing_title"),
            idRes.strings.getValue("support_qris_custom_missing_title")
        )
        assertEquals("Beranda", idRes.strings.getValue("nav_home"))
    }

    @Test
    fun allKotlinResourceReferencesExistInEnglishAndIndonesian() {
        val appRoot = locateAppModuleRoot()
        val resDir = File(appRoot, "src/main/res")
        val enRes = parseStringsXml(File(resDir, "values/strings.xml"))
        val idRes = parseStringsXml(File(resDir, "values-id/strings.xml"))

        val srcDir = File(appRoot, "src/main/java/com/dompetdetective")
        val strRegex = Regex("""R\.string\.([A-Za-z0-9_]+)""")
        val arrRegex = Regex("""R\.array\.([A-Za-z0-9_]+)""")

        val referencedStrings = linkedSetOf<String>()
        val referencedArrays = linkedSetOf<String>()

        srcDir.walkTopDown().filter { it.isFile && it.extension == "kt" }.forEach { ktFile ->
            val content = ktFile.readText()
            strRegex.findAll(content).forEach { referencedStrings.add(it.groupValues[1]) }
            arrRegex.findAll(content).forEach { referencedArrays.add(it.groupValues[1]) }
        }

        assertTrue("Expected R.string references in Kotlin source", referencedStrings.isNotEmpty())
        assertTrue(
            "Unresolved R.string in values/strings.xml: ${referencedStrings - enRes.strings.keys}",
            enRes.strings.keys.containsAll(referencedStrings)
        )
        assertTrue(
            "Unresolved R.string in values-id/strings.xml: ${referencedStrings - idRes.strings.keys}",
            idRes.strings.keys.containsAll(referencedStrings)
        )
        assertTrue(
            "Unresolved R.array in values/strings.xml: ${referencedArrays - enRes.arrays.keys}",
            enRes.arrays.keys.containsAll(referencedArrays)
        )
        assertTrue(
            "Unresolved R.array in values-id/strings.xml: ${referencedArrays - idRes.arrays.keys}",
            idRes.arrays.keys.containsAll(referencedArrays)
        )
    }
}
