package com.dompetdetective.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class ReceiptParserTest {
    private val fixedToday = LocalDate.of(2026, 4, 15)

    @Test
    fun parsesIndomaretReceiptTotalDateMerchantAndCategory() {
        val receipt = """
            INDOMARET SUDIRMAN 12
            JL JEND SUDIRMAN NO 45
            12/04/2026 14:32
            TEH PUCUK 2X 7.000
            ROTI TAWAR 16.500
            TOTAL BELANJA : Rp 23.500
            TUNAI : Rp 50.000
            KEMBALI : Rp 26.500
            TERIMA KASIH
        """.trimIndent()

        val parsed = ReceiptParser.parse(receipt, fixedToday)
        assertEquals(23_500L, parsed.amountIdr)
        assertEquals("2026-04-12", parsed.dateIso)
        assertTrue(parsed.merchantName.contains("INDOMARET", ignoreCase = true))
        assertEquals("Shopping", parsed.categoryKey)
        assertTrue(parsed.isNeed)
    }

    @Test
    fun parsesCoffeeShopSplitLineGrandTotalWithDecimalCents() {
        val receipt = """
            KOPI KENANGAN
            GRAND MONAS JAKARTA
            2026-04-14
            KOPI SUSU MANTAN   19.000,00
            CROISSANT          24.000,00
            GRAND TOTAL
            Rp 43.000,00
            QRIS BAYAR 43.000,00
        """.trimIndent()

        val parsed = ReceiptParser.parse(receipt, fixedToday)
        assertEquals(43_000L, parsed.amountIdr)
        assertEquals("2026-04-14", parsed.dateIso)
        assertEquals("Snacks & Drinks", parsed.categoryKey)
        assertFalse(parsed.isNeed)
    }

    @Test
    fun ignoresPhoneNumbersAndTimestampsAndHandlesIndonesianMonthNames() {
        val receipt = """
            WARTEG BAHARI JAYA
            TELP 0812-3456-7890
            10 Mei 2026
            NASI AYAM RENDANG 28,000.00
            TOTAL BAYAR IDR 28,000.00
        """.trimIndent()

        val parsed = ReceiptParser.parse(receipt, fixedToday)
        // 10 Mei 2026 is after fixedToday (Apr 15, 2026), so safely falls back to fixedToday
        assertEquals(28_000L, parsed.amountIdr)
        assertEquals(fixedToday.toString(), parsed.dateIso)
        assertEquals("Food & Meals", parsed.categoryKey)
        assertTrue(parsed.isNeed)
    }

    @Test
    fun returnsNullAmountWhenReceiptHasNoValidCurrencyNumbers() {
        val parsed = ReceiptParser.parse("WARUNG KOPI\nTERIMA KASIH", fixedToday)
        assertNull(parsed.amountIdr)
        assertEquals(fixedToday.toString(), parsed.dateIso)
    }

    @Test
    fun classifiesIndomaretWithBreadAndCoffeeItemsAsShopping() {
        val receipt = """
            INDOMARET KEMANG RAYA
            14/04/2026 09:10
            ROTI TAWAR SARI ROTI  17.500
            KOPI KENANGAN BOTOL   10.500
            SNACK KENTANG         12.000
            TOTAL BAYAR : Rp 40.000
        """.trimIndent()

        val parsed = ReceiptParser.parse(receipt, fixedToday)
        assertEquals(40_000L, parsed.amountIdr)
        assertEquals("Shopping", parsed.categoryKey)
        assertTrue(parsed.isNeed)
    }

    @Test
    fun classifiesAlfamartAndSupermarketWithFoodItemsAsShopping() {
        val alfamartReceipt = """
            ALFAMART SUDIRMAN
            14/04/2026
            NASI BENTO READY MEAL 25.000
            AYAM GORENG           18.000
            TOTAL BELANJA Rp 43.000
        """.trimIndent()

        val superindoReceipt = """
            PT LION SUPER INDO
            SUPERINDO DAGO
            14/04/2026
            ROTI GANDUM           22.000
            TOTAL Rp 22.000
        """.trimIndent()

        val parsedAlfamart = ReceiptParser.parse(alfamartReceipt, fixedToday)
        assertEquals("Shopping", parsedAlfamart.categoryKey)
        assertTrue(parsedAlfamart.isNeed)

        val parsedSuperindo = ReceiptParser.parse(superindoReceipt, fixedToday)
        assertEquals("Shopping", parsedSuperindo.categoryKey)
        assertTrue(parsedSuperindo.isNeed)
    }

    @Test
    fun classifiesCoffeeShopAndBakeryAsSnacksAndDrinks() {
        val coffeeShopReceipt = """
            STARBUCKS COFFEE
            14/04/2026
            AMERICANO             38.000
            SHOPEEPAY             38.000
        """.trimIndent()

        val bakeryReceipt = """
            HOLLAND BAKERY
            14/04/2026
            ROTI COKLAT           15.000
            TOTAL Rp 15.000
        """.trimIndent()

        val parsedCoffee = ReceiptParser.parse(coffeeShopReceipt, fixedToday)
        assertEquals("Snacks & Drinks", parsedCoffee.categoryKey)
        assertFalse(parsedCoffee.isNeed)

        val parsedBakery = ReceiptParser.parse(bakeryReceipt, fixedToday)
        assertEquals("Snacks & Drinks", parsedBakery.categoryKey)
        assertFalse(parsedBakery.isNeed)
    }

    @Test
    fun classifiesWartegWithDrinkItemAsFoodAndMeals() {
        val wartegReceipt = """
            WARTEG KHARISMA BAHARI
            14/04/2026
            NASI RENDANG          22.000
            ES KOPI SACHET         5.000
            TOTAL Rp 27.000
        """.trimIndent()

        val parsed = ReceiptParser.parse(wartegReceipt, fixedToday)
        assertEquals("Food & Meals", parsed.categoryKey)
        assertTrue(parsed.isNeed)
    }
}
