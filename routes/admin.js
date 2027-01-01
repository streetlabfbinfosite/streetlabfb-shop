const V_ASSET = require('../lib/asset-version');
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const db = require('../lib/db');
const V = require('../views/admin');
const stats = require('../lib/stats');
const paypal = require('../lib/paypal');
const { UPLOAD_DIR } = require('../lib/images');
const { toCents, uid, fmtDateTime, centsToStr } = require('../lib/util');
const { US_STATES } = require('../lib/pricing');
const { cleanOptionImages } = require('../lib/option-images');

const router = express.Router();

// First-time setup needs a one-time code printed in the server log, so a stranger
// can't create the admin password before you do.
const crypto = require('crypto');
const SETUP_CODE = crypto.randomBytes(4).toString('hex').toUpperCase();
if (!db.get().admin.passwordHash) {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 10) {
    db.get().admin.passwordHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12); db.saveNow();
  } else {
    console.log(`\n  Admin setup code: ${SETUP_CODE}\n  Open /admin and enter it to create your password.\n`);
  }
}
const form = express.urlencoded({ extended: false, limit: '2mb' });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, uid(12) + (path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg'))
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 40 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype))
});

// Block cross-site form posts.
router.use((req, res, next) => {
  if (req.method === 'POST') {
    const origin = req.get('origin') || req.get('referer') || '';
    if (origin) {
      try { if (new URL(origin).host !== req.get('host')) return res.status(403).send('Forbidden'); } catch { return res.status(403).send('Forbidden'); }
    }
  }
  next();
});

const flash = (req, text, type = 'ok') => { req.session.flash = { text, type }; };
function render(req, res, opts) {
  const data = db.get();
  const f = req.session.flash; req.session.flash = null;
  res.set('Cache-Control', 'no-store');
  res.send(V.layout({ s: data.settings, unread: data.messages.filter((m) => !m.read).length + require('../lib/chat').unreadCount(), flash: f, ...opts }));
}

// ---- auth ----
const attempts = new Map();
function tooMany(ip) {
  const a = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 15 * 60000) { a.n = 0; a.t = Date.now(); }
  return a.n >= 8;
}

router.get('/login', (req, res) => {
  const data = db.get();
  if (!data.admin.passwordHash) return res.send(V.authPage({ s: data.settings, mode: 'setup' }));
  res.send(V.authPage({ s: data.settings, mode: 'login' }));
});
router.post('/login', form, async (req, res) => {
  const data = db.get();
  const ip = req.ip;
  if (!data.admin.passwordHash) {
    const { password = '', confirm = '', code = '' } = req.body;
    if (tooMany(ip)) return res.status(429).send(V.authPage({ s: data.settings, mode: 'setup', error: 'Too many attempts. Try again in 15 minutes.' }));
    if (code.trim().toUpperCase() !== SETUP_CODE) {
      const a = attempts.get(ip) || { n: 0, t: Date.now() }; a.n++; attempts.set(ip, a);
      return res.send(V.authPage({ s: data.settings, mode: 'setup', error: 'That setup code is wrong. It’s printed in your server log when the shop starts.' }));
    }
    if (password.length < 10) return res.send(V.authPage({ s: data.settings, mode: 'setup', error: 'Use at least 10 characters.' }));
    if (password !== confirm) return res.send(V.authPage({ s: data.settings, mode: 'setup', error: 'Passwords don’t match.' }));
    data.admin.passwordHash = await bcrypt.hash(password, 12);
    db.saveNow();
    req.session.admin = true;
    return res.redirect('/admin');
  }
  if (tooMany(ip)) return res.status(429).send(V.authPage({ s: data.settings, mode: 'login', error: 'Too many attempts. Try again in 15 minutes.' }));
  const ok = await bcrypt.compare(req.body.password || '', data.admin.passwordHash);
  if (!ok) {
    const a = attempts.get(ip) || { n: 0, t: Date.now() }; a.n++; attempts.set(ip, a);
    return res.status(401).send(V.authPage({ s: data.settings, mode: 'login', error: 'Wrong password.' }));
  }
  attempts.delete(ip);
  req.session.admin = true;
  res.redirect(req.session.returnTo || '/admin');
});
router.post('/logout', (req, res) => { req.session = null; res.redirect('/admin/login'); });

