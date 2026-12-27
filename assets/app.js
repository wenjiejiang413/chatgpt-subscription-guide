(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { parseCents, formatCents, annual, refund } = window.SubscriptionMath;
  const catalog = window.SubscriptionPlans;
  const plans = new Map(catalog.plans.map(plan => [plan.id, plan]));
  const yuan = cents => '¥' + formatCents(cents);
  const rawPrice = id => formatCents(plans.get(id).cents).replaceAll(',', '');
  const defaults = () => ({
    budget: { plan: 'plus', amount: rawPrice('plus'), duration: 12 },
    refund: { condition: 'eligible', amount: '158.00', duration: 15 }
  });
  const status = {
    eligible: '请填原单实付，金额与预算分开。仅演示 AIPlusGate 适用的 Plus、Pro 100 / 200 订单。Pro 500 另核，封号不保。',
    unknown: '请先核对商品、开通日期及失效原因，确认是否适用这项质保。Pro 500 需单独核实。',
    pending: '未开通或卡密未兑换时，请核对订单状态和全额退款条件，无需按剩余天数折算。',
    excluded: '封号、中转、反代、逆向等非个人正常使用及账号以前充过来路不明的低价卡不适用这项质保。请核对原订单。',
    official: 'OpenAI 网页、应用商店和其他商家的退款条件各不相同，请查原渠道的规则。'
  };
  let mode = 'budget';
  const states = defaults();
  let family = 'Plus';
  let summary = '';
  let version = 0;
  let noticeTimer;
  const text = (id, value) => { $(id).textContent = value; };
  const pressed = (id, active) => $(id).setAttribute('aria-pressed', String(active));
  const item = (tag, value) => {
    const el = document.createElement(tag);
    el.textContent = value;
    return el;
  };
  for (const p of plans.values()) $('plan').add(new Option(p.name, p.id));
  $('plan').add(new Option('自填金额', 'custom'));
  text('date', catalog.checked);
  function clearCopy() {
    version++;
    clearTimeout(noticeTimer);
    text('copy-hint', '');
    $('manual-copy').hidden = true;
    $('manual-copy').value = '';
    $('copy').querySelector('span').textContent = '复制计算结果';
  }

  // 对比表始终按年度预算页的月数计算，不把质保天数当成月数。
  function renderTable() {
    const { duration, plan } = states.budget;
    const period = duration + ' 个月';
    text('projected', period + '合计');
    pressed('show-plus', family === 'Plus');
    pressed('show-pro', family === 'Pro');
    const rows = document.createDocumentFragment();
    for (const p of plans.values()) {
      if (p.group !== family) continue;
      const row = document.createElement('tr');
      const heading = item('th', p.name);
      heading.scope = 'row';
      const projected = item('td', yuan(annual(p.cents, duration)));
      projected.dataset.label = period;
      const action = document.createElement('td');
      if (mode === 'budget' && p.id === plan) {
        row.className = 'chosen';
        const current = item('span', '已选用');
        current.className = 'current';
        action.append(current);
      } else {
        const button = item('button', '带入预算');
        button.setAttribute('aria-label', '将' + p.name + '带入预算');
        button.addEventListener('click', () => {
          selectPlan(p.id);
          switchTo('budget');
          $('estimator').scrollIntoView({block: 'start'});
          $('plan').focus({preventScroll: true});
        });
        action.append(button);
      }
      row.append(heading, item('td', yuan(p.cents)), projected, item('td', p.invoice), action);
      rows.append(row);
    }
    $('rows').replaceChildren(rows);
    const base = family === 'Plus' ? 'plus' : 'pro100';
    const delta = plans.get(base + '-invoice').cents - plans.get(base).cents;
    text('difference', (family === 'Plus' ? 'Plus' : 'Pro 100') + ' 开票版比普通版每月多 ' +
      yuan(delta) + '，按 ' + period + '计算，共相差 ' + yuan(delta * duration) + '。');
  }

  function selectPlan(id) {
    states.budget.plan = id;
    if (plans.has(id)) {
      family = plans.get(id).group;
      states.budget.amount = rawPrice(id);
    }
  }
  function switchTo(next) {
    mode = next;
    const budget = mode === 'budget';
    const state = states[mode];
    document.body.dataset.mode = mode;
    pressed('budget', budget);
    pressed('refund', !budget);
    $('plan').hidden = !budget;
    $('condition').hidden = budget;
    text('option-label', budget ? '参考套餐' : '适用情况');
    $('option-label').htmlFor = budget ? 'plan' : 'condition';
    $('plan').value = states.budget.plan;
    $('condition').value = states.refund.condition;
    $('price').value = state.amount;
    text('money-label', budget ? '每月费用（元）' : '订单实付（元）');
    text('duration-label', budget ? '一年内付费月数' : '核定剩余天数');
    $('duration').min = budget ? '1' : '0';
    $('duration').max = budget ? '12' : '30';
    $('duration').value = String(state.duration);
    text('start-tick', budget ? '1 个月' : '0 天');
    text('end-tick', budget ? '12 个月' : '30 天');
    update();
  }
  function update() {
    clearCopy();
    const budget = mode === 'budget';
    const state = states[mode];
    const range = $('duration');
    const n = state.duration;
    const min = Number(range.min);
    const max = Number(range.max);
    const unit = budget ? '个月' : '天';
    const usable = budget || state.condition === 'eligible';
    const plan = plans.get(state.plan);
    const name = plan ? plan.name : '自填金额';
    text('quantity', usable ? n + ' ' + unit : '不适用');
    range.setAttribute('aria-valuetext', $('quantity').textContent);
    range.style.setProperty('--fill', 100 * (n - min) / (max - min) + '%');
    $('minus').disabled = !usable || n === min;
    $('plus').disabled = !usable || n === max;
    range.disabled = $('price').disabled = !usable;
    text('note', budget ? (plan ? plan.note :
      '请输入每月实际支付的人民币金额，含必要税费和汇兑成本。按月估算，未假定存在年付优惠。') : status[state.condition]);
    text('result-label', budget ? '预计年度支出' : '按质保条款估算');
    text('item-one', budget ? '参考套餐' : '实付金额');
    text('item-two', budget ? '付费时长' : '核定剩余天数');
    text('item-three', budget ? '平摊至全年 · 月均' : '约定质保期');
    let cents;
    let error = '';
    if (usable) {
      try {
        if (state.amount.length > 12) throw new RangeError('金额过长，请删除多余的前导零或检查小数位。');
        cents = parseCents(state.amount);
      } catch (err) { error = err.message; }
    }
    $('error').hidden = !error;
    text('error', error);
    $('price').setAttribute('aria-invalid', String(Boolean(error)));
    $('copy').disabled = !usable || Boolean(error);
    text('one', budget ? name : cents === undefined ? '—' : yuan(cents));
    text('two', usable ? n + ' / ' + max + ' ' + unit : '—');
    $('meter').replaceChildren();
    for (let i = 0; i < max; i++) {
      const mark = document.createElement('i');
      if (usable && i < n) mark.className = 'filled';
      $('meter').append(mark);
    }
    summary = '';
    if (cents === undefined) {
      $('total').className = 'text';
      text('total', error ? '等待有效金额' : '请另查退款规则');
      text('formula', error ? '金额最多保留两位小数' : '当前情况不能按 30 天比例估算');
      text('three', '—');
    } else {
      const value = budget ? annual(cents, n) : refund(cents, n);
      $('total').className = value >= 10000000 ? 'long' : '';
      $('total').replaceChildren(item('small', '¥'), document.createTextNode(formatCents(value)));
      const formula = yuan(cents) + ' × ' + n + (budget ? ' 个月' : ' 天 ÷ 30 天');
      text('formula', formula);
      const average = yuan(Math.floor((value + 6) / 12));
      text('three', budget ? average : '30 天');
      summary = budget
        ? '年度预算 · ' + name + '\n' + formula + ' = ' + yuan(value) + '\n平摊至全年，每月 ' + average + '。按月估算，不代表年付报价。'
        : '退款估算 · 假设符合 AIPlusGate 30 天质保\n' + formula + ' ≈ ' + yuan(value) + '\n仅供估算，金额和资格以原订单核定为准。';
    }
    renderTable();
  }
  $('plan').onchange = () => {
    selectPlan($('plan').value);
    $('price').value = states.budget.amount;
    update();
    if (states.budget.plan === 'custom') $('price').select();
  };
  $('condition').onchange = () => { states.refund.condition = $('condition').value; update(); };
  $('price').oninput = () => {
    const state = states[mode];
    state.amount = $('price').value;
    if (mode === 'budget' && state.plan !== 'custom') {
      try { if (parseCents(state.amount) !== plans.get(state.plan).cents) state.plan = 'custom'; }
      catch { state.plan = 'custom'; }
      $('plan').value = state.plan;
    }
    update();
  };
  $('duration').oninput = () => {
    states[mode].duration = Number($('duration').value);
    update();
  };
  $('minus').onclick = () => { $('duration').stepDown(); $('duration').oninput(); };
  $('plus').onclick = () => { $('duration').stepUp(); $('duration').oninput(); };
  $('budget').onclick = () => switchTo('budget');
  $('refund').onclick = () => switchTo('refund');
  $('reset').onclick = () => {
    states[mode] = defaults()[mode];
    if (mode === 'budget') family = 'Plus';
    switchTo(mode);
  };
  $('show-plus').onclick = () => { family = 'Plus'; renderTable(); };
  $('show-pro').onclick = () => { family = 'Pro'; renderTable(); };
  $('print').onclick = () => window.print();
  $('copy').onclick = async () => {
    const atClick = version;
    const result = summary;
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      if (atClick !== version) return;
      $('copy').querySelector('span').textContent = '已复制';
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(clearCopy, 2300);
    } catch {
      if (atClick !== version) return;
      text('copy-hint', '浏览器未开放剪贴板，请手动复制下方结果。');
      $('manual-copy').value = result;
      $('manual-copy').hidden = false;
      $('manual-copy').focus();
      $('manual-copy').select();
    }
  };
  const checks = [...document.querySelectorAll('.tasks input')];
  function tally() {
    const done = checks.filter(c => c.checked).length;
    text('progress', done === checks.length ? '全部核对完成' : done + ' / ' + checks.length);
  }
  checks.forEach(c => { c.checked = false; c.onchange = tally; });
  tally();
  switchTo('budget');
})();
