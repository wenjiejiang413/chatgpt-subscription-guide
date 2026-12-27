(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SubscriptionMath = factory();
  }
}(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var MAX_CENTS = 99999999;
  var DAYS = 30;

  function integerInRange(value, min, max, name) {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new RangeError(name + '须为 ' + min + ' 至 ' + max + ' 之间的整数');
    }
    return value;
  }

  // 从十进制文本拆出元和分，避免先转浮点数再乘 100。
  function parseCents(text) {
    var match = typeof text === 'string' && /^([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(text);
    if (!match) {
      throw new RangeError('请输入非负金额，最多保留两位小数');
    }
    var yuan = Number(match[1]);
    if (yuan > 999999) {
      throw new RangeError('金额不能超过 999999.99 元');
    }
    var cents = ((match[2] || '') + '00').slice(0, 2);
    return yuan * 100 + Number(cents);
  }

  // 年度总额可能高于单月上限，按完整的整数分字符串分组。
  function formatCents(cents) {
    integerInRange(cents, 0, Number.MAX_SAFE_INTEGER, '金额（分）');
    var digits = String(cents);
    var whole = digits.slice(0, -2) || '0';
    var fraction = ('00' + digits).slice(-2);
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + fraction;
  }

  function annual(monthlyCents, months) {
    integerInRange(monthlyCents, 0, MAX_CENTS, '月费（分）');
    integerInRange(months, 1, 12, '付费月数');
    return monthlyCents * months;
  }

  // 先乘剩余天数，最后仅舍入一次。余数达到 15 即满半分。
  function refund(paidCents, remainingDays) {
    integerInRange(paidCents, 0, MAX_CENTS, '实付金额（分）');
    integerInRange(remainingDays, 0, DAYS, '剩余天数');
    var numerator = paidCents * remainingDays;
    var remainder = numerator % DAYS;
    return (numerator - remainder) / DAYS + (remainder >= DAYS / 2 ? 1 : 0);
  }

  return Object.freeze({
    parseCents: parseCents,
    formatCents: formatCents,
    annual: annual,
    refund: refund
  });
}));
