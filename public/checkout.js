// Checkout page: address form, live totals (shipping, tax, discount) and PayPal buttons.
(function () {
  var S = window.SLFB, C = window.CHECKOUT;
  var form = document.getElementById('checkout-form');
  var linesEl = document.getElementById('summary-lines');
  var totalsEl = document.getElementById('summary-totals');
  var errEl = document.getElementById('checkout-error');
  var codeEl = document.getElementById('discount-code');
  var discount = '';
  try { discount = localStorage.getItem('slfb_discount') || ''; } catch (e) {}
  codeEl.value = discount;

  // remember address on this device for next time
  try {
    var saved = JSON.parse(localStorage.getItem('slfb_addr') || '{}');
    Object.keys(saved).forEach(function (k) { if (form.elements[k]) form.elements[k].value = saved[k]; });
  } catch (e) {}

  // country switch: US states <-> Canadian provinces, ZIP <-> postal code
  var REGIONS = (C && C.regions) || {};
  function setCountry(c, keepState) {
    var sel = form.elements.state, list = REGIONS[c] || REGIONS.US || {};
    var cur = keepState || sel.value;
    sel.innerHTML = '<option value="">Select</option>' + Object.keys(list).map(function (k) {
      return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + S.esc(list[k]) + '</option>';
    }).join('');
    document.getElementById('state-label').textContent = c === 'CA' ? 'Province' : 'State';
    document.getElementById('zip-label').textContent = c === 'CA' ? 'Postal code' : 'ZIP';
    form.elements.zip.setAttribute('inputmode', c === 'CA' ? 'text' : 'numeric');
    form.elements.zip.setAttribute('autocapitalize', 'characters');
  }
  function zipOk(c, z) { return c === 'CA' ? /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/.test(z) : /^\d{5}(-\d{4})?$/.test(z); }
  (function () {
    var savedState = form.elements.state.value;
    try { savedState = JSON.parse(localStorage.getItem('slfb_addr') || '{}').state || savedState; } catch (e) {}
    if (!REGIONS[form.elements.country.value] && form.elements.country.value !== 'OTHER') form.elements.country.value = 'US';
    setCountry(form.elements.country.value, savedState);
  })();
  // "Other country": point them to Contact us for a shipping quote instead of checking out
  function otherCountry() {
    var other = form.elements.country.value === 'OTHER';
    document.getElementById('intl-note').hidden = !other;
    form.querySelectorAll('.field, .field-row').forEach(function (el) { if (!el.querySelector('[name=country]') && !el.querySelector('[name=email]')) el.style.display = other ? 'none' : ''; });
    document.querySelectorAll('#paypal-buttons, #mock-pay, #summary-totals').forEach(function (el) { el.style.display = other ? 'none' : ''; });
    return other;
  }
  form.elements.country.addEventListener('change', function () {
    if (otherCountry()) { showErr(''); return; }
    setCountry(form.elements.country.value, ''); form.elements.zip.classList.remove('invalid'); refresh();
  });
  otherCountry();

  function data() {
    var d = {};
    ['email', 'name', 'address1', 'address2', 'city', 'state', 'zip', 'country', 'note'].forEach(function (k) { d[k] = (form.elements[k].value || '').trim(); });
    return d;
  }
  function showErr(msg) { errEl.innerHTML = msg ? S.esc(msg) : ''; errEl.classList.toggle('show', !!msg); }
  function validate() {
    var ok = true, d = data();
    ['email', 'name', 'address1', 'city', 'state', 'zip'].forEach(function (k) {
      var bad = !d[k] || (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d[k])) || (k === 'zip' && !zipOk(d.country, d[k]));
      form.elements[k].classList.toggle('invalid', bad);
      if (bad) ok = false;
    });
    if (!S.getCart().length) { showErr('Your cart is empty.'); return false; }
    showErr(ok ? '' : 'Please fill in the highlighted fields.');
    if (ok) try { var keep = data(); delete keep.note; localStorage.setItem('slfb_addr', JSON.stringify(keep)); } catch (e) {}
    return ok;
  }
  form.addEventListener('input', function (e) { e.target.classList.remove('invalid'); });

  var last = null;
  function refresh() {
    var d = data();
    return S.quote({ state: d.state, country: d.country, discountCode: discount }).then(function (q) {
      last = q;
      if (!q.lines.length) {
        linesEl.innerHTML = '<p>Your cart is empty. <a href="/products">Shop now</a></p>';
        totalsEl.innerHTML = '';
        document.querySelectorAll('#paypal-buttons, #mock-pay').forEach(function (el) { el.style.display = 'none'; });
        return q;
      }
      linesEl.innerHTML = q.lines.map(function (l) {
        return '<div class="summary-line">' + (l.image ? '<img src="' + S.esc(l.image) + '" alt="">' : '<span></span>') +
          '<div>' + S.esc(l.name) + (l.qty > 1 ? ' × ' + l.qty : '') + (l.option ? '<small>' + S.esc(l.option) + '</small>' : '') + '</div>' +
          '<div>' + S.money(l.total) + '</div></div>';
      }).join('');
      var rows = '<dt>Subtotal</dt><dd>' + S.money(q.subtotal) + '</dd>';
      if (q.discountApplied) rows += '<dt>Discount (' + S.esc(q.discountApplied) + ')</dt><dd>−' + S.money(q.discount) + '</dd>';
      rows += '<dt>Shipping</dt><dd>' + (q.shipping ? S.money(q.shipping) : 'FREE') + '</dd>';
      if (d.country !== 'CA' || q.tax) rows += '<dt>Sales tax' + (q.taxRate ? ' (' + q.taxRate + '%)' : '') + '</dt><dd>' + (d.state || q.tax ? S.money(q.tax) : '—') + '</dd>';
      rows += '<dt class="grand">Total</dt><dd class="grand">' + S.money(q.total) + '</dd>';
      totalsEl.innerHTML = rows;
      var problems = q.problems.filter(function (p) { return p.indexOf('discount') === -1 || discount; });
      showErr(problems.join(' '));
      S.refreshSidebar();
      return q;
    });
  }

  document.getElementById('apply-discount').addEventListener('click', function () {
    discount = codeEl.value.trim().toUpperCase();
    try { localStorage.setItem('slfb_discount', discount); } catch (e) {}
    refresh();
  });
  codeEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('apply-discount').click(); } });
  form.elements.state.addEventListener('change', refresh);

  function payload() { return { items: S.getCart(), customer: data(), discountCode: discount }; }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong.'); return j; }); });
  }
  function createOrder() {
    return post('/api/paypal/create-order', payload()).then(function (j) { return j.id; });
  }
  function capture(id) {
    return post('/api/paypal/capture', { orderID: id }).then(function (j) { window.location = '/thanks/' + j.token; });
  }

  refresh().then(function () {
    if (!C.configured) return;
    if (C.mock) {
      var b = document.getElementById('mock-pay');
      b.addEventListener('click', function () {
        if (!validate()) return;
        b.disabled = true;
        createOrder().then(capture).catch(function (e) { showErr(e.message); b.disabled = false; });
      });
      return;
    }
    if (!window.paypal) { showErr('PayPal could not load. Please refresh the page or try another browser.'); return; }
    window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal', height: 48 },
      onClick: function (d, actions) { return validate() ? actions.resolve() : actions.reject(); },
      createOrder: function () { return createOrder().catch(function (e) { showErr(e.message); throw e; }); },
      onApprove: function (d) { return capture(d.orderID).catch(function (e) { showErr(e.message); }); },
      onCancel: function () { showErr(''); },
      onError: function (e) { if (!errEl.textContent) showErr('Payment could not be completed. Please try again.'); console.error(e); }
    }).render('#paypal-buttons');
  });
})();
