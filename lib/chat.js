// Live chat between shoppers and the shop owner.
// Chats live in db.json under data.chats and stay there until the owner deletes them.
// A shopper is identified by a chat id + secret token kept in their browser.

const crypto = require('crypto');
const db = require('./db');
const { uid } = require('./util');

const MAX_TEXT = 1000;
const MAX_MESSAGES_PER_CHAT = 2000;

function list() {
  const d = db.get();
  if (!Array.isArray(d.chats)) d.chats = [];
  return d.chats;
}
function settings() {
  const s = db.get().settings;
  if (!s.chat) s.chat = { enabled: true, greeting: 'Hey! Got a question about a ramp or park? Send us a message.' };
  return s.chat;
}
const clean = (t, n) => String(t || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, n);

function find(id) { return list().find((c) => c.id === id); }
function findForVisitor(id, token) {
  const c = find(String(id || ''));
  if (!c || typeof token !== 'string' || token.length !== c.token.length) return null;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(c.token)) ? c : null;
}

// --- simple per-IP rate limits (in memory) ---
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
  return false;
}

function start({ name, email, text, page, ip }) {
  const msg = clean(text, MAX_TEXT);
  if (!msg) throw new Error('Type a message first.');
  if (limited('start:' + ip, 5, 60 * 60 * 1000)) throw new Error('Too many new chats. Please try again later.');
  const now = new Date().toISOString();
  const c = {
    id: uid(10),
    token: crypto.randomBytes(18).toString('hex'),
    name: clean(name, 80),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim()) ? clean(email, 200) : '',
    page: clean(page, 300),
    createdAt: now,
    updatedAt: now,
    unread: 1, // messages from the shopper the owner hasn't seen
    messages: [{ id: uid(8), from: 'visitor', text: msg, at: now }]
  };
  list().unshift(c);
  db.save();
  return c;
}

function addVisitorMessage(c, text, ip) {
  const msg = clean(text, MAX_TEXT);
  if (!msg) throw new Error('Type a message first.');
  if (limited('msg:' + ip, 30, 10 * 60 * 1000)) throw new Error('You’re sending messages too fast. Please wait a moment.');
  if (c.messages.length >= MAX_MESSAGES_PER_CHAT) throw new Error('This chat is full. Please start a new one.');
  const m = { id: uid(8), from: 'visitor', text: msg, at: new Date().toISOString() };
  c.messages.push(m);
  c.updatedAt = m.at;
  c.unread = (c.unread || 0) + 1;
  bump(c);
  db.save();
  return m;
}

function addOwnerMessage(c, text) {
  const msg = clean(text, MAX_TEXT * 2);
  if (!msg) throw new Error('Type a message first.');
  const m = { id: uid(8), from: 'admin', text: msg, at: new Date().toISOString() };
  c.messages.push(m);
  c.updatedAt = m.at;
  c.unread = 0;
  c.visitorUnread = (c.visitorUnread || 0) + 1;
  bump(c);
  db.save();
  return m;
}

function bump(c) { // newest conversation first
  const l = list(); const i = l.indexOf(c);
  if (i > 0) { l.splice(i, 1); l.unshift(c); }
}

function messagesAfter(c, afterId) {
  if (!afterId) return c.messages;
  const i = c.messages.findIndex((m) => m.id === afterId);
  return i < 0 ? c.messages : c.messages.slice(i + 1);
}

function remove(id) {
  const d = db.get();
  d.chats = list().filter((c) => c.id !== id);
  db.save();
}

function unreadCount() { return list().reduce((n, c) => n + ((c.unread || 0) > 0 ? 1 : 0), 0); }

// Owner "online" = had the admin open in the last 3 minutes
let ownerSeen = 0;
function ownerActive() { ownerSeen = Date.now(); }
function ownerOnline() { return Date.now() - ownerSeen < 3 * 60 * 1000; }

function publicView(c, afterId) {
  return {
    id: c.id,
    messages: messagesAfter(c, afterId).map((m) => ({ id: m.id, from: m.from, text: m.text, at: m.at })),
    online: ownerOnline()
  };
}

module.exports = { list, find, findForVisitor, start, addVisitorMessage, addOwnerMessage, messagesAfter, remove, unreadCount, settings, ownerActive, ownerOnline, publicView, limited };
