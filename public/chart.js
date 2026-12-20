// Dashboard line chart (current period solid pink, comparison dashed grey) with hover tooltip.
(function () {
  var S = window.STATS, el = document.getElementById('chart');
  if (!S || !el) return;
  var metric = 'visitors';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function parts(k) { var p = k.split('-').map(Number); return { y: p[0], m: p[1], d: p[2] || 1, dow: new Date(Date.UTC(p[0], p[1] - 1, p[2] || 1)).getUTCDay() }; }
  function short(k) { var p = parts(k); return S.monthly ? MON[p.m - 1] + ' ' + String(p.y).slice(2) : MON[p.m - 1] + ' ' + p.d; }
  function long(k) { var p = parts(k); return S.monthly ? MON[p.m - 1] + ' ' + p.y : DOW[p.dow] + ', ' + MON[p.m - 1] + ' ' + p.d + ', ' + p.y; }
  function money(c) { return '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fmt(v) { return metric === 'net' ? money(v) : metric === 'conversion' ? v.toFixed(1) + '%' : String(Math.round(v)); }
  function axisFmt(v) { return metric === 'net' ? '$' + Math.round(v / 100).toLocaleString() : metric === 'conversion' ? v + '%' : v.toLocaleString(); }
  function niceMax(v) {
    if (v <= 0) return metric === 'net' ? 10000 : 5;
    var raw = v * 1.1, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    var step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    var m = step * mag;
    if (metric !== 'net' && metric !== 'conversion') m = Math.max(4, Math.ceil(m / 3) * 3);
    return m;
  }
  // monotone cubic path (smooth, no overshoot)
  function path(pts) {
    if (pts.length < 2) return pts.length ? 'M' + pts[0][0] + ',' + pts[0][1] : '';
    var n = pts.length, dx = [], dy = [], m = [], t = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (i = 0; i < n - 1; i++) {
      var h = dx[i] / 3;
      d += ' C' + (pts[i][0] + h) + ',' + (pts[i][1] + t[i] * h) + ' ' + (pts[i + 1][0] - h) + ',' + (pts[i + 1][1] - t[i + 1] * h) + ' ' + pts[i + 1][0] + ',' + pts[i + 1][1];
    }
    return d;
  }

  var tip = document.createElement('div'); tip.className = 'tooltip'; el.appendChild(tip);

  function draw() {
    var W = el.clientWidth, H = el.clientHeight, L = 44, R = 12, T = 16, B = 36;
    var b = S.buckets, n = b.length;
    var cur = b.map(function (x) { return x[metric]; });
    var prev = S.compare !== 'none' ? b.map(function (x) { return x.prev ? x.prev[metric] : 0; }) : null;
    var max = niceMax(Math.max.apply(null, cur.concat(prev || [0])));
    var X = function (i) { return L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)); };
    var Y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><g class="grid">';
    var ticks = 3;
    for (var k = 0; k <= ticks; k++) { var v = max * k / ticks, y = Y(v); s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>'; }
    s += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '"/></g><g class="axis">';
    for (k = 0; k <= ticks; k++) { v = max * k / ticks; s += '<text x="' + (L - 10) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + axisFmt(metric === 'net' || metric === 'conversion' ? +(v.toFixed(metric === 'conversion' ? 1 : 0)) : Math.round(v)) + '</text>'; }
    var every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 90))));
    for (var i = 0; i < n; i += every) s += '<text x="' + X(i) + '" y="' + (H - 12) + '" text-anchor="middle">' + short(b[i].key) + '</text>';
    s += '</g>';
    if (prev) s += '<path class="prev" d="' + path(prev.map(function (v, i) { return [X(i), Y(v)]; })) + '"/>';
    s += '<path class="cur" d="' + path(cur.map(function (v, i) { return [X(i), Y(v)]; })) + '"/>';
    s += '<line class="hover-line" id="hl" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    s += '<circle class="dot-prev" id="dp" r="4" style="display:none"/><circle class="dot-cur" id="dc" r="4.5" style="display:none"/>';
    s += '<rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '" fill="transparent" id="hit"/></svg>';
    var old = el.querySelector('svg'); if (old) old.remove();
    el.insertAdjacentHTML('afterbegin', s);

    var hit = el.querySelector('#hit'), hl = el.querySelector('#hl'), dc = el.querySelector('#dc'), dp = el.querySelector('#dp');
    function show(evt) {
      var rect = el.getBoundingClientRect();
      var x = evt.clientX - rect.left;
      var i = Math.max(0, Math.min(n - 1, Math.round((x - L) / ((W - L - R) / Math.max(1, n - 1)))));
      var px = X(i);
      hl.setAttribute('x1', px); hl.setAttribute('x2', px); hl.style.display = '';
      dc.setAttribute('cx', px); dc.setAttribute('cy', Y(cur[i])); dc.style.display = '';
      if (prev) { dp.setAttribute('cx', px); dp.setAttribute('cy', Y(prev[i])); dp.style.display = ''; }
      var d = b[i], label = { visitors: 'Visitors', orders: 'Orders', conversion: 'Conversion', net: 'Net revenue' }[metric];
      var h = '<h4>' + long(d.key) + '</h4>' +
        '<div class="row"><span><i class="key" style="background:#ec6fb8"></i>' + label + '</span><b>' + fmt(cur[i]) + '</b></div>' +
        (prev && d.prev ? '<div class="row"><span><i class="key" style="background:#77756e"></i>' + label + ' <small class="muted">(' + short(d.prev.key) + ')</small></span><b>' + fmt(prev[i]) + '</b></div>' : '') +
        '<div class="sep"></div>' +
        (metric !== 'visitors' ? '<div class="row"><span>Visitors</span><b>' + d.visitors + '</b></div>' : '') +
        (metric !== 'orders' ? '<div class="row"><span>Orders</span><b>' + d.orders + '</b></div>' : '') +
        (metric !== 'conversion' ? '<div class="row"><span>Conversion</span><b>' + d.conversion.toFixed(1) + '%</b></div>' : '') +
        '<div class="row"><span>Shipping collected</span><b>' + money(d.shipping) + '</b></div>' +
        '<div class="row"><span>Tax collected</span><b>' + money(d.tax) + '</b></div>' +
        (metric !== 'net' ? '<div class="row"><span>Net revenue</span><b>' + money(d.net) + '</b></div>' : '');
      tip.innerHTML = h; tip.style.display = 'block';
      var tw = tip.offsetWidth, left = px + 14;
      if (left + tw > W) left = px - tw - 14;
      tip.style.left = Math.max(0, left) + 'px'; tip.style.top = '8px';
    }
    function hide() { tip.style.display = 'none'; hl.style.display = dc.style.display = dp.style.display = 'none'; }
    hit.addEventListener('mousemove', show);
    hit.addEventListener('touchstart', function (e) { show(e.touches[0]); }, { passive: true });
    hit.addEventListener('mouseleave', hide);
  }

  document.querySelectorAll('.chart-top .tab').forEach(function (t) {
    t.addEventListener('click', function () {
      document.querySelectorAll('.chart-top .tab').forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active'); metric = t.dataset.metric; draw();
    });
  });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 100); });
  draw();
})();
