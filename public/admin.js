// Shared admin behaviour.
document.querySelectorAll('[data-open]').forEach(function (b) {
  b.addEventListener('click', function () { document.getElementById(b.dataset.open).showModal(); });
});
document.querySelectorAll('.upload input[type=file]').forEach(function (inp) {
  inp.addEventListener('change', function () {
    var span = inp.nextElementSibling;
    if (inp.files.length) { inp.parentNode.classList.add('has-files'); span.textContent = inp.files.length + ' file' + (inp.files.length > 1 ? 's' : '') + ' selected – save to upload'; }
  });
});

// Show/hide blocks based on the chosen radio (tax mode, shipping mode).
function settingsPage() {
  document.querySelectorAll('form').forEach(function (f) {
    var radios = f.querySelectorAll('input[type=radio][name=mode]');
    if (!radios.length) return;
    function sync() {
      var v = (f.querySelector('input[name=mode]:checked') || {}).value;
      f.querySelectorAll('[data-show]').forEach(function (el) { el.style.display = el.dataset.show.split(' ').indexOf(v) !== -1 ? '' : 'none'; });
    }
    radios.forEach(function (r) { r.addEventListener('change', sync); });
    sync();
  });
  var filter = document.getElementById('state-filter'), only = document.getElementById('only-on');
  function filt() {
    var q = (filter.value || '').toLowerCase();
    document.querySelectorAll('.state-row').forEach(function (r) {
      var on = r.querySelector('input[type=checkbox]').checked;
      r.style.display = (!q || r.dataset.name.indexOf(q) !== -1) && (!only.checked || on) ? '' : 'none';
    });
  }
  if (filter) { filter.addEventListener('input', filt); only.addEventListener('change', filt); }
  // ticking a state with no rate focuses its rate box
  document.querySelectorAll('.state-row input[type=checkbox]').forEach(function (c) {
    c.addEventListener('change', function () { var r = c.closest('.state-row').querySelector('.input'); if (c.checked && !r.value) r.focus(); });
  });
}

function discountForm() {
  var t = document.getElementById('dtype'), v = document.getElementById('dvalue');
  function sync() {
    v.style.display = t.value === 'freeship' ? 'none' : '';
    v.querySelector('span').textContent = t.value === 'percent' ? 'Percent off (%)' : 'Amount off ($)';
  }
  t.addEventListener('change', sync); sync();
}

function markRead() {
  document.querySelectorAll('details.msg.unread').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open && d.classList.contains('unread')) {
        d.classList.remove('unread');
        fetch('/admin/messages/' + d.dataset.id + '/read', { method: 'POST' });
      }
    });
  });
}
