const V_ASSET = require('../lib/asset-version');
// Admin pages, styled after the Big Cartel admin (cream background, rounded cards, purple accents).

const { esc, money, centsToInput, fmtDateTime, fmtDayLong, stripHtml } = require('../lib/util');
const { US_STATES } = require('../lib/pricing');

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  orders: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  discount: '<circle cx="12" cy="12" r="9"/><path d="m9 15 6-6"/><circle cx="9.5" cy="9.5" r=".5"/><circle cx="14.5" cy="14.5" r=".5"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  out: '<path d="M7 17 17 7M8 7h9v9"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'
};
const icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

const SETTINGS_TABS = [
  ['general', 'General'], ['tax', 'Checkout & sales tax'], ['shipping', 'Shipping'], ['payments', 'Payments (PayPal)'], ['account', 'Account']
];

function layout({ title, active, body, s, unread = 0, flash, sub = '', scripts = '' }) {
  const nav = (href, key, label, ic, extra = '') =>
    `<a href="${href}" class="nav-link${active === key ? ' active' : ''}">${icon(ic)}<span>${label}</span>${extra}</a>`;
  const settingsOpen = active === 'settings';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(s.storeName)} Admin</title>
<meta name="robots" content="noindex">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/app-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(s.storeName)}">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Archivo:wdth,wght@62..125,700..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/admin.css?v=${V_ASSET}">
</head><body>
<button class="admin-menu" aria-label="Menu" onclick="document.body.classList.toggle('nav-open')"><span></span></button>
<aside class="admin-nav">
  <div class="nav-top">
    ${nav('/admin', 'dashboard', 'Dashboard', 'home')}
    ${nav('/admin/orders', 'orders', 'Orders', 'orders')}
    ${nav('/admin/products', 'products', 'Products', 'tag')}
    ${nav('/admin/discounts', 'discounts', 'Discounts', 'discount')}
    ${nav('/admin/messages', 'messages', 'Messages', 'mail', unread ? `<b class="badge">${unread}</b>` : '')}
    ${nav('/admin/notifications', 'notifications', 'Notifications', 'bell')}
    <a href="/admin/settings/general" class="nav-link${settingsOpen ? ' active' : ''}">${icon('gear')}<span>Settings</span>${icon('chev', 'ico chev' + (settingsOpen ? ' open' : ''))}</a>
    ${settingsOpen ? `<div class="subnav">${SETTINGS_TABS.map(([k, l]) => `<a href="/admin/settings/${k}" class="${sub === k ? 'active' : ''}">${l}</a>`).join('')}</div>` : ''}
    <a href="/" target="_blank" class="nav-link">${icon('eye')}<span>View your shop</span>${icon('out', 'ico ext')}</a>
  </div>
  <div class="nav-bottom">
    <form method="post" action="/admin/logout"><button class="nav-link">${icon('logout')}<span>Log out</span></button></form>
  </div>
</aside>
<main class="admin-main">
  ${flash ? `<div class="flash ${flash.type || 'ok'}">${esc(flash.text)}</div>` : ''}
  ${body}
</main>
<script src="/static/admin.js?v=${V_ASSET}"></script>
${scripts}
</body></html>`;
}

function authPage({ s, mode, error }) {
  const setup = mode === 'setup';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${setup ? 'Set up' : 'Log in'} · ${esc(s.storeName)}</title><meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Archivo:wdth,wght@62..125,700..900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/admin.css?v=${V_ASSET}"></head>
<body class="auth"><form class="auth-card card" method="post">
  <h1 class="shop-title">${esc(s.storeName)}</h1>
  <p class="muted">${setup ? 'Create the password you’ll use to log in to your shop admin.' : 'Log in to your shop admin.'}</p>
  ${error ? `<div class="flash err">${esc(error)}</div>` : ''}
  ${setup ? '<label class="f"><span>Setup code (shown in your server log)</span><input name="code" required autocomplete="off" autofocus style="text-transform:uppercase"></label>' : ''}
  <label class="f"><span>${setup ? 'New password' : 'Password'}</span><input type="password" name="password" required minlength="${setup ? 10 : 1}" ${setup ? '' : 'autofocus'} autocomplete="${setup ? 'new-password' : 'current-password'}"></label>
  ${setup ? '<label class="f"><span>Confirm password</span><input type="password" name="confirm" required minlength="10" autocomplete="new-password"></label><p class="hint">At least 10 characters.</p>' : ''}
  <button class="btn primary wide">${setup ? 'Create password' : 'Log in'}</button>
</form></body></html>`;
}

// ---------- Dashboard ----------
function pctChange(cur, prev) {
  if (!prev) return '<span class="delta none">No prior data</span>';
  const p = ((cur - prev) / prev) * 100;
  const up = p >= 0;
  return `<span class="delta ${up ? 'up' : 'down'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${up ? 'm3 17 6-6 4 4 8-8M15 7h6v6' : 'm3 7 6 6 4-4 8 8M15 17h6v-6'}"/></svg>${Math.abs(p).toFixed(1)}% from previous ${'period'}</span>`;
}

