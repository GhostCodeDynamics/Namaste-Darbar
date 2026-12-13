import { Router } from 'express';
import { issueToken, requireAdmin } from '../auth.js';
import { getDb, hashPassword, updateDb, verifyPassword } from '../store.js';
import { qrUrlFor } from './public.js';

const router = Router();

/* --------------------------- Login throttling ------------------------ */

const attempts = new Map(); // ip -> { count, firstAt }
const WINDOW_MS = 60 * 1000;
const MAX_ATTEMPTS = 10;

function tooManyAttempts(ip) {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.firstAt > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordAttempt(ip) {
  const entry = attempts.get(ip);
  if (!entry || Date.now() - entry.firstAt > WINDOW_MS) {
    attempts.set(ip, { count: 1, firstAt: Date.now() });
  } else {
    entry.count += 1;
  }
}

/* -------------------------------- Auth ------------------------------- */

router.post('/login', (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (tooManyAttempts(ip)) {
    return res.status(429).json({ error: 'Too many attempts. Please wait a minute and retry.' });
  }
  const password = String((req.body || {}).password || '');
  const { admin } = getDb();
  if (!password || !verifyPassword(password, admin.password)) {
    recordAttempt(ip);
    return res.status(401).json({ error: 'Wrong password.' });
  }
  attempts.delete(ip);
  res.json({ token: issueToken(), expiresInDays: 7 });
});

router.get('/me', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

router.post('/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const db = getDb();
  if (!verifyPassword(String(currentPassword || ''), db.admin.password)) {
    return res.status(400).json({ error: 'Current password is wrong.' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  updateDb((next) => {
    next.admin.password = hashPassword(newPassword);
  });
  res.json({ ok: true });
});

/* -------------------------------- Menu ------------------------------- */

const DIETARY = new Set(['veg', 'non-veg', 'egg']);

function validateMenu(menu) {
  const errors = [];
  if (!menu || typeof menu !== 'object') return ['Menu must be an object.'];
  if (!Array.isArray(menu.categories)) return ['menu.categories must be an array.'];
  const itemIds = new Set();
  for (const category of menu.categories) {
    if (!category || typeof category.id !== 'string' || !category.id.trim()) {
      errors.push('Every category needs an id.');
      continue;
    }
    if (typeof category.name !== 'string' || !category.name.trim()) {
      errors.push(`Category ${category.id} needs a name.`);
    }
    if (!Array.isArray(category.items)) {
      errors.push(`Category ${category.id} needs an items array.`);
      continue;
    }
    for (const item of category.items) {
      if (!item || typeof item.id !== 'string' || !item.id.trim()) {
        errors.push(`An item in ${category.name || category.id} is missing its id.`);
        continue;
      }
      if (itemIds.has(item.id)) errors.push(`Duplicate item id: ${item.id}`);
      itemIds.add(item.id);
      if (typeof item.name !== 'string' || !item.name.trim()) {
        errors.push(`Item ${item.id} needs a name.`);
      }
      if (typeof item.price !== 'string') errors.push(`Item ${item.name || item.id} price must be text.`);
      if (item.dietary && !DIETARY.has(item.dietary)) {
        errors.push(`Item ${item.name || item.id} has invalid dietary value.`);
      }
    }
  }
  return errors;
}

router.get('/menu', requireAdmin, (_req, res) => {
  res.json(getDb().menu);
});

router.put('/menu', requireAdmin, (req, res) => {
  const menu = req.body;
  const errors = validateMenu(menu);
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });
  menu.updatedAt = new Date().toISOString();
  updateDb((db) => {
    db.menu = menu;
  });
  res.json({ ok: true, menu });
});

/* ----------------------------- QR links ------------------------------ */

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

router.get('/links', requireAdmin, (_req, res) => {
  const { links } = getDb();
  res.json({
    links: links.map((link) => ({ ...link, qrUrl: qrUrlFor(link.slug) })),
  });
});

router.post('/links', requireAdmin, (req, res) => {
  const { slug, label, target } = req.body || {};
  if (!SLUG_RE.test(String(slug || ''))) {
    return res.status(400).json({
      error: 'Slug must be lowercase letters, numbers or dashes (e.g. "menu", "review-2").',
    });
  }
  if (!target || !/^https?:\/\//i.test(target)) {
    return res.status(400).json({ error: 'Target must be a full http(s) URL.' });
  }
  if (getDb().links.some((link) => link.slug === slug)) {
    return res.status(409).json({ error: 'This slug already exists.' });
  }
  const link = {
    slug,
    label: String(label || slug),
    target,
    scans: 0,
    createdAt: new Date().toISOString(),
  };
  updateDb((db) => db.links.push(link));
  res.status(201).json({ ok: true, link: { ...link, qrUrl: qrUrlFor(slug) } });
});

router.put('/links/:slug', requireAdmin, (req, res) => {
  const { label, target } = req.body || {};
  if (target !== undefined && !/^https?:\/\//i.test(String(target))) {
    return res.status(400).json({ error: 'Target must be a full http(s) URL.' });
  }
  const result = updateDb((db) => {
    const link = db.links.find((entry) => entry.slug === req.params.slug);
    if (!link) return null;
    if (label !== undefined) link.label = String(label);
    if (target !== undefined) {
      link.target = String(target);
      link.updatedAt = new Date().toISOString();
    }
    return link;
  });
  if (!result) return res.status(404).json({ error: 'Link not found.' });
  res.json({ ok: true, link: { ...result, qrUrl: qrUrlFor(result.slug) } });
});

router.delete('/links/:slug', requireAdmin, (req, res) => {
  const removed = updateDb((db) => {
    const index = db.links.findIndex((link) => link.slug === req.params.slug);
    if (index === -1) return false;
    db.links.splice(index, 1);
    return true;
  });
  if (!removed) return res.status(404).json({ error: 'Link not found.' });
  res.json({ ok: true });
});

/* ----------------------------- Bookings ------------------------------ */

const BOOKING_STATUSES = new Set(['new', 'confirmed', 'seated', 'cancelled']);

router.get('/bookings', requireAdmin, (req, res) => {
  const status = req.query.status;
  let bookings = getDb().bookings;
  if (typeof status === 'string' && BOOKING_STATUSES.has(status)) {
    bookings = bookings.filter((booking) => booking.status === status);
  }
  res.json({ bookings });
});

router.patch('/bookings/:id', requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!BOOKING_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const booking = updateDb((db) => {
    const found = db.bookings.find((entry) => entry.id === req.params.id);
    if (!found) return null;
    found.status = status;
    found.updatedAt = new Date().toISOString();
    return found;
  });
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  res.json({ ok: true, booking });
});

router.delete('/bookings/:id', requireAdmin, (req, res) => {
  const removed = updateDb((db) => {
    const index = db.bookings.findIndex((entry) => entry.id === req.params.id);
    if (index === -1) return false;
    db.bookings.splice(index, 1);
    return true;
  });
  if (!removed) return res.status(404).json({ error: 'Booking not found.' });
  res.json({ ok: true });
});

/* ----------------------------- Settings ------------------------------ */

const SETTING_KEYS = [
  'restaurantName',
  'phone',
  'whatsappNumber',
  'email',
  'googleReviewUrl',
  'menuPdfUrl',
  'address',
];

router.get('/settings', requireAdmin, (_req, res) => {
  res.json(getDb().settings);
});

router.put('/settings', requireAdmin, (req, res) => {
  const body = req.body || {};
  const settings = updateDb((db) => {
    for (const key of SETTING_KEYS) {
      if (body[key] !== undefined) db.settings[key] = String(body[key]);
    }
    return db.settings;
  });
  res.json({ ok: true, settings });
});

/* ----------------------------- Overview ------------------------------ */

router.get('/overview', requireAdmin, (_req, res) => {
  const db = getDb();
  const itemCount = db.menu.categories.reduce((sum, category) => sum + category.items.length, 0);
  const bookingsByStatus = { new: 0, confirmed: 0, seated: 0, cancelled: 0 };
  for (const booking of db.bookings) {
    bookingsByStatus[booking.status] = (bookingsByStatus[booking.status] || 0) + 1;
  }
  res.json({
    categories: db.menu.categories.length,
    items: itemCount,
    bookings: db.bookings.length,
    bookingsByStatus,
    links: db.links.map(({ slug, label, target, scans }) => ({ slug, label, target, scans })),
    menuUpdatedAt: db.menu.updatedAt,
  });
});

export default router;
