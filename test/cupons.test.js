const test = require('node:test');
const assert = require('node:assert/strict');
const cupons = require('../src/cupons');

test('normaliza o código do cupom', () => {
  assert.equal(cupons.normalizeCode('  festa 10 '), 'FESTA10');
});

test('calcula desconto percentual sem exceder o subtotal', () => {
  assert.equal(cupons.discountFor(10000, { discount_type: 'percent', discount_value: 15 }), 1500);
  assert.equal(cupons.discountFor(10000, { discount_type: 'fixed', discount_value: 15000 }), 10000);
});

test('exige subtotal mínimo antes de aplicar o cupom', () => {
  const result = cupons.apply({ active: true, discount_type: 'fixed', discount_value: 500, min_subtotal_cents: 5000 }, 4000);
  assert.equal(result.status, 400);
  assert.ok(result.error);
});
