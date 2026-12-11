import test from 'node:test';
import assert from 'node:assert/strict';
import { createI18nValue } from '../i18n.ts';
import { evaluateMascotExpression } from '../utils/financeMath';
import { generateMoneyMysteries } from '../utils/mysteryEngine';
import { Transaction } from '../types/dompet';

test('createI18nValue with privacyMasked=true masks all formatted IDR amounts across formatters', () => {
  const unmasked = createI18nValue('en', () => {}, ['en-US'], false);
  assert.equal(unmasked.privacyMasked, false);
  assert.equal(unmasked.formatMoney(125000), 'Rp125,000');

  const masked = createI18nValue('en', () => {}, ['en-US'], true);
  assert.equal(masked.privacyMasked, true);
  assert.equal(masked.formatMoney(125000), 'Rp ••••••');
  assert.equal(masked.formatMoney(-45000), 'Rp ••••••');
  assert.equal(masked.formatCompactMoney(1250000), 'Rp •••');
});

test('evaluateMascotExpression and generateMoneyMysteries hide nominal Rp amounts when privacyMasked=true', () => {
  const mascot = evaluateMascotExpression({
    balance: 330_000,
    goals: [{ id: 'g1', name: 'Headphones', targetAmount: 500_000, currentAmount: 250_000, icon: 'headphones', createdAt: '2026-12-01T00:00:00Z' }],
    monthlyIncome: 500_000,
    monthlyExpense: 170_000,
    mode: 'teen',
    privacyMasked: true,
  });
  assert.equal(/Rp\s?\d/.test(mascot.message), false);
  assert.ok(mascot.message.includes('Rp ••••••'));

  const txs: Transaction[] = [
    { id: 't1', type: 'expense', amount: 75_000, category: 'Snacks & Drinks', note: 'Boba', date: '2026-12-10', createdAt: '2026-12-10T01:00:00Z' },
    { id: 't2', type: 'expense', amount: 25_000, category: 'Snacks & Drinks', note: 'Coffee', date: '2026-12-11', createdAt: '2026-12-11T01:00:00Z' },
  ];
  const cases = generateMoneyMysteries(txs, undefined, 'en', true);
  assert.ok(cases.length >= 1);
  for (const c of cases) {
    assert.equal(/Rp\s?\d/.test(c.headline), false, `Unmasked Rp in headline: ${c.headline}`);
    assert.equal(/Rp\s?\d/.test(c.detail), false, `Unmasked Rp in detail: ${c.detail}`);
  }
});
