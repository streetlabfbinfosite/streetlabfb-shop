// Dashboard numbers: visitors, orders, conversion, revenue, by day (or month).

const db = require('./db');
const { dayKey, addDays } = require('./util');

const PRESETS = {
  '7d': { days: 7, label: 'Last 7 days' },
  '30d': { days: 30, label: 'Last 30 days' },
  '90d': { days: 90, label: 'Last 90 days' },
  '12m': { months: 12, label: 'Last 12 months' }
};

function orderNet(o) {
  return Math.max(0, (o.subtotal - (o.discount || 0)) - (o.refunded || 0));
}

function bucketize(keys, monthly) {
  const data = db.get();
  const tz = data.settings.timezone;
  const map = new Map();
  for (const k of keys) map.set(k, { key: k, visitors: 0, orders: 0, gross: 0, net: 0, shipping: 0, tax: 0 });
  const bk = (d) => (monthly ? d.slice(0, 7) : d);
  for (const [d, v] of Object.entries(data.visits)) {
    const b = map.get(bk(d));
    if (b) b.visitors += v.visitors || 0;
  }
  for (const o of data.orders) {
    const b = map.get(bk(dayKey(new Date(o.createdAt), tz)));
    if (!b) continue;
    b.orders += 1;
    b.gross += o.total;
    b.net += orderNet(o);
    b.shipping += o.shipping || 0;
    b.tax += o.tax || 0;
  }
  return keys.map((k) => {
    const b = map.get(k);
    b.conversion = b.visitors ? (b.orders / b.visitors) * 100 : 0;
    return b;
  });
}

function monthKeys(endMonth, n) {
  const [y, m] = endMonth.split('-').map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(d.toISOString().slice(0, 7));
  }
  return out;
}

function totals(buckets) {
  const t = buckets.reduce((a, b) => {
    a.visitors += b.visitors; a.orders += b.orders; a.gross += b.gross; a.net += b.net; a.shipping += b.shipping; a.tax += b.tax;
    return a;
  }, { visitors: 0, orders: 0, gross: 0, net: 0, shipping: 0, tax: 0 });
  t.conversion = t.visitors ? (t.orders / t.visitors) * 100 : 0;
  t.aov = t.orders ? Math.round(t.net / t.orders) : 0;
  return t;
}

function compute({ range = '7d', offset = 0, compare = 'previous' } = {}) {
  const data = db.get();
  const preset = PRESETS[range] || PRESETS['7d'];
  const today = dayKey(new Date(), data.settings.timezone);
  offset = Math.max(0, parseInt(offset, 10) || 0);
  let keys, prevKeys, monthly = false, start, end;

  if (preset.months) {
    monthly = true;
    const endMonth = monthKeys(today.slice(0, 7), 1 + offset * 12)[0];
    keys = monthKeys(endMonth, 12);
    prevKeys = monthKeys(keys[0], 13).slice(0, 12); // the 12 months before
    start = keys[0] + '-01';
    end = offset ? keys[11] + '-28' : today;
  } else {
    const n = preset.days;
    end = addDays(today, -offset * n);
    start = addDays(end, -(n - 1));
    keys = Array.from({ length: n }, (_, i) => addDays(start, i));
    prevKeys = compare === 'year'
      ? keys.map((k) => addDays(k, -364)) // same weekday last year
      : keys.map((k) => addDays(k, -n));
  }

  const cur = bucketize(keys, monthly);
  const prev = compare === 'none' ? null : bucketize(prevKeys, monthly);

  // top sellers for the window
  const sold = {};
  const tz = data.settings.timezone;
  for (const o of data.orders) {
    const d = dayKey(new Date(o.createdAt), tz);
    const k = monthly ? d.slice(0, 7) : d;
    if (!keys.includes(k)) continue;
    for (const it of o.items) {
      sold[it.productId] = sold[it.productId] || { qty: 0, sales: 0 };
      sold[it.productId].qty += it.qty;
      sold[it.productId].sales += it.unit * it.qty;
    }
  }
  const top = data.products
    .map((p) => ({ id: p.id, name: p.name, image: p.images[0] || '', views: p.views || 0, sold: sold[p.id]?.qty || 0, sales: sold[p.id]?.sales || 0 }))
    .sort((a, b) => b.sales - a.sales || b.sold - a.sold || b.views - a.views);

  return {
    range, offset, compare, monthly, label: preset.label, start, end, isCurrent: offset === 0,
    buckets: cur.map((b, i) => ({ ...b, prev: prev ? prev[i] : null })),
    totals: totals(cur),
    prevTotals: prev ? totals(prev) : null,
    top
  };
}

module.exports = { compute, PRESETS };