function dashboard({ s, st, checklist }) {
  const t = st.totals, pt = st.prevTotals || {};
  const label = st.isCurrent ? `${fmtDayLong(st.start)} - Today` : `${fmtDayLong(st.start)} - ${fmtDayLong(st.end)}`;
  const q = (o) => '?' + new URLSearchParams({ range: st.range, offset: st.offset, compare: st.compare, ...o }).toString();
  const prevWord = { previous: st.monthly ? 'Previous year' : `Previous ${st.range === '7d' ? 'week' : 'period'}`, year: 'Same time last year', none: 'Nothing' };
  const stat = (title, val, cur, prev, tip, extra = '') => `<div class="card stat">
      <h3>${title}${tip ? ` <span class="tip" title="${esc(tip)}">${icon('info')}</span>` : ''}</h3>
      <div class="stat-val">${val}</div>${extra}
      ${st.compare === 'none' ? '' : pctChange(cur, prev).replace('previous period', st.range === '7d' ? 'previous week' : 'previous period')}
    </div>`;
  const top = st.top.slice(0, 8);
  return `
  ${checklist.length ? `<div class="promo">${icon('info', 'ico promo-ico')}<div><strong>Finish setting up your shop</strong><p>${checklist.map((c) => `<a href="${c.href}">${esc(c.text)}</a>`).join(' · ')}</p></div></div>` : ''}
  <div class="dash-head">
    <h1 class="shop-title">${esc(s.storeName)}</h1>
    <div class="range-controls">
      <div class="range-pill">
        <a class="arrow" href="${q({ offset: st.offset + 1 })}" aria-label="Earlier">‹</a>
        <span>${label}</span>
        ${st.offset > 0 ? `<a class="arrow" href="${q({ offset: st.offset - 1 })}" aria-label="Later">›</a>` : '<span class="arrow disabled">›</span>'}
      </div>
      <select class="pill-select" onchange="location.href=this.value" aria-label="Date range">
        ${[['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['12m', 'Last 12 months']].map(([k, l]) => `<option value="${q({ range: k, offset: 0 })}"${k === st.range ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
    </div>
  </div>
  <section class="card chart-card">
    <div class="chart-top">
      <div class="tabs" role="tablist">
        <button class="tab active" data-metric="visitors">Visitors</button>
        <button class="tab" data-metric="orders">Orders</button>
        <button class="tab" data-metric="conversion">Conversion</button>
        <button class="tab" data-metric="net">Net revenue</button>
      </div>
      <label class="compare">Compare to
        <select class="pill-select" onchange="location.href=this.value">
          ${['previous', 'year', 'none'].map((k) => `<option value="${q({ compare: k })}"${k === st.compare ? ' selected' : ''}>${prevWord[k]}</option>`).join('')}
        </select>
      </label>
    </div>
    <div id="chart" class="chart"></div>
  </section>
  <div class="stat-grid">
    ${stat('Visitors', t.visitors.toLocaleString(), t.visitors, pt.visitors)}
    ${stat('Orders', t.orders.toLocaleString(), t.orders, pt.orders)}
    ${stat('Conversion rate', t.conversion.toFixed(1) + '%', t.conversion, pt.conversion, 'Orders divided by visitors')}
    ${stat('Average order value', money(t.aov), t.aov, pt.aov, 'Net revenue divided by orders')}
    ${stat('Gross revenue', money(t.gross), t.gross, pt.gross, 'Everything customers paid, including shipping and sales tax')}
    ${stat('Net revenue', money(t.net), t.net, pt.net, 'Product sales after discounts and refunds, without shipping and sales tax', `<a class="link" href="/admin/orders">See orders</a>`)}
  </div>
  <div class="card mini-grid">
    <div><span class="muted">Sales tax collected</span><strong>${money(t.tax)}</strong></div>
    <div><span class="muted">Shipping collected</span><strong>${money(t.shipping)}</strong></div>
    <div><a class="link" href="/admin/orders/export.csv">Download orders CSV</a></div>
  </div>
  <div class="section-head"><h2>Top sellers <span class="muted">(${label})</span></h2><a class="btn ghost" href="/admin/products">See all →</a></div>
  <div class="table-wrap"><table class="table">
    <thead><tr><th></th><th>Item name</th><th class="r">All-time views</th><th class="r">Sold</th><th class="r">Sales</th></tr></thead>
    <tbody>${top.map((p) => `<tr><td class="thumb">${p.image ? `<img src="${esc(p.image)}" alt="">` : ''}</td><td><a href="/admin/products/${p.id}">${esc(p.name)}</a></td><td class="r">${p.views.toLocaleString()}</td><td class="r">${p.sold}</td><td class="r">${money(p.sales)}</td></tr>`).join('')}</tbody>
  </table></div>
  <script>window.STATS=${JSON.stringify({ monthly: st.monthly, compare: st.compare, buckets: st.buckets })};</script>`;
}

// ---------- Orders ----------
const STATUS = { unshipped: 'Unshipped', shipped: 'Shipped', refunded: 'Refunded', partially_refunded: 'Partly refunded', cancelled: 'Cancelled' };
const badge = (st) => `<span class="badge-status ${st}">${STATUS[st] || st}</span>`;

function ordersList({ orders, filter, search, counts, tz }) {
  const tabs = [['all', 'All'], ['unshipped', 'Unshipped'], ['shipped', 'Shipped'], ['refunded', 'Refunded']];
  return `<div class="page-head"><h1>Orders</h1><a class="btn ghost" href="/admin/orders/export.csv">Export CSV</a></div>
  <div class="toolbar">
    <div class="tabs">${tabs.map(([k, l]) => `<a class="tab${filter === k ? ' active' : ''}" href="?status=${k}${search ? '&q=' + encodeURIComponent(search) : ''}">${l} <small>${counts[k] || 0}</small></a>`).join('')}</div>
    <form class="search"><input type="hidden" name="status" value="${esc(filter)}"><input name="q" value="${esc(search)}" placeholder="Search name, email, order #"></form>
  </div>
  ${orders.length ? `<div class="table-wrap"><table class="table clickable">
    <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Status</th><th class="r">Total</th></tr></thead>
    <tbody>${orders.map((o) => `<tr onclick="location='/admin/orders/${o.id}'"><td><a href="/admin/orders/${o.id}"><strong>#${o.number}</strong></a></td><td>${fmtDateTime(o.createdAt, tz)}</td><td>${esc(o.shipName)}<br><small class="muted">${esc(o.email)}</small></td><td>${o.items.reduce((a, i) => a + i.qty, 0)}</td><td>${badge(o.status)}</td><td class="r">${money(o.total)}</td></tr>`).join('')}</tbody>
  </table></div>` : '<div class="card empty">No orders yet. When someone checks out with PayPal, their order shows up here.</div>'}`;
}

function orderDetail({ o, tz }) {
  const refundable = o.total - (o.refunded || 0);
  return `<div class="page-head"><div><a class="back" href="/admin/orders">← Orders</a><h1>Order #${o.number} ${badge(o.status)}</h1><p class="muted">${fmtDateTime(o.createdAt, tz)}</p></div>
    <div class="actions">
      ${o.status === 'unshipped' ? '<button class="btn primary" data-open="ship-dialog">Mark as shipped</button>' : ''}
      ${o.status === 'shipped' ? `<form method="post" action="/admin/orders/${o.id}/unship"><button class="btn ghost">Mark as unshipped</button></form>` : ''}
      <button class="btn ghost" onclick="window.print()">Packing slip</button>
    </div></div>
  <div class="detail-grid">
    <div>
      <section class="card">
        <h2>Items</h2>
        <table class="table plain">${o.items.map((i) => `<tr><td class="thumb">${i.image ? `<img src="${esc(i.image)}" alt="">` : ''}</td><td>${esc(i.name)}${i.option ? `<br><small class="muted">${esc(i.option)}</small>` : ''}</td><td class="r">${money(i.unit)} × ${i.qty}</td><td class="r">${money(i.unit * i.qty)}</td></tr>`).join('')}</table>
        <dl class="sum">
          <dt>Subtotal</dt><dd>${money(o.subtotal)}</dd>
          ${o.discount ? `<dt>Discount (${esc(o.discountCode)})</dt><dd>−${money(o.discount)}</dd>` : ''}
          <dt>Shipping</dt><dd>${money(o.shipping)}</dd>
          <dt>Sales tax${o.taxRate ? ` (${o.taxRate}% ${esc(o.state)})` : ''}</dt><dd>${money(o.tax)}</dd>
          <dt class="big">Total</dt><dd class="big">${money(o.total)}</dd>
          ${o.refunded ? `<dt class="neg">Refunded</dt><dd class="neg">−${money(o.refunded)}</dd>` : ''}
        </dl>
      </section>
      ${o.note ? `<section class="card"><h2>Note from customer</h2><p>${esc(o.note)}</p></section>` : ''}
      <section class="card">
        <h2>History</h2>
        <ul class="history">${(o.history || []).slice().reverse().map((h) => `<li><span class="muted">${fmtDateTime(h.at, tz)}</span> ${esc(h.text)}</li>`).join('')}</ul>
      </section>
    </div>
    <div>
      <section class="card">
        <h2>Customer</h2>
        <p><strong>${esc(o.shipName)}</strong><br><a href="mailto:${esc(o.email)}">${esc(o.email)}</a>${o.payerEmail && o.payerEmail !== o.email ? `<br><small class="muted">PayPal: ${esc(o.payerEmail)}</small>` : ''}</p>
        <h3>Ship to</h3>
        <p class="addr">${esc(o.shipName)}<br>${esc(o.address1)}${o.address2 ? '<br>' + esc(o.address2) : ''}<br>${esc(o.city)}, ${esc(o.state)} ${esc(o.zip)}<br>${esc(o.country)}</p>
        ${o.tracking ? `<h3>Tracking</h3><p>${esc(o.carrier)} ${esc(o.tracking)}</p>` : ''}
      </section>
      <section class="card">
        <h2>Payment</h2>
        <p class="muted small">PayPal order ${esc(o.paypalOrderId)}<br>Capture ${esc(o.captureId)}</p>
        ${refundable > 0 ? `<form method="post" action="/admin/orders/${o.id}/refund" class="refund" onsubmit="return confirm('Refund this amount to the customer through PayPal? This can’t be undone.')">
          <label class="f"><span>Refund amount</span><input name="amount" value="${centsToInput(refundable)}" inputmode="decimal"></label>
          <button class="btn danger">Refund via PayPal</button>
        </form>` : '<p class="muted">Fully refunded.</p>'}
      </section>
      <section class="card">
        <h2>Private notes</h2>
        <form method="post" action="/admin/orders/${o.id}/notes"><textarea name="adminNotes" rows="4" class="input">${esc(o.adminNotes)}</textarea><button class="btn ghost">Save note</button></form>
      </section>
    </div>
  </div>
  <dialog id="ship-dialog" class="dialog"><form method="post" action="/admin/orders/${o.id}/ship">
    <h2>Mark as shipped</h2>
    <label class="f"><span>Carrier</span><select name="carrier" class="input"><option>USPS</option><option>UPS</option><option>FedEx</option><option>DHL</option><option>Other</option></select></label>
    <label class="f"><span>Tracking number (optional)</span><input name="tracking" class="input"></label>
    <div class="actions"><button type="button" class="btn ghost" onclick="this.closest('dialog').close()">Cancel</button><button class="btn primary">Mark shipped</button></div>
  </form></dialog>`;
}

// ---------- Products ----------
const PSTATUS = { active: 'Active', hidden: 'Hidden', soldout: 'Sold out', coming_soon: 'Coming soon' };
function productsList({ products }) {
  return `<div class="page-head"><h1>Products</h1><a class="btn primary" href="/admin/products/new">+ Add product</a></div>
  <div class="table-wrap"><table class="table">
    <thead><tr><th></th><th>Name</th><th>Status</th><th class="r">Price</th><th class="r">Options</th><th class="r">Stock</th><th class="r">Views</th><th class="r">Order</th></tr></thead>
    <tbody>${products.map((p, i) => {
      const tracked = p.variants.filter((v) => v.stock !== null && v.stock !== undefined);
      const stock = tracked.length ? tracked.reduce((a, v) => a + v.stock, 0) : '∞';
      return `<tr><td class="thumb">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="">` : ''}</td>
      <td><a href="/admin/products/${p.id}"><strong>${esc(p.name)}</strong></a>${p.featured ? ' <span class="pill">Featured</span>' : ''}</td>
      <td><span class="badge-status p-${p.status}">${PSTATUS[p.status]}</span></td>
      <td class="r">${money(p.price)}</td><td class="r">${p.variants.length > 1 ? p.variants.length : '—'}</td><td class="r">${stock}</td><td class="r">${(p.views || 0).toLocaleString()}</td>
      <td class="r nowrap"><form method="post" action="/admin/products/${p.id}/move" class="inline"><button name="dir" value="up" class="icon-btn" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button name="dir" value="down" class="icon-btn" ${i === products.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button></form></td></tr>`;
    }).join('')}</tbody>
  </table></div>
  <p class="muted small">The order here is the order products appear in your shop.</p>`;
}

function productForm({ p, isNew }) {
  return `<div class="page-head"><div><a class="back" href="/admin/products">← Products</a><h1>${isNew ? 'Add product' : esc(p.name)}</h1></div>
    <div class="actions">${isNew ? '' : `<a class="btn ghost" href="/product/${esc(p.slug)}" target="_blank">View in shop</a>`}</div></div>
  <form method="post" enctype="multipart/form-data" id="product-form" class="detail-grid">
    <div>
      <section class="card">
        <label class="f"><span>Name</span><input class="input" name="name" required value="${esc(p.name)}"></label>
        <div class="row2">
          <label class="f"><span>Price</span><div class="money-input"><i>$</i><input class="input" name="price" required inputmode="decimal" value="${centsToInput(p.price)}"></div></label>
          <label class="f"><span>URL</span><div class="money-input"><i>/product/</i><input class="input" name="slug" value="${esc(p.slug)}" placeholder="made from the name"></div></label>
        </div>
        <div class="f"><span>Description</span>
          <div class="editor-toolbar">
            <button type="button" data-cmd="bold"><b>B</b></button><button type="button" data-cmd="italic"><i>I</i></button>
            <button type="button" data-cmd="insertUnorderedList">• List</button><button type="button" data-cmd="createLink">Link</button><button type="button" data-cmd="removeFormat">Clear</button>
          </div>
          <div class="editor" contenteditable="true" id="desc-editor">${p.description || ''}</div>
          <textarea name="description" id="desc-input" hidden>${esc(p.description || '')}</textarea>
        </div>
      </section>
      <section class="card">
        <h2>Photos</h2>
        <div class="images" id="images">${p.images.map((src) => `<div class="img-tile" data-src="${esc(src)}"><img src="${esc(src)}" alt=""><div class="img-actions"><button type="button" data-act="left" aria-label="Move left">←</button><button type="button" data-act="remove" aria-label="Remove">✕</button><button type="button" data-act="right" aria-label="Move right">→</button></div></div>`).join('')}</div>
        <input type="hidden" name="imagesJson" id="images-json" value="${esc(JSON.stringify(p.images))}">
        <label class="upload"><input type="file" name="photos" accept="image/*" multiple> <span>+ Upload photos</span></label>
        <p class="hint">The first photo is the main one. JPG, PNG or WebP up to 10 MB each.</p>
      </section>
      <section class="card">
        <h2>Options</h2>
        <p class="hint">Add option groups like “Ramp Color” or “Rail Color”. Each combination becomes an option customers pick.</p>
        <div id="groups"></div>
        <button type="button" class="btn ghost" id="add-group">+ Add option group</button>
        <div id="variants-wrap"></div>
        <input type="hidden" name="groupsJson" id="groups-json" value="${esc(JSON.stringify(p.groups))}">
        <input type="hidden" name="variantsJson" id="variants-json" value="${esc(JSON.stringify(p.variants))}">
        <input type="hidden" name="optionImagesJson" id="option-images-json" value="${esc(JSON.stringify(p.optionImages || {}))}">
      </section>
    </div>
    <div>
      <section class="card">
        <h2>Status</h2>
        <select name="status" class="input">${Object.entries(PSTATUS).map(([k, l]) => `<option value="${k}"${p.status === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <label class="check"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> Show on home page (Featured)</label>
      </section>
      <section class="card stick">
        <button class="btn primary wide">${isNew ? 'Save product' : 'Save changes'}</button>
        ${isNew ? '' : `<button class="btn danger-link wide" form="delete-form">Delete product</button>`}
      </section>
    </div>
  </form>
  ${isNew ? '' : `<form id="delete-form" method="post" action="/admin/products/${p.id}/delete" onsubmit="return confirm('Delete ${esc(p.name).replace(/'/g, '')}? This can’t be undone.')"></form>`}
  <script>window.PRODUCT_PRICE=${p.price};</script>`;
}

// ---------- Discounts ----------
function discountLabel(d) {
  if (d.type === 'percent') return `${d.value}% off`;
  if (d.type === 'amount') return `${money(d.value)} off`;
  return 'Free shipping';
}
function discountsList({ discounts }) {
  const now = new Date();
  const expired = (d) => (d.expiresAt && new Date(d.expiresAt + 'T23:59:59') < now) || (d.maxUses && d.uses >= d.maxUses);
  const act = discounts.filter((d) => !expired(d)), old = discounts.filter(expired);
  const table = (list) => `<div class="table-wrap"><table class="table clickable"><thead><tr><th>Code</th><th>Discount</th><th>Status</th><th class="r">Uses</th><th>Ends</th></tr></thead><tbody>
    ${list.map((d) => `<tr onclick="location='/admin/discounts/${d.id}'"><td><a href="/admin/discounts/${d.id}"><strong>${esc(d.code)}</strong></a></td><td>${discountLabel(d)}${d.minimum ? ` <small class="muted">over ${money(d.minimum)}</small>` : ''}</td><td>${d.active ? '<span class="badge-status shipped">Active</span>' : '<span class="badge-status cancelled">Off</span>'}</td><td class="r">${d.uses || 0}${d.maxUses ? ' / ' + d.maxUses : ''}</td><td>${d.expiresAt ? fmtDayLong(d.expiresAt) : 'Never'}</td></tr>`).join('')}
  </tbody></table></div>`;
  return `<div class="page-head"><h1>Discounts</h1><a class="btn primary" href="/admin/discounts/new">+ Create discount</a></div>
  ${act.length ? table(act) : '<div class="card empty">No active discounts. Create a code customers can enter at checkout.</div>'}
  ${old.length ? `<div class="section-head"><h2>Expired</h2></div>${table(old)}` : ''}`;
}
function discountForm({ d, isNew }) {
  return `<div class="page-head"><div><a class="back" href="/admin/discounts">← Discounts</a><h1>${isNew ? 'Create discount' : esc(d.code)}</h1></div></div>
  <form method="post" class="card narrow">
    <label class="f"><span>Code customers enter</span><input class="input upper" name="code" required maxlength="40" value="${esc(d.code)}" placeholder="SUMMER20"></label>
    <div class="row2">
      <label class="f"><span>Type</span><select class="input" name="type" id="dtype">
        <option value="percent"${d.type === 'percent' ? ' selected' : ''}>Percentage off</option>
        <option value="amount"${d.type === 'amount' ? ' selected' : ''}>Dollar amount off</option>
        <option value="freeship"${d.type === 'freeship' ? ' selected' : ''}>Free shipping</option></select></label>
      <label class="f" id="dvalue"><span>Value</span><input class="input" name="value" inputmode="decimal" value="${d.type === 'amount' ? centsToInput(d.value) : esc(d.value ?? '')}"></label>
    </div>
    <div class="row2">
      <label class="f"><span>Minimum order (optional)</span><div class="money-input"><i>$</i><input class="input" name="minimum" inputmode="decimal" value="${d.minimum ? centsToInput(d.minimum) : ''}"></div></label>
      <label class="f"><span>Usage limit (optional)</span><input class="input" name="maxUses" type="number" min="0" value="${d.maxUses || ''}"></label>
    </div>
    <div class="row2">
      <label class="f"><span>Starts (optional)</span><input class="input" type="date" name="startsAt" value="${esc(d.startsAt || '')}"></label>
      <label class="f"><span>Ends (optional)</span><input class="input" type="date" name="expiresAt" value="${esc(d.expiresAt || '')}"></label>
    </div>
    <label class="check"><input type="checkbox" name="active" ${d.active !== false ? 'checked' : ''}> Active</label>
    <div class="actions"><button class="btn primary">Save discount</button>${isNew ? '' : `<button class="btn danger-link" form="del">Delete</button>`}</div>
  </form>
  ${isNew ? '' : `<form id="del" method="post" action="/admin/discounts/${d.id}/delete" onsubmit="return confirm('Delete this discount?')"></form>`}`;
}

// ---------- Messages ----------
function msgTabs(active, counts = {}) {
  return `<div class="tabs msg-tabs"><a class="tab${active === 'messages' ? ' active' : ''}" href="/admin/messages">Messages${counts.messages ? ` <small>${counts.messages}</small>` : ''}</a><a class="tab${active === 'chats' ? ' active' : ''}" href="/admin/chats">Chats${counts.chats ? ` <small>${counts.chats}</small>` : ''}</a></div>`;
}
function messages({ list, tz, counts }) {
  return `<div class="page-head"><h1>Messages</h1>${msgTabs('messages', counts)}</div>
  ${list.length ? list.map((m) => `<details class="card msg${m.read ? '' : ' unread'}" data-id="${m.id}">
    <summary><strong>${esc(m.name)}</strong> <span class="muted">— ${esc(m.subject || '(no subject)')}</span><span class="muted right">${fmtDateTime(m.createdAt, tz)}</span></summary>
    <p class="muted"><a href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + (m.subject || ''))}">${esc(m.email)}</a></p>
    <p class="pre">${esc(m.message)}</p>
    <div class="actions"><a class="btn primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + (m.subject || ''))}">Reply by email</a>
    <form method="post" action="/admin/messages/${m.id}/delete"><button class="btn danger-link">Delete</button></form></div>
  </details>`).join('') : '<div class="card empty">No messages yet. Messages sent from your Contact page show up here.</div>'}`;
}

