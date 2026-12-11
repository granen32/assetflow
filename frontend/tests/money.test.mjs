import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decimal, formatMoney, minor, sumMoney, validAmount } from '../src/core/utils/money.ts';
test('소수와 큰 금액을 정수 단위로 정확히 계산한다', () => {
  assert.equal(sumMoney(['0.10', '0.20']), '0.30');
  assert.equal(sumMoney(['99999999999999999.99', '0.01']), '100000000000000000.00');
  assert.equal(decimal(minor('-12.50')), '-12.50');
  assert.equal(formatMoney('10000000000000000.01'), '₩10,000,000,000,000,000.01');
});
test('입력 범위와 0을 검증한다', () => {
  assert.equal(validAmount('0'), false);
  assert.equal(validAmount('0', true), true);
  for (const invalid of ['-1', '1e3', '1.234', '100000000000000000', 'NaN', '']) assert.equal(validAmount(invalid), false);
});
