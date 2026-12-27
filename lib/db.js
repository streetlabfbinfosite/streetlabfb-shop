// A tiny JSON-file database. Everything lives in DATA_DIR/db.json, written atomically.
// Fine for a small shop; back up the data folder (it holds orders and settings).

const fs = require('fs');
const path = require('path');
const { uid, slugify } = require('./util');
const seed = require('./seed');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'db.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

function buildVariants(groups, basePrice, old = []) {
  const combos = groups.length
    ? groups.reduce((acc, g) => acc.flatMap((a) => g.values.map((v) => [...a, v])), [[]])
    : [[]];
  return combos.map((parts) => {
    const name = parts.join(' / ');
    const prev = old.find((o) => o.name === name);
    return prev
      ? { ...prev }
      : { id: uid(8), name, price: null, stock: null }; // price null = use product price, stock null = unlimited
  });
}

function defaultData() {
  const now = new Date().toISOString();
  return {
    settings: {
      storeName: 'StreetlabFb',
      tagline: 'Fingerboard ramps and parks with great size, scale, design and durability, made from thick plastic.',
      logo: seed.LOGO,
      announcement: 'We have FREE SHIPPING on every order!',
      contactEmail: '',
      timezone: 'America/Chicago',
      currency: 'USD',
      footerText: '',
      instagram: '',
      tiktok: '',
      shipping: { mode: 'free', flatRate: 0, freeOver: 0, countries: ['US'] },
      tax: { mode: 'none', allRate: 0, taxShipping: false, states: {} },
      paypal: { mode: 'sandbox', clientId: '', secret: '' },
      checkoutNote: '',
      chat: { enabled: true, greeting: 'Hey! Got a question about a ramp or park? Send us a message.' }
    },
    admin: { passwordHash: null },
    products: seed.products.map((p, i) => ({
      id: uid(10),
      name: p.name,
      slug: p.slug,
      price: p.price,
      description: p.description,
      images: [p.image],
      groups: p.groups.map((g) => ({ name: g.name, values: [...g.values] })),
      variants: buildVariants(p.groups, p.price),
      status: 'active', // active | hidden | soldout | coming_soon
      featured: true,
      position: i,
      views: 0,
      createdAt: now
    })),
    orders: [],
    nextOrderNumber: 1001,
    pending: {},
    discounts: [],
    messages: [],
    chats: [],
    visits: {}, // { 'YYYY-MM-DD': { visitors: n, views: n } }
    redirects: { 'unnamed-product': 'quarter-flat' }
  };
}

let data;
function load() {
  if (fs.existsSync(FILE)) {
    data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    // fill in any keys added in later versions
    const d = defaultData();
    for (const k of Object.keys(d)) if (data[k] === undefined) data[k] = d[k];
    for (const k of Object.keys(d.settings)) if (data.settings[k] === undefined) data.settings[k] = d.settings[k];
  } else {
    data = defaultData();
    saveNow();
  }
  return data;
}

let timer = null;
function saveNow() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, FILE);
}
function save() {
  clearTimeout(timer);
  timer = setTimeout(saveNow, 150);
}
process.on('exit', () => { if (timer) saveNow(); });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { if (timer) saveNow(); process.exit(0); });

function get() { return data || load(); }

function uniqueSlug(name, exceptId) {
  const base = slugify(name);
  let s = base, n = 2;
  while (get().products.some((p) => p.slug === s && p.id !== exceptId)) s = `${base}-${n++}`;
  return s;
}

module.exports = { get, load, save, saveNow, buildVariants, uniqueSlug, DATA_DIR };
