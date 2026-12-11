package com.dompetdetective.domain

import com.dompetdetective.data.local.TransactionEntity
import java.time.Instant
import java.util.UUID

data class PlannedTransactionSave(
    val entity: TransactionEntity,
    val isNew: Boolean
)

/**
 * Pure domain planner for creating or editing Android transactions.
 * Guarantees that editing an existing transaction always preserves its original `createdAtIso`
 * and never triggers new-transaction XP or streak side effects.
 */
object TransactionSavePlanner {

    fun planSave(
        id: String?,
        type: String,
        amountIdr: Long,
        categoryKey: String,
        note: String,
        dateIso: String,
        isNeed: Boolean?,
        walletId: String,
        existingTx: TransactionEntity?,
        availableWalletIds: Set<String>,
        nowInstantIso: String = Instant.now().toString(),
        fallbackDateIso: String = StreakEngine.getLocalCalendarDateIso(),
        generatedId: String? = null
    ): PlannedTransactionSave? {
        if (amountIdr <= 0L) return null
        if (type != "income" && type != "expense") return null
        val cleanCategory = categoryKey.trim()
        if (cleanCategory.isEmpty()) return null

        val cleanDate = StreakEngine.parseCalendarDateIso(dateIso)?.toString()
            ?: dateIso.trim().ifBlank { fallbackDateIso }
        val isNew = id.isNullOrBlank()
        val txId = if (isNew) {
            generatedId?.takeIf { it.isNotBlank() } ?: "tx-${UUID.randomUUID()}"
        } else {
            id!!.trim()
        }
        val targetWallet = if (walletId in availableWalletIds) {
            walletId
        } else {
            TransactionEntity.DEFAULT_WALLET_ID
        }
        val resolvedCreatedAtIso = if (!isNew) {
            existingTx?.createdAtIso?.takeIf { it.isNotBlank() } ?: nowInstantIso
        } else {
            nowInstantIso
        }

        val entity = TransactionEntity(
            id = txId,
            type = type,
            amountIdr = amountIdr,
            categoryKey = cleanCategory,
            note = note.trim().take(120),
            dateIso = cleanDate,
            isNeed = if (type == "expense") isNeed else null,
            createdAtIso = resolvedCreatedAtIso,
            isDemo = false,
            walletId = targetWallet
        )
        return PlannedTransactionSave(entity = entity, isNew = isNew)
    }
}
