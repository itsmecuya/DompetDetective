package com.dompetdetective.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
interface DompetDao {
    // Wallets & Transfers
    @Query("SELECT * FROM wallets ORDER BY isDefault DESC, createdAtIso ASC")
    fun observeWallets(): Flow<List<WalletAccountEntity>>

    @Query("SELECT * FROM wallets ORDER BY isDefault DESC, createdAtIso ASC")
    suspend fun getWalletsOnce(): List<WalletAccountEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWallet(wallet: WalletAccountEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWallets(wallets: List<WalletAccountEntity>)

    @Query("DELETE FROM wallets WHERE id = :id AND isDefault = 0")
    suspend fun deleteNonDefaultWallet(id: String)

    @Query("SELECT * FROM wallet_transfers ORDER BY dateIso DESC, createdAtIso DESC")
    fun observeTransfers(): Flow<List<WalletTransferEntity>>

    @Query("SELECT * FROM wallet_transfers ORDER BY dateIso DESC, createdAtIso DESC")
    suspend fun getTransfersOnce(): List<WalletTransferEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransfer(transfer: WalletTransferEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransfers(transfers: List<WalletTransferEntity>)

    // Transactions
    @Query("SELECT * FROM transactions ORDER BY dateIso DESC, createdAtIso DESC")
    fun observeTransactions(): Flow<List<TransactionEntity>>

    @Query("SELECT * FROM transactions ORDER BY dateIso DESC, createdAtIso DESC")
    suspend fun getTransactionsOnce(): List<TransactionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTransaction(tx: TransactionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTransactions(txs: List<TransactionEntity>)

    @Query("DELETE FROM transactions WHERE id = :id")
    suspend fun deleteTransactionById(id: String)

    @Query("DELETE FROM transactions WHERE isDemo = 1")
    suspend fun deleteDemoTransactions()

    // Savings Goals
    @Query("SELECT * FROM savings_goals ORDER BY createdAtIso DESC")
    fun observeGoals(): Flow<List<SavingsGoalEntity>>

    @Query("SELECT * FROM savings_goals ORDER BY createdAtIso DESC")
    suspend fun getGoalsOnce(): List<SavingsGoalEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertGoal(goal: SavingsGoalEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertGoals(goals: List<SavingsGoalEntity>)

    @Query("UPDATE savings_goals SET currentAmountIdr = currentAmountIdr + :deltaIdr WHERE id = :goalId")
    suspend fun addToGoalSavings(goalId: String, deltaIdr: Long)

    @Query("DELETE FROM savings_goals WHERE id = :id")
    suspend fun deleteGoalById(id: String)

    @Query("DELETE FROM savings_goals WHERE isDemo = 1")
    suspend fun deleteDemoGoals()

    // Budgets
    @Query("SELECT * FROM budgets ORDER BY categoryKey ASC")
    fun observeBudgets(): Flow<List<BudgetEntity>>

    @Query("SELECT * FROM budgets ORDER BY categoryKey ASC")
    suspend fun getBudgetsOnce(): List<BudgetEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBudget(budget: BudgetEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBudgets(budgets: List<BudgetEntity>)

    // Debts & Receivables
    @Query("SELECT * FROM debts ORDER BY settled ASC, createdAtIso DESC")
    fun observeDebts(): Flow<List<DebtEntity>>

    @Query("SELECT * FROM debts ORDER BY settled ASC, createdAtIso DESC")
    suspend fun getDebtsOnce(): List<DebtEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDebt(debt: DebtEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDebts(debts: List<DebtEntity>)

    @Query("UPDATE debts SET settled = NOT settled WHERE id = :id")
    suspend fun toggleDebtSettled(id: String)

    @Query("DELETE FROM debts WHERE id = :id")
    suspend fun deleteDebtById(id: String)

    @Query("DELETE FROM debts WHERE isDemo = 1")
    suspend fun deleteDemoDebts()

    // Missions
    @Query("SELECT * FROM missions")
    fun observeMissions(): Flow<List<MissionEntity>>

    @Query("SELECT * FROM missions")
    suspend fun getMissionsOnce(): List<MissionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMissions(missions: List<MissionEntity>)

    @Query("UPDATE missions SET progressCount = :progress, completed = :completed, claimed = :claimed WHERE id = :id")
    suspend fun updateMissionState(id: String, progress: Int, completed: Boolean, claimed: Boolean)

    @Query(
        """
        UPDATE missions
        SET claimed = 1
        WHERE id = :id
          AND completed = 1
          AND claimed = 0
          AND progressCount >= targetCount
          AND targetCount > 0
          AND xpReward > 0
        """
    )
    suspend fun claimCompletedMissionAtomically(id: String): Int

    @Query("UPDATE missions SET claimed = 0 WHERE id = :id AND claimed = 1")
    suspend fun revertMissionClaimAtomically(id: String): Int

    @Query("DELETE FROM wallets")
    suspend fun clearAllWallets()

    @Query("DELETE FROM wallet_transfers")
    suspend fun clearAllTransfers()

    @Query("DELETE FROM transactions")
    suspend fun clearAllTransactions()

    @Query("DELETE FROM savings_goals")
    suspend fun clearAllGoals()

    @Query("DELETE FROM budgets")
    suspend fun clearAllBudgets()

    @Query("DELETE FROM debts")
    suspend fun clearAllDebts()

    @Query("DELETE FROM missions")
    suspend fun clearAllMissions()

    @Transaction
    suspend fun clearDemoRecordsAtomically() {
        deleteDemoTransactions()
        deleteDemoGoals()
        deleteDemoDebts()
    }

    @Transaction
    suspend fun wipeAllFinancialTablesAtomically(defaultWallet: WalletAccountEntity, defaultMissions: List<MissionEntity>) {
        clearAllTransfers()
        clearAllTransactions()
        clearAllGoals()
        clearAllBudgets()
        clearAllDebts()
        clearAllWallets()
        clearAllMissions()
        upsertWallet(defaultWallet)
        upsertMissions(defaultMissions)
    }

    @Transaction
    suspend fun restoreSnapshotAtomically(
        wallets: List<WalletAccountEntity>,
        transfers: List<WalletTransferEntity>,
        transactions: List<TransactionEntity>,
        goals: List<SavingsGoalEntity>,
        budgets: List<BudgetEntity>,
        debts: List<DebtEntity>,
        missions: List<MissionEntity>
    ) {
        clearAllTransfers()
        clearAllTransactions()
        clearAllGoals()
        clearAllBudgets()
        clearAllDebts()
        clearAllWallets()
        clearAllMissions()

        upsertWallets(wallets)
        insertTransfers(transfers)
        upsertTransactions(transactions)
        upsertGoals(goals)
        upsertBudgets(budgets)
        upsertDebts(debts)
        upsertMissions(missions)
    }

    @Transaction
    suspend fun mergeSnapshotAtomically(
        wallets: List<WalletAccountEntity>,
        transfers: List<WalletTransferEntity>,
        transactions: List<TransactionEntity>,
        goals: List<SavingsGoalEntity>,
        budgets: List<BudgetEntity>,
        debts: List<DebtEntity>,
        missions: List<MissionEntity>
    ) {
        upsertWallets(wallets)
        insertTransfers(transfers)
        upsertTransactions(transactions)
        upsertGoals(goals)
        upsertBudgets(budgets)
        upsertDebts(debts)
        upsertMissions(missions)
    }
}
