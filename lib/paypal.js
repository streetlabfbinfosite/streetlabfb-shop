// PayPal Orders v2 (REST). Credentials come from environment variables if set,
// otherwise from Dashboard > Settings > Payments.

const db = require('./db');
const { centsToStr } = require('./util');

function creds() {
  const s = db.get().settings.paypal || {};
  const mode = process.env.PAYPAL_MODE || s.mode || 'sandbox';
  return {
    mode,
    clientId: process.env.PAYPAL_CLIENT_ID || s.clientId || '',
    secret: process.env.PAYPAL_CLIENT_SECRET || s.secret || '',
    base: mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com',
    fromEnv: !!process.env.PAYPAL_CLIENT_ID
  };
}
function isConfigured() {
  const c = creds();
  return !!(c.clientId && c.secret) || isMock();
}
// Fake PayPal for local testing only. Never active in production.
function isMock() {
  return process.env.PAYPAL_MOCK === '1' && process.env.NODE_ENV !== 'production';
}

let tokenCache = { token: null, exp: 0, key: '' };
async function accessToken() {
  const c = creds();
  const key = c.clientId + c.mode;
  if (tokenCache.token && tokenCache.key === key && Date.now() < tokenCache.exp) return tokenCache.token;
  const res = await fetch(c.base + '/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(c.clientId + ':' + c.secret).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error('PayPal sign-in failed: ' + (j.error_description || res.status));
  tokenCache = { token: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000, key };
  return j.access_token;
}

async function api(method, path, body) {
  const c = creds();
  const token = await accessToken();
  const res = await fetch(c.base + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = (j.details && j.details[0] && (j.details[0].description || j.details[0].issue)) || j.message || res.status;
    const err = new Error('PayPal error: ' + detail);
    err.paypal = j;
    throw err;
  }
  return j;
}

// q = result of pricing.quote, cust = checkout form
async function createOrder(q, cust, ref) {
  if (isMock()) return { id: 'MOCK-' + ref };
  const s = db.get().settings;
  const body = {
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: ref,
      description: s.storeName + ' order',
      amount: {
        currency_code: 'USD',
        value: centsToStr(q.total),
        breakdown: {
          item_total: { currency_code: 'USD', value: centsToStr(q.subtotal) },
          shipping: { currency_code: 'USD', value: centsToStr(q.shipping) },
          tax_total: { currency_code: 'USD', value: centsToStr(q.tax) },
          discount: { currency_code: 'USD', value: centsToStr(q.discount) }
        }
      },
      items: q.lines.map((l) => ({
        name: (l.name + (l.option ? ' - ' + l.option : '')).slice(0, 127),
        unit_amount: { currency_code: 'USD', value: centsToStr(l.unit) },
        quantity: String(l.qty),
        category: 'PHYSICAL_GOODS'
      })),
      shipping: {
        name: { full_name: cust.name.slice(0, 300) },
        address: {
          address_line_1: cust.address1.slice(0, 300),
          address_line_2: (cust.address2 || '').slice(0, 300) || undefined,
          admin_area_2: cust.city.slice(0, 120),
          admin_area_1: cust.state,
          postal_code: cust.zip,
          country_code: cust.country || 'US'
        }
      }
    }],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: s.storeName.slice(0, 127),
          shipping_preference: 'SET_PROVIDED_ADDRESS',
          user_action: 'PAY_NOW'
        }
      }
    }
  };
  return api('POST', '/v2/checkout/orders', body);
}

async function captureOrder(id) {
  if (isMock()) {
    return { id, status: 'COMPLETED', payer: { email_address: 'buyer@example.com' }, purchase_units: [{ payments: { captures: [{ id: 'MOCKCAP-' + Date.now(), status: 'COMPLETED' }] } }] };
  }
  return api('POST', `/v2/checkout/orders/${encodeURIComponent(id)}/capture`, {});
}

async function refundCapture(captureId, cents) {
  if (isMock() || String(captureId).startsWith('MOCK')) return { id: 'MOCKREF-' + Date.now(), status: 'COMPLETED' };
  const body = cents ? { amount: { currency_code: 'USD', value: centsToStr(cents) } } : {};
  return api('POST', `/v2/payments/captures/${encodeURIComponent(captureId)}/refund`, body);
}

async function testConnection() {
  if (isMock()) return true;
  tokenCache = { token: null, exp: 0, key: '' };
  await accessToken();
  return true;
}

module.exports = { creds, isConfigured, isMock, createOrder, captureOrder, refundCapture, testConnection };
