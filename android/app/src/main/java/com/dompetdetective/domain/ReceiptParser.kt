package com.dompetdetective.domain

import java.time.LocalDate
import java.util.Locale

data class ParsedReceiptDraft(
    val amountIdr: Long?,
    val merchantName: String,
    val categoryKey: String,
    val dateIso: String,
    val isNeed: Boolean,
    val rawLineCount: Int
)

/**
 * Pure-Kotlin offline receipt text parser tailored for Indonesian & English retail/F&B receipts.
 * Never makes network calls and never auto-saves transactions without explicit user review.
 */
object ReceiptParser {
    private val ignoredTotalKeywords = listOf(
        "KEMBALI", "CHANGE", "DISKON", "DISCOUNT", "HEMAT", "POTONGAN",
        "CASHBACK", "POIN", "POINT", "VOUCHER", "TAX", "PPN", "PAJAK",
        "SERVICE CHARGE", "ADMIN", "NO.", "TELP", "HP ", "NPWP", "MEMBER", "KARTU"
    )

    private val tier3TotalKeywords = listOf(
        "GRAND TOTAL", "TOTAL BAYAR", "TOTAL TAGIHAN", "TOTAL BELANJA",
        "TOTAL PEMBAYARAN", "NET TOTAL", "AMOUNT DUE", "BALANCE DUE"
    )

    private val tier2TotalKeywords = listOf(
        "TOTAL", "TAGIHAN", "JUMLAH BAYAR", "HARGA JUAL"
    )

    private val tier1TotalKeywords = listOf(
        "SUBTOTAL", "SUB TOTAL", "JUMLAH", "QRIS", "DEBIT", "TUNAI", "CASH", "BAYAR"
    )

    private val merchantSkipPatterns = listOf(
        Regex("""^\d[\d\s\-/:.,]+$"""),
        Regex("""^(STRUK|RECEIPT|INVOICE|NOTA|WELCOME|SELAMAT DATANG|TERIMA KASIH|THANK YOU).*""", RegexOption.IGNORE_CASE),
        Regex("""^(JL\.?|JALAN|RUKO|MALL|PLAZA|TELP|HP|NPWP|IG:|HTTP|WWW\.).*""", RegexOption.IGNORE_CASE),
        Regex("""^[-=*_#]{3,}$""")
    )

    private val moneyTokenRegex = Regex(
        """(?:RP\.?|IDR)?\s*(\d{1,3}(?:[.,]\d{3})+|\d{3,9})(?:[.,](\d{2}))?(?:-)?""",
        RegexOption.IGNORE_CASE
    )

    private val isoDateRegex = Regex("""\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b""")
    private val dmyFullRegex = Regex("""\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b""")
    private val dmyShortRegex = Regex("""\b(\d{1,2})[-/](\d{1,2})[-/](\d{2})\b""")
    private val dmyMonthNameRegex = Regex(
        """\b(\d{1,2})\s+(JAN|FEB|MAR|APR|MAY|MEI|JUN|JUL|AUG|AGU|SEP|OCT|OKT|NOV|DEC|DES)[A-Z]*[\s,]+(20\d{2}|\d{2})\b""",
        RegexOption.IGNORE_CASE
    )

    private val monthNameMap = mapOf(
        "JAN" to 1, "FEB" to 2, "MAR" to 3, "APR" to 4,
        "MAY" to 5, "MEI" to 5, "JUN" to 6, "JUL" to 7,
        "AUG" to 8, "AGU" to 8, "SEP" to 9, "OCT" to 10,
        "OKT" to 10, "NOV" to 11, "DEC" to 12, "DES" to 12
    )

    fun parse(rawText: String, today: LocalDate = LocalDate.now()): ParsedReceiptDraft {
        val lines = rawText
            .lineSequence()
            .map { it.trim().replace(Regex("""\s+"""), " ") }
            .filter { it.isNotBlank() }
            .toList()

        val amount = extractTotalAmountIdr(lines)
        val merchant = extractMerchantName(lines)
        val dateIso = extractDateIso(lines, today)
        val (categoryKey, isNeed) = inferCategoryAndNeed(rawText, merchant)

        return ParsedReceiptDraft(
            amountIdr = amount,
            merchantName = merchant,
            categoryKey = categoryKey,
            dateIso = dateIso,
            isNeed = isNeed,
            rawLineCount = lines.size
        )
    }

