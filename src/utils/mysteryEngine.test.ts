import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMoneyMysteries } from './mysteryEngine';
import { Transaction } from '../types/dompet';

test('Money Mystery returns empty array when no expenses exist', () => {
  const incomeOnly: Transaction[] = [
    {
      id: '1',
      type: 'income',
      amount: 100000,
      category: 'Allowance',
      note: 'Pocket money',
      date: '2026-11-29',
      createdAt: '2026-11-29T08:00:00Z',
    },
  ];
  assert.deepEqual(generateMoneyMysteries(incomeOnly), []);
});

test('Money Mystery detects largest category, repeat visits, small leaks, and unusual spikes from real data', () => {
  const txs: Transaction[] = [
    {
      id: 'e1',
      type: 'expense',
      amount: 15000,
      category: 'Snacks & Drinks',
      note: 'Es teh manis',
      date: '2026-11-26',
      createdAt: '2026-11-26T10:00:00Z',
      isNeed: false,
    },
    {
      id: 'e2',
      type: 'expense',
      amount: 20000,
      category: 'Snacks & Drinks',
      note: 'Martabak mini',
      date: '2026-11-27',
      createdAt: '2026-11-27T10:00:00Z',
      isNeed: false,
    },
    {
      id: 'e3',
      type: 'expense',
      amount: 25000,
      category: 'Snacks & Drinks',
      note: 'Boba',
      date: '2026-11-28',
      createdAt: '2026-11-28T10:00:00Z',
      isNeed: false,
    },
    {
      id: 'e4',
      type: 'expense',
      amount: 180000,
      category: 'School & Books',
      note: 'Textbooks',
      date: '2026-11-29',
      createdAt: '2026-11-29T10:00:00Z',
      isNeed: true,
    },
  ];

  const cases = generateMoneyMysteries(txs);
  assert.ok(cases.length >= 4);
  assert.equal(cases[0].clueType, 'largest_category');
  assert.ok(cases[0].headline.includes('School & Books'));
  assert.ok(cases[0].headline.includes('Rp180,000'));

  const idCases = generateMoneyMysteries(txs, undefined, 'id');
  assert.ok(idCases[0].headline.includes('Rp180.000'));

  const repeatCase = cases.find((c) => c.clueType === 'most_frequent');
  assert.ok(repeatCase);
  assert.ok(repeatCase.headline.includes('Snacks & Drinks'));

  const leakCase = cases.find((c) => c.clueType === 'small_recurring');
  assert.ok(leakCase);
  assert.equal(leakCase.amountInvolved, 60000);

  const spikeCase = cases.find((c) => c.clueType === 'unusual_spike');
  assert.ok(spikeCase);
  assert.equal(spikeCase.amountInvolved, 180000);
});
