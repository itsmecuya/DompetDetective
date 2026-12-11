package com.dompetdetective.data.backup

import com.dompetdetective.data.local.BudgetEntity
import com.dompetdetective.data.local.DebtEntity
import com.dompetdetective.data.local.DemoSeedFactory
import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.data.local.MissionEntity
import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.data.local.WalletTransferEntity
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest

/**
 * Offline-first JSON backup serializer and strict integrity validator.
 * Uses Android built-in org.json + SHA-256 (Rp0 cost, zero external paid dependencies).
 * Minimum Google Drive scope policy for future cloud sync: drive.appdata ONLY.
 */
object BackupSchemaValidator {
    const val CURRENT_SCHEMA_VERSION = 1
    const val APP_SIGNATURE = "DOMPET_DETECTIVE_ANDROID"
    const val MINIMUM_DRIVE_OAUTH_SCOPE = "https://www.googleapis.com/auth/drive.appdata"

    data class BackupSnapshot(
        val schemaVersion: Int,
        val exportedAtIso: String,
        val nickname: String,
        val mode: ExperienceMode,
        val realXp: Int,
        val realStreakDays: Int,
        val solvedCaseIds: Set<String>,
        val completedQuizIds: Set<String>,
        val escapeRoomSolved: Boolean,
        val wallets: List<WalletAccountEntity>,
        val transfers: List<WalletTransferEntity>,
        val transactions: List<TransactionEntity>,
        val goals: List<SavingsGoalEntity>,
        val budgets: List<BudgetEntity>,
        val debts: List<DebtEntity>,
        val missions: List<MissionEntity>
    )

    enum class ValidationErrorCode {
        EMPTY_FILE,
        MISSING_PAYLOAD,
        CHECKSUM_FAILED,
        BAD_SIGNATURE,
        UNSUPPORTED_VERSION,
        INVALID_JSON
    }

    sealed class ValidationResult {
        data class Valid(val snapshot: BackupSnapshot) : ValidationResult()
        data class Invalid(
            val reason: String,
            val errorCode: ValidationErrorCode = ValidationErrorCode.INVALID_JSON,
            val errorArg: String? = null
        ) : ValidationResult()
    }

    fun serialize(snapshot: BackupSnapshot): String {
        val payloadObj = JSONObject().apply {
            put("app", APP_SIGNATURE)
            put("schemaVersion", snapshot.schemaVersion)
            put("exportedAtIso", snapshot.exportedAtIso)
            put("nickname", snapshot.nickname)
            put("mode", snapshot.mode.key)
            put("realXp", snapshot.realXp)
            put("realStreakDays", snapshot.realStreakDays)
            put("solvedCaseIds", JSONArray(snapshot.solvedCaseIds.toList()))
            put("completedQuizIds", JSONArray(snapshot.completedQuizIds.toList()))
            put("escapeRoomSolved", snapshot.escapeRoomSolved)
            put("wallets", JSONArray().apply {
                snapshot.wallets.forEach { w ->
                    put(JSONObject().apply {
                        put("id", w.id)
                        put("name", w.name)
                        put("initialBalanceIdr", w.initialBalanceIdr)
                        put("createdAtIso", w.createdAtIso)
                        put("isDefault", w.isDefault)
                    })
                }
            })
            put("transfers", JSONArray().apply {
                snapshot.transfers.forEach { tr ->
                    put(JSONObject().apply {
                        put("id", tr.id)
                        put("fromWalletId", tr.fromWalletId)
                        put("toWalletId", tr.toWalletId)
                        put("amountIdr", tr.amountIdr)
                        put("note", tr.note)
                        put("dateIso", tr.dateIso)
                        put("createdAtIso", tr.createdAtIso)
                    })
                }
            })
            put("transactions", JSONArray().apply {
                snapshot.transactions.filter { !it.isDemo }.forEach { tx ->
                    put(JSONObject().apply {
                        put("id", tx.id)
                        put("type", tx.type)
                        put("amountIdr", tx.amountIdr)
                        put("categoryKey", tx.categoryKey)
                        put("note", tx.note)
                        put("dateIso", tx.dateIso)
                        if (tx.isNeed != null) put("isNeed", tx.isNeed)
                        put("createdAtIso", tx.createdAtIso)
                        put("walletId", tx.walletId)
                    })
                }
            })
            put("goals", JSONArray().apply {
                snapshot.goals.filter { !it.isDemo }.forEach { g ->
                    put(JSONObject().apply {
                        put("id", g.id)
                        put("name", g.name)
                        put("targetAmountIdr", g.targetAmountIdr)
                        put("currentAmountIdr", g.currentAmountIdr)
                        if (g.targetDateIso != null) put("targetDateIso", g.targetDateIso)
                        put("iconKey", g.iconKey)
                        put("createdAtIso", g.createdAtIso)
                    })
                }
            })
            put("budgets", JSONArray().apply {
                snapshot.budgets.forEach { b ->
                    put(JSONObject().apply {
                        put("categoryKey", b.categoryKey)
                        put("limitAmountIdr", b.limitAmountIdr)
                    })
                }
            })
            put("debts", JSONArray().apply {
                snapshot.debts.filter { !it.isDemo }.forEach { d ->
                    put(JSONObject().apply {
                        put("id", d.id)
                        put("kind", d.kind)
                        put("personName", d.personName)
                        put("amountIdr", d.amountIdr)
                        put("note", d.note)
                        if (d.dueDateIso != null) put("dueDateIso", d.dueDateIso)
                        put("settled", d.settled)
                        put("createdAtIso", d.createdAtIso)
                    })
                }
            })
        }

        val canonicalPayload = payloadObj.toString()
        val checksum = sha256Hex(canonicalPayload)
        return JSONObject().apply {
            put("checksumSha256", checksum)
            put("payload", payloadObj)
        }.toString(2)
    }

