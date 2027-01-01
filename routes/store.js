const express = require('express');
const db = require('../lib/db');
const views = require('../views/store');
const { quote } = require('../lib/pricing');
const paypal = require('../lib/paypal');
const { dayKey, uid } = require('../lib/util');

const router = express.Router();
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|curl|wget|python|headless|monitor|lighthouse/i;

// Count one visitor per browser per day (Big Cartel-style "Visitors").
router.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api') || BOT.test(req.get('user-agent') || '')) return next();
  const data = db.get();
  const today = dayKey(new Date(), data.settings.timezone);
  const v = (data.visits[today] = data.visits[today] || { visitors: 0, views: 0 });
  v.views++;
  if (parseCookie(req.headers.cookie).slfb_v !== today) {
    v.visitors++;
    res.setHeader('Set-Cookie', `slfb_v=${today}; Path=/; Max-Age=172800; SameSite=Lax`);
  }
  db.save();
  next();
});
function parseCookie(str = '') {
  return Object.fromEntries(str.split(';').map((p) => p.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}

const visible = () => db.get().products.filter((p) => p.status !== 'hidden').sort((a, b) => a.position - b.position);

router.get('/', (req, res) => {
  const all = visible();
  const featured = all.filter((p) => p.featured);
  res.send(views.home(db.get().settings, featured.length ? featured : all));
});

router.get('/products', (req, res) => {
  const q = String(req.query.search || '').trim().toLowerCase();
  let list = visible();
  if (q) list = list.filter((p) => (p.name + ' ' + p.description).toLowerCase().includes(q));
  res.send(views.productsPage(db.get().settings, list, req.query.search));
});

router.get('/product/:slug', (req, res, next) => {
  const data = db.get();
  const slug = req.params.slug.replace(/\.js$/, '');
  if (data.redirects[slug]) return res.redirect(301, '/product/' + data.redirects[slug]);
  const p = data.products.find((x) => x.slug === slug && x.status !== 'hidden');
  if (!p) return next();
  if (!BOT.test(req.get('user-agent') || '')) { p.views = (p.views || 0) + 1; db.save(); }
  res.send(views.productPage(data.settings, p));
});

router.get('/cart', (req, res) => res.send(views.cartPage(db.get().settings)));

router.get('/checkout', (req, res) => {
  const c = paypal.creds();
  res.send(views.checkoutPage(db.get().settings, { clientId: c.clientId, configured: paypal.isConfigured(), mock: paypal.isMock() }));
});

router.get('/thanks/:token', (req, res, next) => {
  const o = db.get().orders.find((x) => x.token === req.params.token);
  if (!o) return next();
  res.send(views.thanksPage(db.get().settings, o));
});

router.get('/contact', (req, res) => res.send(views.contactPage(db.get().settings, { sent: req.query.sent === '1' })));
router.post('/contact', express.urlencoded({ extended: false, limit: '20kb' }), (req, res) => {
  const { name = '', email = '', subject = '', message = '', website = '' } = req.body;
  if (website) return res.redirect('/contact?sent=1'); // spam trap
  if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message.trim()) {
    return res.status(400).send(views.contactPage(db.get().settings, { error: 'Please fill in your name, a valid email and a message.', values: req.body }));
  }
  db.get().messages.unshift({ id: uid(10), name: name.slice(0, 120), email: email.slice(0, 200), subject: subject.slice(0, 200), message: message.slice(0, 5000), createdAt: new Date().toISOString(), read: false });
  db.save();
  res.redirect('/contact?sent=1');
});

// ---- live chat ----
const chat = require('../lib/chat');
const push = require('../lib/push');
function chatPush(c, text) {
  const who = c.name || 'Someone';
  push.sendAll({ title: `💬 ${who} sent a chat`, body: text.slice(0, 160), url: `/admin/chats/${c.id}`, tag: 'chat-' + c.id })
    .catch((e) => console.error('Chat notification failed:', e.message));
}
router.get('/api/chat/config', (req, res) => {
  const s = db.get().settings, cs = chat.settings();
  res.set('Cache-Control', 'no-store').json({ enabled: cs.enabled !== false, greeting: cs.greeting || '', online: chat.ownerOnline(), storeName: s.storeName, logo: '/app-icon.png' });
});
router.post('/api/chat/start', express.json({ limit: '10kb' }), (req, res) => {
  if (chat.settings().enabled === false) return res.status(403).json({ error: 'Chat is turned off right now.' });
  if (req.body.website) return res.json({ id: 'x', token: 'x', messages: [] }); // spam trap
  try {
    const c = chat.start({ ...req.body, ip: req.ip });
    chatPush(c, c.messages[0].text);
    res.json({ token: c.token, ...chat.publicView(c) });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
router.post('/api/chat/send', express.json({ limit: '10kb' }), (req, res) => {
  const c = chat.findForVisitor(req.body.id, req.body.token);
  if (!c) return res.status(404).json({ error: 'gone' });
  try {
    const m = chat.addVisitorMessage(c, req.body.text, req.ip);
    chatPush(c, m.text);
    res.json(chat.publicView(c, req.body.after));
  } catch (e) { res.status(400).json({ error: e.message }); }
});
router.get('/api/chat/poll', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const c = chat.findForVisitor(req.query.id, req.query.token);
  if (!c) return res.status(404).json({ error: 'gone' });
  if (chat.limited('poll:' + req.ip, 120, 60 * 1000)) return res.status(429).json({ error: 'slow down' });
  const unread = c.visitorUnread || 0;
  if (req.query.seen === '1' && unread) { c.visitorUnread = 0; db.save(); }
  res.json({ ...chat.publicView(c, req.query.after), unread });
});

// ---- JSON API ----
router.post('/api/quote', express.json({ limit: '50kb' }), (req, res) => {
  const { items, state, country, discountCode } = req.body || {};
  res.json(quote(Array.isArray(items) ? items.slice(0, 50) : [], { state, country }, discountCode));
});

function cleanCustomer(c = {}) {
  const s = (v, n) => String(v || '').trim().slice(0, n);
  return { email: s(c.email, 200), name: s(c.name, 200), address1: s(c.address1, 300), address2: s(c.address2, 300), city: s(c.city, 120), state: s(c.state, 2).toUpperCase(), zip: s(c.zip, 10).toUpperCase(), country: c.country === 'CA' ? 'CA' : 'US', note: s(c.note, 1000) };
}

router.post('/api/paypal/create-order', express.json({ limit: '50kb' }), async (req, res) => {
  try {
    if (!paypal.isConfigured()) return res.status(400).json({ error: 'Payments are not set up yet.' });
    const cust = cleanCustomer(req.body.customer);
    const { US_STATES, CA_PROVINCES } = require('../lib/pricing');
    const okRegion = cust.country === 'CA' ? !!CA_PROVINCES[cust.state] : !!US_STATES[cust.state];
    const okZip = cust.country === 'CA' ? /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/.test(cust.zip) : /^\d{5}(-\d{4})?$/.test(cust.zip);
    if (cust.country === 'CA' && okZip && !cust.zip.includes(' ')) cust.zip = cust.zip.slice(0, 3) + ' ' + cust.zip.slice(3);
    if (!cust.email || !cust.name || !cust.address1 || !cust.city || !okRegion || !okZip) {
      return res.status(400).json({ error: 'Please complete your shipping details.' });
    }
    const items = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
    const q = quote(items, { state: cust.state, country: cust.country }, req.body.discountCode);
    const blocking = q.problems.filter((p) => !p.startsWith('Only '));
    if (!q.lines.length) return res.status(400).json({ error: 'Your cart is empty.' });
    if (blocking.length) return res.status(400).json({ error: blocking.join(' ') });
    const ref = uid(12);
    const order = await paypal.createOrder(q, cust, ref);
    const data = db.get();
    // tidy up abandoned checkouts older than 2 days
    for (const [k, v] of Object.entries(data.pending)) if (Date.now() - new Date(v.createdAt) > 172800000) delete data.pending[k];
    data.pending[order.id] = { ref, quote: q, customer: cust, discountCode: q.discountApplied, createdAt: new Date().toISOString() };
    db.save();
    res.json({ id: order.id });
  } catch (e) {
    console.error(e.message, e.paypal ? JSON.stringify(e.paypal) : '');
    res.status(500).json({ error: 'We couldn’t start the PayPal payment. Please try again.' });
  }
});

router.post('/api/paypal/capture', express.json({ limit: '10kb' }), async (req, res) => {
  const id = String(req.body.orderID || '');
  const data = db.get();
  const existing = data.orders.find((o) => o.paypalOrderId === id);
  if (existing) return res.json({ token: existing.token });
  const pend = data.pending[id];
  if (!pend) return res.status(400).json({ error: 'This checkout has expired. Please try again.' });
  try {
    const cap = await paypal.captureOrder(id);
    const capture = cap.purchase_units?.[0]?.payments?.captures?.[0];
    if (cap.status !== 'COMPLETED' || !capture || capture.status === 'DECLINED') {
      return res.status(402).json({ error: 'The payment was not completed. Please try another payment method.' });
    }
    const q = pend.quote, c = pend.customer;
    const order = {
      id: uid(10), token: uid(24), number: data.nextOrderNumber++,
      createdAt: new Date().toISOString(),
      email: c.email, shipName: c.name, address1: c.address1, address2: c.address2, city: c.city, state: c.state, zip: c.zip, country: c.country,
      note: c.note,
      items: q.lines.map((l) => ({ productId: l.productId, variantId: l.variantId, name: l.name, option: l.option, unit: l.unit, qty: l.qty, image: l.image })),
      subtotal: q.subtotal, discount: q.discount, discountCode: q.discountApplied || '', shipping: q.shipping, tax: q.tax, taxRate: q.taxRate, total: q.total,
      paypalOrderId: id, captureId: capture.id, captureStatus: capture.status, payerEmail: cap.payer?.email_address || '',
      status: 'unshipped', refunded: 0, tracking: '', carrier: '', adminNotes: '', history: [{ at: new Date().toISOString(), text: 'Order placed and paid with PayPal' }]
    };
    data.orders.unshift(order);
    // stock + discount usage
    for (const it of order.items) {
      const p = data.products.find((x) => x.id === it.productId);
      const v = p?.variants.find((x) => x.id === it.variantId);
      if (v && v.stock !== null && v.stock !== undefined) v.stock = Math.max(0, v.stock - it.qty);
    }
    if (order.discountCode) {
      const d = data.discounts.find((x) => x.code === order.discountCode);
      if (d) d.uses = (d.uses || 0) + 1;
    }
    delete data.pending[id];
    db.save();
    res.json({ token: order.token });
    require('../lib/push').notifyOrder(order); // ping your phone
  } catch (e) {
    console.error(e.message, e.paypal ? JSON.stringify(e.paypal) : '');
    const declined = e.paypal?.details?.some((d) => d.issue === 'INSTRUMENT_DECLINED');
    res.status(500).json({ error: declined ? 'Your payment method was declined. Please try another one.' : 'We couldn’t complete the payment. You have not been charged.' });
  }
});

module.exports = router;
