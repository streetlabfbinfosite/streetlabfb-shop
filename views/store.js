const V_ASSET = require('../lib/asset-version');
// Storefront pages. Layout, spacing, colors and fonts follow the Big Cartel "Neat" theme
// your shop uses: black scrolling announcement bar, left sidebar, 3-column product grid.

const { esc, money, stripHtml } = require('../lib/util');
const { US_STATES, CA_PROVINCES, COUNTRY_NAMES } = require('../lib/pricing');

const ICON_CART = '<svg class="cart-icon" aria-hidden="true" fill="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0.66 0 31.23 28"><path d="M25.37 28c1.93 0 3.5-1.57 3.5-3.5 0-.99-.41-1.89-1.08-2.52.13-.1.2-.18.2-.22V20.12H11.14l-.51-2.62h17.08c.62 0 1.15-.43 1.28-1.03C30.92 7.82 31.89 3.5 31.89 3.5H7.89L7.41 0H.66v2.62h4.39l3.8 19.46a3.48 3.48 0 0 0-.97 2.42c0 1.93 1.57 3.5 3.5 3.5s3.5-1.57 3.5-3.5c0-.52-.21-1.3-.47-1.75h7.94c-.26.45-.47 1.23-.47 1.75 0 1.93 1.57 3.5 3.5 3.5zm1.28-13.12H10.12L8.4 6.12h20.16l-1.9 8.76zM11.37 25.81c-.72 0-1.31-.59-1.31-1.31s.59-1.31 1.31-1.31 1.31.59 1.31 1.31-.59 1.31-1.31 1.31zm14 0c-.72 0-1.31-.59-1.31-1.31s.59-1.31 1.31-1.31 1.31.59 1.31 1.31-.59 1.31-1.31 1.31z"/></svg>';
const ICON_CLOSE = '<svg aria-hidden="true" fill="currentColor" class="close-icon" viewBox="0 0 14.1 14.1"><path d="M14.1 1.1l-1.1-1.1-6 6-5.9-6-1.1 1.1 6 5.9-6 6 1.1 1.1 5.9-6 6 6 1.1-1.1-6-6z"/></svg>';
const ICON_SEARCH = '<svg aria-hidden="true" fill="currentColor" width="16" height="16" viewBox="0 0 16 16"><path d="M15.7 14.3l-3.1-3.1C13.5 10 14 8.6 14 7c0-3.9-3.1-7-7-7S0 3.1 0 7s3.1 7 7 7c1.6 0 3-.5 4.2-1.4l3.1 3.1c.2.2.5.3.7.3s.5-.1.7-.3c.4-.4.4-1 0-1.4zM7 12c-2.8 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2.2 5-5 5z"/></svg>';

function layout(s, { title, body, page = '', description, image, extraHead = '', extraScripts = '' }) {
  const fullTitle = title ? `${title} | ${s.storeName}` : s.storeName;
  const desc = description || s.tagline || '';
  const ann = s.announcement
    ? `<div role="region" aria-label="Announcement" class="announcement-message" tabindex="0">
        <div class="announcement-scroll">${Array.from({ length: 8 }, (_, i) => `<span${i ? ' aria-hidden="true"' : ''}>${esc(s.announcement)}</span>`).join('')}</div>
      </div>`
    : '';
  const logo = s.logo
    ? `<img src="${esc(s.logo)}" alt="${esc(s.storeName)} Home" width="180">`
    : `<span class="logo-text">${esc(s.storeName)}</span>`;
  const social = [
    s.instagram && `<li><a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a></li>`,
    s.tiktok && `<li><a href="${esc(s.tiktok)}" target="_blank" rel="noopener">TikTok</a></li>`
  ].filter(Boolean).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc.slice(0, 300))}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc.slice(0, 300))}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css?family=Open+Sans:300,400,500,700|Work+Sans:400,500,600,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/store.css?v=${V_ASSET}">
${s.logo ? `<link rel="icon" href="${esc(s.logo)}">` : ''}
${extraHead}
</head>
<body class="page-${esc(page)}${s.announcement ? ' has-announcement' : ''}">
<div id="search-modal" role="dialog" aria-modal="true" aria-hidden="true">
  <div class="modal-content">
    <button class="minimal-button close-modal" aria-label="Close search" type="button">${ICON_CLOSE}</button>
    <form class="search-form" action="/products" method="get" role="search">
      <label for="desktop-search">Search</label>
      <input class="search-input" id="desktop-search" name="search" type="search" autocomplete="off">
      <button type="submit" class="button search-button" aria-label="Search">${ICON_SEARCH}</button>
    </form>
  </div>
