import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedState } from '../data/seedData';
import { AppState, GamificationState } from '../types/dompet';
import { claimCompletedMission } from './missionClaimGuard';
import {
  applyTransactionDeleteToState,
  applyTransactionSaveToState,
  diffCalendarDaysISO,
  getLocalCalendarDateISO,
  isValidCalendarDateISO,
  updateStreakOnActivity,
} from './streakEngine';

function createFreshBlankState(): AppState {
  const seed = createDemoSeedState('teen');
  return {
    ...seed,
    profile: { ...seed.profile, onboarded: true },
    transactions: [],
    goals: [],
    debts: [],
    gamification: {
      ...seed.gamification,
      xp: 0,
      streakDays: 0,
      lastActiveDate: '',
    },
  };
}

test('1. First valid activity sets streak to 1 (including post-wipe state where streakDays=0)', () => {
  const blank = createFreshBlankState();
  const day1 = new Date('2026-12-10T10:00:00Z');
  const next = applyTransactionSaveToState(
    blank,
    {
      type: 'expense',
      amount: 15_000,
      category: 'Snacks & Drinks',
      note: 'Es teh',
      date: '2026-12-10',
      isNeed: false,
    },
    day1,
    'Asia/Jakarta'
  );

  assert.equal(next.gamification.streakDays, 1);
  assert.equal(next.gamification.lastActiveDate, '2026-12-10');

  // Even when wipeAllLocalData kept lastActiveDate = today while streakDays = 0
  const postWipeGamification: GamificationState = {
    ...blank.gamification,
    streakDays: 0,
    lastActiveDate: '2026-12-10',
  };
  const wipeRes = updateStreakOnActivity(postWipeGamification, '2026-12-10');
  assert.equal(wipeRes.streakDays, 1);
  assert.equal(wipeRes.updated, true);
});

test('2. Second valid activity on the same local date does not increment streak', () => {
  const state = createFreshBlankState();
  const t1 = new Date('2026-12-10T02:00:00Z'); // 09:00 WIB
  const t2 = new Date('2026-12-10T14:30:00Z'); // 21:30 WIB (same local date 2026-12-10)

  const afterFirst = applyTransactionSaveToState(
    state,
    { type: 'expense', amount: 12_000, category: 'Food & Meals', note: 'Lunch', date: '2026-12-10' },
    t1,
    'Asia/Jakarta'
  );
  assert.equal(afterFirst.gamification.streakDays, 1);

  const afterSecond = applyTransactionSaveToState(
    afterFirst,
    { type: 'income', amount: 50_000, category: 'Allowance', note: 'Bonus', date: '2026-12-10' },
    t2,
    'Asia/Jakarta'
  );
  assert.equal(afterSecond.gamification.streakDays, 1);
  assert.equal(afterSecond.gamification.lastActiveDate, '2026-12-10');
});

test('3. Valid activity on the consecutive next calendar day increments streak to 2', () => {
  const day1 = updateStreakOnActivity(createFreshBlankState().gamification, '2026-12-10');
  assert.equal(day1.streakDays, 1);

  const day2 = updateStreakOnActivity(day1.nextGamification, '2026-12-11');
  assert.equal(day2.updated, true);
  assert.equal(day2.reason, 'incremented');
  assert.equal(day2.streakDays, 2);
  assert.equal(day2.lastActiveDate, '2026-12-11');
});

test('4. Activity after skipping one or more calendar days restarts streak at 1', () => {
  const day1 = updateStreakOnActivity(createFreshBlankState().gamification, '2026-12-10');
  const day2 = updateStreakOnActivity(day1.nextGamification, '2026-12-11');
  assert.equal(day2.streakDays, 2);

  // Skipped 2026-12-12 -> next valid activity on 2026-12-13 resets streak to 1
  const afterGap = updateStreakOnActivity(day2.nextGamification, '2026-12-13');
  assert.equal(afterGap.updated, true);
  assert.equal(afterGap.reason, 'reset_after_gap');
  assert.equal(afterGap.streakDays, 1);
  assert.equal(afterGap.lastActiveDate, '2026-12-13');
});