// ---------- Chats ----------
function chatPreview(c) { const m = c.messages[c.messages.length - 1]; return m ? (m.from === 'admin' ? 'You: ' : '') + m.text : ''; }
function chatsList({ list, tz, counts, cs, pushCount }) {
  return `<div class="page-head"><h1>Messages</h1>${msgTabs('chats', counts)}</div>
  ${pushCount ? '' : `<div class="card warn-card">Turn on <a href="/admin/notifications">Notifications</a> to get a ping on your phone for every new chat.</div>`}
  <div class="chat-list">
  ${list.length ? list.map((c) => `<a class="card chat-row${c.unread ? ' unread' : ''}" href="/admin/chats/${c.id}">
    <div class="chat-avatar">${esc((c.name || '?').trim().charAt(0).toUpperCase() || '?')}</div>
    <div class="chat-main"><div class="chat-top"><strong>${esc(c.name || 'Visitor')}</strong>${c.email ? `<span class="muted"> · ${esc(c.email)}</span>` : ''}<span class="muted right">${fmtDateTime(c.updatedAt, tz)}</span></div>
    <div class="chat-prev">${c.unread ? `<b class="badge">${c.unread}</b>` : ''}${esc(chatPreview(c).slice(0, 140))}</div></div>
  </a>`).join('') : '<div class="card empty">No chats yet. When someone uses the chat bubble on your shop, the conversation shows up here and your phone gets a notification.</div>'}
  </div>
  <section class="card chat-settings">
    <h2>Chat on your shop</h2>
    <form method="post" action="/admin/chats/settings" class="stack">
      <label class="check"><input type="checkbox" name="enabled" value="1"${cs.enabled !== false ? ' checked' : ''}> Show the chat bubble on my shop</label>
      <label>Welcome message<textarea name="greeting" rows="2" maxlength="300">${esc(cs.greeting || '')}</textarea></label>
      <div><button class="btn primary">Save</button></div>
    </form>
  </section>`;
}
function chatThread({ c, tz }) {
  const who = c.name || 'Visitor';
  return `<div class="page-head"><div><a class="back" href="/admin/chats">← Chats</a><h1>${esc(who)}</h1>
    <p class="muted">${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a> · ` : ''}Started ${fmtDateTime(c.createdAt, tz)}${c.page ? ` on <a href="${esc(c.page)}" target="_blank">${esc(c.page)}</a>` : ''}</p></div>
    <form method="post" action="/admin/chats/${c.id}/delete" onsubmit="return confirm('Delete this chat? This can’t be undone.')"><button class="btn danger-link">Delete chat</button></form></div>
  <section class="card chat-thread">
    <div class="chat-msgs" id="chat-msgs"></div>
    <form class="chat-reply" id="chat-reply">
      <textarea name="text" rows="2" placeholder="Reply to ${esc(who)}…" maxlength="2000" required></textarea>
      <button class="btn primary" type="submit">Send</button>
    </form>
    <p class="muted small">They see your reply in the chat on your shop while they’re there, or the next time they come back on the same device.${c.email ? ' They left an email too, so you can also email them.' : ''}</p>
  </section>
  <script>window.CHAT=${JSON.stringify({ id: c.id, messages: c.messages, name: who }).replace(/</g, '\\u003c')};</script>`;
}

// ---------- Settings ----------
const TZ = [['America/New_York', 'Eastern'], ['America/Chicago', 'Central'], ['America/Denver', 'Mountain'], ['America/Phoenix', 'Arizona'], ['America/Los_Angeles', 'Pacific'], ['America/Anchorage', 'Alaska'], ['Pacific/Honolulu', 'Hawaii']];

function settings({ tab, s, pp }) {
  let body = '';
  if (tab === 'general') {
    body = `<form method="post" enctype="multipart/form-data" class="card narrow">
      <h2>Shop</h2>
      <label class="f"><span>Shop name</span><input class="input" name="storeName" required value="${esc(s.storeName)}"></label>
      <label class="f"><span>Description (used by Google and link previews)</span><textarea class="input" name="tagline" rows="2">${esc(s.tagline)}</textarea></label>
      <div class="f"><span>Logo</span>
        <div class="logo-row">${s.logo ? `<img src="${esc(s.logo)}" alt="" class="logo-preview">` : ''}<label class="upload"><input type="file" name="logo" accept="image/*"><span>Upload new logo</span></label></div>
      </div>
      <label class="f"><span>Scrolling announcement (leave empty to hide)</span><input class="input" name="announcement" value="${esc(s.announcement)}"></label>
      <label class="f"><span>Footer text</span><input class="input" name="footerText" value="${esc(s.footerText)}" placeholder="© ${new Date().getFullYear()} ${esc(s.storeName)}"></label>
      <div class="row2">
        <label class="f"><span>Instagram link</span><input class="input" name="instagram" value="${esc(s.instagram)}" placeholder="https://instagram.com/..."></label>
        <label class="f"><span>TikTok link</span><input class="input" name="tiktok" value="${esc(s.tiktok)}" placeholder="https://tiktok.com/@..."></label>
      </div>
      <div class="row2">
        <label class="f"><span>Contact email (shown to you on orders)</span><input class="input" type="email" name="contactEmail" value="${esc(s.contactEmail)}"></label>
        <label class="f"><span>Time zone (for dashboard stats)</span><select class="input" name="timezone">${TZ.map(([k, l]) => `<option value="${k}"${s.timezone === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <button class="btn primary">Save</button>
    </form>`;
  }
  if (tab === 'tax') {
    const t = s.tax;
    body = `<form method="post" class="card narrow" id="tax-form">
      <h2>Sales tax</h2>
      <p class="muted">Choose where you charge sales tax. Tax is added at checkout based on the customer’s shipping state and shown as its own line in PayPal and on the order.</p>
      <div class="radio-cards">
        <label><input type="radio" name="mode" value="none" ${t.mode === 'none' ? 'checked' : ''}><span><strong>Don’t charge sales tax</strong></span></label>
        <label><input type="radio" name="mode" value="all" ${t.mode === 'all' ? 'checked' : ''}><span><strong>One rate for every US order</strong></span></label>
        <label><input type="radio" name="mode" value="states" ${t.mode === 'states' ? 'checked' : ''}><span><strong>Only in specific states</strong> <small class="muted">(for example, your home state)</small></span></label>
      </div>
      <div data-show="all" class="f"><span>Tax rate</span><div class="money-input right"><input class="input" name="allRate" inputmode="decimal" value="${esc(t.allRate || '')}"><i>%</i></div></div>
      <div data-show="states">
        <div class="state-tools"><input class="input" placeholder="Filter states" id="state-filter"><label class="check"><input type="checkbox" id="only-on"> Show only states I charge</label></div>
        <div class="state-table">${Object.entries(US_STATES).map(([k, v]) => {
          const st = (t.states || {})[k] || {};
          return `<div class="state-row" data-name="${esc(v.toLowerCase())}"><label class="check"><input type="checkbox" name="st_${k}" ${st.enabled ? 'checked' : ''}> ${v}</label><div class="money-input right sm"><input class="input" name="rate_${k}" inputmode="decimal" value="${esc(st.rate ?? '')}" placeholder="0"><i>%</i></div></div>`;
        }).join('')}</div>
      </div>
      <label class="check"><input type="checkbox" name="taxShipping" ${t.taxShipping ? 'checked' : ''}> Charge tax on shipping too</label>
      <p class="hint">Rates differ by state, county and city, and the rules on where you must collect change. Check your state’s tax agency (or an accountant) for the right rate. This shop adds the tax at checkout; you file and pay it to the state yourself. The Dashboard shows the tax collected for any date range, and the orders CSV has it per order.</p>
      <button class="btn primary">Save</button>
    </form>`;
  }
  if (tab === 'shipping') {
    const sh = s.shipping;
    body = `<form method="post" class="card narrow" id="ship-form">
      <h2>Shipping</h2>
      <p class="muted">United States rates:</p>
      <div class="radio-cards">
        <label><input type="radio" name="mode" value="free" ${sh.mode === 'free' ? 'checked' : ''}><span><strong>Free shipping on every order</strong></span></label>
        <label><input type="radio" name="mode" value="flat" ${sh.mode === 'flat' ? 'checked' : ''}><span><strong>Flat rate per order</strong></span></label>
        <label><input type="radio" name="mode" value="per_item" ${sh.mode === 'per_item' ? 'checked' : ''}><span><strong>Rate per item</strong></span></label>
      </div>
      <div class="row2" data-show="flat per_item">
        <label class="f"><span>Shipping rate</span><div class="money-input"><i>$</i><input class="input" name="flatRate" inputmode="decimal" value="${centsToInput(sh.flatRate)}"></div></label>
        <label class="f"><span>Free shipping on orders over (optional)</span><div class="money-input"><i>$</i><input class="input" name="freeOver" inputmode="decimal" value="${sh.freeOver ? centsToInput(sh.freeOver) : ''}"></div></label>
      </div>
      <h2 style="margin-top:22px">Canada</h2>
      <label class="check"><input type="checkbox" name="shipCA" value="1" ${(sh.countries || []).includes('CA') ? 'checked' : ''}> Let customers in Canada order</label>
      <label class="f"><span>Canada shipping, per order</span><div class="money-input"><i>$</i><input class="input" name="rateCA" inputmode="decimal" value="${centsToInput((sh.countryRates && sh.countryRates.CA) || 0)}"></div></label>
      <p class="muted small">Only the United States${(sh.countries || []).includes('CA') ? ' and Canada can' : ' can'} check out right now. No sales tax is added to Canadian orders.</p>
      <button class="btn primary">Save</button>
    </form>`;
  }
  if (tab === 'payments') {
    body = `<form method="post" class="card narrow">
      <h2>PayPal</h2>
      <p class="muted">Customers pay with PayPal, Venmo, Pay Later, or a debit/credit card through PayPal. Money goes straight to your PayPal Business account.</p>
      ${pp.fromEnv ? '<div class="flash ok">PayPal keys are set on your server (environment variables), which override this page.</div>' : ''}
      <div class="status-line ${pp.configured ? 'ok' : 'warn'}">${pp.configured ? `Connected (${pp.mode === 'live' ? 'Live – real payments' : 'Sandbox – test payments only'})` : 'Not connected yet – checkout is turned off until you add your keys.'}</div>
      <label class="f"><span>Mode</span><select class="input" name="mode"><option value="sandbox"${pp.mode !== 'live' ? ' selected' : ''}>Sandbox (testing, no real money)</option><option value="live"${pp.mode === 'live' ? ' selected' : ''}>Live (real payments)</option></select></label>
      <label class="f"><span>Client ID</span><input class="input mono" name="clientId" value="${esc(pp.clientIdSaved)}" autocomplete="off"></label>
      <label class="f"><span>Secret</span><input class="input mono" type="password" name="secret" placeholder="${pp.hasSecret ? '•••••••• saved (leave empty to keep)' : ''}" autocomplete="new-password"></label>
      <div class="actions"><button class="btn primary">Save</button><button class="btn ghost" formaction="/admin/settings/payments/test">Test connection</button></div>
      <details class="help"><summary>Where do I get these?</summary><ol>
        <li>Log in at <strong>developer.paypal.com</strong> with your PayPal Business account.</li>
        <li>Go to <strong>Apps &amp; Credentials</strong>. Use the <em>Sandbox</em> toggle to test first, then switch to <em>Live</em>.</li>
        <li>Click <strong>Create App</strong> (type: Merchant), then copy the <strong>Client ID</strong> and <strong>Secret</strong> here.</li>
        <li>Make a test purchase with a sandbox buyer account (Sandbox → Accounts), then switch to Live keys.</li>
      </ol></details>
    </form>`;
  }
  if (tab === 'account') {
    body = `<form method="post" class="card narrow">
      <h2>Change password</h2>
      <label class="f"><span>Current password</span><input class="input" type="password" name="current" required autocomplete="current-password"></label>
      <label class="f"><span>New password</span><input class="input" type="password" name="password" required minlength="10" autocomplete="new-password"></label>
      <label class="f"><span>Confirm new password</span><input class="input" type="password" name="confirm" required minlength="10" autocomplete="new-password"></label>
      <button class="btn primary">Update password</button>
    </form>
    <div class="card narrow"><h2>Backup</h2><p class="muted">Download everything (products, orders, settings) as one file. Keep a copy somewhere safe.</p><a class="btn ghost" href="/admin/backup.json">Download backup</a></div>`;
  }
  const title = SETTINGS_TABS.find((x) => x[0] === tab)[1];
  return `<div class="page-head"><h1>${title}</h1></div>${body}`;
}


