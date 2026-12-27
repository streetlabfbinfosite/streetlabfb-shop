// Live chat bubble for the storefront.
(function () {
  if (window.__slfbChat) return; window.__slfbChat = true;
  const KEY = 'slfb_chat';
  let cfg = null, state = load(), open = false, lastId = null, msgs = [], pollTimer = null, sending = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
  function store(v) { state = v; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>').replace(/\n/g, '<br>');
  const time = (iso) => { try { return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };

  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  const ICON_X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICON_SEND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12 2-12 2z"/></svg>';

  async function api(path, body) {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Something went wrong'); e.status = r.status; throw e; }
    return j;
  }

  function build() {
    const root = document.createElement('div');
    root.className = 'slfb-chat';
    root.innerHTML = `
      <div class="slfb-chat-panel" role="dialog" aria-label="Chat with ${esc(cfg.storeName)}" hidden>
        <div class="slfb-chat-head">
          <div class="slfb-chat-brand">${cfg.logo ? `<img src="${esc(cfg.logo)}" alt="">` : ''}<div><b>${esc(cfg.storeName)}</b><span class="slfb-chat-status"></span></div></div>
          <button class="slfb-chat-close" type="button" aria-label="Close chat">${ICON_X}</button>
        </div>
        <div class="slfb-chat-body" aria-live="polite"></div>
        <form class="slfb-chat-form" autocomplete="on">
          <div class="slfb-chat-who">
            <input name="name" type="text" placeholder="Your name (optional)" maxlength="80" autocomplete="name">
            <input name="email" type="email" placeholder="Email, so we can reply if you leave (optional)" maxlength="200" autocomplete="email">
            <input name="website" type="text" tabindex="-1" autocomplete="off" class="slfb-chat-hp" aria-hidden="true">
          </div>
          <div class="slfb-chat-compose">
            <textarea name="text" rows="1" placeholder="Type a message…" maxlength="1000" required></textarea>
            <button type="submit" aria-label="Send">${ICON_SEND}</button>
          </div>
          <p class="slfb-chat-err" hidden></p>
        </form>
      </div>
      <button class="slfb-chat-btn" type="button" aria-label="Chat with us">${ICON_CHAT}<span class="slfb-chat-dot" hidden></span></button>`;
    document.body.appendChild(root);
    return root;
  }

  let root, panel, body, form, dot, statusEl, errEl;
  function setStatus(online) { statusEl.innerHTML = online ? '<i class="on"></i>Online now' : 'We usually reply within a few hours'; }
  function render(scroll = true) {
    const greet = cfg.greeting ? `<div class="slfb-msg admin"><div class="slfb-bubble">${linkify(cfg.greeting)}</div></div>` : '';
    body.innerHTML = greet + msgs.map((m) => `<div class="slfb-msg ${m.from === 'admin' ? 'admin' : 'me'}"><div class="slfb-bubble">${linkify(m.text)}</div><span class="slfb-time">${time(m.at)}</span></div>`).join('')
      + (state && msgs.length && !msgs.some((m) => m.from === 'admin') ? `<p class="slfb-chat-note">Thanks! We got your message and will reply here soon${state.email ? ', or by email' : ''}.</p>` : '');
    if (scroll) body.scrollTop = body.scrollHeight;
    form.querySelector('.slfb-chat-who').hidden = !!state;
  }
  function merge(list) {
    for (const m of list) if (!msgs.some((x) => x.id === m.id)) msgs.push(m);
    if (msgs.length) lastId = msgs[msgs.length - 1].id;
  }
  function showErr(t) { errEl.textContent = t; errEl.hidden = !t; }

  async function poll() {
    clearTimeout(pollTimer);
    if (!state) return;
    if (document.hidden) { pollTimer = setTimeout(poll, 15000); return; }
    try {
      const r = await api(`/api/chat/poll?id=${encodeURIComponent(state.id)}&token=${encodeURIComponent(state.token)}&after=${encodeURIComponent(open ? (lastId || '') : (lastId || ''))}${open ? '&seen=1' : ''}`);
      const before = msgs.length;
      merge(r.messages);
      setStatus(r.online);
      if (open) { if (msgs.length !== before) render(); }
      else dot.hidden = !(r.unread > 0);
    } catch (e) {
      if (e.status === 404) { store(null); msgs = []; lastId = null; if (open) render(); }
    }
    pollTimer = setTimeout(poll, open ? 3000 : 25000);
  }

  async function send(e) {
    e.preventDefault();
    if (sending) return;
    const ta = form.elements.text, text = ta.value.trim();
    if (!text) return;
    sending = true; showErr('');
    try {
      let r;
      if (!state) {
        r = await api('/api/chat/start', { name: form.elements.name.value, email: form.elements.email.value, website: form.elements.website.value, text, page: location.pathname });
        store({ id: r.id, token: r.token, email: !!form.elements.email.value.trim() });
      } else {
        r = await api('/api/chat/send', { id: state.id, token: state.token, text, after: lastId });
      }
      ta.value = ''; ta.style.height = '';
      merge(r.messages); setStatus(r.online); render();
      poll();
    } catch (err) {
      if (err.status === 404) { store(null); msgs = []; lastId = null; render(); showErr('That chat was closed. Send your message again to start a new one.'); }
      else showErr(err.message);
    } finally { sending = false; }
  }

  function toggle(v) {
    open = v;
    panel.hidden = !v;
    root.classList.toggle('is-open', v);
    root.querySelector('.slfb-chat-btn').innerHTML = (v ? ICON_X : ICON_CHAT) + '<span class="slfb-chat-dot" hidden></span>';
    dot = root.querySelector('.slfb-chat-dot');
    if (v) { render(); setTimeout(() => form.elements.text.focus(), 50); }
    poll();
  }

  async function init() {
    try { cfg = await api('/api/chat/config'); } catch { return; }
    if (!cfg.enabled) return;
    root = build();
    panel = root.querySelector('.slfb-chat-panel'); body = root.querySelector('.slfb-chat-body');
    form = root.querySelector('.slfb-chat-form'); dot = root.querySelector('.slfb-chat-dot');
    statusEl = root.querySelector('.slfb-chat-status'); errEl = root.querySelector('.slfb-chat-err');
    setStatus(cfg.online);
    root.querySelector('.slfb-chat-btn').addEventListener('click', () => toggle(!open));
    root.querySelector('.slfb-chat-close').addEventListener('click', () => toggle(false));
    form.addEventListener('submit', send);
    const ta = form.elements.text;
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    ta.addEventListener('input', () => { ta.style.height = ''; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) toggle(false); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    if (state) poll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
