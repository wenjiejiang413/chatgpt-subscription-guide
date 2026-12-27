'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync, existsSync } = require('node:fs');
const { join, resolve, sep } = require('node:path');
const root = resolve(__dirname, '..');
const catalog = require('../data/plans.js');
const math = require('../lib/money.js');
const cli = (...args) => spawnSync(process.execPath, [join(root, 'cli.js'), ...args], { encoding: 'utf8' });

test('两个命令与浏览器金额库一致，返回整数分', () => {
  for (const args of [['budget', '168', '12'], ['refund', '145', '1'], ['refund', '158', '15']]) {
    const run = cli(...args);
    assert.equal(run.status, 0);
    const data = JSON.parse(run.stdout);
    const fn = args[0] === 'budget' ? math.annual : math.refund;
    const expected = fn(math.parseCents(args[1]), Number(args[2]));
    assert.equal(data.resultCents, expected);
    assert.equal(data.display, '¥' + math.formatCents(expected));
    assert.equal(data.currency, 'CNY');
  }
});
test('命令行拒绝错误输入，标准输出不混入故障信息', () => {
  for (const args of [['budget', '1', '13'], ['budget', '1.001', '2'], ['refund', '100', '-1'],
    ['refund', '1', '1.5'], ['refund', '1', '31'], ['other', '12', '1'], []]) {
    const run = cli(...args);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
    assert.ok(run.stderr.length);
  }
  assert.equal(cli('--help').status, 0);
});
test('套餐快照有出处、完整档位和同档可比价格', () => {
  assert.match(catalog.checked, /^\d{4}-\d\d-\d\d$/);
  assert.match(catalog.source, /^https:\/\//);
  assert.match(catalog.terms, /^https:\/\//);
  const byId = new Map(catalog.plans.map(p => [p.id, p]));
  assert.equal(byId.size, catalog.plans.length);
  for (const id of ['card','plus','plus-invoice','pro100','pro100-invoice','pro200','pro500']) {
    const row = byId.get(id);
    assert.ok(row && row.note && row.invoice && row.name);
    assert.ok(['Pro', 'Plus'].includes(row.group));
    assert.ok(row.cents > 0 && math.annual(row.cents, 12) === row.cents * 12);
  }
  for (const id of ['plus','pro100']) assert.ok(byId.get(id + '-invoice').cents >= byId.get(id).cents);
});
test('文档价格与数据一致，代码示例可复算', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const guide = readFileSync(join(root, 'docs/guide.md'), 'utf8');
  for (const p of catalog.plans) {
    const price = '¥' + math.formatCents(p.cents).replace(/\.00$/, '');
    assert.ok(guide.includes(price), '指南缺少价格 ' + price);
  }
  assert.ok(readme.includes(catalog.checked));
  assert.equal(math.refund(14500, 1), 483);
  assert.equal(math.refund(14500, 15), 7250);
  assert.equal(math.annual(16800, 12) - math.annual(15800, 12), 12000);
});
test('入口文件只载入本地资源，锚点唯一，可部署到仓库子路径', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const match of html.matchAll(/<(?:script|img|link|use|a)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) {
    const url = match[1];
    if (url.startsWith('#')) assert.ok(ids.includes(url.slice(1)), url);
    else if (/^https:\/\//.test(url)) assert.match(match[0], /^<a /);
    else {
      const path = resolve(root, url);
      assert.ok(!url.startsWith('/') && path.startsWith(root + sep) && existsSync(path), url);
    }
  }
  const app = readFileSync(join(root, 'assets/app.js'), 'utf8');
  for (const [, id] of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id), id);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(app, /(?:fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML)/);
});