</div>
${ann}
<header class="mobile-header">
  <button class="menu" aria-label="Open menu"><b></b></button>
  <a href="/" class="logo image">${logo}</a>
  <a href="/cart" class="cart" aria-label="View cart">${ICON_CART}<span class="cart-count" data-cart-count>0</span></a>
</header>
<div class="wrapper">
  <aside class="sidebar">
    <button class="sidebar-close minimal-button" aria-label="Close menu">${ICON_CLOSE}</button>
    <header class="sidebar-header"><a href="/" class="logo image">${logo}</a></header>
    <nav role="navigation" aria-label="Main">
      <section class="sidebar-cart">
        <a href="/cart" class="cart" aria-label="View cart">${ICON_CART}<span class="cart-value"><span data-cart-count>0</span> <span data-cart-word>items</span>: <span data-cart-total>$0.00</span></span></a>
      </section>
      <ul class="sidebar-pages">
        <li><a href="/"${page === 'home' ? ' aria-current="page"' : ''}>Home</a></li>
        <li><a href="/products"${page === 'products' ? ' aria-current="page"' : ''}>All products</a></li>
        <li><button class="open-search" type="button">Search</button></li>
      </ul>
      <ul class="sidebar-pages sidebar-secondary">
        <li><a href="/contact"${page === 'contact' ? ' aria-current="page"' : ''}>Contact</a></li>
        ${social}
      </ul>
    </nav>
  </aside>
  <main class="content" id="main">
    ${body}
    <footer class="footer">
      <p>${esc(s.footerText || `© ${new Date().getFullYear()} ${s.storeName}`)}</p>
    </footer>
  </main>
