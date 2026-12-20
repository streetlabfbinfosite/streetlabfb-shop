// Copies any product photos / logo still hosted on Big Cartel into your own
// uploads folder, so the site keeps working after you close the Big Cartel shop.
// Runs in the background on every start; does nothing once everything is local.

const fs = require('fs');
const path = require('path');
const db = require('./db');
const { uid } = require('./util');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(db.DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

async function download(url) {
  const res = await fetch(url + (url.includes('?') ? '&' : '?') + 'w=1200');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const type = res.headers.get('content-type') || '';
  const ext = type.includes('png') ? '.png' : type.includes('webp') ? '.webp' : type.includes('gif') ? '.gif' : '.jpg';
  const name = uid(10) + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await res.arrayBuffer()));
  return '/uploads/' + name;
}

async function localizeAll() {
  const data = db.get();
  let changed = 0, failed = 0;
  for (const p of data.products) {
    for (let i = 0; i < p.images.length; i++) {
      if (/^https?:\/\//.test(p.images[i])) {
        try { p.images[i] = await download(p.images[i]); changed++; } catch { failed++; }
      }
    }
  }
  if (/^https?:\/\//.test(data.settings.logo || '')) {
    try { data.settings.logo = await download(data.settings.logo); changed++; } catch { failed++; }
  }
  if (changed) db.save();
  if (changed || failed) console.log(`Images: saved ${changed} locally${failed ? `, ${failed} still loading from Big Cartel (will retry next start)` : ''}.`);
}

module.exports = { localizeAll, UPLOAD_DIR };
