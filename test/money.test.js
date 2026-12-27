'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const money = require('../lib/money.js');
const { parseCents, formatCents, annual, refund } = money;

test('普通浏览器脚本与 CommonJS 暴露相同接口', () => {
  const window = {};
  vm.runInNewContext(readFileSync(require.resolve('../lib/money.js'), 'utf8'), { window });
  const browser = window.SubscriptionMath;
  assert.deepEqual(Object.keys(browser), Object.keys(money));
  assert.equal(browser.formatCents(browser.annual(browser.parseCents('168'), 12)), '2,016.00');
  assert.equal(browser.refund(14500, 15), 7250);
});

test('按十进制读入人民币金额，保留精确的分', () => {
  for (const [text, expected] of [
    ['0', 0], ['0.00', 0], ['0.01', 1], ['0.29', 29], ['1.1', 110],
    ['0002.03', 203], ['19.99', 1999], ['999999.99', 99999999]
  ]) {
    assert.equal(parseCents(text), expected);
  }
});

test('拒绝空值、非字符串、分隔符、负值、越界及不完整金额', () => {
  for (const text of [
    null, undefined, 0, 123.45, NaN, Infinity, true, {}, ['1'], '', ' ', ' 1', '1 ', '1\n',
    '1,000', '￥20', '0x10', '1e2', '1E+2', '+1', '-0', '-1.25', '1.001', '1.000',
    '.90', '1.', '1..0', '１２', '1000000', '1000000.01', '9'.repeat(400)
  ]) {
    assert.throws(() => parseCents(text), RangeError, String(text));
  }
});

test('格式化分，保留两位小数和千分位，包括最大安全整数', () => {
  for (const [cents, expected] of [
    [0, '0.00'], [1, '0.01'], [10, '0.10'], [99, '0.99'], [100, '1.00'],
    [99999, '999.99'], [100000, '1,000.00'], [123456789, '1,234,567.89'],
    [Number.MAX_SAFE_INTEGER, '90,071,992,547,409.91']
  ]) {
    assert.equal(formatCents(cents), expected);
  }
  for (const value of [-1, 0.1, '1', NaN, Infinity, null, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => formatCents(value), RangeError);
  }
});

test('按实际付费月数估算年内支出', () => {
  assert.equal(annual(0, 12), 0);
  assert.equal(annual(1, 1), 1);
  assert.equal(annual(parseCents('168'), 12), 201600);
  assert.equal(annual(99999999, 12), 1199999988);
});

test('按 30 天估算退款，半分进位且不提前舍入日均金额', () => {
  assert.equal(refund(14500, 15), 7250);
  assert.equal(refund(15800, 15), 7900);
  assert.equal(refund(14500, 1), 483);
  assert.equal(refund(15800, 1), 527);
  assert.equal(refund(1, 14), 0);
  assert.equal(refund(1, 15), 1);
  assert.equal(refund(1, 16), 1);
  assert.equal(refund(0, 30), 0);
  assert.equal(refund(99999999, 0), 0);
  assert.equal(refund(99999999, 30), 99999999);
});

test('拒绝无效的金额分值、月数和剩余天数', () => {
  const invalid = [-1, 1.5, '2', null, undefined, NaN, Infinity, true];
  for (const value of [...invalid, 100000000]) {
    assert.throws(() => annual(value, 1), RangeError);
    assert.throws(() => refund(value, 1), RangeError);
  }
  for (const value of [...invalid, 0, 13]) {
    assert.throws(() => annual(100, value), RangeError);
  }
  for (const value of [...invalid, 31]) {
    assert.throws(() => refund(100, value), RangeError);
  }
});

test('固定种子抽样检验金额往返、年费、退款单调性和舍入误差', () => {
  let seed = 20261227;
  for (let sample = 0; sample < 1000; sample++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const paid = seed % 100000000;
    assert.equal(parseCents(formatCents(paid).replace(/,/g, '')), paid);
    const months = (sample % 12) + 1;
    assert.equal(annual(paid, months), paid * months);
    let previous = 0;
    for (let days = 0; days <= 30; days++) {
      const result = refund(paid, days);
      assert.ok(result >= previous && result <= paid);
      assert.equal(BigInt(result), (BigInt(paid) * BigInt(days) + 15n) / 30n);
      previous = result;
    }
  }
});
