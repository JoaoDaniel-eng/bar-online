const test = require('node:test');
const assert = require('node:assert/strict');
const estoque = require('../src/estoque');

test('converte quantidades entre unidades compatíveis', () => {
  assert.equal(estoque.convertQty(1.25, 'kg', 'g'), 1250);
  assert.equal(estoque.convertQty(500, 'ml', 'l'), 0.5);
  assert.throws(() => estoque.convertQty(1, 'kg', 'l'), /Só é possível trocar/);
});

test('interpreta valores em reais e valida quantidades inteiras', () => {
  assert.equal(estoque.parseMoneyCents('R$ 1.234,50'), 123450);
  assert.equal(estoque.validQty(2, 'un'), true);
  assert.equal(estoque.validQty(2.5, 'un'), false);
});

test('agrupa unidades por produto no carrinho', () => {
  assert.deepEqual([...estoque.unitsByProduct([{ id: 3, qty: 2 }, { id: 3, qty: 1 }, { id: 4, qty: 0 }])], [[3, 3]]);
});
