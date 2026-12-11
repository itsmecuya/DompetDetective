package com.dompetdetective.data.local

import android.content.Context
import com.dompetdetective.R
import java.time.LocalDate

/**
 * Sample starter data explicitly tagged with `isDemo = true` so it is never confused
 * with real user financial history or real earned XP/streak.
 */
object DemoSeedFactory {
    const val DEMO_BASELINE_XP = 185
    const val DEMO_BASELINE_STREAK = 3

    fun defaultWallet(): WalletAccountEntity = WalletAccountEntity(
        id = TransactionEntity.DEFAULT_WALLET_ID,
        name = "Dompet Utama",
        initialBalanceIdr = 0L,
        createdAtIso = LocalDate.now().toString(),
        isDefault = true
    )

    fun defaultMissions(): List<MissionEntity> = listOf(
        MissionEntity(
            id = "mission-log-today",
            titleKey = "missions_items_mission_log_today_title",
            descriptionKey = "missions_items_mission_log_today_description",
            xpReward = 40,
            cadence = "daily",
            targetCount = 1,
            progressCount = 0,
            completed = false,
            claimed = false
        ),
        MissionEntity(
            id = "mission-solve-case",
            titleKey = "missions_items_mission_solve_case_title",
            descriptionKey = "missions_items_mission_solve_case_description",
            xpReward = 50,
            cadence = "daily",
            targetCount = 1,
            progressCount = 0,
            completed = false,
            claimed = false
        ),
        MissionEntity(
            id = "mission-quiz-daily",
            titleKey = "missions_items_mission_quiz_daily_title",
            descriptionKey = "missions_items_mission_quiz_daily_description",
            xpReward = 60,
            cadence = "daily",
            targetCount = 1,
            progressCount = 0,
            completed = false,
            claimed = false
        ),
        MissionEntity(
            id = "challenge-7d-savings",
            titleKey = "missions_items_challenge_7d_savings_title",
            descriptionKey = "missions_items_challenge_7d_savings_description",
            xpReward = 150,
            cadence = "weekly_7d",
            targetCount = 3,
            progressCount = 0,
            completed = false,
            claimed = false
        ),
        MissionEntity(
            id = "challenge-30d-budget",
            titleKey = "missions_items_challenge_30d_budget_title",
            descriptionKey = "missions_items_challenge_30d_budget_description",
            xpReward = 320,
            cadence = "monthly_30d",
            targetCount = 10,
            progressCount = 0,
            completed = false,
            claimed = false
        )
    )

    private fun resolveText(context: Context?, resId: Int, fallback: String): String =
        context?.getString(resId) ?: fallback

    fun sampleTransactions(today: LocalDate = LocalDate.now(), context: Context? = null): List<TransactionEntity> {
        val d1 = today.minusDays(1).toString()
        val d2 = today.minusDays(2).toString()
        val d4 = today.minusDays(4).toString()
        val d6 = today.minusDays(6).toString()
        val todayIso = today.toString()

        return listOf(
            TransactionEntity(
                id = "demo-tx-1",
                type = "income",
                amountIdr = 350_000L,
                categoryKey = "Allowance",
                note = resolveText(context, R.string.demo_tx_1_note, "Weekly allowance (Sample)"),
                dateIso = d6,
                createdAtIso = "${d6}T08:00:00Z",
                isDemo = true
            ),
            TransactionEntity(
                id = "demo-tx-2",
                type = "expense",
                amountIdr = 18_000L,
                categoryKey = "Snacks & Drinks",
                note = resolveText(context, R.string.demo_tx_2_note, "Es boba & cimol (Sample)"),
                dateIso = d4,
                isNeed = false,
                createdAtIso = "${d4}T15:30:00Z",
                isDemo = true
            ),
            TransactionEntity(
                id = "demo-tx-3",
                type = "expense",
                amountIdr = 32_000L,
                categoryKey = "Snacks & Drinks",
                note = resolveText(context, R.string.demo_tx_3_note, "Martabak mini (Sample)"),
                dateIso = d2,
                isNeed = false,
                createdAtIso = "${d2}T18:20:00Z",
                isDemo = true
            ),
            TransactionEntity(
                id = "demo-tx-4",
                type = "expense",
                amountIdr = 45_000L,
                categoryKey = "School & Books",
                note = resolveText(context, R.string.demo_tx_4_note, "Science workbook (Sample)"),
                dateIso = d1,
                isNeed = true,
                createdAtIso = "${d1}T11:00:00Z",
                isDemo = true
            ),
            TransactionEntity(
                id = "demo-tx-5",
                type = "expense",
                amountIdr = 25_000L,
                categoryKey = "Snacks & Drinks",
                note = resolveText(context, R.string.demo_tx_5_note, "Iced matcha & toast (Sample)"),
                dateIso = todayIso,
                isNeed = false,
                createdAtIso = "${todayIso}T12:15:00Z",
                isDemo = true
            ),
            TransactionEntity(
                id = "demo-tx-6",
                type = "income",
                amountIdr = 100_000L,
                categoryKey = "Mini Business",
                note = resolveText(context, R.string.demo_tx_6_note, "Sold handmade stickers (Sample)"),
                dateIso = todayIso,
                isNeed = null,
                createdAtIso = "${todayIso}T14:00:00Z",
                isDemo = true
            )
        )
    }

