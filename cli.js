#!/usr/bin/env node
'use strict';

// 命令行仅接受公开的示例参数，不读取账号、订单或环境配置。
const { parseCents, formatCents, annual, refund } = require('./lib/money.js');
const args = process.argv.slice(2);
const usage = [
  '年度预算    node cli.js budget <月费元> <付费月数 1-12>',
  '售后估算    node cli.js refund <实付元> <剩余天数 0-30>',
  '示例        node cli.js refund 145 1',
  '仅适用于约定按 30 天等比例计算的情形。本工具不判定退款资格。'
].join('\n');

function estimate([mode, input, period]) {
  if (args.length !== 3 || !['budget', 'refund'].includes(mode)) throw new Error(usage);
  const cents = parseCents(input);
  if (!/^[0-9]+$/.test(period)) throw new Error('月数或天数须为非负整数');
  const quantity = Number(period);
  const resultCents = mode === 'budget' ? annual(cents, quantity) : refund(cents, quantity);
  return {
    mode,
    currency: 'CNY',
    inputCents: cents,
    [mode === 'budget' ? 'months' : 'remainingDays']: quantity,
    resultCents,
    display: '¥' + formatCents(resultCents),
    note: mode === 'budget' ? '月费固定的预算示例，不代表年付报价。' : '假设已符合 30 天按比例质保。金额和资格须按原订单核实。'
  };
}

if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
  console.log(usage);
} else {
  try {
    console.log(JSON.stringify(estimate(args), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
