// Order notifications on your phone (Web Push).
// Your iPhone gets these once the admin is added to the Home Screen and notifications
// are turned on from Admin → Notifications. Keys and phone subscriptions live in db.json.

const webpush = require('web-push');
const db = require('./db');
const { centsToStr } = require('./util');

function keys() {
  const data = db.get();
  if (!data.settings.vapid || !data.settings.vapid.publicKey) {
    data.settings.vapid = webpush.generateVAPIDKeys();
    db.saveNow();
  }
  return data.settings.vapid;
}

function subs() {
  const data = db.get();
  if (!Array.isArray(data.pushSubs)) data.pushSubs = [];
  return data.pushSubs;
}

function addSub(sub, ua) {
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    throw new Error('Bad subscription');
  }
  const list = subs();
  const i = list.findIndex((s) => s.endpoint === sub.endpoint);
  const entry = { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) }, ua: String(ua || '').slice(0, 200), createdAt: new Date().toISOString() };
  if (i >= 0) list[i] = entry; else list.push(entry);
  db.saveNow();
  return list.length;
}

function removeSub(endpoint) {
  const data = db.get();
  data.pushSubs = subs().filter((s) => s.endpoint !== endpoint);
  db.saveNow();
}

async function sendAll(payload) {
  const list = subs().slice();
  if (!list.length) return { sent: 0, failed: 0 };
  const k = keys();
  const contact = db.get().settings.contactEmail || 'admin@streetlabfb.shop';
  webpush.setVapidDetails('mailto:' + contact, k.publicKey, k.privateKey);
  let sent = 0, failed = 0;
  await Promise.all(list.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 24 * 3600, urgency: 'high' });
      sent++;
    } catch (e) {
      failed++;
      if (e.statusCode === 404 || e.statusCode === 410) removeSub(s.endpoint); // phone unsubscribed or reset
      else console.error('Push failed:', e.statusCode || '', e.body || e.message);
    }
  }));
  return { sent, failed };
}

function notifyOrder(order) {
  const items = order.items.map((it) => `${it.qty > 1 ? it.qty + '× ' : ''}${it.name}${it.option ? ' (' + it.option + ')' : ''}`).join(', ');
  return sendAll({
    title: `New order! $${centsToStr(order.total)}`,
    body: `#${order.number} · ${order.shipName || order.email} · ${items}`.slice(0, 180),
    url: `/admin/orders/${order.id}`,
    tag: 'order-' + order.id
  }).catch((e) => console.error('Order notification failed:', e.message));
}

module.exports = { keys, addSub, removeSub, sendAll, notifyOrder, count: () => subs().length };
