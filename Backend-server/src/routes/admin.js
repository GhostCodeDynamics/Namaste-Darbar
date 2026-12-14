import { Router } from 'express';
import multer from 'multer';
import { issueToken, requireAdmin } from '../auth.js';
import {
  deleteImage,
  getUploadAuth,
  isImageKitConfigured,
  uploadImage,
} from '../imagekit.js';
import {
  createGalleryItem,
  createLink,
  deleteBooking,
  deleteGalleryItem,
  deleteLink,
  deleteOrder,
  findLink,
  getAdminPasswordHash,
  getDbMode,
  getMenu,
  getOverview,
  getSettings,
  hashPassword,
  listBookings,
  listGallery,
  listLinks,
  listOrders,
  saveMenu,
  setAdminPasswordHash,
  updateBookingStatus,
  updateLink,
  updateOrderStatus,
  updateSettings,
  verifyPassword,
} from '../store.js';
import { qrUrlFor } from './public.js';

const router = Router();
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Only JPG, PNG, WebP, GIF, or AVIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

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

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (tooManyAttempts(ip)) {
      return res.status(429).json({ error: 'Too many attempts. Please wait a minute and retry.' });
    }
    const password = String((req.body || {}).password || '');
    const storedHash = await getAdminPasswordHash();
    if (!password || !verifyPassword(password, storedHash)) {
      recordAttempt(ip);
      return res.status(401).json({ error: 'Wrong password.' });
    }
    attempts.delete(ip);
    res.json({ token: issueToken(), expiresInDays: 7 });
  }),
);

router.get('/me', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

router.post(
  '/change-password',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const storedHash = await getAdminPasswordHash();
    if (!verifyPassword(String(currentPassword || ''), storedHash)) {
      return res.status(400).json({ error: 'Current password is wrong.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    await setAdminPasswordHash(hashPassword(newPassword));
    res.json({ ok: true });
  }),
);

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
      if (typeof item.price !== 'string') {
        errors.push(`Item ${item.name || item.id} price must be text.`);
      }
      if (item.dietary && !DIETARY.has(item.dietary)) {
        errors.push(`Item ${item.name || item.id} has invalid dietary value.`);
      }
      if (item.imageUrl !== undefined && typeof item.imageUrl !== 'string') {
        errors.push(`Item ${item.name || item.id} imageUrl must be text.`);
      }
      if (item.imageFileId !== undefined && typeof item.imageFileId !== 'string') {
        errors.push(`Item ${item.name || item.id} imageFileId must be text.`);
      }
    }
  }
  return errors;
}

router.get(
  '/menu',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const menu = await getMenu();
    res.json(menu);
  }),
);

router.put(
  '/menu',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const menu = req.body;
    const errors = validateMenu(menu);
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });
    const saved = await saveMenu(menu);
    res.json({ ok: true, menu: saved });
  }),
);

/* ------------------------- ImageKit Uploads -------------------------- */

router.get('/images/auth', requireAdmin, (_req, res) => {
  if (!isImageKitConfigured()) {
    return res.status(503).json({ error: 'ImageKit is not configured on the server.' });
  }
  res.json(getUploadAuth());
});

router.post(
  '/images/upload',
  requireAdmin,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!isImageKitConfigured()) {
      return res.status(503).json({ error: 'ImageKit is not configured on the server.' });
    }
    const folder = String(req.body?.folder || req.query?.folder || 'general');
    if (req.file) {
      const uploaded = await uploadImage({
        buffer: req.file.buffer,
        fileName: req.file.originalname || `upload_${Date.now()}.jpg`,
        folder,
      });
      return res.status(201).json({ ok: true, image: uploaded });
    }

    const base64OrUrl = req.body?.file;
    const fileName = req.body?.fileName || `upload_${Date.now()}.jpg`;
    if (typeof base64OrUrl === 'string' && base64OrUrl.trim()) {
      const uploaded = await uploadImage({
        file: base64OrUrl.trim(),
        fileName,
        folder,
      });
      return res.status(201).json({ ok: true, image: uploaded });
    }

    return res.status(400).json({ error: 'Please provide an image file to upload.' });
  }),
);

router.delete(
  '/images/:fileId',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await deleteImage(req.params.fileId);
    res.json({ ok: true });
  }),
);

/* ------------------------------ Gallery ------------------------------ */

router.get(
  '/gallery',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const items = await listGallery();
    res.json({ items });
  }),
);