</div>
<div class="sidebar-overlay"></div>
<script src="/static/store.js?v=${V_ASSET}"></script>
<script src="/static/chat.js?v=${V_ASSET}" defer></script>
${extraScripts}
</body>
</html>`;
}

function statusLabel(p) {
  if (p.status === 'soldout' || (p.variants.length && p.variants.every((v) => v.stock !== null && v.stock <= 0))) return '<div class="prod-thumb-status status-primary">Sold out</div>';
  if (p.status === 'coming_soon') return '<div class="prod-thumb-status status-secondary">Coming soon</div>';
  return '';
}

function grid(products) {
  if (!products.length) return '<p class="empty">No products found.</p>';
  return `<div class="product-list">${products.map((p) => {
    const opts = p.variants.length > 1 ? `<div class="prod-thumb-options">${p.variants.length} options</div>` : '';
    return `<a href="/product/${esc(p.slug)}" class="prod-thumb">
      <div class="prod-thumb-image">${p.images[0] ? `<img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy">` : ''}</div>
      <div class="prod-thumb-info">
        <div class="prod-thumb-name">${esc(p.name)}</div>
        <div class="prod-thumb-price">${money(p.price)}</div>
        ${statusLabel(p) || opts}
      </div>
    </a>`;
  }).join('')}</div>`;
}

function home(s, products) {
  return layout(s, {
    page: 'home',
    body: `<section class="featured-container"><h1 class="page-title">Featured</h1>${grid(products)}</section>`
  });
}

function productsPage(s, products, search) {
  return layout(s, {
    page: 'products', title: search ? `Search: ${search}` : 'Products',
    body: `<h1 class="page-title">${search ? `Search results for “${esc(search)}”` : 'Products'}</h1>${grid(products)}`
  });
}

// Product page only: use the photo with dimension lines when there is one (public/variants/dims/).
const DIMS_DIR = require('path').join(__dirname, '..', 'public', 'variants', 'dims');
function dimsUrl(url) {
  const m = /^\/static\/variants\/([\w.-]+\.webp)$/.exec(url || '');
  return m && require('fs').existsSync(require('path').join(DIMS_DIR, m[1])) ? '/static/variants/dims/' + m[1] : url;
}

function productPage(s, p) {
  const soldOut = p.status === 'soldout' || p.variants.every((v) => v.stock !== null && v.stock <= 0);
  const coming = p.status === 'coming_soon';
  const selects = p.groups.map((g, gi) => `
    <div class="select">
      <select class="option-group" data-group="${gi}" aria-label="${esc(g.name)}" required>
        <option value="" disabled selected>${esc(g.name)}</option>
        ${g.values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('')}
      </select>
    </div>`).join('');
  const variants = p.variants.map((v) => ({ id: v.id, name: v.name, price: v.price ?? p.price, out: v.stock !== null && v.stock <= 0 }));
  const thumbs = p.images.length > 1
    ? `<div class="product-thumbs">${p.images.map((src, i) => `<button type="button" class="product-thumb${i ? '' : ' active'}" data-src="${esc(dimsUrl(src))}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>`
    : '';
  // Color photos: one small picture per option value that has its own photo.
  const optionImages = p.optionImages || {};
  const colorGroupIndex = p.groups.findIndex((g) => optionImages[g.name] && g.values.some((v) => optionImages[g.name][v]));
  const colorGroup = p.groups[colorGroupIndex];
  const colorThumbs = colorGroup
    ? `<div class="color-thumbs" role="group" aria-label="${esc(colorGroup.name)}">${colorGroup.values.filter((v) => optionImages[colorGroup.name][v]).map((v) => `
        <button type="button" class="color-thumb" data-group="${colorGroupIndex}" data-value="${esc(v)}" title="${esc(v)}" aria-label="${esc(colorGroup.name)}: ${esc(v)}">
          <img src="${esc(optionImages[colorGroup.name][v])}" alt="" loading="lazy"><span>${esc(v.replace(/\s*bricks?$/i, ''))}</span>
        </button>`).join('')}</div>`
    : '';
  const mainImage = p.images[0] || (colorGroup ? optionImages[colorGroup.name][colorGroup.values.find((v) => optionImages[colorGroup.name][v])] : '');
  let button;
  if (soldOut) button = '<button class="button add-to-cart" disabled>Sold out</button>';
  else if (coming) button = '<button class="button add-to-cart" disabled>Coming soon</button>';
  else button = '<button class="button add-to-cart" type="submit">Add to cart</button>';

  return layout(s, {
    page: 'product', title: p.name, description: stripHtml(p.description).slice(0, 300), image: mainImage,
    body: `
    <div class="product-container">
      <div class="product-images">
        <div class="product-image-main">${mainImage ? `<img id="main-image" src="${esc(dimsUrl(mainImage))}" alt="${esc(p.name)}">` : ''}</div>
        ${colorThumbs}
        ${thumbs}
      </div>
      <div class="product-details">
        <h1 class="product-title">${esc(p.name)}</h1>
        <div class="product-price" id="product-price">${money(p.price)}</div>
        ${statusLabel(p).replace('prod-thumb-status', 'product-status')}
        <form class="product-form" id="product-form" data-product="${esc(p.id)}">
          ${selects}
          <div class="form-error" id="form-error" role="alert"></div>
          ${button}
        </form>
        <div class="product-description">${p.description}</div>
      </div>
    </div>
    <script>window.PRODUCT=${JSON.stringify({ id: p.id, name: p.name, groups: p.groups.length, groupNames: p.groups.map((g) => g.name), optionImages: Object.fromEntries(Object.entries(optionImages).map(([g, vals]) => [g, Object.fromEntries(Object.entries(vals).map(([v, u]) => [v, dimsUrl(u)]))])), mainImage: dimsUrl(mainImage), variants }).replace(/</g, '\\u003c')};</script>`
  });
}

function cartPage(s) {
  return layout(s, {
    page: 'cart', title: 'Cart',
    body: `<h1 class="page-title">Cart</h1>
    <div id="cart-root" class="cart-root"><p class="loading">Loading…</p></div>`
  });
}

function shipCountries(s) {
  const list = (s.shipping && Array.isArray(s.shipping.countries) && s.shipping.countries.length) ? s.shipping.countries : ['US'];
  return list.map((c) => `<option value="${c}">${esc(COUNTRY_NAMES[c] || c)}</option>`).join('') + '<option value="OTHER">Other country</option>';
}

function stateOptions(sel) {
  return Object.entries(US_STATES).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v}</option>`).join('');
}

function checkoutPage(s, { clientId, configured, mock }) {
  const sdk = configured && !mock
    ? `<script src="https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture&enable-funding=venmo,paylater&components=buttons" data-namespace="paypal"></script>`
    : '';
  return layout(s, {
    page: 'checkout', title: 'Checkout',
    body: `<h1 class="page-title">Checkout</h1>
    <div class="checkout-grid">
      <form id="checkout-form" class="checkout-form" novalidate autocomplete="on">
        <h2 class="section-title">Contact</h2>
        <label class="field"><span>Email</span><input type="email" name="email" autocomplete="email" required></label>
        <h2 class="section-title">Shipping address</h2>
        <label class="field"><span>Country</span><select name="country" autocomplete="country" required>${shipCountries(s)}</select></label>
        <div class="intl-note" id="intl-note" hidden><p><strong>Shipping outside the USA or Canada?</strong><br>Hit Contact us and we’ll send you a shipping quote.</p><a class="button" href="/contact">Contact us</a></div>
        <label class="field"><span>Full name</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>Address</span><input name="address1" autocomplete="address-line1" required></label>
        <label class="field"><span>Apartment, suite, etc. (optional)</span><input name="address2" autocomplete="address-line2"></label>
        <div class="field-row">
          <label class="field"><span>City</span><input name="city" autocomplete="address-level2" required></label>
          <label class="field"><span id="state-label">State</span><select name="state" autocomplete="address-level1" required><option value="">Select</option>${stateOptions('')}</select></label>
          <label class="field"><span id="zip-label">ZIP</span><input name="zip" autocomplete="postal-code" inputmode="numeric" required></label>
        </div>
        <label class="field"><span>Note for the seller (optional)</span><textarea name="note" rows="3" maxlength="1000"></textarea></label>
      </form>
      <aside class="checkout-summary">
        <h2 class="section-title">Order summary</h2>
        <div id="summary-lines"></div>
        <div class="discount-row">
          <input id="discount-code" placeholder="Discount code" aria-label="Discount code" autocomplete="off">
          <button type="button" class="button button-secondary" id="apply-discount">Apply</button>
        </div>
        <dl class="totals" id="summary-totals"></dl>
        <div class="form-error" id="checkout-error" role="alert"></div>
        ${configured
          ? `<div id="paypal-buttons"></div>${mock ? '<button type="button" class="button" id="mock-pay">Place test order (PayPal test mode)</button>' : ''}`
          : '<p class="notice">Checkout is not available yet. Please check back soon.</p>'}
        <p class="secure-note">Payments are processed securely by PayPal. You can pay with your PayPal balance, Venmo, or any debit or credit card.</p>
      </aside>
    </div>`,
    extraScripts: `${sdk}<script>window.CHECKOUT=${JSON.stringify({ configured, mock, regions: { US: US_STATES, CA: CA_PROVINCES } })};</script><script src="/static/checkout.js?v=${V_ASSET}"></script>`
  });
}

function thanksPage(s, o) {
  return layout(s, {
    page: 'thanks', title: 'Thank you',
    body: `<h1 class="page-title">Thanks for your order!</h1>
    <div class="thanks">
      <p>Order <strong>#${o.number}</strong> is confirmed. A receipt from PayPal is on its way to <strong>${esc(o.email)}</strong>.</p>
      <table class="thanks-table">
        ${o.items.map((i) => `<tr><td>${esc(i.name)}${i.option ? `<br><small>${esc(i.option)}</small>` : ''}</td><td>× ${i.qty}</td><td>${money(i.unit * i.qty)}</td></tr>`).join('')}
        <tr class="sum"><td colspan="2">Subtotal</td><td>${money(o.subtotal)}</td></tr>
        ${o.discount ? `<tr class="sum"><td colspan="2">Discount (${esc(o.discountCode)})</td><td>−${money(o.discount)}</td></tr>` : ''}
        <tr class="sum"><td colspan="2">Shipping</td><td>${o.shipping ? money(o.shipping) : 'Free'}</td></tr>
        ${o.tax ? `<tr class="sum"><td colspan="2">Sales tax</td><td>${money(o.tax)}</td></tr>` : ''}
        <tr class="sum total"><td colspan="2">Total</td><td>${money(o.total)}</td></tr>
      </table>
      <p>Shipping to:<br>${esc(o.shipName)}<br>${esc(o.address1)}${o.address2 ? '<br>' + esc(o.address2) : ''}<br>${esc(o.city)}, ${esc(o.state)} ${esc(o.zip)}${o.country && o.country !== 'US' ? '<br>' + esc(COUNTRY_NAMES[o.country] || o.country) : ''}</p>
      <p><a class="button" href="/products">Keep shopping</a></p>
    </div>
    <script>try{localStorage.removeItem('slfb_cart');localStorage.removeItem('slfb_discount')}catch(e){}</script>`
  });
}

function contactPage(s, { sent, error, values = {} } = {}) {
  return layout(s, {
    page: 'contact', title: 'Contact',
    body: `<h1 class="page-title">Contact</h1>
    ${sent ? '<p class="success">Thanks! Your message has been sent. We’ll get back to you soon.</p>' : ''}
    ${error ? `<p class="form-error show">${esc(error)}</p>` : ''}
    <form class="contact-form" method="post" action="/contact">
      <label class="field"><span>Name</span><input name="name" required maxlength="120" value="${esc(values.name)}"></label>
      <label class="field"><span>Email</span><input type="email" name="email" required maxlength="200" value="${esc(values.email)}"></label>
      <label class="field"><span>Subject</span><input name="subject" required maxlength="200" value="${esc(values.subject)}"></label>
      <label class="field"><span>Message</span><textarea name="message" rows="7" required maxlength="5000">${esc(values.message)}</textarea></label>
      <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="button" type="submit">Send message</button>
    </form>`
  });
}

function notFound(s) {
  return layout(s, { title: 'Not found', body: '<h1 class="page-title">Page not found</h1><p>Sorry, that page doesn’t exist. <a href="/products">See all products</a>.</p>' });
}

module.exports = { home, productsPage, productPage, cartPage, checkoutPage, thanksPage, contactPage, notFound };
