// 公开报价快照。金额单位为分，月价仅供估算，不能代替实时订单。
(function (root) {
  'use strict';
  const catalog = {
    checked: '2026-12-27',
    source: 'https://aiplusgate.com/#plans',
    terms: 'https://aiplusgate.com/terms/',
    plans: [
      { id: 'card', group: 'Plus', name: 'Plus 自助卡充', cents: 14500, invoice: '不含发票',
        note: '限无有效订阅的个人账号。曾通过苹果或 Google Play 订阅的，需在实际到期满 72 小时后兑换。外部兑换方可能要求会话资料。' },
      { id: 'plus', group: 'Plus', name: 'Plus 普通代充', cents: 15800, invoice: '普通版不可补选开票',
        note: '代充涉及登录会话凭据，会覆盖原订阅剩余时间。如需发票，请在付款前核对开票版。' },
      { id: 'plus-invoice', group: 'Plus', name: 'Plus 开票版', cents: 16800, invoice: '付款前选开票版',
        note: '开票版同样涉及登录会话凭据，会覆盖剩余时间。请先向财务确认开票主体与凭证要求。' },
      { id: 'pro100', group: 'Pro', name: 'Pro 100 普通版', cents: 78800, invoice: '普通版不可补选开票',
        note: '涉及登录会话凭据。原有 Plus 或 Pro 剩余时间会被覆盖，升级前请核对到期日。' },
      { id: 'pro100-invoice', group: 'Pro', name: 'Pro 100 开票版', cents: 83600, invoice: '付款前选开票版',
        note: '涉及登录会话凭据，会覆盖原订阅剩余时间。付款前请先核对开票主体与抬头。' },
      { id: 'pro200', group: 'Pro', name: 'Pro 200', cents: 138800, invoice: '含票金额需另核实',
        note: '涉及登录会话凭据，会覆盖原订阅剩余时间。需开票时请先确认是否支持及最终金额。' },
      { id: 'pro500', group: 'Pro', name: 'Pro 500', cents: 368800, invoice: '开票条件待确认',
        note: '人工确认的参考价，需单独核实账号条件、交付和售后范围。请勿套用这里的 30 天退款示例。' }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = catalog;
  else root.SubscriptionPlans = catalog;
})(globalThis);