router.post(
  '/gallery',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const category = String(body.category || 'Official Restaurant Photo').trim();
    const caption = String(body.caption || '').trim();
    const url = String(body.url || '').trim();
    const fileId = String(body.fileId || '').trim();

    if (!title) return res.status(400).json({ error: 'Photo title is required.' });
    if (!/^https?:\/\//i.test(url)) {
      return res.status(400).json({ error: 'A valid ImageKit URL is required.' });
    }

    const item = {
      id: `gal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      category,
      caption,
      url,
      fileId,
      width: Number(body.width) || null,
      height: Number(body.height) || null,
      order: Number(body.order) || 0,
      createdAt: new Date().toISOString(),
    };

    await createGalleryItem(item);
    res.status(201).json({ ok: true, item });
  }),
);

router.delete(
  '/gallery/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const removed = await deleteGalleryItem(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Photo not found.' });
    if (removed.fileId) {
      await deleteImage(removed.fileId);
    }
    res.json({ ok: true });
  }),
);

/* ----------------------------- QR links ------------------------------ */

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

router.get(
  '/links',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const links = await listLinks();
    res.json({
      links: links.map((link) => ({ ...link, qrUrl: qrUrlFor(link.slug) })),
    });
  }),
);

router.post(
  '/links',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { slug, label, target } = req.body || {};
    if (!SLUG_RE.test(String(slug || ''))) {
      return res.status(400).json({
        error: 'Slug must be lowercase letters, numbers or dashes (e.g. "menu", "review-2").',
      });
    }
    if (!target || !/^https?:\/\//i.test(target)) {
      return res.status(400).json({ error: 'Target must be a full http(s) URL.' });
    }
    if (await findLink(slug)) {
      return res.status(409).json({ error: 'This slug already exists.' });
    }
    const link = {
      slug,
      label: String(label || slug),
      target,
      scans: 0,
      createdAt: new Date().toISOString(),
    };
    await createLink(link);
    res.status(201).json({ ok: true, link: { ...link, qrUrl: qrUrlFor(slug) } });
  }),
);

router.put(
  '/links/:slug',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { label, target } = req.body || {};
    if (target !== undefined && !/^https?:\/\//i.test(String(target))) {
      return res.status(400).json({ error: 'Target must be a full http(s) URL.' });
    }
    const patch = {};
    if (label !== undefined) patch.label = String(label);
    if (target !== undefined) {
      patch.target = String(target);
      patch.updatedAt = new Date().toISOString();
    }
    const result = await updateLink(req.params.slug, patch);
    if (!result) return res.status(404).json({ error: 'Link not found.' });
    res.json({ ok: true, link: { ...result, qrUrl: qrUrlFor(result.slug) } });
  }),
);

router.delete(
  '/links/:slug',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const removed = await deleteLink(req.params.slug);
    if (!removed) return res.status(404).json({ error: 'Link not found.' });
    res.json({ ok: true });
  }),
);

/* ----------------------------- Bookings ------------------------------ */

const BOOKING_STATUSES = new Set(['new', 'confirmed', 'seated', 'cancelled']);

router.get(
  '/bookings',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const status = req.query.status;
    const validStatus = typeof status === 'string' && BOOKING_STATUSES.has(status) ? status : undefined;
    const bookings = await listBookings(validStatus);
    res.json({ bookings });
  }),
);

router.patch(
  '/bookings/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!BOOKING_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const booking = await updateBookingStatus(req.params.id, status);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ ok: true, booking });
  }),
);

router.delete(
  '/bookings/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const removed = await deleteBooking(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ ok: true });
  }),
);

/* ------------------------------ Orders ------------------------------- */

const ORDER_STATUSES = new Set(['new', 'preparing', 'ready', 'completed', 'cancelled']);

router.get(
  '/orders',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const status = req.query.status;
    const validStatus = typeof status === 'string' && ORDER_STATUSES.has(status) ? status : undefined;
    const orders = await listOrders(validStatus);
    res.json({ orders });
  }),
);

router.patch(
  '/orders/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { status } = req.body || {};
    if (!ORDER_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    const order = await updateOrderStatus(req.params.id, status);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ ok: true, order });
  }),
);

router.delete(
  '/orders/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const removed = await deleteOrder(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Order not found.' });
    res.json({ ok: true });
  }),
);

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

router.get(
  '/settings',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    res.json(settings);
  }),
);

router.put(
  '/settings',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const patch = {};
    for (const key of SETTING_KEYS) {
      if (body[key] !== undefined) patch[key] = String(body[key]);
    }
    const settings = await updateSettings(patch);
    res.json({ ok: true, settings });
  }),
);

/* ----------------------------- Overview ------------------------------ */

router.get(
  '/overview',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const overview = await getOverview();
    res.json({
      ...overview,
      dbMode: getDbMode(),
      imagekitConfigured: isImageKitConfigured(),
    });
  }),
);

export default router;
