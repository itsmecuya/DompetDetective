package com.dompetdetective.domain

import com.dompetdetective.data.local.DompetDao
import com.dompetdetective.data.local.MissionEntity
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

enum class MissionClaimStatus {
    CLAIMED,
    INVALID_INPUT,
    NOT_FOUND,
    ALREADY_CLAIMED,
    NOT_COMPLETED,
    INVALID_MISSION,
    CONFLICT_OR_ALREADY_CLAIMED,
    PERSISTENCE_FAILED_ROLLED_BACK
}

data class MissionClaimDecision(
    val claimed: Boolean,
    val xpAwarded: Int,
    val status: MissionClaimStatus,
    val updatedMission: MissionEntity? = null
)

/**
 * Pure domain guard and atomic coordinator for Android mission reward claims.
 *
 * Ensures uncompleted, already-claimed, unknown, or corrupted missions are rejected
 * without awarding XP, mutating mission progress, or touching streaks/badges/other rewards.
 */
object MissionClaimGuard {

    fun isMissionEligibleToClaim(mission: MissionEntity?): Boolean =
        evaluateClaim(mission = mission, missionId = mission?.id).claimed

    fun evaluateClaim(
        mission: MissionEntity?,
        missionId: String? = mission?.id
    ): MissionClaimDecision {
        if (missionId.isNullOrBlank()) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.INVALID_INPUT
            )
        }

        if (mission == null) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.NOT_FOUND
            )
        }

        if (
            mission.id.isBlank() ||
            mission.id != missionId ||
            mission.xpReward <= 0 ||
            mission.targetCount <= 0 ||
            mission.progressCount < 0
        ) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.INVALID_MISSION
            )
        }

        if (mission.claimed) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.ALREADY_CLAIMED
            )
        }

        if (!mission.completed || mission.progressCount < mission.targetCount) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.NOT_COMPLETED
            )
        }

        return MissionClaimDecision(
            claimed = true,
            xpAwarded = mission.xpReward,
            status = MissionClaimStatus.CLAIMED,
            updatedMission = mission.copy(claimed = true)
        )
    }

    suspend fun executeClaimMission(
        missionId: String,
        dao: DompetDao,
        mutex: Mutex? = null,
        awardXpOnly: suspend (Int) -> Unit
    ): MissionClaimDecision {
        return if (mutex != null) {
            mutex.withLock {
                executeClaimMissionInternal(
                    missionId = missionId,
                    dao = dao,
                    awardXpOnly = awardXpOnly
                )
            }
        } else {
            executeClaimMissionInternal(
                missionId = missionId,
                dao = dao,
                awardXpOnly = awardXpOnly
            )
        }
    }

    private suspend fun executeClaimMissionInternal(
        missionId: String,
        dao: DompetDao,
        awardXpOnly: suspend (Int) -> Unit
    ): MissionClaimDecision {
        if (missionId.isBlank()) {
            return MissionClaimDecision(
                claimed = false,
                xpAwarded = 0,
                status = MissionClaimStatus.INVALID_INPUT
            )
        }

        val mission = dao.getMissionsOnce().firstOrNull { it.id == missionId }
        val decision = evaluateClaim(mission = mission, missionId = missionId)
        if (!decision.claimed || decision.xpAwarded <= 0) {
            return decision
        }

        return withContext(NonCancellable) {
            val rowsUpdated = dao.claimCompletedMissionAtomically(missionId)
            if (rowsUpdated != 1) {
                return@withContext MissionClaimDecision(
                    claimed = false,
                    xpAwarded = 0,
                    status = MissionClaimStatus.CONFLICT_OR_ALREADY_CLAIMED
                )
            }

            try {
                awardXpOnly(decision.xpAwarded)
                decision
            } catch (_: Throwable) {
                runCatching { dao.revertMissionClaimAtomically(missionId) }
                MissionClaimDecision(
                    claimed = false,
                    xpAwarded = 0,
                    status = MissionClaimStatus.PERSISTENCE_FAILED_ROLLED_BACK
                )
            }
        }
    }
}
