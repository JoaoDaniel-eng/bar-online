const test = require('node:test');
const assert = require('node:assert/strict');
const funcionamento = require('../src/funcionamento');

test('reconhece horário aberto no dia cadastrado', () => {
  const date = new Date('2026-12-02T14:00:00Z');
  const settings = { opening_days: '3', opening_time: '09:00', closing_time: '18:00' };
  assert.equal(funcionamento.isOpenAt(date, settings), true);
});

test('considera o dia anterior quando o expediente passa da meia-noite', () => {
  const date = new Date('2026-12-02T03:00:00Z');
  const settings = { opening_days: '2', opening_time: '22:00', closing_time: '02:00' };
  assert.equal(funcionamento.isOpenAt(date, settings), true);
});

test('valida horários e rejeita intervalos fora do formato', () => {
  assert.deepEqual(funcionamento.validate('opening_time', '09:30'), { value: '09:30' });
  assert.ok(funcionamento.validate('closing_time', '25:00').error);
});

test('descreve todos os dias de funcionamento', () => {
  assert.equal(funcionamento.describeOpeningDays({ opening_days: '0,1,2,3,4,5,6' }), 'todos os dias');
});