    fun validateAndParse(rawJson: String): ValidationResult {
        if (rawJson.isBlank()) {
            return ValidationResult.Invalid("Backup file is empty.", ValidationErrorCode.EMPTY_FILE)
        }
        return try {
            val root = JSONObject(rawJson)
            val expectedHash = root.optString("checksumSha256", "")
            val payload = root.optJSONObject("payload")
                ?: return ValidationResult.Invalid("Missing payload block.", ValidationErrorCode.MISSING_PAYLOAD)

            val rawDigestValid = expectedHash.equals(sha256Hex(payload.toString()), ignoreCase = true)
            val canonicalDigestValid = expectedHash.equals(sha256Hex(canonicalJsonString(payload)), ignoreCase = true)
            if (expectedHash.isBlank() || (!rawDigestValid && !canonicalDigestValid)) {
                return ValidationResult.Invalid(
                    "Backup integrity check failed (corrupted or modified file).",
                    ValidationErrorCode.CHECKSUM_FAILED
                )
            }

            if (payload.optString("app") != APP_SIGNATURE) {
                return ValidationResult.Invalid(
                    "Unrecognized backup application signature.",
                    ValidationErrorCode.BAD_SIGNATURE
                )
            }

            val version = payload.optInt("schemaVersion", -1)
            if (version < 1 || version > CURRENT_SCHEMA_VERSION) {
                return ValidationResult.Invalid(
                    "Unsupported backup schema version: $version.",
                    ValidationErrorCode.UNSUPPORTED_VERSION,
                    version.toString()
                )
            }

            val wallets = parseWallets(payload.optJSONArray("wallets"))
            val transfers = parseTransfers(payload.optJSONArray("transfers"))
            val transactions = parseTransactions(payload.optJSONArray("transactions"))
            val goals = parseGoals(payload.optJSONArray("goals"))
            val budgets = parseBudgets(payload.optJSONArray("budgets"))
            val debts = parseDebts(payload.optJSONArray("debts"))

            val solvedCases = jsonArrayToSet(payload.optJSONArray("solvedCaseIds"))
            val completedQuizzes = jsonArrayToSet(payload.optJSONArray("completedQuizIds"))

            ValidationResult.Valid(
                BackupSnapshot(
                    schemaVersion = version,
                    exportedAtIso = payload.optString("exportedAtIso", ""),
                    nickname = payload.optString("nickname", "Detective").take(32).ifBlank { "Detective" },
                    mode = ExperienceMode.fromKey(payload.optString("mode", "teen")),
                    realXp = payload.optInt("realXp", 0).coerceAtLeast(0),
                    realStreakDays = payload.optInt("realStreakDays", 0).coerceAtLeast(0),
                    solvedCaseIds = solvedCases,
                    completedQuizIds = completedQuizzes,
                    escapeRoomSolved = payload.optBoolean("escapeRoomSolved", false),
                    wallets = wallets.ifEmpty { listOf(DemoSeedFactory.defaultWallet()) },
                    transfers = transfers,
                    transactions = transactions,
                    goals = goals,
                    budgets = budgets,
                    debts = debts,
                    missions = DemoSeedFactory.defaultMissions()
                )
            )
        } catch (ex: Exception) {
            ValidationResult.Invalid(
                "Invalid backup JSON format: ${ex.message ?: "parse error"}",
                ValidationErrorCode.INVALID_JSON,
                ex.message
            )
        }
    }

