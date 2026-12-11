package com.dompetdetective.data.local

import androidx.annotation.StringRes
import androidx.room.Entity
import androidx.room.PrimaryKey
import com.dompetdetective.R

enum class ExperienceMode(val key: String) {
    JUNIOR("junior"),
    TEEN("teen"),
    PRO("pro");

    companion object {
        fun fromKey(key: String?): ExperienceMode {
            return entries.firstOrNull { it.key == key } ?: TEEN
        }
    }
}

object CanonicalCategories {
    val expenseCategories = listOf(
        "Snacks & Drinks",
        "Food & Meals",
        "Transport",
        "School & Books",
        "Games & Hobbies",
        "Shopping",
        "Bills & Data",
        "Savings Transfer",
        "Other Expense"
    )

    val incomeCategories = listOf(
        "Allowance",
        "Pocket Money",
        "Gift & Bonus",
        "Part-Time & Freelance",
        "Mini Business",
        "Salary",
        "Other Income"
    )

    @StringRes
    fun labelRes(canonicalKey: String): Int = when (canonicalKey) {
        "Snacks & Drinks" -> R.string.categories_snacks_and_drinks
        "Food & Meals" -> R.string.categories_food_and_meals
        "Transport" -> R.string.categories_transport
        "School & Books" -> R.string.categories_school_and_books
        "Games & Hobbies" -> R.string.categories_games_and_hobbies
        "Shopping" -> R.string.categories_shopping
        "Bills & Data" -> R.string.categories_bills_and_data
        "Savings Transfer" -> R.string.categories_savings_transfer
        "Other Expense" -> R.string.categories_other_expense
        "Allowance" -> R.string.categories_allowance
        "Pocket Money" -> R.string.categories_pocket_money
        "Gift & Bonus" -> R.string.categories_gift_and_bonus
        "Part-Time & Freelance" -> R.string.categories_part_time_and_freelance
        "Mini Business" -> R.string.categories_mini_business
        "Salary" -> R.string.categories_salary
        "Other Income" -> R.string.categories_other_income
        else -> R.string.categories_other_expense
    }

    @StringRes
    fun dreamIconLabelRes(iconKey: String): Int = when (iconKey) {
        "headphones" -> R.string.dream_icons_headphones
        "bicycle" -> R.string.dream_icons_bicycle
        "laptop" -> R.string.dream_icons_laptop
        "books" -> R.string.dream_icons_books
        "emergency" -> R.string.dream_icons_emergency
        "camera" -> R.string.dream_icons_camera
        "travel" -> R.string.dream_icons_travel
        else -> R.string.dream_icons_gift
    }
}

@Entity(tableName = "wallets")
data class WalletAccountEntity(
    @PrimaryKey val id: String,
    val name: String,
    val initialBalanceIdr: Long = 0L,
    val createdAtIso: String,
    val isDefault: Boolean = false
)

@Entity(tableName = "wallet_transfers")
data class WalletTransferEntity(
    @PrimaryKey val id: String,
    val fromWalletId: String,
    val toWalletId: String,
    val amountIdr: Long,
    val note: String,
    val dateIso: String,
    val createdAtIso: String
)

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey val id: String,
    val type: String, // "income" | "expense"
    val amountIdr: Long,
    val categoryKey: String,
    val note: String,
    val dateIso: String,
    val isNeed: Boolean? = null,
    val createdAtIso: String,
    val isDemo: Boolean = false,
    val walletId: String = DEFAULT_WALLET_ID
) {
    companion object {
        const val DEFAULT_WALLET_ID = "wallet-main"
    }
}

@Entity(tableName = "savings_goals")
data class SavingsGoalEntity(
    @PrimaryKey val id: String,
    val name: String,
    val targetAmountIdr: Long,
    val currentAmountIdr: Long,
    val targetDateIso: String? = null,
    val iconKey: String = "headphones",
    val createdAtIso: String,
    val isDemo: Boolean = false
)

@Entity(tableName = "budgets")
data class BudgetEntity(
    @PrimaryKey val categoryKey: String,
    val limitAmountIdr: Long
)

@Entity(tableName = "debts")
data class DebtEntity(
    @PrimaryKey val id: String,
    val kind: String, // "receivable" | "debt"
    val personName: String,
    val amountIdr: Long,
    val note: String,
    val dueDateIso: String? = null,
    val settled: Boolean = false,
    val createdAtIso: String,
    val isDemo: Boolean = false
)

@Entity(tableName = "missions")
data class MissionEntity(
    @PrimaryKey val id: String,
    val titleKey: String,
    val descriptionKey: String,
    val xpReward: Int,
    val cadence: String, // "daily" | "weekly_7d" | "monthly_30d"
    val targetCount: Int,
    val progressCount: Int,
    val completed: Boolean,
    val claimed: Boolean
)
