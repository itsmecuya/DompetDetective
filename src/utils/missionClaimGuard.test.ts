import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData';
import { GamificationState, MissionItem } from '../types/dompet';
import { claimCompletedMission } from './missionClaimGuard';

function makeGamification(overrides?: Partial<GamificationState>): GamificationState {
  const seed = createDemoSeedState('teen');
  return {
    ...seed.gamification,
    ...overrides,
  };
}

test('1. Uncompleted mission -> claim rejected', () => {
  const state = makeGamification();
  const res = claimCompletedMission(state, 'mission-log-today');

  assert.equal(res.claimed, false);
  assert.equal(res.xpAwarded, 0);
  assert.equal(res.reason, 'not_completed');
  assert.equal(res.nextGamification, state);
  const mission = res.nextGamification.missions.find((m) => m.id === 'mission-log-today');
  assert.equal(mission?.completed, false);
  assert.equal(mission?.claimed, false);
});

test('2. Completed & unclaimed mission -> claim succeeds', () => {
  const base = makeGamification();
  const completedMissions = base.missions.map((m) =>
    m.id === 'mission-log-today'
      ? { ...m, progressCount: m.targetCount, completed: true, claimed: false }
      : m
  );
  const state = makeGamification({ xp: 185, missions: completedMissions });

  const res = claimCompletedMission(state, 'mission-log-today');

  assert.equal(res.claimed, true);
  assert.equal(res.xpAwarded, 40);
  assert.equal(res.reason, 'claimed');
  assert.equal(res.nextGamification.xp, 225);
  const updated = res.nextGamification.missions.find((m) => m.id === 'mission-log-today');
  assert.equal(updated?.completed, true);
  assert.equal(updated?.claimed, true);
});

test('3. Already-claimed mission -> claim rejected', () => {
  const base = makeGamification();
  const missions = base.missions.map((m) =>
    m.id === 'mission-solve-case'
      ? { ...m, progressCount: m.targetCount, completed: true, claimed: true }
      : m
  );
  const state = makeGamification({ xp: 235, missions });

  const res = claimCompletedMission(state, 'mission-solve-case');

  assert.equal(res.claimed, false);
  assert.equal(res.xpAwarded, 0);
  assert.equal(res.reason, 'already_claimed');
  assert.equal(res.nextGamification, state);
  assert.equal(res.nextGamification.xp, 235);
});

test('4. Calling claim twice on a completed mission grants XP strictly once', () => {
  const base = makeGamification();
  const missions = base.missions.map((m) =>
    m.id === 'mission-quiz-daily'
      ? { ...m, progressCount: m.targetCount, completed: true, claimed: false }
      : m
  );
  const state = makeGamification({ xp: 100, missions });

  const first = claimCompletedMission(state, 'mission-quiz-daily');
  const second = claimCompletedMission(first.nextGamification, 'mission-quiz-daily');

  assert.equal(first.claimed, true);
  assert.equal(first.xpAwarded, 60);
  assert.equal(first.nextGamification.xp, 160);

  assert.equal(second.claimed, false);
  assert.equal(second.xpAwarded, 0);
  assert.equal(second.reason, 'already_claimed');
  assert.equal(second.nextGamification.xp, 160);
});

test('5. Rejected claim leaves XP completely unchanged', () => {
  const state = makeGamification({ xp: 412 });

  // Uncompleted multi-step challenge (progressCount=1 of targetCount=3)
  const res1 = claimCompletedMission(state, 'challenge-7d-savings');
  assert.equal(res1.claimed, false);
  assert.equal(res1.nextGamification.xp, 412);

  // Progress at target but completed still false (e.g., 30d budget needs < wants condition)
  const edgeMissions = state.missions.map((m) =>
    m.id === 'challenge-30d-budget'
      ? { ...m, progressCount: m.targetCount, completed: false, claimed: false }
      : m
  );
  const edgeState = makeGamification({ xp: 412, missions: edgeMissions });
  const res2 = claimCompletedMission(edgeState, 'challenge-30d-budget');
  assert.equal(res2.claimed, false);
  assert.equal(res2.nextGamification.xp, 412);
});

test('6. Rejected claim leaves badges, streaks, and other gamification rewards unchanged', () => {
  const state = makeGamification({ xp: 185, streakDays: 5 });
  const beforeBadges = JSON.stringify(state.badges);
  const beforeSolved = JSON.stringify(state.solvedCaseIds);
  const beforeQuizzes = JSON.stringify(state.completedQuizIds);

  const res = claimCompletedMission(state, 'mission-log-today');

  assert.equal(res.claimed, false);
  assert.equal(res.nextGamification.streakDays, 5);
  assert.equal(JSON.stringify(res.nextGamification.badges), beforeBadges);
  assert.equal(JSON.stringify(res.nextGamification.solvedCaseIds), beforeSolved);
  assert.equal(JSON.stringify(res.nextGamification.completedQuizIds), beforeQuizzes);
  assert.equal(res.nextGamification.escapeRoomSolved, state.escapeRoomSolved);
  assert.equal(res.nextGamification.debtStrategyBonusClaimed, state.debtStrategyBonusClaimed);
});

