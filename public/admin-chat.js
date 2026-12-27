// Admin chat conversation: live updates + replies.
(function () {
  const C = window.CHAT; if (!C) return;
  const box = document.getElementById('chat-msgs');
  const form = document.getElementById('chat-reply');
  const ta = form.elements.text;
  let msgs = C.messages.slice(), sending = false, timer = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
  const day = (iso) => new Date(iso).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const last = () => (msgs.length ? msgs[msgs.length - 1].id : '');

  function render() {
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    let d = '', html = '';
    for (const m of msgs) {
      const dd = day(m.at);
      if (dd !== d) { d = dd; html += `<div class="cm-day">${dd}</div>`; }
      html += `<div class="cm ${m.from === 'admin' ? 'admin' : 'visitor'}"><div class="b">${linkify(m.text)}</div><span class="t">${m.from === 'admin' ? 'You · ' : ''}${time(m.at)}</span></div>`;
    }
    box.innerHTML = html;
    if (atBottom || !render.done) box.scrollTop = box.scrollHeight;
    render.done = true;
  }
  function merge(list) { for (const m of list) if (!msgs.some((x) => x.id === m.id)) msgs.push(m); }

  async function poll() {
    clearTimeout(timer);
    if (!document.hidden) {
      try {
        const r = await fetch(`/admin/chats/${C.id}/poll?after=${encodeURIComponent(last())}`, { cache: 'no-store', credentials: 'same-origin' });
        if (r.status === 404) { location.href = '/admin/chats'; return; }
        const j = await r.json();
        const n = msgs.length; merge(j.messages || []); if (msgs.length !== n) render();
      } catch {}
    }
    timer = setTimeout(poll, 3000);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text || sending) return;
    sending = true;
    try {
      const r = await fetch(`/admin/chats/${C.id}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ text, after: last() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Couldn’t send');
      ta.value = '';
      merge(j.messages || []); render.done = false; render();
    } catch (err) { alert(err.message); }
    finally { sending = false; ta.focus(); }
  });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !/iPhone|iPad|Android/.test(navigator.userAgent)) { e.preventDefault(); form.requestSubmit(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  render();
  poll();
})();