    internal fun extractTotalAmountIdr(lines: List<String>): Long? {
        data class Candidate(val amount: Long, val priority: Int, val lineIndex: Int)

        val candidates = mutableListOf<Candidate>()

        for (i in lines.indices) {
            val line = lines[i]
            val upper = line.uppercase(Locale.US)
            val isIgnored = ignoredTotalKeywords.any { upper.contains(it) }
            val tier = when {
                isIgnored -> 0
                tier3TotalKeywords.any { upper.contains(it) } -> 3
                tier2TotalKeywords.any { upper.contains(it) } -> 2
                tier1TotalKeywords.any { upper.contains(it) } -> 1
                else -> 0
            }

            val lineAmounts = parseAmountsFromLine(line)
            if (lineAmounts.isNotEmpty()) {
                lineAmounts.forEach { amt ->
                    candidates += Candidate(amt, tier, i)
                }
            } else if (tier >= 2 && i + 1 < lines.size) {
                // Receipts frequently split "TOTAL BAYAR" and "Rp 45.000" onto adjacent lines
                val nextLineUpper = lines[i + 1].uppercase(Locale.US)
                if (ignoredTotalKeywords.none { nextLineUpper.contains(it) }) {
                    parseAmountsFromLine(lines[i + 1]).forEach { amt ->
                        candidates += Candidate(amt, tier, i + 1)
                    }
                }
            }
        }

        val prioritized = candidates.filter { it.priority > 0 }
        val bestPool = if (prioritized.isNotEmpty()) {
            val topTier = prioritized.maxOf { it.priority }
            prioritized.filter { it.priority == topTier }
        } else {
            candidates
        }

        return bestPool.maxWithOrNull(
            compareBy<Candidate> { it.amount }.thenBy { it.lineIndex }
        )?.amount
    }

    internal fun parseAmountsFromLine(line: String): List<Long> {
        // Ignore obvious phone numbers, dates, or receipt serial numbers like 0812-3456-7890
        val sanitized = line
            .replace(Regex("""\b\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\b"""), " ")
            .replace(Regex("""\b08\d[\d\- ]{6,}\b"""), " ")
            .replace(Regex("""\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b"""), " ")

        val results = mutableListOf<Long>()
        for (match in moneyTokenRegex.findAll(sanitized)) {
            val wholePart = match.groupValues[1]
            val trailingTwo = match.groupValues[2]

            // Skip plain dates/codes or tiny item quantities like "2"
            if (wholePart.length < 3 && !match.value.contains("RP", ignoreCase = true)) {
                continue
            }

            // If number uses decimal cents (e.g., 45.000,00 or 45,000.00), strip decimals cleanly
            val normalizedDigits = wholePart.replace(".", "").replace(",", "")
            val value = normalizedDigits.toLongOrNull() ?: continue

            // If user/POS formatted without separator (rare) and trailingTwo wasn't cents, ignore trailingTwo when value already >= 100
            if (trailingTwo.isNotEmpty() && trailingTwo != "00" && wholePart.length <= 3 && !wholePart.contains('.') && !wholePart.contains(',')) {
                continue
            }

            if (value in 100L..500_000_000L) {
                results += value
            }
        }
        return results
    }

    internal fun extractDateIso(lines: List<String>, today: LocalDate): String {
        for (line in lines) {
            isoDateRegex.find(line)?.let { m ->
                safeLocalDate(
                    year = m.groupValues[1].toIntOrNull(),
                    month = m.groupValues[2].toIntOrNull(),
                    day = m.groupValues[3].toIntOrNull(),
                    today = today
                )?.let { return it.toString() }
            }
            dmyFullRegex.find(line)?.let { m ->
                safeLocalDate(
                    year = m.groupValues[3].toIntOrNull(),
                    month = m.groupValues[2].toIntOrNull(),
                    day = m.groupValues[1].toIntOrNull(),
                    today = today
                )?.let { return it.toString() }
            }
            dmyShortRegex.find(line)?.let { m ->
                val yy = m.groupValues[3].toIntOrNull()
                safeLocalDate(
                    year = yy?.let { 2000 + it },
                    month = m.groupValues[2].toIntOrNull(),
                    day = m.groupValues[1].toIntOrNull(),
                    today = today
                )?.let { return it.toString() }
            }
            dmyMonthNameRegex.find(line)?.let { m ->
                val day = m.groupValues[1].toIntOrNull()
                val monKey = m.groupValues[2].uppercase(Locale.US).take(3)
                val mon = monthNameMap[monKey]
                val rawYear = m.groupValues[3].toIntOrNull()
                val year = rawYear?.let { if (it < 100) 2000 + it else it }
                safeLocalDate(year, mon, day, today)?.let { return it.toString() }
            }
        }
        return today.toString()
    }

