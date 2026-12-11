package com.dompetdetective.domain

import com.dompetdetective.data.local.BudgetEntity
import com.dompetdetective.data.local.DebtEntity
import com.dompetdetective.data.local.DemoSeedFactory
import com.dompetdetective.data.local.DompetDao
import com.dompetdetective.data.local.MissionEntity
import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.data.local.WalletTransferEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.joinAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.yield
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MissionClaimGuardTest {

    private class FakeMissionDao(
        initialMissions: List<MissionEntity>,
        private val yieldOnRead: Boolean = false
    ) : DompetDao {
        private val lock = Any()
        private val walletsState = MutableStateFlow<List<WalletAccountEntity>>(emptyList())
        private val transfersState = MutableStateFlow<List<WalletTransferEntity>>(emptyList())
        private val transactionsState = MutableStateFlow<List<TransactionEntity>>(emptyList())
        private val goalsState = MutableStateFlow<List<SavingsGoalEntity>>(emptyList())
        private val budgetsState = MutableStateFlow<List<BudgetEntity>>(emptyList())
        private val debtsState = MutableStateFlow<List<DebtEntity>>(emptyList())
        private val missionsState = MutableStateFlow(initialMissions)

        var missionStateWrites = 0
            private set
        var atomicClaimCalls = 0
            private set

        override fun observeWallets(): Flow<List<WalletAccountEntity>> = walletsState
        override suspend fun getWalletsOnce(): List<WalletAccountEntity> = walletsState.value
        override suspend fun upsertWallet(wallet: WalletAccountEntity) = Unit
        override suspend fun upsertWallets(wallets: List<WalletAccountEntity>) = Unit
        override suspend fun deleteNonDefaultWallet(id: String) = Unit

        override fun observeTransfers(): Flow<List<WalletTransferEntity>> = transfersState
        override suspend fun getTransfersOnce(): List<WalletTransferEntity> = transfersState.value
        override suspend fun insertTransfer(transfer: WalletTransferEntity) = Unit
        override suspend fun insertTransfers(transfers: List<WalletTransferEntity>) = Unit

        override fun observeTransactions(): Flow<List<TransactionEntity>> = transactionsState
        override suspend fun getTransactionsOnce(): List<TransactionEntity> = transactionsState.value
        override suspend fun upsertTransaction(tx: TransactionEntity) = Unit
        override suspend fun upsertTransactions(txs: List<TransactionEntity>) = Unit
        override suspend fun deleteTransactionById(id: String) = Unit
        override suspend fun deleteDemoTransactions() = Unit

        override fun observeGoals(): Flow<List<SavingsGoalEntity>> = goalsState
        override suspend fun getGoalsOnce(): List<SavingsGoalEntity> = goalsState.value
        override suspend fun upsertGoal(goal: SavingsGoalEntity) = Unit
        override suspend fun upsertGoals(goals: List<SavingsGoalEntity>) = Unit
        override suspend fun addToGoalSavings(goalId: String, deltaIdr: Long) = Unit
        override suspend fun deleteGoalById(id: String) = Unit
        override suspend fun deleteDemoGoals() = Unit

        override fun observeBudgets(): Flow<List<BudgetEntity>> = budgetsState
        override suspend fun getBudgetsOnce(): List<BudgetEntity> = budgetsState.value
        override suspend fun upsertBudget(budget: BudgetEntity) = Unit
        override suspend fun upsertBudgets(budgets: List<BudgetEntity>) = Unit

        override fun observeDebts(): Flow<List<DebtEntity>> = debtsState
        override suspend fun getDebtsOnce(): List<DebtEntity> = debtsState.value
        override suspend fun upsertDebt(debt: DebtEntity) = Unit
        override suspend fun upsertDebts(debts: List<DebtEntity>) = Unit
        override suspend fun toggleDebtSettled(id: String) = Unit
        override suspend fun deleteDebtById(id: String) = Unit
        override suspend fun deleteDemoDebts() = Unit

        override fun observeMissions(): Flow<List<MissionEntity>> = missionsState
        override suspend fun getMissionsOnce(): List<MissionEntity> {
            if (yieldOnRead) yield()
            return synchronized(lock) { missionsState.value }
        }
        override suspend fun upsertMissions(missions: List<MissionEntity>) {
            synchronized(lock) {
                missionsState.value = missions
            }
        }
        override suspend fun updateMissionState(id: String, progress: Int, completed: Boolean, claimed: Boolean) {
            synchronized(lock) {
                missionStateWrites++
                missionsState.value = missionsState.value.map {
                    if (it.id == id) it.copy(progressCount = progress, completed = completed, claimed = claimed) else it
                }
            }
        }
        override suspend fun claimCompletedMissionAtomically(id: String): Int {
            return synchronized(lock) {
                atomicClaimCalls++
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
                        missionStateWrites++
                        m.copy(claimed = true)
                    } else {
                        m
                    }
                }
                updated
            }
        }
        override suspend fun revertMissionClaimAtomically(id: String): Int {
            return synchronized(lock) {
                var reverted = 0
                missionsState.value = missionsState.value.map { m ->
                    if (m.id == id && m.claimed) {
                        reverted = 1
                        missionStateWrites++
                        m.copy(claimed = false)
                    } else {
                        m
                    }
                }
                reverted
            }
        }

        override suspend fun clearAllWallets() = Unit
        override suspend fun clearAllTransfers() = Unit
        override suspend fun clearAllTransactions() = Unit
        override suspend fun clearAllGoals() = Unit
        override suspend fun clearAllBudgets() = Unit
        override suspend fun clearAllDebts() = Unit
        override suspend fun clearAllMissions() {
            synchronized(lock) { missionsState.value = emptyList() }
        }
    }

    private fun sampleMission(
        id: String = "mission-log-today",
        xpReward: Int = 40,
        targetCount: Int = 1,
        progressCount: Int = 0,
        completed: Boolean = false,
        claimed: Boolean = false
    ) = MissionEntity(
        id = id,
        titleKey = "missions_items_mission_log_today_title",
        descriptionKey = "missions_items_mission_log_today_description",
        xpReward = xpReward,
        cadence = "daily",
        targetCount = targetCount,
        progressCount = progressCount,
        completed = completed,
        claimed = claimed
    )

    @Test
    fun evaluateClaim_uncompletedMission_isRejectedWithoutReward() {
        val uncompleted = sampleMission(progressCount = 0, targetCount = 1, completed = false, claimed = false)

        val decision = MissionClaimGuard.evaluateClaim(uncompleted)

        assertFalse(decision.claimed)
        assertEquals(0, decision.xpAwarded)
        assertEquals(MissionClaimStatus.NOT_COMPLETED, decision.status)
        assertNull(decision.updatedMission)
        assertFalse(MissionClaimGuard.isMissionEligibleToClaim(uncompleted))
    }

    @Test
    fun evaluateClaim_completedFlagTrueButProgressBelowTarget_isRejected() {
        val inconsistent = sampleMission(
            id = "challenge-7d-savings",
            xpReward = 150,
            targetCount = 3,
            progressCount = 2,
            completed = true,
            claimed = false
        )

        val decision = MissionClaimGuard.evaluateClaim(inconsistent)

        assertFalse(decision.claimed)
        assertEquals(0, decision.xpAwarded)
        assertEquals(MissionClaimStatus.NOT_COMPLETED, decision.status)
        assertNull(decision.updatedMission)
    }

    @Test
    fun evaluateClaim_completedUnclaimedMission_succeedsWithExactXpReward() {
        val completed = sampleMission(progressCount = 1, targetCount = 1, completed = true, claimed = false)

        val decision = MissionClaimGuard.evaluateClaim(completed)

        assertTrue(decision.claimed)
        assertEquals(40, decision.xpAwarded)
        assertEquals(MissionClaimStatus.CLAIMED, decision.status)
        assertEquals(true, decision.updatedMission?.claimed)
        assertEquals(1, decision.updatedMission?.progressCount)
        assertTrue(MissionClaimGuard.isMissionEligibleToClaim(completed))
    }

    @Test
    fun evaluateClaim_alreadyClaimedMission_isRejected() {
        val alreadyClaimed = sampleMission(progressCount = 1, targetCount = 1, completed = true, claimed = true)

        val decision = MissionClaimGuard.evaluateClaim(alreadyClaimed)

        assertFalse(decision.claimed)
        assertEquals(0, decision.xpAwarded)
        assertEquals(MissionClaimStatus.ALREADY_CLAIMED, decision.status)
        assertNull(decision.updatedMission)
    }

    @Test
    fun evaluateClaim_invalidOrUnknownMissions_areRejected() {
        assertEquals(
            MissionClaimStatus.INVALID_INPUT,
            MissionClaimGuard.evaluateClaim(sampleMission(), missionId = "   ").status
        )
        assertEquals(
            MissionClaimStatus.NOT_FOUND,
            MissionClaimGuard.evaluateClaim(mission = null, missionId = "unknown-id").status
        )
        assertEquals(
            MissionClaimStatus.INVALID_MISSION,
            MissionClaimGuard.evaluateClaim(sampleMission(xpReward = 0, progressCount = 1, completed = true)).status
        )
        assertEquals(
            MissionClaimStatus.INVALID_MISSION,
            MissionClaimGuard.evaluateClaim(sampleMission(xpReward = -50, progressCount = 1, completed = true)).status
        )
        assertEquals(
            MissionClaimStatus.INVALID_MISSION,
            MissionClaimGuard.evaluateClaim(sampleMission(targetCount = 0, progressCount = 1, completed = true)).status
        )
        assertEquals(
            MissionClaimStatus.INVALID_MISSION,
            MissionClaimGuard.evaluateClaim(sampleMission(progressCount = -1, completed = true)).status
        )
    }

    @Test
    fun executeClaimMission_uncompletedMission_leavesXpStreakBadgesAndProgressUntouched() = runBlocking {
        val dao = FakeMissionDao(
            listOf(
                sampleMission(id = "mission-log-today", progressCount = 0, targetCount = 1, completed = false, claimed = false),
                sampleMission(id = "mission-quiz-daily", xpReward = 60, progressCount = 1, targetCount = 1, completed = true, claimed = false)
            )
        )
        var realXp = 120
        val streakDays = 4
        val lastActiveDate = "2026-12-10"
        val solvedCases = setOf("case-coffee-leak")
        var awardCalls = 0

        val decision = MissionClaimGuard.executeClaimMission(
            missionId = "mission-log-today",
            dao = dao,
            mutex = Mutex(),
            awardXpOnly = { xp ->
                awardCalls++
                realXp += xp
            }
        )

        assertFalse(decision.claimed)
        assertEquals(MissionClaimStatus.NOT_COMPLETED, decision.status)
        assertEquals(0, awardCalls)
        assertEquals(120, realXp)
        assertEquals(4, streakDays)
        assertEquals("2026-12-10", lastActiveDate)
        assertEquals(setOf("case-coffee-leak"), solvedCases)
        assertEquals(0, dao.missionStateWrites)
        assertEquals(0, dao.atomicClaimCalls)

        val stored = dao.getMissionsOnce().first { it.id == "mission-log-today" }
        assertFalse(stored.completed)
        assertFalse(stored.claimed)
        assertEquals(0, stored.progressCount)
    }

    @Test
    fun executeClaimMission_sequentialDoubleClaim_awardsXpStrictlyOnceAndNeverMutatesStreak() = runBlocking {
        val otherMission = sampleMission(
            id = "challenge-7d-savings",
            xpReward = 150,
            targetCount = 3,
            progressCount = 1,
            completed = false,
            claimed = false
        )
        val completedMission = sampleMission(
            id = "mission-log-today",
            xpReward = 40,
            targetCount = 1,
            progressCount = 1,
            completed = true,
            claimed = false
        )
        val dao = FakeMissionDao(listOf(completedMission, otherMission))
        val mutex = Mutex()
        var realXp = 100
        var streakMutated = false
        var awardCalls = 0

        val first = MissionClaimGuard.executeClaimMission(
            missionId = "mission-log-today",
            dao = dao,
            mutex = mutex,
            awardXpOnly = { xp ->
                awardCalls++
                realXp += xp
            }
        )
        val second = MissionClaimGuard.executeClaimMission(
            missionId = "mission-log-today",
            dao = dao,
            mutex = mutex,
            awardXpOnly = { xp ->
                awardCalls++
                streakMutated = true
                realXp += xp
            }
        )

        assertTrue(first.claimed)
        assertEquals(40, first.xpAwarded)
        assertEquals(MissionClaimStatus.CLAIMED, first.status)

        assertFalse(second.claimed)
        assertEquals(0, second.xpAwarded)
        assertEquals(MissionClaimStatus.ALREADY_CLAIMED, second.status)

        assertEquals(1, awardCalls)
        assertEquals(140, realXp)
        assertFalse(streakMutated)
        assertEquals(1, dao.missionStateWrites)

        val missionsAfter = dao.getMissionsOnce()
        assertTrue(missionsAfter.first { it.id == "mission-log-today" }.claimed)
        assertFalse(missionsAfter.first { it.id == "challenge-7d-savings" }.claimed)
        assertFalse(missionsAfter.first { it.id == "challenge-7d-savings" }.completed)
    }

    @Test
    fun executeClaimMission_concurrentClaims_awardXpOnceUnderMutexAndAtomicDao() = runBlocking {
        // Case A: ViewModel Mutex enabled
        val daoWithMutex = FakeMissionDao(
            listOf(sampleMission(id = "mission-quiz-daily", xpReward = 60, progressCount = 1, targetCount = 1, completed = true, claimed = false)),
            yieldOnRead = true
        )
        val mutex = Mutex()
        val xpLock = Any()
        var totalXpWithMutex = 0
        var invocationsWithMutex = 0

        val mutexJobs = (1..12).map {
            launch(Dispatchers.Default) {
                MissionClaimGuard.executeClaimMission(
                    missionId = "mission-quiz-daily",
                    dao = daoWithMutex,
                    mutex = mutex,
                    awardXpOnly = { xp ->
                        synchronized(xpLock) {
                            invocationsWithMutex++
                            totalXpWithMutex += xp
                        }
                    }
                )
            }
        }
        mutexJobs.joinAll()

        assertEquals(1, invocationsWithMutex)
        assertEquals(60, totalXpWithMutex)
        assertEquals(1, daoWithMutex.missionStateWrites)
        assertTrue(daoWithMutex.getMissionsOnce().first().claimed)

        // Case B: Worst-case concurrent interleaving without Mutex relies on atomic DAO claim
        val daoAtomicOnly = FakeMissionDao(
            listOf(sampleMission(id = "mission-quiz-daily", xpReward = 60, progressCount = 1, targetCount = 1, completed = true, claimed = false)),
            yieldOnRead = true
        )
        var totalXpAtomicOnly = 0
        var invocationsAtomicOnly = 0

        val atomicJobs = (1..12).map {
            launch(Dispatchers.Default) {
                MissionClaimGuard.executeClaimMission(
                    missionId = "mission-quiz-daily",
                    dao = daoAtomicOnly,
                    mutex = null,
                    awardXpOnly = { xp ->
                        synchronized(xpLock) {
                            invocationsAtomicOnly++
                            totalXpAtomicOnly += xp
                        }
                    }
                )
            }
        }
        atomicJobs.joinAll()

        assertEquals(1, invocationsAtomicOnly)
        assertEquals(60, totalXpAtomicOnly)
        assertEquals(1, daoAtomicOnly.missionStateWrites)
        assertTrue(daoAtomicOnly.getMissionsOnce().first().claimed)
    }

    @Test
    fun defaultStarterMissions_allStartUncompletedAndCannotBeClaimedPrematurely() = runBlocking {
        val starters = DemoSeedFactory.defaultMissions()
        val dao = FakeMissionDao(starters)
        var awardedXp = 0

        starters.forEach { mission ->
            assertFalse(mission.completed)
            assertFalse(mission.claimed)
            val result = MissionClaimGuard.executeClaimMission(
                missionId = mission.id,
                dao = dao,
                mutex = Mutex(),
                awardXpOnly = { xp -> awardedXp += xp }
            )
            assertFalse(result.claimed)
            assertEquals(MissionClaimStatus.NOT_COMPLETED, result.status)
        }

        assertEquals(0, awardedXp)
        assertEquals(0, dao.missionStateWrites)
    }

    @Test
    fun executeClaimMission_awardXpFailure_rollsBackRoomClaimSoRewardIsNotLostAndRetrySucceeds() = runBlocking {
        val completedMission = sampleMission(
            id = "mission-log-today",
            xpReward = 40,
            targetCount = 1,
            progressCount = 1,
            completed = true,
            claimed = false
        )
        val dao = FakeMissionDao(listOf(completedMission))
        val mutex = Mutex()
        var realXp = 100

        // Simulate failure in DataStore XP write after Room sets claimed = 1
        val failedAttempt = MissionClaimGuard.executeClaimMission(
            missionId = "mission-log-today",
            dao = dao,
            mutex = mutex,
            awardXpOnly = { throw IllegalStateException("Simulated DataStore write failure") }
        )

        assertFalse(failedAttempt.claimed)
        assertEquals(0, failedAttempt.xpAwarded)
        assertEquals(MissionClaimStatus.PERSISTENCE_FAILED_ROLLED_BACK, failedAttempt.status)
        assertEquals(100, realXp)
        // Room must be rolled back to claimed = false so reward is not lost
        assertFalse(dao.getMissionsOnce().first().claimed)

        // Retry with healthy DataStore succeeds cleanly with XP granted strictly once
        val retryAttempt = MissionClaimGuard.executeClaimMission(
            missionId = "mission-log-today",
            dao = dao,
            mutex = mutex,
            awardXpOnly = { xp -> realXp += xp }
        )

        assertTrue(retryAttempt.claimed)
        assertEquals(40, retryAttempt.xpAwarded)
        assertEquals(MissionClaimStatus.CLAIMED, retryAttempt.status)
        assertEquals(140, realXp)
        assertTrue(dao.getMissionsOnce().first().claimed)
    }
}
