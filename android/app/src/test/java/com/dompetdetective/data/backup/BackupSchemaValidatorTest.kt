package com.dompetdetective.data.backup

import com.dompetdetective.data.local.BudgetEntity
import com.dompetdetective.data.local.DebtEntity
import com.dompetdetective.data.local.DemoSeedFactory
import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.data.local.WalletTransferEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BackupSchemaValidatorTest {

    @Test
    fun serializeAndValidate_roundTripsRealRecordsAndFiltersDemoRecords() {
        val snapshot = BackupSchemaValidator.BackupSnapshot(
            schemaVersion = BackupSchemaValidator.CURRENT_SCHEMA_VERSION,
            exportedAtIso = "2026-12-01T10:00:00Z",
            nickname = "Detective Cuya",
            mode = ExperienceMode.PRO,
            realXp = 320,
            realStreakDays = 4,
            solvedCaseIds = setOf("case-1"),
            completedQuizIds = setOf("quiz-1"),
            escapeRoomSolved = true,
            wallets = listOf(
                WalletAccountEntity("wallet-main", "Dompet Utama", 100_000L, "2026-12-01", isDefault = true),
                WalletAccountEntity("wallet-2", "Tabungan", 50_000L, "2026-12-01", isDefault = false)
            ),
            transfers = listOf(
                WalletTransferEntity("tr-1", "wallet-main", "wallet-2", 20_000L, "Save", "2026-12-01", "2026-12-01T10:00:00Z")
            ),
            transactions = listOf(
                TransactionEntity("tx-real", "expense", 18_000L, "Food & Meals", "Lunch", "2026-12-01", true, "2026-12-01T10:00:00Z", isDemo = false, walletId = "wallet-main"),
                TransactionEntity("tx-demo", "expense", 9_000L, "Snacks & Drinks", "Sample", "2026-12-01", false, "2026-12-01T10:00:00Z", isDemo = true, walletId = "wallet-main")
            ),
            goals = listOf(
                SavingsGoalEntity("goal-1", "Laptop", 5_000_000L, 1_000_000L, null, "laptop", "2026-12-01T00:00:00Z", isDemo = false)
            ),
            budgets = listOf(BudgetEntity("Food & Meals", 600_000L)),
            debts = listOf(
                DebtEntity("d-1", "receivable", "Budi", 25_000L, "Lunch split", null, false, "2026-12-01T00:00:00Z", isDemo = false)
            ),
            missions = DemoSeedFactory.defaultMissions()
        )

        val json = BackupSchemaValidator.serialize(snapshot)
        val parsed = BackupSchemaValidator.validateAndParse(json)

        assertTrue(parsed is BackupSchemaValidator.ValidationResult.Valid)
        val valid = (parsed as BackupSchemaValidator.ValidationResult.Valid).snapshot
        assertEquals("Detective Cuya", valid.nickname)
        assertEquals(ExperienceMode.PRO, valid.mode)
        assertEquals(320, valid.realXp)
        assertEquals(2, valid.wallets.size)
        assertEquals(1, valid.transfers.size)
        // Demo tx excluded on serialize
        assertEquals(1, valid.transactions.size)
        assertEquals("tx-real", valid.transactions.first().id)
        assertEquals(1, valid.goals.size)
        assertEquals(1, valid.budgets.size)
        assertEquals(1, valid.debts.size)
    }

    @Test
    fun validateAndParse_rejectsTamperedChecksum() {
        val snapshot = BackupSchemaValidator.BackupSnapshot(
            schemaVersion = 1,
            exportedAtIso = "2026-12-01T10:00:00Z",
            nickname = "Mira",
            mode = ExperienceMode.TEEN,
            realXp = 15,
            realStreakDays = 1,
            solvedCaseIds = emptySet(),
            completedQuizIds = emptySet(),
            escapeRoomSolved = false,
            wallets = listOf(DemoSeedFactory.defaultWallet()),
            transfers = emptyList(),
            transactions = emptyList(),
            goals = emptyList(),
            budgets = emptyList(),
            debts = emptyList(),
            missions = DemoSeedFactory.defaultMissions()
        )
        val tampered = BackupSchemaValidator.serialize(snapshot).replace("\"Mira\"", "\"Tampered\"")
        val res = BackupSchemaValidator.validateAndParse(tampered)
        assertTrue(res is BackupSchemaValidator.ValidationResult.Invalid)
    }

    @Test
    fun validateAndParse_rejectsBlankAndMalformedJson() {
        assertTrue(BackupSchemaValidator.validateAndParse("") is BackupSchemaValidator.ValidationResult.Invalid)
        assertTrue(BackupSchemaValidator.validateAndParse("{invalid") is BackupSchemaValidator.ValidationResult.Invalid)
    }

    @Test
    fun minimumDriveScope_isRestrictedToAppDataOnly() {
        assertEquals(
            "https://www.googleapis.com/auth/drive.appdata",
            BackupSchemaValidator.MINIMUM_DRIVE_OAUTH_SCOPE
        )
    }

    @Test
    fun validateAndParse_acceptsCanonicalJsonDigestRegardlessOfKeyOrder() {
        val snapshot = BackupSchemaValidator.BackupSnapshot(
            schemaVersion = 1,
            exportedAtIso = "2026-12-01T10:00:00Z",
            nickname = "Detective",
            mode = ExperienceMode.PRO,
            realXp = 200,
            realStreakDays = 2,
            solvedCaseIds = setOf("case-1"),
            completedQuizIds = emptySet(),
            escapeRoomSolved = false,
            wallets = listOf(DemoSeedFactory.defaultWallet()),
            transfers = emptyList(),
            transactions = emptyList(),
            goals = emptyList(),
            budgets = emptyList(),
            debts = emptyList(),
            missions = DemoSeedFactory.defaultMissions()
        )
        val parsedRoot = org.json.JSONObject(BackupSchemaValidator.serialize(snapshot))
        val originalPayload = parsedRoot.getJSONObject("payload")
        val canonicalHash = BackupSchemaValidator.sha256Hex(
            BackupSchemaValidator.canonicalJsonString(originalPayload)
        )
        val reorderedPayload = org.json.JSONObject().apply {
            put("wallets", originalPayload.get("wallets"))
            put("mode", originalPayload.get("mode"))
            put("app", originalPayload.get("app"))
            put("schemaVersion", originalPayload.get("schemaVersion"))
            put("exportedAtIso", originalPayload.get("exportedAtIso"))
            put("nickname", originalPayload.get("nickname"))
            put("realXp", originalPayload.get("realXp"))
            put("realStreakDays", originalPayload.get("realStreakDays"))
            put("solvedCaseIds", originalPayload.get("solvedCaseIds"))
            put("completedQuizIds", originalPayload.get("completedQuizIds"))
            put("escapeRoomSolved", originalPayload.get("escapeRoomSolved"))
            put("transfers", originalPayload.get("transfers"))
            put("transactions", originalPayload.get("transactions"))
            put("goals", originalPayload.get("goals"))
            put("budgets", originalPayload.get("budgets"))
            put("debts", originalPayload.get("debts"))
        }
        val wrapped = org.json.JSONObject().apply {
            put("checksumSha256", canonicalHash)
            put("payload", reorderedPayload)
        }.toString(2)

        val result = BackupSchemaValidator.validateAndParse(wrapped)
        assertTrue(result is BackupSchemaValidator.ValidationResult.Valid)
        assertEquals(200, (result as BackupSchemaValidator.ValidationResult.Valid).snapshot.realXp)
    }
}
