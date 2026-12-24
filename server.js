// StreetlabFb shop server. Start with: npm start
const express = require('express');
const cookieSession = require('cookie-session');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./lib/db');
const images = require('./lib/images');

db.load();
require('./lib/migrations').runMigrations();

// Session secret: from env, or generated once and kept in the data folder.
function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const f = path.join(db.DATA_DIR, '.session-secret');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'));
  return fs.readFileSync(f, 'utf8').trim();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Render/Railway/Nginx

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: 0 }));
app.use('/uploads', express.static(images.UPLOAD_DIR, { maxAge: '30d' }));
app.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\nDisallow: /admin\nDisallow: /checkout\nDisallow: /api\n'));

app.use('/admin', cookieSession({
  name: 'slfb_admin',
  keys: [sessionSecret()],
  maxAge: 14 * 24 * 3600 * 1000,
  sameSite: 'lax',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production'
}), require('./routes/admin'));

app.use('/', require('./routes/store'));

app.use((req, res) => {
  const views = require('./views/store');
  res.status(404).send(views.notFound(db.get().settings));
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Something went wrong. Please try again.');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Shop running at http://localhost:${PORT}  (admin: http://localhost:${PORT}/admin)`);
  images.localizeAll().catch(() => {});
});
