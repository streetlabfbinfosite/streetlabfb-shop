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
  // Photos tied to option values: { groupName: { value: url } }, plus new uploads waiting to be saved.
  var optImgs = JSON.parse(document.getElementById('option-images-json').value || '{}');
  var fileInputs = {};   // key -> <input type=file>, kept alive across re-renders
  var removed = {};      // key -> true when the saved photo should be removed
  function okey(g, v) { return 'optimg:' + encodeURIComponent(g) + ':' + encodeURIComponent(v); }
  function fileInputFor(g, v) {
    var k = okey(g, v);
    if (!fileInputs[k]) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.name = k; inp.hidden = true;
      inp.addEventListener('change', function () { delete removed[k]; paintGroups(); });
      fileInputs[k] = inp;
    }
    return fileInputs[k];
  }
  function photoCell(g, v) {
    var k = okey(g, v), inp = fileInputs[k];
    var saved = optImgs[g] && optImgs[g][v] && !removed[k] ? optImgs[g][v] : '';
    var pending = inp && inp.files && inp.files.length ? inp.files[0] : null;
    var src = pending ? URL.createObjectURL(pending) : saved;
    return '<div class="vphoto" data-key="' + esc(k) + '">' +
      (src ? '<img src="' + esc(src) + '" alt="">' : '<div class="vphoto-empty">No photo</div>') +
      '<div class="vphoto-name">' + esc(v) + (pending ? ' <small>(new, save to upload)</small>' : '') + '</div>' +
      '<div class="vphoto-actions"><button type="button" class="btn ghost sm vpick" data-g="' + esc(g) + '" data-v="' + esc(v) + '">' + (src ? 'Change' : 'Add photo') + '</button>' +
      (src ? '<button type="button" class="btn danger-link sm vremove" data-key="' + esc(k) + '">Remove</button>' : '') + '</div>' +
      '<span class="vslot" data-slot="' + esc(k) + '"></span></div>';
  }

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
        '<input class="gval" placeholder="Type an option and press Enter"></div>' +
        (g.name && g.values.length ? '<div class="vphotos-label">Photo for each option <small>(optional: shows when a customer picks it)</small></div><div class="vphotos">' + g.values.map(function (v) { return photoCell(g.name, v); }).join('') + '</div>' : '') +
        '</div>';
    }).join('');
    // put the file inputs back so chosen files survive re-renders
    gWrap.querySelectorAll('.vslot').forEach(function (slot) {
      var inp = fileInputs[slot.dataset.slot]; if (inp) slot.appendChild(inp);
    });
  }
  gWrap.addEventListener('input', function (e) {
    if (e.target.classList.contains('gname')) {
      readVariants();
      var grp = groups[+e.target.closest('.group').dataset.g], old = grp.name;
      if (optImgs[old] && !optImgs[e.target.value]) { optImgs[e.target.value] = optImgs[old]; delete optImgs[old]; }
      grp.name = e.target.value; paintVariants();
    }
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
    if (b.classList.contains('vpick')) { fileInputFor(b.dataset.g, b.dataset.v).click(); return; }
    if (b.classList.contains('vremove')) {
      var k = b.dataset.key; removed[k] = true;
      if (fileInputs[k]) fileInputs[k].value = '';
      paintGroups(); return;
    }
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
    var keep = {};
    Object.keys(optImgs).forEach(function (g) {
      Object.keys(optImgs[g]).forEach(function (v) {
        if (!removed[okey(g, v)]) { keep[g] = keep[g] || {}; keep[g][v] = optImgs[g][v]; }
      });
    });
    document.getElementById('option-images-json').value = JSON.stringify(keep);
    // file inputs may sit inside groups that were removed: move them all into the form
    Object.keys(fileInputs).forEach(function (k) { if (!form.contains(fileInputs[k])) form.appendChild(fileInputs[k]); });
    document.getElementById('variants-json').value = JSON.stringify(variants.map(function (v) {
      return { name: v.name, price: typeof v.price === 'number' ? (v.price / 100).toFixed(2) : (v.price || ''), stock: v.stock === null || v.stock === undefined ? '' : String(v.stock) };
    }));
  });
})();