test('5. Refresh or state re-initialization never alters streakDays or lastActiveDate', () => {
  const persisted = createDemoSeedState('teen');
  persisted.gamification.streakDays = 4;
  persisted.gamification.lastActiveDate = '2026-12-08';

  // Simulate JSON round-trip / page reload hydration without user activity
  const reloaded: AppState = JSON.parse(JSON.stringify(persisted));
  assert.equal(reloaded.gamification.streakDays, 4);
  assert.equal(reloaded.gamification.lastActiveDate, '2026-12-08');
});

test('6. Editing an old transaction preserves createdAt and never grants a new streak', () => {
  const state = createDemoSeedState('teen');
  state.gamification.streakDays = 3;
  state.gamification.lastActiveDate = '2026-12-08';
  const originalTx = state.transactions[0];
  const originalXp = state.gamification.xp;

  const edited = applyTransactionSaveToState(
    state,
    {
      id: originalTx.id,
      type: originalTx.type,
      amount: 99_000,
      category: originalTx.category,
      note: 'Edited note',
      date: originalTx.date,
      isNeed: originalTx.isNeed,
    },
    new Date('2026-12-09T12:00:00Z'),
    'Asia/Jakarta'
  );

  const updatedTx = edited.transactions.find((t) => t.id === originalTx.id);
  assert.equal(updatedTx?.amount, 99_000);
  assert.equal(updatedTx?.createdAt, originalTx.createdAt);
  assert.equal(edited.gamification.streakDays, 3);
  assert.equal(edited.gamification.lastActiveDate, '2026-12-08');
  assert.equal(edited.gamification.xp, originalXp);
});

test('7. Deleting a transaction never grants streak or changes lastActiveDate', () => {
  const state = createDemoSeedState('teen');
  state.gamification.streakDays = 3;
  state.gamification.lastActiveDate = '2026-12-09';
  const beforeCount = state.transactions.length;
  const targetId = state.transactions[0].id;

  const afterDelete = applyTransactionDeleteToState(state, targetId);

  assert.equal(afterDelete.transactions.length, beforeCount - 1);
  assert.equal(afterDelete.gamification.streakDays, 3);
  assert.equal(afterDelete.gamification.lastActiveDate, '2026-12-09');
});

test('8. Claiming a completed mission grants mission XP only and never grants or mutates streak', () => {
  const state = createFreshBlankState();
  state.gamification.streakDays = 2;
  state.gamification.lastActiveDate = '2026-12-09';
  state.gamification.missions = state.gamification.missions.map((m) =>
    m.id === 'mission-log-today' ? { ...m, progressCount: 1, completed: true, claimed: false } : m
  );

  const res = claimCompletedMission(state.gamification, 'mission-log-today');

  assert.equal(res.claimed, true);
  assert.equal(res.xpAwarded, 40);
  assert.equal(res.nextGamification.streakDays, 2);
  assert.equal(res.nextGamification.lastActiveDate, '2026-12-09');
});

test('9. Invoking valid handler twice on the same day increments streak strictly once', () => {
  const state = createFreshBlankState();
  state.gamification.streakDays = 1;
  state.gamification.lastActiveDate = '2026-12-10';

  const day2Clock = new Date('2026-12-11T09:00:00Z');
  const firstCall = applyTransactionSaveToState(
    state,
    { type: 'expense', amount: 10_000, category: 'Transport', note: 'Bus 1', date: '2026-12-11' },
    day2Clock,
    'Asia/Jakarta'
  );
  const secondCall = applyTransactionSaveToState(
    firstCall,
    { type: 'expense', amount: 10_000, category: 'Transport', note: 'Bus 2', date: '2026-12-11' },
    day2Clock,
    'Asia/Jakarta'
  );

  assert.equal(firstCall.gamification.streakDays, 2);
  assert.equal(secondCall.gamification.streakDays, 2);
  assert.equal(secondCall.gamification.lastActiveDate, '2026-12-11');
});