    private fun parseWallets(arr: JSONArray?): List<WalletAccountEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val id = o.getString("id").trim()
                val name = o.getString("name").trim()
                require(id.isNotEmpty() && name.isNotEmpty()) { "Invalid wallet entry" }
                add(
                    WalletAccountEntity(
                        id = id,
                        name = name.take(40),
                        initialBalanceIdr = o.optLong("initialBalanceIdr", 0L),
                        createdAtIso = o.optString("createdAtIso", ""),
                        isDefault = o.optBoolean("isDefault", false)
                    )
                )
            }
        }
    }

    private fun parseTransfers(arr: JSONArray?): List<WalletTransferEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val amount = o.getLong("amountIdr")
                require(amount > 0L) { "Transfer amount must be positive" }
                add(
                    WalletTransferEntity(
                        id = o.getString("id"),
                        fromWalletId = o.getString("fromWalletId"),
                        toWalletId = o.getString("toWalletId"),
                        amountIdr = amount,
                        note = o.optString("note", "").take(120),
                        dateIso = o.getString("dateIso"),
                        createdAtIso = o.optString("createdAtIso", "")
                    )
                )
            }
        }
    }

    private fun parseTransactions(arr: JSONArray?): List<TransactionEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val type = o.getString("type")
                require(type == "income" || type == "expense") { "Invalid tx type: $type" }
                val amount = o.getLong("amountIdr")
                require(amount > 0L) { "Tx amount must be positive" }
                add(
                    TransactionEntity(
                        id = o.getString("id"),
                        type = type,
                        amountIdr = amount,
                        categoryKey = o.getString("categoryKey"),
                        note = o.optString("note", "").take(120),
                        dateIso = o.getString("dateIso"),
                        isNeed = if (o.has("isNeed")) o.getBoolean("isNeed") else null,
                        createdAtIso = o.optString("createdAtIso", ""),
                        isDemo = false,
                        walletId = o.optString("walletId", TransactionEntity.DEFAULT_WALLET_ID)
                    )
                )
            }
        }
    }

    private fun parseGoals(arr: JSONArray?): List<SavingsGoalEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val target = o.getLong("targetAmountIdr")
                val current = o.optLong("currentAmountIdr", 0L)
                require(target > 0L && current >= 0L) { "Invalid goal amounts" }
                add(
                    SavingsGoalEntity(
                        id = o.getString("id"),
                        name = o.getString("name").take(50),
                        targetAmountIdr = target,
                        currentAmountIdr = current,
                        targetDateIso = if (o.has("targetDateIso")) o.getString("targetDateIso") else null,
                        iconKey = o.optString("iconKey", "gift"),
                        createdAtIso = o.optString("createdAtIso", ""),
                        isDemo = false
                    )
                )
            }
        }
    }

    private fun parseBudgets(arr: JSONArray?): List<BudgetEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val limit = o.getLong("limitAmountIdr")
                require(limit > 0L) { "Budget limit must be positive" }
                add(BudgetEntity(categoryKey = o.getString("categoryKey"), limitAmountIdr = limit))
            }
        }
    }

    private fun parseDebts(arr: JSONArray?): List<DebtEntity> {
        if (arr == null) return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val kind = o.getString("kind")
                require(kind == "receivable" || kind == "debt") { "Invalid debt kind" }
                val amount = o.getLong("amountIdr")
                require(amount > 0L) { "Debt amount must be positive" }
                add(
                    DebtEntity(
                        id = o.getString("id"),
                        kind = kind,
                        personName = o.getString("personName").take(60),
                        amountIdr = amount,
                        note = o.optString("note", "").take(120),
                        dueDateIso = if (o.has("dueDateIso")) o.getString("dueDateIso") else null,
                        settled = o.optBoolean("settled", false),
                        createdAtIso = o.optString("createdAtIso", ""),
                        isDemo = false
                    )
                )
            }
        }
    }

    private fun jsonArrayToSet(arr: JSONArray?): Set<String> {
        if (arr == null) return emptySet()
        val out = linkedSetOf<String>()
        for (i in 0 until arr.length()) {
            val s = arr.optString(i, "").trim()
            if (s.isNotEmpty()) out.add(s)
        }
        return out
    }

    fun canonicalJsonString(value: Any?): String = when (value) {
        null, JSONObject.NULL -> "null"
        is JSONObject -> {
            val keys = value.keys().asSequence().toList().sorted()
            keys.joinToString(prefix = "{", postfix = "}", separator = ",") { key ->
                "${JSONObject.quote(key)}:${canonicalJsonString(value.opt(key))}"
            }
        }
        is JSONArray -> {
            (0 until value.length()).joinToString(prefix = "[", postfix = "]", separator = ",") { idx ->
                canonicalJsonString(value.opt(idx))
            }
        }
        is String -> JSONObject.quote(value)
        is Number, is Boolean -> value.toString()
        else -> JSONObject.quote(value.toString())
    }

    fun sha256Hex(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }
}