test('7. Valid claim updates claimed status accurately without mutating other missions', () => {
  const base = makeGamification({ xp: 200 });
  const missions = base.missions.map((m) =>
    m.id === 'challenge-7d-savings'
      ? { ...m, progressCount: 3, completed: true, claimed: false }
      : m
  );
  const state = makeGamification({ xp: 200, missions });

  const res = claimCompletedMission(state, 'challenge-7d-savings');

  assert.equal(res.claimed, true);
  assert.equal(res.nextGamification.xp, 350);
  const claimedChallenge = res.nextGamification.missions.find(
    (m) => m.id === 'challenge-7d-savings'
  );
  assert.equal(claimedChallenge?.claimed, true);
  assert.equal(claimedChallenge?.completed, true);
  assert.equal(claimedChallenge?.progressCount, 3);

  const untouchedDaily = res.nextGamification.missions.find((m) => m.id === 'mission-log-today');
  assert.equal(untouchedDaily?.claimed, false);
  assert.equal(untouchedDaily?.completed, false);
});

test('8. Invalid mission data (unknown ID, negative/NaN xpReward, bad counts, corrupt structure) -> rejected with no reward', () => {
  const base = makeGamification({ xp: 300 });

  // Unknown mission ID
  const unknownRes = claimCompletedMission(base, 'non-existent-mission');
  assert.equal(unknownRes.claimed, false);
  assert.equal(unknownRes.xpAwarded, 0);
  assert.equal(unknownRes.reason, 'not_found');
  assert.equal(unknownRes.nextGamification.xp, 300);

  // Empty mission ID
  const emptyIdRes = claimCompletedMission(base, '   ');
  assert.equal(emptyIdRes.claimed, false);
  assert.equal(emptyIdRes.reason, 'invalid_input');
  assert.equal(emptyIdRes.nextGamification.xp, 300);

  // Negative xpReward
  const negXpMissions: MissionItem[] = base.missions.map((m) =>
    m.id === 'mission-log-today'
      ? { ...m, progressCount: 1, completed: true, claimed: false, xpReward: -50 }
      : m
  );
  const negXpRes = claimCompletedMission(
    makeGamification({ xp: 300, missions: negXpMissions }),
    'mission-log-today'
  );
  assert.equal(negXpRes.claimed, false);
  assert.equal(negXpRes.xpAwarded, 0);
  assert.equal(negXpRes.reason, 'invalid_mission');
  assert.equal(negXpRes.nextGamification.xp, 300);

  // NaN / Infinity xpReward
  const nanXpMissions: MissionItem[] = base.missions.map((m) =>
    m.id === 'mission-log-today'
      ? { ...m, progressCount: 1, completed: true, claimed: false, xpReward: Number.NaN }
      : m
  );
  const nanXpRes = claimCompletedMission(
    makeGamification({ xp: 300, missions: nanXpMissions }),
    'mission-log-today'
  );
  assert.equal(nanXpRes.claimed, false);
  assert.equal(nanXpRes.reason, 'invalid_mission');
  assert.equal(nanXpRes.nextGamification.xp, 300);

  // Zero/negative targetCount
  const badTargetMissions: MissionItem[] = base.missions.map((m) =>
    m.id === 'mission-log-today'
      ? { ...m, progressCount: 0, targetCount: 0, completed: true, claimed: false }
      : m
  );
  const badTargetRes = claimCompletedMission(
    makeGamification({ xp: 300, missions: badTargetMissions }),
    'mission-log-today'
  );
  assert.equal(badTargetRes.claimed, false);
  assert.equal(badTargetRes.reason, 'invalid_mission');
  assert.equal(badTargetRes.nextGamification.xp, 300);

  // Corrupted completed=true while progressCount < targetCount
  const inconsistentMissions: MissionItem[] = base.missions.map((m) =>
    m.id === 'challenge-7d-savings'
      ? { ...m, progressCount: 1, targetCount: 3, completed: true, claimed: false }
      : m
  );
  const inconsistentRes = claimCompletedMission(
    makeGamification({ xp: 300, missions: inconsistentMissions }),
    'challenge-7d-savings'
  );
  assert.equal(inconsistentRes.claimed, false);
  assert.equal(inconsistentRes.xpAwarded, 0);
  assert.equal(inconsistentRes.reason, 'not_completed');
  assert.equal(inconsistentRes.nextGamification.xp, 300);

  // Empty missions array
  const emptyListRes = claimCompletedMission(
    makeGamification({ xp: 300, missions: [] }),
    'mission-log-today'
  );
  assert.equal(emptyListRes.claimed, false);
  assert.equal(emptyListRes.reason, 'not_found');
  assert.equal(emptyListRes.nextGamification.xp, 300);
});