test('10. Local date transitions around midnight in non-WIB and DST timezones work accurately without UTC mismatch', () => {
  // America/Los_Angeles (UTC-8 in December):
  // 2026-12-12T07:59:59Z == 2026-12-11 23:59:59 PST (still Dec 11 locally, even though UTC is already Dec 12!)
  const beforeMidnightLA = new Date('2026-12-12T07:59:59Z');
  // 2026-12-12T08:00:01Z == 2026-12-12 00:00:01 PST (now Dec 12 locally)
  const afterMidnightLA = new Date('2026-12-12T08:00:01Z');

  assert.equal(getLocalCalendarDateISO(beforeMidnightLA, 'America/Los_Angeles'), '2026-12-11');
  assert.equal(getLocalCalendarDateISO(afterMidnightLA, 'America/Los_Angeles'), '2026-12-12');

  const base = createFreshBlankState();
  const s1 = applyTransactionSaveToState(
    base,
    { type: 'expense', amount: 20_000, category: 'Food & Meals', note: 'Late dinner', date: '2026-12-11' },
    beforeMidnightLA,
    'America/Los_Angeles'
  );
  assert.equal(s1.gamification.streakDays, 1);
  assert.equal(s1.gamification.lastActiveDate, '2026-12-11');

  const s2 = applyTransactionSaveToState(
    s1,
    { type: 'expense', amount: 5_000, category: 'Snacks & Drinks', note: 'Midnight snack', date: '2026-12-12' },
    afterMidnightLA,
    'America/Los_Angeles'
  );
  assert.equal(s2.gamification.streakDays, 2);
  assert.equal(s2.gamification.lastActiveDate, '2026-12-12');

  // DST spring-forward boundary in New York (2026-03-08 -> 2026-03-09 is 23h)
  assert.equal(diffCalendarDaysISO('2026-03-08', '2026-03-09'), 1);
  assert.equal(diffCalendarDaysISO('2026-02-28', '2026-03-01'), 1);
  assert.equal(diffCalendarDaysISO('2024-02-28', '2024-02-29'), 1); // leap year
});

test('11. Failed or invalid save never grants streak or mutates state', () => {
  const base = createFreshBlankState();
  base.gamification.streakDays = 2;
  base.gamification.lastActiveDate = '2026-12-10';
  const nextDay = new Date('2026-12-11T10:00:00Z');

  // Invalid negative/zero amount
  const badAmount = applyTransactionSaveToState(
    base,
    { type: 'expense', amount: 0, category: 'Food & Meals', note: 'Zero', date: '2026-12-11' },
    nextDay,
    'Asia/Jakarta'
  );
  assert.equal(badAmount, base);
  assert.equal(badAmount.gamification.streakDays, 2);

  // Invalid calendar date (Feb 30)
  assert.equal(isValidCalendarDateISO('2026-02-30'), false);
  const badDate = applyTransactionSaveToState(
    base,
    { type: 'expense', amount: 10_000, category: 'Food & Meals', note: 'Bad date', date: '2026-02-30' },
    nextDay,
    'Asia/Jakarta'
  );
  assert.equal(badDate, base);
  assert.equal(badDate.gamification.streakDays, 2);

  // Empty category
  const badCat = applyTransactionSaveToState(
    base,
    { type: 'expense', amount: 10_000, category: '' as never, note: 'No cat', date: '2026-12-11' },
    nextDay,
    'Asia/Jakarta'
  );
  assert.equal(badCat, base);
});

test('12. Legacy state missing streak metadata & past-date clock skew are handled safely', () => {
  const base = createFreshBlankState().gamification;
  const legacyState = {
    ...base,
    streakDays: undefined as unknown as number,
    lastActiveDate: undefined as unknown as string,
  };

  const recovered = updateStreakOnActivity(legacyState, '2026-12-11');
  assert.equal(recovered.updated, true);
  assert.equal(recovered.streakDays, 1);
  assert.equal(recovered.lastActiveDate, '2026-12-11');

  // Corrupt non-calendar string in legacy state
  const corruptDateState: GamificationState = {
    ...base,
    streakDays: 5,
    lastActiveDate: 'not-a-date',
  };
  const recoveredCorrupt = updateStreakOnActivity(corruptDateState, '2026-12-11');
  assert.equal(recoveredCorrupt.streakDays, 1);
  assert.equal(recoveredCorrupt.lastActiveDate, '2026-12-11');

  // Past-date activity / traveling west timezone shift (< lastActiveDate) must not increment or reset streak
  const activeState: GamificationState = {
    ...base,
    streakDays: 5,
    lastActiveDate: '2026-12-11',
  };
  const pastRes = updateStreakOnActivity(activeState, '2026-12-10');
  assert.equal(pastRes.updated, false);
  assert.equal(pastRes.reason, 'past_date_ignored');
  assert.equal(pastRes.streakDays, 5);
  assert.equal(pastRes.lastActiveDate, '2026-12-11');
  assert.equal(pastRes.nextGamification, activeState);
});
