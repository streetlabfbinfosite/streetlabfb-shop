// Works out every total on the server so customers can't change prices in their browser.

const db = require('./db');
const { imageForVariant } = require('./option-images');

const CA_PROVINCES = {
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island',
  QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon'
};
const COUNTRY_NAMES = { US: 'United States', CA: 'Canada' };

const US_STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  PR: 'Puerto Rico'
};

function findDiscount(code) {
  if (!code) return null;
  const c = String(code).trim().toUpperCase();
  const d = db.get().discounts.find((x) => x.code.toUpperCase() === c);
  if (!d || !d.active) return null;
  if (d.expiresAt && new Date(d.expiresAt + 'T23:59:59') < new Date()) return null;
  if (d.startsAt && new Date(d.startsAt + 'T00:00:00') > new Date()) return null;
  if (d.maxUses && d.uses >= d.maxUses) return null;
  return d;
}

// Tax rate in percent for a destination.
function taxRateFor(state, country) {
  const t = db.get().settings.tax;
  if (!t || t.mode === 'none') return 0;
  if ((country || 'US') !== 'US') return 0;
  if (t.mode === 'all') return Number(t.allRate) || 0;
  if (t.mode === 'states') {
    const s = t.states && t.states[String(state || '').toUpperCase()];
    return s && s.enabled ? Number(s.rate) || 0 : 0;
  }
  return 0;
}

/**
 * items: [{ productId, variantId, qty }]
 * dest: { state, country }
 */
function quote(items, dest = {}, discountCode = '') {
  const data = db.get();
  const s = data.settings;
  const lines = [];
  const problems = [];

  for (const it of items || []) {
    const p = data.products.find((x) => x.id === it.productId);
    if (!p || p.status === 'hidden') { problems.push('An item in your cart is no longer available.'); continue; }
    if (p.status === 'soldout' || p.status === 'coming_soon') { problems.push(`${p.name} is not available right now.`); continue; }
    const v = p.variants.find((x) => x.id === it.variantId) || (p.variants.length === 1 ? p.variants[0] : null);
    if (!v) { problems.push(`Please choose options for ${p.name}.`); continue; }
    let qty = Math.max(1, Math.min(99, parseInt(it.qty, 10) || 1));
    if (v.stock !== null && v.stock !== undefined) {
      if (v.stock <= 0) { problems.push(`${p.name}${v.name ? ' (' + v.name + ')' : ''} is sold out.`); continue; }
      if (qty > v.stock) { qty = v.stock; problems.push(`Only ${v.stock} of ${p.name} left; quantity adjusted.`); }
    }
    const unit = v.price !== null && v.price !== undefined ? v.price : p.price;
    lines.push({
      productId: p.id, variantId: v.id, name: p.name, option: v.name, slug: p.slug,
      image: imageForVariant(p, v), unit, qty, total: unit * qty
    });
  }

  const subtotal = lines.reduce((a, l) => a + l.total, 0);

  // discount
  let discount = 0, discountApplied = null, freeShip = false;
  const d = findDiscount(discountCode);
  if (discountCode && !d) problems.push('That discount code isn’t valid.');
  if (d) {
    if (d.minimum && subtotal < d.minimum) {
      problems.push(`Discount ${d.code} needs an order of at least $${(d.minimum / 100).toFixed(2)}.`);
    } else {
      discountApplied = d.code;
      if (d.type === 'percent') discount = Math.round(subtotal * (Number(d.value) || 0) / 100);
      else if (d.type === 'amount') discount = Math.min(subtotal, d.value || 0);
      else if (d.type === 'freeship') freeShip = true;
    }
  }

  // shipping
  const sh = s.shipping || { mode: 'free' };
  let shipping = 0;
  const country = dest.country || 'US';
  const allowed = Array.isArray(sh.countries) && sh.countries.length ? sh.countries : ['US'];
  if (!allowed.includes(country)) problems.push(`We only ship to ${allowed.map((c) => COUNTRY_NAMES[c] || c).join(' and ')} at checkout. For other countries, please hit Contact us for a shipping quote.`);
  if (lines.length && !freeShip && country !== 'US') {
    // outside the US: one flat rate per order for that country (e.g. Canada $50)
    shipping = (sh.countryRates && sh.countryRates[country]) || 0;
  } else if (lines.length && !freeShip) {
    if (sh.mode === 'flat') shipping = sh.flatRate || 0;
    if (sh.mode === 'per_item') shipping = (sh.flatRate || 0) * lines.reduce((a, l) => a + l.qty, 0);
    if (sh.freeOver && subtotal - discount >= sh.freeOver) shipping = 0;
  }

  // tax
  const rate = taxRateFor(dest.state, dest.country);
  const taxable = Math.max(0, subtotal - discount) + (s.tax && s.tax.taxShipping ? shipping : 0);
  const tax = Math.round(taxable * rate / 100);

  const total = Math.max(0, subtotal - discount) + shipping + tax;
  return { lines, subtotal, discount, discountApplied, shipping, taxRate: rate, tax, total, problems, count: lines.reduce((a, l) => a + l.qty, 0) };
}

module.exports = { quote, taxRateFor, findDiscount, US_STATES, CA_PROVINCES, COUNTRY_NAMES };
