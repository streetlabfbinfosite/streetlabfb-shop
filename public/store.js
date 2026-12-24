// Storefront behaviour: cart (saved in the browser), menu, search, product options.
(function () {
  var KEY = 'slfb_cart';
  function getCart() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function setCart(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }
  function money(c) { return '$' + ((c || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function quote(extra) {
    var body = Object.assign({ items: getCart() }, extra || {});
    return fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }

  function paintSidebar(q) {
    var count = q ? q.count : getCart().reduce(function (a, i) { return a + i.qty; }, 0);
    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = count; });
    document.querySelectorAll('[data-cart-word]').forEach(function (el) { el.textContent = count === 1 ? 'item' : 'items'; });
    if (q) document.querySelectorAll('[data-cart-total]').forEach(function (el) { el.textContent = money(q.subtotal); });
  }
  function refreshSidebar() {
    paintSidebar(null);
    if (!getCart().length) { paintSidebar({ count: 0, subtotal: 0 }); return Promise.resolve(); }
    return quote().then(function (q) {
      // drop items that no longer exist
      var keep = q.lines.map(function (l) { return l.productId + ':' + l.variantId; });
      var cart = getCart().filter(function (i) { return keep.indexOf(i.productId + ':' + i.variantId) !== -1; });
      if (cart.length !== getCart().length) setCart(cart);
      paintSidebar(q);
      return q;
    }).catch(function () {});
  }

  window.SLFB = { getCart: getCart, setCart: setCart, money: money, esc: esc, quote: quote, refreshSidebar: refreshSidebar };

  // Mobile menu
  var menu = document.querySelector('.menu');
  if (menu) menu.addEventListener('click', function () { document.body.classList.add('sidebar-open'); });
  document.querySelectorAll('.sidebar-close, .sidebar-overlay').forEach(function (el) {
    el.addEventListener('click', function () { document.body.classList.remove('sidebar-open'); });
  });

  // Search modal
  var modal = document.getElementById('search-modal');
  document.querySelectorAll('.open-search').forEach(function (b) {
    b.addEventListener('click', function () {
      document.body.classList.remove('sidebar-open');
      modal.setAttribute('aria-hidden', 'false');
      setTimeout(function () { modal.querySelector('input').focus(); }, 30);
    });
  });
  modal.querySelector('.close-modal').addEventListener('click', function () { modal.setAttribute('aria-hidden', 'true'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.setAttribute('aria-hidden', 'true'); });

  // Product page
  var P = window.PRODUCT;
  var form = document.getElementById('product-form');
  if (P && form) {
    var selects = Array.prototype.slice.call(form.querySelectorAll('.option-group'));
    var priceEl = document.getElementById('product-price');
    var err = document.getElementById('form-error');
    var btn = form.querySelector('.add-to-cart');
    function chosen() {
      if (!P.groups) return P.variants[0];
      var vals = selects.map(function (s) { return s.value; });
      if (vals.some(function (v) { return !v; })) return null;
      var name = vals.join(' / ');
      return P.variants.find(function (v) { return v.name === name; }) || null;
    }
    // Swap the big photo to match the chosen color (or any option with its own photo).
    var mainImg = document.getElementById('main-image');
    var OI = P.optionImages || {};
    (function preload() {
      Object.keys(OI).forEach(function (g) { Object.keys(OI[g]).forEach(function (v) { var i = new Image(); i.src = OI[g][v]; }); });
    })();
    function showPhoto(src) {
      if (!mainImg || !src || mainImg.getAttribute('src') === src) return;
      mainImg.style.opacity = '0.35';
      var tmp = new Image();
      tmp.onload = tmp.onerror = function () { mainImg.src = src; mainImg.style.opacity = '1'; };
      tmp.src = src;
    }
    function syncPhoto() {
      var src = null;
      selects.forEach(function (s, i) {
        var g = (P.groupNames || [])[i];
        if (!src && s.value && OI[g] && OI[g][s.value]) src = OI[g][s.value];
      });
      if (src) showPhoto(src);
      document.querySelectorAll('.color-thumb').forEach(function (b) {
        var s = selects[+b.dataset.group];
        b.classList.toggle('active', !!s && s.value === b.dataset.value);
      });
      document.querySelectorAll('.product-thumb').forEach(function (x) { x.classList.toggle('active', !src && x.dataset.src === (mainImg && mainImg.getAttribute('src'))); });
    }
    document.querySelectorAll('.color-thumb').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = selects[+b.dataset.group];
        if (!s) return;
        s.value = b.dataset.value;
        s.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
    selects.forEach(function (s) {
      s.addEventListener('change', function () {
        s.parentNode.classList.remove('invalid');
        err.classList.remove('show');
        syncPhoto();
        var v = chosen();
        if (v) {
          priceEl.textContent = money(v.price);
          if (btn) { btn.disabled = v.out; btn.textContent = v.out ? 'Sold out' : 'Add to cart'; }
        }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var missing = selects.filter(function (s) { return !s.value; });
      if (missing.length) {
        missing.forEach(function (s) { s.parentNode.classList.add('invalid'); });
        err.textContent = 'Please choose ' + missing.map(function (s) { return s.getAttribute('aria-label'); }).join(', ') + '.';
        err.classList.add('show');
        return;
      }
      var v = chosen();
      if (!v || v.out) { err.textContent = 'That combination is not available.'; err.classList.add('show'); return; }
      var cart = getCart();
      var found = cart.find(function (i) { return i.productId === P.id && i.variantId === v.id; });
      if (found) found.qty = Math.min(99, found.qty + 1); else cart.push({ productId: P.id, variantId: v.id, qty: 1 });
      setCart(cart);
      btn.textContent = 'Added!'; btn.classList.add('added');
      refreshSidebar();
      setTimeout(function () { btn.textContent = 'Add to cart'; btn.classList.remove('added'); }, 1600);
    });
    document.querySelectorAll('.product-thumb').forEach(function (t) {
      t.addEventListener('click', function () {
        showPhoto(t.dataset.src);
        document.querySelectorAll('.product-thumb').forEach(function (x) { x.classList.remove('active'); });
        t.classList.add('active');
      });
    });
  }

  // Cart page
  var root = document.getElementById('cart-root');
  function renderCart() {
    if (!getCart().length) {
      root.innerHTML = '<p>Your cart is empty.</p><p><a class="button" href="/products">Shop now</a></p>';
      paintSidebar({ count: 0, subtotal: 0 });
      return;
    }
    refreshSidebar().then(function (q) {
      if (!q) return;
      if (!q.lines.length) { setCart([]); return renderCart(); }
      root.innerHTML = '<ul class="cart-items">' + q.lines.map(function (l) {
        return '<li class="cart-item" data-p="' + esc(l.productId) + '" data-v="' + esc(l.variantId) + '">' +
          (l.image ? '<a href="/product/' + esc(l.slug) + '"><img src="' + esc(l.image) + '" alt=""></a>' : '<span></span>') +
          '<div class="cart-item-info"><a class="cart-item-name" href="/product/' + esc(l.slug) + '">' + esc(l.name) + '</a>' +
          (l.option ? '<div class="cart-item-option">' + esc(l.option) + '</div>' : '') + '<div class="cart-item-option">' + money(l.unit) + ' each</div></div>' +
          '<input class="cart-item-qty" type="number" min="1" max="99" value="' + l.qty + '" aria-label="Quantity">' +
          '<div class="cart-item-price">' + money(l.total) + '</div>' +
          '<button class="minimal-button cart-remove" aria-label="Remove"><svg viewBox="0 0 14.1 14.1" fill="currentColor"><path d="M14.1 1.1l-1.1-1.1-6 6-5.9-6-1.1 1.1 6 5.9-6 6 1.1 1.1 5.9-6 6 6 1.1-1.1-6-6z"/></svg></button></li>';
      }).join('') + '</ul>' +
        (q.problems.length ? '<p class="form-error show">' + q.problems.map(esc).join('<br>') + '</p>' : '') +
        '<div class="cart-footer"><div class="cart-subtotal">Subtotal: <strong>' + money(q.subtotal) + '</strong></div>' +
        '<a class="button" href="/checkout">Checkout</a>' +
        '<p class="cart-notes">Shipping, tax and discounts are calculated at checkout.</p></div>';
      root.querySelectorAll('.cart-item').forEach(function (row) {
        var p = row.dataset.p, v = row.dataset.v;
        row.querySelector('.cart-item-qty').addEventListener('change', function (e) {
          var n = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1));
          setCart(getCart().map(function (i) { if (i.productId === p && i.variantId === v) i.qty = n; return i; }));
          renderCart();
        });
        row.querySelector('.cart-remove').addEventListener('click', function () {
          setCart(getCart().filter(function (i) { return !(i.productId === p && i.variantId === v); }));
          renderCart();
        });
      });
    });
  }
  if (root) renderCart(); else refreshSidebar();
})();
