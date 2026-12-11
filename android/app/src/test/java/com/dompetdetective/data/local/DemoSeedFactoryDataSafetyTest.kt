package com.dompetdetective.data.local

import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.i18n.SupportedAppLanguage
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class DemoSeedFactoryDataSafetyTest {

    private class RecordingFakeDompetDao(
        initialWallets: List<WalletAccountEntity> = emptyList(),
        initialTransfers: List<WalletTransferEntity> = emptyList(),
        initialTransactions: List<TransactionEntity> = emptyList(),
        initialGoals: List<SavingsGoalEntity> = emptyList(),
        initialBudgets: List<BudgetEntity> = emptyList(),
        initialDebts: List<DebtEntity> = emptyList(),
        initialMissions: List<MissionEntity> = emptyList()
    ) : DompetDao {
        private val walletsState = MutableStateFlow(initialWallets)
        private val transfersState = MutableStateFlow(initialTransfers)
        private val transactionsState = MutableStateFlow(initialTransactions)
        private val goalsState = MutableStateFlow(initialGoals)
        private val budgetsState = MutableStateFlow(initialBudgets)
        private val debtsState = MutableStateFlow(initialDebts)
        private val missionsState = MutableStateFlow(initialMissions)

        var walletWrites = 0
        var transferWrites = 0
        var transactionWrites = 0
        var goalWrites = 0
        var budgetWrites = 0
        var debtWrites = 0
        var missionWrites = 0
        var deleteOrClearCalls = 0

        val totalMutationCount: Int
            get() = walletWrites + transferWrites + transactionWrites +
                goalWrites + budgetWrites + debtWrites + missionWrites + deleteOrClearCalls

        override fun observeWallets(): Flow<List<WalletAccountEntity>> = walletsState
        override suspend fun getWalletsOnce(): List<WalletAccountEntity> = walletsState.value
        override suspend fun upsertWallet(wallet: WalletAccountEntity) {
            walletWrites++
            walletsState.value = walletsState.value.filterNot { it.id == wallet.id } + wallet
        }
        override suspend fun upsertWallets(wallets: List<WalletAccountEntity>) {
            walletWrites += wallets.size
            val ids = wallets.map { it.id }.toSet()
            walletsState.value = walletsState.value.filterNot { it.id in ids } + wallets
        }
        override suspend fun deleteNonDefaultWallet(id: String) {
            deleteOrClearCalls++
            walletsState.value = walletsState.value.filterNot { it.id == id && !it.isDefault }
        }

        override fun observeTransfers(): Flow<List<WalletTransferEntity>> = transfersState
        override suspend fun getTransfersOnce(): List<WalletTransferEntity> = transfersState.value
        override suspend fun insertTransfer(transfer: WalletTransferEntity) {
            transferWrites++
            transfersState.value = transfersState.value + transfer
        }
        override suspend fun insertTransfers(transfers: List<WalletTransferEntity>) {
            transferWrites += transfers.size
            transfersState.value = transfersState.value + transfers
        }

        override fun observeTransactions(): Flow<List<TransactionEntity>> = transactionsState
        override suspend fun getTransactionsOnce(): List<TransactionEntity> = transactionsState.value
        override suspend fun upsertTransaction(tx: TransactionEntity) {
            transactionWrites++
            transactionsState.value = transactionsState.value.filterNot { it.id == tx.id } + tx
        }
        override suspend fun upsertTransactions(txs: List<TransactionEntity>) {
            transactionWrites += txs.size
            val ids = txs.map { it.id }.toSet()
            transactionsState.value = transactionsState.value.filterNot { it.id in ids } + txs
        }
        override suspend fun deleteTransactionById(id: String) {
            deleteOrClearCalls++
            transactionsState.value = transactionsState.value.filterNot { it.id == id }
        }
        override suspend fun deleteDemoTransactions() {
            deleteOrClearCalls++
            transactionsState.value = transactionsState.value.filterNot { it.isDemo }
        }

        override fun observeGoals(): Flow<List<SavingsGoalEntity>> = goalsState
        override suspend fun getGoalsOnce(): List<SavingsGoalEntity> = goalsState.value
        override suspend fun upsertGoal(goal: SavingsGoalEntity) {
            goalWrites++
            goalsState.value = goalsState.value.filterNot { it.id == goal.id } + goal
        }
        override suspend fun upsertGoals(goals: List<SavingsGoalEntity>) {
            goalWrites += goals.size
            val ids = goals.map { it.id }.toSet()
            goalsState.value = goalsState.value.filterNot { it.id in ids } + goals
        }
        override suspend fun addToGoalSavings(goalId: String, deltaIdr: Long) {
            goalWrites++
            goalsState.value = goalsState.value.map {
                if (it.id == goalId) it.copy(currentAmountIdr = it.currentAmountIdr + deltaIdr) else it
            }
        }
        override suspend fun deleteGoalById(id: String) {
            deleteOrClearCalls++
            goalsState.value = goalsState.value.filterNot { it.id == id }
        }
        override suspend fun deleteDemoGoals() {
            deleteOrClearCalls++
            goalsState.value = goalsState.value.filterNot { it.isDemo }
        }

        override fun observeBudgets(): Flow<List<BudgetEntity>> = budgetsState
        override suspend fun getBudgetsOnce(): List<BudgetEntity> = budgetsState.value
        override suspend fun upsertBudget(budget: BudgetEntity) {
            budgetWrites++
            budgetsState.value = budgetsState.value.filterNot { it.categoryKey == budget.categoryKey } + budget
        }
        override suspend fun upsertBudgets(budgets: List<BudgetEntity>) {
            budgetWrites += budgets.size
            val keys = budgets.map { it.categoryKey }.toSet()
            budgetsState.value = budgetsState.value.filterNot { it.categoryKey in keys } + budgets
        }

        override fun observeDebts(): Flow<List<DebtEntity>> = debtsState
        override suspend fun getDebtsOnce(): List<DebtEntity> = debtsState.value
        override suspend fun upsertDebt(debt: DebtEntity) {
            debtWrites++
            debtsState.value = debtsState.value.filterNot { it.id == debt.id } + debt
        }
        override suspend fun upsertDebts(debts: List<DebtEntity>) {
            debtWrites += debts.size
            val ids = debts.map { it.id }.toSet()
            debtsState.value = debtsState.value.filterNot { it.id in ids } + debts
        }
        override suspend fun toggleDebtSettled(id: String) {
            debtWrites++
            debtsState.value = debtsState.value.map {
                if (it.id == id) it.copy(settled = !it.settled) else it
            }
        }
        override suspend fun deleteDebtById(id: String) {
            deleteOrClearCalls++
            debtsState.value = debtsState.value.filterNot { it.id == id }
        }
        override suspend fun deleteDemoDebts() {
            deleteOrClearCalls++
            debtsState.value = debtsState.value.filterNot { it.isDemo }
        }

        override fun observeMissions(): Flow<List<MissionEntity>> = missionsState
        override suspend fun getMissionsOnce(): List<MissionEntity> = missionsState.value
        override suspend fun upsertMissions(missions: List<MissionEntity>) {
            missionWrites += missions.size
            val ids = missions.map { it.id }.toSet()
            missionsState.value = missionsState.value.filterNot { it.id in ids } + missions
        }
        override suspend fun updateMissionState(id: String, progress: Int, completed: Boolean, claimed: Boolean) {
            missionWrites++
            missionsState.value = missionsState.value.map {
                if (it.id == id) it.copy(progressCount = progress, completed = completed, claimed = claimed) else it
            }
        }
        override suspend fun claimCompletedMissionAtomically(id: String): Int {
            var updated = 0
            missionsState.value = missionsState.value.map { m ->
                if (
                    m.id == id &&
                    m.completed &&
                    !m.claimed &&
                    m.progressCount >= m.targetCount &&
                    m.targetCount > 0 &&
                    m.xpReward > 0
                ) {
                    updated = 1
                    missionWrites++
                    m.copy(claimed = true)
                } else {
                    m
                }
            }
            return updated
        }
        override suspend fun revertMissionClaimAtomically(id: String): Int {
            var reverted = 0
            missionsState.value = missionsState.value.map { m ->
                if (m.id == id && m.claimed) {
                    reverted = 1
                    missionWrites++
                    m.copy(claimed = false)
                } else {
                    m
                }
            }
            return reverted
        }

        override suspend fun clearAllWallets() { deleteOrClearCalls++; walletsState.value = emptyList() }
        override suspend fun clearAllTransfers() { deleteOrClearCalls++; transfersState.value = emptyList() }
        override suspend fun clearAllTransactions() { deleteOrClearCalls++; transactionsState.value = emptyList() }
        override suspend fun clearAllGoals() { deleteOrClearCalls++; goalsState.value = emptyList() }
        override suspend fun clearAllBudgets() { deleteOrClearCalls++; budgetsState.value = emptyList() }
        override suspend fun clearAllDebts() { deleteOrClearCalls++; debtsState.value = emptyList() }
        override suspend fun clearAllMissions() { deleteOrClearCalls++; missionsState.value = emptyList() }
    }

    @Test
    fun seedInitialVaultIfFirstRun_seedsStarterDataOnceWhenNotInitialized() = runBlocking {
        val dao = RecordingFakeDompetDao()
        var markedSeeded = false

        val didSeed = DemoSeedFactory.seedInitialVaultIfFirstRun(
            dao = dao,
            alreadySeeded = false,
            context = null,
            today = LocalDate.of(2026, 12, 1),
            onSeedCompleted = { markedSeeded = true }
        )

        assertTrue(didSeed)
        assertTrue(markedSeeded)
        assertEquals(1, dao.getWalletsOnce().size)
        assertEquals(5, dao.getMissionsOnce().size)
        assertEquals(6, dao.getTransactionsOnce().size)
        assertEquals(2, dao.getGoalsOnce().size)
        assertEquals(3, dao.getBudgetsOnce().size)
        assertEquals(1, dao.getDebtsOnce().size)
    }

    @Test
    fun existingFinancialRecords_remainUntouchedAcrossReinitializationAndLanguageSwitches() = runBlocking {
        val editedDemoTx = TransactionEntity(
            id = "demo-tx-1",
            type = "income",
            amountIdr = 425_000L,
            categoryKey = "Allowance",
            note = "User edited allowance note",
            dateIso = "2026-11-28",
            isNeed = null,
            createdAtIso = "2026-11-28T08:00:00Z",
            isDemo = true
        )
        val userRealTx = TransactionEntity(
            id = "tx-real-1",
            type = "expense",
            amountIdr = 75_000L,
            categoryKey = "Food & Meals",
            note = "Nasi goreng malam",
            dateIso = "2026-12-01",
            isNeed = true,
            createdAtIso = "2026-12-01T19:00:00Z",
            isDemo = false
        )
        val editedDemoGoal = SavingsGoalEntity(
            id = "demo-goal-1",
            name = "Custom ANC Headphones",
            targetAmountIdr = 900_000L,
            currentAmountIdr = 350_000L,
            targetDateIso = "2027-01-15",
            iconKey = "headphones",
            createdAtIso = "2026-11-25T09:00:00Z",
            isDemo = true
        )
        val editedDemoDebt = DebtEntity(
            id = "demo-debt-1",
            kind = "receivable",
            personName = "Raka",
            amountIdr = 55_000L,
            note = "Edited coffee + lunch split",
            dueDateIso = "2026-12-10",
            settled = false,
            createdAtIso = "2026-11-30T12:00:00Z",
            isDemo = true
        )
        val customWallet = WalletAccountEntity(
            id = TransactionEntity.DEFAULT_WALLET_ID,
            name = "Dompet Utama Pribadi",
            initialBalanceIdr = 500_000L,
            createdAtIso = "2026-11-20",
            isDefault = true
        )

        val dao = RecordingFakeDompetDao(
            initialWallets = listOf(customWallet),
            initialTransactions = listOf(editedDemoTx, userRealTx),
            initialGoals = listOf(editedDemoGoal),
            initialBudgets = DemoSeedFactory.sampleBudgets(),
            initialDebts = listOf(editedDemoDebt),
            initialMissions = DemoSeedFactory.defaultMissions()
        )

        // Simulate multiple language switches (English -> Indonesian -> Auto) and re-initialization
        val resolvedLangs = listOf(
            LocaleManager.resolveEffectiveLanguageFromTags("en", null, listOf("id-ID")),
            LocaleManager.resolveEffectiveLanguageFromTags("id", null, listOf("en-US")),
            LocaleManager.resolveEffectiveLanguageFromTags(LocaleManager.PREF_AUTO, null, listOf("in-ID"))
        )
        assertEquals(
            listOf(SupportedAppLanguage.ENGLISH, SupportedAppLanguage.INDONESIAN, SupportedAppLanguage.INDONESIAN),
            resolvedLangs
        )

        var seedCallbackInvoked = false
        val didSeedAgain = DemoSeedFactory.seedInitialVaultIfFirstRun(
            dao = dao,
            alreadySeeded = true,
            context = null,
            onSeedCompleted = { seedCallbackInvoked = true }
        )

        assertFalse(didSeedAgain)
        assertFalse(seedCallbackInvoked)
        assertEquals(0, dao.totalMutationCount)
        assertEquals(listOf(editedDemoTx, userRealTx), dao.getTransactionsOnce())
        assertEquals(listOf(editedDemoGoal), dao.getGoalsOnce())
        assertEquals(listOf(editedDemoDebt), dao.getDebtsOnce())
        assertEquals(listOf(customWallet), dao.getWalletsOnce())
    }

    @Test
    fun demoSeedFactory_exposesNoLocaleMutationMethods() {
        val methodNames = DemoSeedFactory::class.java.declaredMethods.map { it.name }
        assertTrue(methodNames.none { it.startsWith("localizeUntouchedDemo") })
    }
}