function notifications({ s, count, publicKey, hasIcon }) {
  return `<div class="page-head"><h1>Order notifications</h1></div>
<section class="card">
  <h2>Get a notification on your iPhone when someone orders</h2>
  <p class="muted">The notification shows your store logo, the order total and what was bought. Tap it to open the order.</p>
  <div class="np-status" id="np-status">Checking this device…</div>
  <ol class="np-steps" id="np-steps">
    <li><b>Open this page in Safari</b> on your iPhone (log in to your admin there).</li>
    <li>Tap the <b>Share</b> button, then <b>Add to Home Screen</b>, then <b>Add</b>. You’ll get a ${esc(s.storeName)} app icon with your logo.</li>
    <li><b>Open the new ${esc(s.storeName)} icon</b> from your Home Screen, log in, and come back to this Notifications page.</li>
    <li>Tap <b>Turn on notifications</b> below and choose <b>Allow</b>.</li>
  </ol>
  <div class="np-actions">
    <button class="btn primary" id="np-enable" type="button">Turn on notifications</button>
    <button class="btn ghost" id="np-test" type="button">Send a test notification</button>
  </div>
  <p class="muted small" id="np-count">${count} device${count === 1 ? '' : 's'} set up for notifications.</p>
</section>
<section class="card">
  <h2>App icon</h2>
  <p class="muted">Made from your store logo. It’s the icon on your Home Screen and in the notifications.</p>
  <div class="np-icon-row"><img id="np-icon" src="/app-icon.png?t=${Date.now()}" alt="App icon" width="96" height="96"><button class="btn ghost" id="np-remake" type="button">Remake from my logo</button></div>
</section>
<script>window.NP = ${JSON.stringify({ publicKey, hasIcon, logo: s.logo || '' }).replace(/</g, '\\u003c')};</script>
<script src="/static/notifications.js?v=${V_ASSET}"></script>`;
}

module.exports = { chatsList, chatThread, notifications, layout, authPage, dashboard, ordersList, orderDetail, productsList, productForm, discountsList, discountForm, messages, settings, SETTINGS_TABS };
