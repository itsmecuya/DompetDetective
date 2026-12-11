import { GamificationState, MissionItem } from '../types/dompet';

export type MissionClaimRejectReason =
  | 'claimed'
  | 'invalid_input'
  | 'not_found'
  | 'already_claimed'
  | 'not_completed'
  | 'invalid_mission';

export interface MissionClaimResult {
  nextGamification: GamificationState;
  claimed: boolean;
  xpAwarded: number;
  reason: MissionClaimRejectReason;
}

function isValidMissionRecord(mission: unknown): mission is MissionItem {
  if (!mission || typeof mission !== 'object') {
    return false;
  }
  const m = mission as Partial<MissionItem>;
  if (typeof m.id !== 'string' || m.id.trim().length === 0) {
    return false;
  }
  if (typeof m.xpReward !== 'number' || !Number.isFinite(m.xpReward) || m.xpReward <= 0) {
    return false;
  }
  if (typeof m.targetCount !== 'number' || !Number.isFinite(m.targetCount) || m.targetCount <= 0) {
    return false;
  }
  if (typeof m.progressCount !== 'number' || !Number.isFinite(m.progressCount) || m.progressCount < 0) {
    return false;
  }
  if (typeof m.completed !== 'boolean' || typeof m.claimed !== 'boolean') {
    return false;
  }
  return true;
}

/**
 * Pure reward guard for Web mission claims.
 * Rejects uncompleted, already-claimed, unknown, or malformed missions without
 * mutating XP, mission progress, badges, streaks, or other gamification rewards.
 */
export function claimCompletedMission(
  gamification: GamificationState,
  missionId: string
): MissionClaimResult {
  if (
    !gamification ||
    typeof gamification !== 'object' ||
    !Array.isArray(gamification.missions) ||
    typeof gamification.xp !== 'number' ||
    !Number.isFinite(gamification.xp) ||
    typeof missionId !== 'string' ||
    missionId.trim().length === 0
  ) {
    return {
      nextGamification: gamification,
      claimed: false,
      xpAwarded: 0,
      reason: 'invalid_input',
    };
  }

  const targetIndex = gamification.missions.findIndex(
    (m) => m && typeof m === 'object' && m.id === missionId
  );

  if (targetIndex === -1) {
    return {
      nextGamification: gamification,
      claimed: false,
      xpAwarded: 0,
      reason: 'not_found',
    };
  }

  const target = gamification.missions[targetIndex];
  if (!isValidMissionRecord(target)) {
    return {
      nextGamification: gamification,
      claimed: false,
      xpAwarded: 0,
      reason: 'invalid_mission',
    };
  }

  if (target.claimed) {
    return {
      nextGamification: gamification,
      claimed: false,
      xpAwarded: 0,
      reason: 'already_claimed',
    };
  }

  if (!target.completed || target.progressCount < target.targetCount) {
    return {
      nextGamification: gamification,
      claimed: false,
      xpAwarded: 0,
      reason: 'not_completed',
    };
  }

  const xpAwarded = Math.round(target.xpReward);
  const nextMissions = gamification.missions.map((m, idx) =>
    idx === targetIndex ? { ...m, claimed: true } : m
  );

  return {
    nextGamification: {
      ...gamification,
      xp: gamification.xp + xpAwarded,
      missions: nextMissions,
    },
    claimed: true,
    xpAwarded,
    reason: 'claimed',
  };
}