router.use((req, res, next) => {
  if (req.session.admin) { require('../lib/chat').ownerActive(); return next(); }
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  res.redirect('/admin/login');
});

// ---- live chats ----
const chat = require('../lib/chat');
router.get('/chats', (req, res) => {
  const data = db.get();
  render(req, res, { title: 'Chats', active: 'messages', body: V.chatsList({ list: chat.list(), tz: data.settings.timezone, cs: chat.settings(), pushCount: require('../lib/push').count(), counts: { messages: data.messages.filter((m) => !m.read).length, chats: chat.unreadCount() } }) });
});
router.post('/chats/settings', form, (req, res) => {
  const cs = chat.settings();
  cs.enabled = req.body.enabled === '1';
  cs.greeting = String(req.body.greeting || '').trim().slice(0, 300);
  db.save();
  flash(req, cs.enabled ? 'Saved. The chat bubble is on.' : 'Saved. The chat bubble is off.');
  res.redirect('/admin/chats');
});
router.get('/chats/:id', (req, res, next) => {
  const c = chat.find(req.params.id);
  if (!c) { flash(req, 'That chat was deleted.', 'err'); return res.redirect('/admin/chats'); }
  if (c.unread) { c.unread = 0; db.save(); }
  render(req, res, { title: `Chat · ${c.name || 'Visitor'}`, active: 'messages', body: V.chatThread({ c, tz: db.get().settings.timezone }), scripts: `<script src="/static/admin-chat.js?v=${V_ASSET}"></script>` });
});
router.get('/chats/:id/poll', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const c = chat.find(req.params.id);
  if (!c) return res.status(404).json({ error: 'gone' });
  if (c.unread) { c.unread = 0; db.save(); }
  res.json({ messages: chat.messagesAfter(c, String(req.query.after || '')) });
});
router.post('/chats/:id/send', express.json({ limit: '20kb' }), (req, res) => {
  const c = chat.find(req.params.id);
  if (!c) return res.status(404).json({ error: 'This chat was deleted.' });
  try { chat.addOwnerMessage(c, req.body.text); res.json({ messages: chat.messagesAfter(c, String(req.body.after || '')) }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
router.post('/chats/:id/delete', (req, res) => {
  chat.remove(req.params.id);
  flash(req, 'Chat deleted.');
  res.redirect('/admin/chats');
});

// ---- order notifications (phone) ----
const push = require('../lib/push');
const fs = require('fs');
router.get('/notifications', (req, res) => {
  render(req, res, { title: 'Notifications', active: 'notifications', body: V.notifications({ s: db.get().settings, count: push.count(), publicKey: push.keys().publicKey, hasIcon: fs.existsSync(path.join(UPLOAD_DIR, 'app-icon.png')) }) });
});
router.post('/notifications/subscribe', express.json({ limit: '10kb' }), (req, res) => {
  try { res.json({ ok: true, count: push.addSub(req.body, req.get('user-agent')) }); }
  catch (e) { res.status(400).json({ error: 'That device couldn’t be set up.' }); }
});
router.post('/notifications/test', express.json({ limit: '1kb' }), async (req, res) => {
  const r = await push.sendAll({ title: `${db.get().settings.storeName}: notifications are on ✅`, body: 'You’ll get one like this for every new order.', url: '/admin/orders', tag: 'test' });
  res.json(r);
});
router.post('/notifications/icon', express.json({ limit: '3mb' }), (req, res) => {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.png || ''));
  if (!m) return res.status(400).json({ error: 'Not a PNG' });
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length > 2 * 1024 * 1024 || buf.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') return res.status(400).json({ error: 'Not a PNG' });
  fs.writeFileSync(path.join(UPLOAD_DIR, 'app-icon.png'), buf);
  res.json({ ok: true });
});

// ---- dashboard ----
router.get('/', (req, res) => {
  const data = db.get();
  const st = stats.compute({ range: req.query.range, offset: req.query.offset, compare: req.query.compare });
  const checklist = [];
  if (!paypal.isConfigured()) checklist.push({ href: '/admin/settings/payments', text: 'Connect PayPal' });
  else if (paypal.creds().mode !== 'live' && !paypal.isMock()) checklist.push({ href: '/admin/settings/payments', text: 'PayPal is in Sandbox (test) mode – switch to Live to take real payments' });
  if (!data.settings.taxReviewed) checklist.push({ href: '/admin/settings/tax', text: 'Review sales tax' });
  render(req, res, { title: 'Dashboard', active: 'dashboard', body: V.dashboard({ s: data.settings, st, checklist }), scripts: `<script src="/static/chart.js?v=${V_ASSET}"></script>` });
});

// ---- orders ----
function filterOrders(q = {}) {
  let list = db.get().orders;
  const status = q.status || 'all';
  if (status === 'refunded') list = list.filter((o) => o.status === 'refunded' || o.status === 'partially_refunded');
  else if (status !== 'all') list = list.filter((o) => o.status === status);
  const s = String(q.q || '').trim().toLowerCase().replace(/^#/, '');
  if (s) list = list.filter((o) => [o.number, o.shipName, o.email, o.city, o.zip].join(' ').toLowerCase().includes(s));
  return list;
}
router.get('/orders', (req, res) => {
  const all = db.get().orders;
  const counts = {
    all: all.length, unshipped: all.filter((o) => o.status === 'unshipped').length, shipped: all.filter((o) => o.status === 'shipped').length,
    refunded: all.filter((o) => o.status.includes('refunded')).length
  };
  render(req, res, { title: 'Orders', active: 'orders', body: V.ordersList({ orders: filterOrders(req.query), filter: req.query.status || 'all', search: req.query.q || '', counts, tz: db.get().settings.timezone }) });
});
router.get('/orders/export.csv', (req, res) => {
  const tz = db.get().settings.timezone;
  const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ['Order', 'Date', 'Status', 'Name', 'Email', 'Address 1', 'Address 2', 'City', 'State', 'ZIP', 'Country', 'Items', 'Subtotal', 'Discount', 'Discount code', 'Shipping', 'Tax rate %', 'Sales tax', 'Total', 'Refunded', 'Carrier', 'Tracking', 'PayPal capture ID'];
  const rows = filterOrders(req.query).map((o) => [o.number, fmtDateTime(o.createdAt, tz), o.status, o.shipName, o.email, o.address1, o.address2, o.city, o.state, o.zip, o.country,
    o.items.map((i) => `${i.qty} x ${i.name}${i.option ? ' (' + i.option + ')' : ''}`).join('; '),
    centsToStr(o.subtotal), centsToStr(o.discount), o.discountCode, centsToStr(o.shipping), o.taxRate, centsToStr(o.tax), centsToStr(o.total), centsToStr(o.refunded), o.carrier, o.tracking, o.captureId]);
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="orders.csv"');
  res.send([head, ...rows].map((r) => r.map(cell).join(',')).join('\n'));
});
const findOrder = (id) => db.get().orders.find((o) => o.id === id);
router.get('/orders/:id', (req, res, next) => {
  const o = findOrder(req.params.id); if (!o) return next();
  render(req, res, { title: 'Order #' + o.number, active: 'orders', body: V.orderDetail({ o, tz: db.get().settings.timezone }) });
});
router.post('/orders/:id/ship', form, (req, res, next) => {
  const o = findOrder(req.params.id); if (!o) return next();
  o.status = 'shipped'; o.carrier = String(req.body.carrier || '').slice(0, 40); o.tracking = String(req.body.tracking || '').slice(0, 80);
  o.history.push({ at: new Date().toISOString(), text: `Marked as shipped${o.tracking ? ` (${o.carrier} ${o.tracking})` : ''}` });
  db.save(); flash(req, `Order #${o.number} marked as shipped.`); res.redirect('/admin/orders/' + o.id);
});
router.post('/orders/:id/unship', (req, res, next) => {
  const o = findOrder(req.params.id); if (!o) return next();
  o.status = 'unshipped'; o.history.push({ at: new Date().toISOString(), text: 'Marked as unshipped' });
  db.save(); res.redirect('/admin/orders/' + o.id);
});
router.post('/orders/:id/notes', form, (req, res, next) => {
  const o = findOrder(req.params.id); if (!o) return next();
  o.adminNotes = String(req.body.adminNotes || '').slice(0, 5000); db.save(); flash(req, 'Note saved.'); res.redirect('/admin/orders/' + o.id);
});
router.post('/orders/:id/refund', form, async (req, res, next) => {
  const o = findOrder(req.params.id); if (!o) return next();
  const max = o.total - (o.refunded || 0);
  const amt = Math.min(max, toCents(req.body.amount));
  if (amt <= 0) { flash(req, 'Enter an amount to refund.', 'err'); return res.redirect('/admin/orders/' + o.id); }
  try {
    const r = await paypal.refundCapture(o.captureId, amt === o.total && !o.refunded ? null : amt);
    o.refunded = (o.refunded || 0) + amt;
    o.status = o.refunded >= o.total ? 'refunded' : 'partially_refunded';
    o.history.push({ at: new Date().toISOString(), text: `Refunded $${centsToStr(amt)} via PayPal (${r.id})` });
    db.save(); flash(req, `Refunded $${centsToStr(amt)}.`);
  } catch (e) {
    flash(req, 'Refund failed: ' + e.message, 'err');
  }
  res.redirect('/admin/orders/' + o.id);
});

// ---- products ----
const sorted = () => db.get().products.slice().sort((a, b) => a.position - b.position);
router.get('/products', (req, res) => render(req, res, { title: 'Products', active: 'products', body: V.productsList({ products: sorted() }) }));
router.get('/products/new', (req, res) => {
  const p = { name: '', slug: '', price: 0, description: '', images: [], groups: [], variants: [{ id: uid(8), name: '', price: null, stock: null }], status: 'active', featured: true };
  render(req, res, { title: 'Add product', active: 'products', body: V.productForm({ p, isNew: true }), scripts: `<script src="/static/product-editor.js?v=${V_ASSET}"></script>` });
});
router.get('/products/:id', (req, res, next) => {
  const p = db.get().products.find((x) => x.id === req.params.id); if (!p) return next();
  render(req, res, { title: p.name, active: 'products', body: V.productForm({ p, isNew: false }), scripts: `<script src="/static/product-editor.js?v=${V_ASSET}"></script>` });
});

function applyProduct(p, body, files) {
  const data = db.get();
  p.name = String(body.name || '').trim().slice(0, 150) || 'Untitled';
  p.price = Math.max(0, toCents(body.price));
  p.description = String(body.description || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '').slice(0, 20000);
  p.status = ['active', 'hidden', 'soldout', 'coming_soon'].includes(body.status) ? body.status : 'active';
  p.featured = !!body.featured;
  const wanted = String(body.slug || '').trim();
  const oldSlug = p.slug;
  p.slug = db.uniqueSlug(wanted || p.name, p.id);
  if (oldSlug && oldSlug !== p.slug) data.redirects[oldSlug] = p.slug;
  let imgs = [];
  try { imgs = JSON.parse(body.imagesJson || '[]').filter((s) => typeof s === 'string'); } catch {}
  files = files || [];
  const gallery = files.filter((f) => f.fieldname === 'photos');
  p.images = [...imgs, ...gallery.map((f) => '/uploads/' + f.filename)].slice(0, 20);
  let groups = [], variants = [];
  try { groups = JSON.parse(body.groupsJson || '[]'); } catch {}
  try { variants = JSON.parse(body.variantsJson || '[]'); } catch {}
  p.groups = groups.filter((g) => g && g.name && Array.isArray(g.values) && g.values.length)
    .map((g) => ({ name: String(g.name).slice(0, 60), values: [...new Set(g.values.map((v) => String(v).trim()).filter(Boolean))].slice(0, 30) }))
    .slice(0, 4);
  const built = db.buildVariants(p.groups, p.price, p.variants || []);
  p.variants = built.map((v) => {
    const sent = variants.find((x) => x.name === v.name);
    if (!sent) return v;
    const price = sent.price === '' || sent.price === null || sent.price === undefined ? null : toCents(sent.price);
    const stock = sent.stock === '' || sent.stock === null || sent.stock === undefined ? null : Math.max(0, parseInt(sent.stock, 10) || 0);
    return { ...v, price: price === p.price ? null : price, stock };
  });
  // photos for option values (e.g. one per brick color)
  let optImgs = {};
  try { optImgs = JSON.parse(body.optionImagesJson || '{}') || {}; } catch {}
  for (const f of files) {
    const m = /^optimg:([^:]*):([^:]*)$/.exec(f.fieldname);
    if (!m) continue;
    let g, v;
    try { g = decodeURIComponent(m[1]); v = decodeURIComponent(m[2]); } catch { continue; }
    optImgs[g] = optImgs[g] || {};
    optImgs[g][v] = '/uploads/' + f.filename;
  }
  for (const g of Object.keys(optImgs)) {
    for (const v of Object.keys(optImgs[g] || {})) {
      const u = optImgs[g][v];
      if (typeof u !== 'string' || !/^\/(uploads|static)\/[\w./-]+$/.test(u)) delete optImgs[g][v];
    }
  }
  p.optionImages = cleanOptionImages(p.groups, optImgs);
}
router.post('/products/new', upload.any(), (req, res) => {
  const data = db.get();
  const p = { id: uid(10), variants: [], images: [], views: 0, position: -1, createdAt: new Date().toISOString() };
  applyProduct(p, req.body, req.files);
  data.products.forEach((x) => x.position++);
  p.position = 0;
  data.products.push(p);
  db.save(); flash(req, 'Product added.'); res.redirect('/admin/products/' + p.id);
});
router.post('/products/:id', upload.any(), (req, res, next) => {
  const p = db.get().products.find((x) => x.id === req.params.id); if (!p) return next();
  applyProduct(p, req.body, req.files);
  db.save(); flash(req, 'Saved.'); res.redirect('/admin/products/' + p.id);
});
router.post('/products/:id/delete', (req, res) => {
  const data = db.get();
  data.products = data.products.filter((x) => x.id !== req.params.id);
  db.save(); flash(req, 'Product deleted.'); res.redirect('/admin/products');
});
router.post('/products/:id/move', form, (req, res) => {
  const list = sorted();
  const i = list.findIndex((x) => x.id === req.params.id);
  const j = req.body.dir === 'up' ? i - 1 : i + 1;
  if (i >= 0 && j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]];
  list.forEach((p, k) => { p.position = k; });
  db.save(); res.redirect('/admin/products');
});

// ---- discounts ----
router.get('/discounts', (req, res) => render(req, res, { title: 'Discounts', active: 'discounts', body: V.discountsList({ discounts: db.get().discounts }) }));
router.get('/discounts/new', (req, res) => render(req, res, { title: 'Create discount', active: 'discounts', body: V.discountForm({ d: { code: '', type: 'percent', value: 10, active: true }, isNew: true }), scripts: '<script>discountForm()</script>' }));
router.get('/discounts/:id', (req, res, next) => {
  const d = db.get().discounts.find((x) => x.id === req.params.id); if (!d) return next();
  render(req, res, { title: d.code, active: 'discounts', body: V.discountForm({ d, isNew: false }), scripts: '<script>discountForm()</script>' });
});
function applyDiscount(d, b) {
  d.code = String(b.code || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 40);
  d.type = ['percent', 'amount', 'freeship'].includes(b.type) ? b.type : 'percent';
  d.value = d.type === 'amount' ? toCents(b.value) : d.type === 'percent' ? Math.min(100, Math.max(0, parseFloat(b.value) || 0)) : 0;
  d.minimum = toCents(b.minimum) || 0;
  d.maxUses = parseInt(b.maxUses, 10) || 0;
  d.startsAt = /^\d{4}-\d{2}-\d{2}$/.test(b.startsAt) ? b.startsAt : '';
  d.expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(b.expiresAt) ? b.expiresAt : '';
  d.active = !!b.active;
}
router.post('/discounts/new', form, (req, res) => {
  const data = db.get();
  const d = { id: uid(10), uses: 0, createdAt: new Date().toISOString() };
  applyDiscount(d, req.body);
  if (!d.code || data.discounts.some((x) => x.code === d.code)) { flash(req, d.code ? 'That code already exists.' : 'Enter a code.', 'err'); return res.redirect('/admin/discounts/new'); }
  data.discounts.unshift(d); db.save(); flash(req, `Discount ${d.code} created.`); res.redirect('/admin/discounts');
});
router.post('/discounts/:id', form, (req, res, next) => {
  const data = db.get();
  const d = data.discounts.find((x) => x.id === req.params.id); if (!d) return next();
  const before = d.code;
  applyDiscount(d, req.body);
  if (!d.code || data.discounts.some((x) => x.code === d.code && x.id !== d.id)) { d.code = before; flash(req, 'That code is empty or already used.', 'err'); }
  else flash(req, 'Saved.');
  db.save(); res.redirect('/admin/discounts/' + d.id);
});
router.post('/discounts/:id/delete', (req, res) => {
  const data = db.get(); data.discounts = data.discounts.filter((x) => x.id !== req.params.id); db.save(); flash(req, 'Discount deleted.'); res.redirect('/admin/discounts');
});

// ---- messages ----
router.get('/messages', (req, res) => {
  const data = db.get();
  const list = data.messages.slice();
  const html = V.messages({ list, tz: data.settings.timezone, counts: { messages: data.messages.filter((m) => !m.read).length, chats: chat.unreadCount() } });
  render(req, res, { title: 'Messages', active: 'messages', body: html, scripts: '<script>markRead()</script>' });
});
router.post('/messages/:id/read', (req, res) => { const m = db.get().messages.find((x) => x.id === req.params.id); if (m) { m.read = true; db.save(); } res.json({ ok: true }); });
router.post('/messages/:id/delete', (req, res) => { const d = db.get(); d.messages = d.messages.filter((x) => x.id !== req.params.id); db.save(); res.redirect('/admin/messages'); });

// ---- settings ----
function ppView() {
  const c = paypal.creds(); const s = db.get().settings.paypal;
  return { mode: c.mode, configured: paypal.isConfigured(), fromEnv: c.fromEnv, clientIdSaved: s.clientId, hasSecret: !!s.secret };
}
router.get('/settings', (req, res) => res.redirect('/admin/settings/general'));
router.get('/settings/:tab', (req, res, next) => {
  const tab = req.params.tab;
  if (!V.SETTINGS_TABS.some((t) => t[0] === tab)) return next();
  render(req, res, { title: 'Settings', active: 'settings', sub: tab, body: V.settings({ tab, s: db.get().settings, pp: ppView() }), scripts: '<script>settingsPage()</script>' });
});
router.post('/settings/general', upload.single('logo'), (req, res) => {
  const s = db.get().settings, b = req.body;
  const str = (v, n) => String(v || '').trim().slice(0, n);
  s.storeName = str(b.storeName, 80) || s.storeName;
  s.tagline = str(b.tagline, 300);
  s.announcement = str(b.announcement, 200);
  s.footerText = str(b.footerText, 200);
  s.contactEmail = str(b.contactEmail, 200);
  const url = (v) => (/^https:\/\//.test(str(v, 300)) ? str(v, 300) : '');
  s.instagram = url(b.instagram); s.tiktok = url(b.tiktok);
  if (['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu'].includes(b.timezone)) s.timezone = b.timezone;
  if (req.file) s.logo = '/uploads/' + req.file.filename;
  db.save(); flash(req, 'Settings saved.'); res.redirect('/admin/settings/general');
});
router.post('/settings/tax', form, (req, res) => {
  const s = db.get().settings, b = req.body;
  const rate = (v) => Math.min(30, Math.max(0, parseFloat(v) || 0));
  s.tax.mode = ['none', 'all', 'states'].includes(b.mode) ? b.mode : 'none';
  s.tax.allRate = rate(b.allRate);
  s.tax.taxShipping = !!b.taxShipping;
  s.tax.states = {};
  for (const k of Object.keys(US_STATES)) {
    if (b['st_' + k] || b['rate_' + k]) s.tax.states[k] = { enabled: !!b['st_' + k], rate: rate(b['rate_' + k]) };
  }
  s.taxReviewed = true;
  db.save(); flash(req, 'Sales tax settings saved.'); res.redirect('/admin/settings/tax');
});
router.post('/settings/shipping', form, (req, res) => {
  const s = db.get().settings, b = req.body;
  s.shipping.mode = ['free', 'flat', 'per_item'].includes(b.mode) ? b.mode : 'free';
  s.shipping.flatRate = toCents(b.flatRate);
  s.shipping.freeOver = toCents(b.freeOver);
  s.shipping.countries = b.shipCA === '1' ? ['US', 'CA'] : ['US'];
  s.shipping.countryRates = Object.assign({}, s.shipping.countryRates, { CA: toCents(b.rateCA) });
  db.save(); flash(req, 'Shipping saved.'); res.redirect('/admin/settings/shipping');
});
function savePayPal(b) {
  const p = db.get().settings.paypal;
  p.mode = b.mode === 'live' ? 'live' : 'sandbox';
  p.clientId = String(b.clientId || '').trim().slice(0, 200);
  if (b.secret && b.secret.trim()) p.secret = b.secret.trim().slice(0, 200);
  db.save();
}
router.post('/settings/payments', form, (req, res) => { savePayPal(req.body); flash(req, 'PayPal settings saved.'); res.redirect('/admin/settings/payments'); });
router.post('/settings/payments/test', form, async (req, res) => {
  savePayPal(req.body);
  try { await paypal.testConnection(); flash(req, `PayPal connected (${paypal.creds().mode}).`); }
  catch (e) { flash(req, 'Couldn’t connect to PayPal: ' + e.message + '. Check the Client ID, Secret and mode.', 'err'); }
  res.redirect('/admin/settings/payments');
});
router.post('/settings/account', form, async (req, res) => {
  const data = db.get(), b = req.body;
  if (!(await bcrypt.compare(b.current || '', data.admin.passwordHash))) flash(req, 'Current password is wrong.', 'err');
  else if ((b.password || '').length < 10) flash(req, 'New password needs at least 10 characters.', 'err');
  else if (b.password !== b.confirm) flash(req, 'New passwords don’t match.', 'err');
  else { data.admin.passwordHash = await bcrypt.hash(b.password, 12); db.save(); flash(req, 'Password updated.'); }
  res.redirect('/admin/settings/account');
});
router.get('/backup.json', (req, res) => {
  const copy = JSON.parse(JSON.stringify(db.get()));
  copy.admin = {}; copy.settings.paypal.secret = copy.settings.paypal.secret ? '(removed)' : '';
  res.set('Content-Disposition', `attachment; filename="shop-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(copy);
});

module.exports = router;