    fun sampleGoals(today: LocalDate = LocalDate.now(), context: Context? = null): List<SavingsGoalEntity> {
        val created = today.minusDays(6).toString()
        return listOf(
            SavingsGoalEntity(
                id = "demo-goal-1",
                name = resolveText(context, R.string.demo_goal_1_name, "Wireless Study Headphones"),
                targetAmountIdr = 450_000L,
                currentAmountIdr = 225_000L,
                targetDateIso = today.plusDays(25).toString(),
                iconKey = "headphones",
                createdAtIso = "${created}T09:00:00Z",
                isDemo = true
            ),
            SavingsGoalEntity(
                id = "demo-goal-2",
                name = resolveText(context, R.string.demo_goal_2_name, "Emergency Mini Fund"),
                targetAmountIdr = 300_000L,
                currentAmountIdr = 180_000L,
                targetDateIso = null,
                iconKey = "emergency",
                createdAtIso = "${created}T09:00:00Z",
                isDemo = true
            )
        )
    }

    fun sampleBudgets(): List<BudgetEntity> = listOf(
        BudgetEntity(categoryKey = "Snacks & Drinks", limitAmountIdr = 120_000L),
        BudgetEntity(categoryKey = "School & Books", limitAmountIdr = 150_000L),
        BudgetEntity(categoryKey = "Transport", limitAmountIdr = 100_000L)
    )

    fun sampleDebts(today: LocalDate = LocalDate.now(), context: Context? = null): List<DebtEntity> {
        val created = today.minusDays(1).toString()
        return listOf(
            DebtEntity(
                id = "demo-debt-1",
                kind = "receivable",
                personName = "Raka",
                amountIdr = 20_000L,
                note = resolveText(context, R.string.demo_debt_1_note, "Lunch split (Sample)"),
                dueDateIso = today.plusDays(5).toString(),
                settled = false,
                createdAtIso = "${created}T12:00:00Z",
                isDemo = true
            )
        )
    }

    /**
     * Seeds default wallet, missions, and starter demo records strictly once on first launch
     * when [alreadySeeded] is false. Language switches or subsequent initializations when
     * [alreadySeeded] is true MUST NEVER alter existing Room financial records.
     */
    suspend fun seedInitialVaultIfFirstRun(
        dao: DompetDao,
        alreadySeeded: Boolean,
        context: Context? = null,
        today: LocalDate = LocalDate.now(),
        onSeedCompleted: suspend () -> Unit = {}
    ): Boolean {
        if (dao.getWalletsOnce().isEmpty()) {
            dao.upsertWallet(defaultWallet())
        }
        if (dao.getMissionsOnce().isEmpty()) {
            dao.upsertMissions(defaultMissions())
        }
        if (!alreadySeeded) {
            dao.upsertTransactions(sampleTransactions(today = today, context = context))
            dao.upsertGoals(sampleGoals(today = today, context = context))
            dao.upsertBudgets(sampleBudgets())
            dao.upsertDebts(sampleDebts(today = today, context = context))
            onSeedCompleted()
            return true
        }
        return false
    }
}