    private fun safeLocalDate(year: Int?, month: Int?, day: Int?, today: LocalDate): LocalDate? {
        if (year == null || month == null || day == null) return null
        return runCatching {
            val parsed = LocalDate.of(year, month, day)
            // Guard against misread 1999 or far-future dates
            if (parsed.isAfter(today.plusDays(1)) || parsed.year < 2020) null else parsed
        }.getOrNull()
    }

    internal fun extractMerchantName(lines: List<String>): String {
        for (line in lines.take(6)) {
            if (merchantSkipPatterns.any { it.matches(line) }) continue
            val cleaned = line
                .replace(Regex("""[^\p{L}\p{N}\s&.'/-]"""), " ")
                .replace(Regex("""\s+"""), " ")
                .trim()
            if (cleaned.length >= 3 && cleaned.any { it.isLetter() }) {
                return cleaned.take(60)
            }
        }
        return ""
    }

    private val retailMerchantKeywords = listOf(
        "alfamart", "alfamidi", "indomaret", "indomarco", "superindo",
        "hypermart", "transmart", "minimarket", "familymart", "lawson",
        "circle k", "apotek", "kimia farma", "guardian", "watsons", "uniqlo"
    )
    private val shoppingKeywords = retailMerchantKeywords + listOf("shopee", "tokopedia")
    private val snacksAndDrinksKeywords = listOf(
        "kopi", "coffee", "boba", "matcha", "starbucks", "kenangan",
        "janji jiwa", "fore", "chatime", "mixue", "snack", "bakery", "roti"
    )
    private val foodAndMealsKeywords = listOf(
        "warteg", "warung", "resto", "restoran", "padang", "ayam", "bakso",
        "mie ", "nasi", "soto", "kfc", "mcd", "hokben", "solaria", "geprek", "makan"
    )
    private val transportKeywords = listOf(
        "gojek", "grab", "maxim", "bluebird", "pertamina", "shell", "bensin",
        "bbm", "parkir", "tol ", "kai ", "transjakarta", "mrt", "lrt", "kereta"
    )
    private val schoolAndBooksKeywords = listOf(
        "gramedia", "buku", "fotokopi", "atk", "kampus", "sekolah", "kursus", "stationery"
    )
    private val billsAndDataKeywords = listOf(
        "pln", "listrik", "pdam", "indihome", "telkomsel", "indosat", "xl ",
        "smartfren", "pulsa", "kuota", "paket data", "bpjs", "wifi", "internet", "tagihan"
    )
    private val gamesAndHobbiesKeywords = listOf(
        "steam", "playstation", "nintendo", "roblox", "valorant", "xxi",
        "cgv", "cinema", "bioskop", "game", "voucher"
    )

    internal fun inferCategoryAndNeed(rawText: String, merchant: String): Pair<String, Boolean> {
        val merchantText = merchant.lowercase(Locale.US)
        if (merchantText.isNotBlank()) {
            classifyByKeywords(merchantText, shoppingFirst = true)?.let { return it }
        }

        val haystack = "$merchant\n$rawText".lowercase(Locale.US)
        if (retailMerchantKeywords.any { haystack.contains(it) }) {
            return "Shopping" to true
        }

        return classifyByKeywords(haystack, shoppingFirst = false)
            ?: ("Other Expense" to true)
    }

    private fun classifyByKeywords(
        text: String,
        shoppingFirst: Boolean
    ): Pair<String, Boolean>? {
        if (shoppingFirst && shoppingKeywords.any { text.contains(it) }) {
            return "Shopping" to true
        }
        return when {
            snacksAndDrinksKeywords.any { text.contains(it) } -> "Snacks & Drinks" to false
            foodAndMealsKeywords.any { text.contains(it) } -> "Food & Meals" to true
            transportKeywords.any { text.contains(it) } -> "Transport" to true
            schoolAndBooksKeywords.any { text.contains(it) } -> "School & Books" to true
            billsAndDataKeywords.any { text.contains(it) } -> "Bills & Data" to true
            gamesAndHobbiesKeywords.any { text.contains(it) } -> "Games & Hobbies" to false
            shoppingKeywords.any { text.contains(it) } -> "Shopping" to true
            else -> null
        }
    }
}
