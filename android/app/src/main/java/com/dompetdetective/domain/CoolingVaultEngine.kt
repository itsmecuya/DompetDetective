package com.dompetdetective.domain

import com.dompetdetective.data.local.CanonicalCategories
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

data class CoolingVaultItem(
    val id: String,
    val itemName: String,
    val amountIdr: Long,
    val categoryKey: String,
    val coolingHours: Int,
    val createdAtMs: Long,
    val unlockAtMs: Long,
    val status: String // "cooling" | "skipped" | "purchased"
)

/**
 * Pure-Kotlin domain engine for Impulse Cooling Vault.
 * Holds tempting "Want" purchases in a 24h / 48h / 72h cooling state without touching wallet balance.
 */
object CoolingVaultEngine {
    const val STATUS_COOLING = "cooling"
    const val STATUS_SKIPPED = "skipped"
    const val STATUS_PURCHASED = "purchased"

    val ALLOWED_HOURS = listOf(24, 48, 72)
    private const val MAX_HISTORY_ITEMS = 40

    fun createItem(
        itemName: String,
        amountIdr: Long,
        categoryKey: String = "Shopping",
        coolingHours: Int = 24,
        nowMs: Long = System.currentTimeMillis()
    ): CoolingVaultItem? {
        val cleanName = itemName.trim().take(60)
        if (cleanName.length < 2 || amountIdr <= 0L) return null
        val safeHours = if (coolingHours in ALLOWED_HOURS) coolingHours else 24
        val safeCat = if (CanonicalCategories.expenseCategories.contains(categoryKey)) categoryKey else "Shopping"
        val durationMs = safeHours.toLong() * 60L * 60L * 1000L
        return CoolingVaultItem(
            id = "cool-${UUID.randomUUID()}",
            itemName = cleanName,
            amountIdr = amountIdr,
            categoryKey = safeCat,
            coolingHours = safeHours,
            createdAtMs = nowMs,
            unlockAtMs = nowMs + durationMs,
            status = STATUS_COOLING
        )
    }

    fun remainingMs(item: CoolingVaultItem, nowMs: Long = System.currentTimeMillis()): Long {
        if (item.status != STATUS_COOLING) return 0L
        return (item.unlockAtMs - nowMs).coerceAtLeast(0L)
    }

    fun isReadyForDecision(item: CoolingVaultItem, nowMs: Long = System.currentTimeMillis()): Boolean {
        return item.status == STATUS_COOLING && nowMs >= item.unlockAtMs
    }

    fun markStatus(
        items: List<CoolingVaultItem>,
        itemId: String,
        newStatus: String
    ): List<CoolingVaultItem> {
        if (newStatus !in listOf(STATUS_COOLING, STATUS_SKIPPED, STATUS_PURCHASED)) return items
        val updated = items.map { item ->
            if (item.id == itemId) item.copy(status = newStatus) else item
        }
        val active = updated.filter { it.status == STATUS_COOLING }.sortedBy { it.unlockAtMs }
        val resolved = updated.filter { it.status != STATUS_COOLING }
            .sortedByDescending { it.createdAtMs }
            .take(MAX_HISTORY_ITEMS)
        return active + resolved
    }

    fun removeItem(items: List<CoolingVaultItem>, itemId: String): List<CoolingVaultItem> {
        return items.filterNot { it.id == itemId }
    }

    fun serializeList(items: List<CoolingVaultItem>): String {
        val array = JSONArray()
        items.forEach { item ->
            val obj = JSONObject()
            obj.put("id", item.id)
            obj.put("itemName", item.itemName)
            obj.put("amountIdr", item.amountIdr)
            obj.put("categoryKey", item.categoryKey)
            obj.put("coolingHours", item.coolingHours)
            obj.put("createdAtMs", item.createdAtMs)
            obj.put("unlockAtMs", item.unlockAtMs)
            obj.put("status", item.status)
            array.put(obj)
        }
        return array.toString()
    }

    fun parseList(rawJson: String): List<CoolingVaultItem> {
        if (rawJson.isBlank()) return emptyList()
        return runCatching {
            val array = JSONArray(rawJson)
            buildList {
                for (i in 0 until array.length()) {
                    val obj = array.optJSONObject(i) ?: continue
                    val id = obj.optString("id").trim()
                    val name = obj.optString("itemName").trim()
                    val amount = obj.optLong("amountIdr", 0L)
                    val category = obj.optString("categoryKey", "Shopping")
                    val hours = obj.optInt("coolingHours", 24)
                    val created = obj.optLong("createdAtMs", 0L)
                    val unlock = obj.optLong("unlockAtMs", 0L)
                    val status = obj.optString("status", STATUS_COOLING)
                    if (id.isNotBlank() && name.isNotBlank() && amount > 0L && unlock > 0L) {
                        add(
                            CoolingVaultItem(
                                id = id,
                                itemName = name.take(60),
                                amountIdr = amount,
                                categoryKey = if (CanonicalCategories.expenseCategories.contains(category)) category else "Shopping",
                                coolingHours = if (hours in ALLOWED_HOURS) hours else 24,
                                createdAtMs = created,
                                unlockAtMs = unlock,
                                status = if (status in listOf(STATUS_COOLING, STATUS_SKIPPED, STATUS_PURCHASED)) status else STATUS_COOLING
                            )
                        )
                    }
                }
            }
        }.getOrDefault(emptyList())
    }
}
