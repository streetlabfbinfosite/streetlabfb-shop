// Product form: description editor, photo ordering, option groups and per-option price/stock.
(function () {
  var form = document.getElementById('product-form');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Description
  var ed = document.getElementById('desc-editor'), di = document.getElementById('desc-input');
  document.querySelectorAll('.editor-toolbar button').forEach(function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () {
      var cmd = b.dataset.cmd;
      if (cmd === 'createLink') { var u = prompt('Link address (https://…)'); if (u) document.execCommand('createLink', false, u); }
      else document.execCommand(cmd, false, null);
      ed.focus();
    });
  });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) {}

  // Photos
  var imgs = JSON.parse(document.getElementById('images-json').value || '[]');
  var wrap = document.getElementById('images');
  function paintImages() {
    wrap.innerHTML = imgs.map(function (src, i) {
      return '<div class="img-tile"><img src="' + esc(src) + '" alt=""><div class="img-actions">' +
        '<button type="button" data-act="left" data-i="' + i + '" aria-label="Move left">←</button>' +
        '<button type="button" data-act="remove" data-i="' + i + '" aria-label="Remove">✕</button>' +
        '<button type="button" data-act="right" data-i="' + i + '" aria-label="Move right">→</button></div></div>';
    }).join('');
  }
  wrap.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var i = +b.dataset.i;
    if (b.dataset.act === 'remove') imgs.splice(i, 1);
    if (b.dataset.act === 'left' && i > 0) imgs.splice(i - 1, 0, imgs.splice(i, 1)[0]);
    if (b.dataset.act === 'right' && i < imgs.length - 1) imgs.splice(i + 1, 0, imgs.splice(i, 1)[0]);
    paintImages();
  });
  paintImages();

  // Options
  var groups = JSON.parse(document.getElementById('groups-json').value || '[]');
  var variants = JSON.parse(document.getElementById('variants-json').value || '[]');
  var base = window.PRODUCT_PRICE || 0;
  var gWrap = document.getElementById('groups'), vWrap = document.getElementById('variants-wrap');

  function combos() {
    var g = groups.filter(function (x) { return x.name && x.values.length; });
    if (!g.length) return [''];
    return g.reduce(function (acc, grp) {
      var out = []; acc.forEach(function (a) { grp.values.forEach(function (v) { out.push(a.concat([v])); }); }); return out;
    }, [[]]).map(function (p) { return p.join(' / '); });
  }
  function readVariants() {
    vWrap.querySelectorAll('tr[data-name]').forEach(function (tr) {
      var name = tr.dataset.name, v = variants.find(function (x) { return x.name === name; });
      if (!v) { v = { name: name }; variants.push(v); }
      v.price = tr.querySelector('.vp').value;
      v.stock = tr.querySelector('.vs').value;
    });
  }
  function centsStr(c) { return c === null || c === undefined || c === '' ? '' : typeof c === 'number' ? (c / 100).toFixed(2) : c; }
  function paintVariants() {
    var names = combos();
    var single = names.length === 1 && names[0] === '';
    vWrap.innerHTML = '<table class="table plain variants"><thead><tr><th>' + (single ? 'Inventory' : 'Option') + '</th><th class="r">Price</th><th class="r">Stock</th></tr></thead><tbody>' +
      names.map(function (n) {
        var v = variants.find(function (x) { return x.name === n; }) || {};
        return '<tr data-name="' + esc(n) + '"><td>' + (single ? 'All' : esc(n)) + '</td>' +
          '<td class="r"><input class="vp" inputmode="decimal" placeholder="' + (base / 100).toFixed(2) + '" value="' + esc(centsStr(v.price)) + '"></td>' +
          '<td class="r"><input class="vs" type="number" min="0" placeholder="Unlimited" value="' + esc(v.stock === null || v.stock === undefined ? '' : v.stock) + '"></td></tr>';
      }).join('') + '</tbody></table><p class="hint">Leave price empty to use the product price. Leave stock empty for unlimited (made to order). When stock hits 0 that option shows as sold out.</p>';
  }
  function paintGroups() {
    gWrap.innerHTML = groups.map(function (g, gi) {
      return '<div class="group" data-g="' + gi + '"><div class="group-head">' +
        '<input class="input gname" placeholder="Group name, e.g. Ramp Color" value="' + esc(g.name) + '">' +
        '<button type="button" class="btn danger-link gdel">Remove</button></div>' +
        '<div class="chips">' + g.values.map(function (v, vi) { return '<span class="chip">' + esc(v) + '<button type="button" data-vi="' + vi + '" aria-label="Remove ' + esc(v) + '">✕</button></span>'; }).join('') +
        '<input class="gval" placeholder="Type an option and press Enter"></div></div>';
    }).join('');
  }
  gWrap.addEventListener('input', function (e) {
    if (e.target.classList.contains('gname')) { readVariants(); groups[+e.target.closest('.group').dataset.g].name = e.target.value; paintVariants(); }
  });
  function addValue(inp) {
    var gi = +inp.closest('.group').dataset.g, val = inp.value.replace(/,/g, '').trim();
    if (!val || groups[gi].values.indexOf(val) !== -1) { inp.value = ''; return; }
    readVariants(); groups[gi].values.push(val); paintGroups(); paintVariants();
    gWrap.querySelector('.group[data-g="' + gi + '"] .gval').focus();
  }
  gWrap.addEventListener('keydown', function (e) {
    if (e.target.classList.contains('gval') && (e.key === 'Enter' || e.key === ',')) { e.preventDefault(); addValue(e.target); }
  });
  gWrap.addEventListener('focusout', function (e) { if (e.target.classList.contains('gval') && e.target.value.trim()) addValue(e.target); });
  gWrap.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var gi = +b.closest('.group').dataset.g;
    readVariants();
    if (b.classList.contains('gdel')) groups.splice(gi, 1);
    else if (b.dataset.vi !== undefined) groups[gi].values.splice(+b.dataset.vi, 1);
    paintGroups(); paintVariants();
  });
  document.getElementById('add-group').addEventListener('click', function () {
    readVariants(); groups.push({ name: '', values: [] }); paintGroups(); paintVariants();
    var all = gWrap.querySelectorAll('.gname'); all[all.length - 1].focus();
  });
  paintGroups(); paintVariants();

  form.addEventListener('submit', function () {
    di.value = ed.innerHTML;
    document.getElementById('images-json').value = JSON.stringify(imgs);
    readVariants();
    document.getElementById('groups-json').value = JSON.stringify(groups);
    document.getElementById('variants-json').value = JSON.stringify(variants.map(function (v) {
      return { name: v.name, price: typeof v.price === 'number' ? (v.price / 100).toFixed(2) : (v.price || ''), stock: v.stock === null || v.stock === undefined ? '' : String(v.stock) };
    }));
  });
})();
