import { Router } from 'express';
import QRCode from 'qrcode';
import { isImageKitConfigured } from '../imagekit.js';
import {
  createBooking,
  createOrder,
  findLink,
  getDbMode,
  getMenu,
  getSettings,
  incrementLinkScan,
  listGallery,
} from '../store.js';

const router = Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function qrBaseUrl() {
  return (process.env.QR_BASE_URL || 'https://namastedarbar.vercel.app/q').replace(/\/+$/, '');
}

export function qrUrlFor(slug) {
  return `${qrBaseUrl()}/${slug}`;
}

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'namaste-darbar-backend',
    db: getDbMode(),
    imagekit: isImageKitConfigured(),
    time: new Date().toISOString(),
  });
});

/* ------------------------------- Menu -------------------------------- */

router.get(
  '/menu',
  asyncHandler(async (_req, res) => {
    const menu = await getMenu();
    res.json(menu);
  }),
);

/* ----------------------------- Settings ------------------------------ */

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    res.json({
      restaurantName: settings.restaurantName,
      phone: settings.phone,
      whatsappNumber: settings.whatsappNumber,
      googleReviewUrl: settings.googleReviewUrl,
      menuPdfUrl: settings.menuPdfUrl,
      address: settings.address,
    });
  }),
);

/* ------------------------------ Gallery ------------------------------ */

router.get(
  '/gallery',
  asyncHandler(async (_req, res) => {
    const items = await listGallery();
    res.json({ items });
  }),
);

/* --------------------------- Dynamic QR links ------------------------ */

// Resolve a QR slug to its current target (used by the /q/:slug redirect page).
router.get(
  '/links/:slug',
  asyncHandler(async (req, res) => {
    const link = await findLink(req.params.slug);
    if (!link) return res.status(404).json({ error: 'This QR link does not exist.' });
    await incrementLinkScan(link.slug);
    res.json({ slug: link.slug, label: link.label, target: link.target });
  }),
);

// PNG QR image for a slug. Encodes the STABLE url, so the picture never changes.
router.get(
  '/qr/:slug',
  asyncHandler(async (req, res) => {
    const link = await findLink(req.params.slug);
    if (!link) return res.status(404).json({ error: 'This QR link does not exist.' });

    const size = Math.min(Math.max(parseInt(req.query.size, 10) || 512, 128), 2048);
    const dark = typeof req.query.dark === 'string' ? req.query.dark : '#161412';
    const light = typeof req.query.light === 'string' ? req.query.light : '#FFFFFF';

    const buffer = await QRCode.toBuffer(qrUrlFor(link.slug), {
      type: 'png',
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark, light },
    });
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  }),
);

// Direct server-side redirect (also mounted at /q/:slug in src/index.js).
export const redirectQrHandler = asyncHandler(async (req, res) => {
  const link = await findLink(req.params.slug);
  if (!link) return res.status(404).send('QR link not found.');
  await incrementLinkScan(link.slug);
  res.redirect(302, link.target);
});

router.get('/q/:slug', redirectQrHandler);

/* ------------------------------ Bookings ----------------------------- */

const PHONE_RE = /^[+0-9 ()-]{10,18}$/;

router.post(
  '/bookings',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const guests = String(body.guests || '').trim();
    const notes = String(body.notes || body.specialRequest || '')
      .trim()
      .slice(0, 500);

    const errors = [];
    if (name.length < 2 || name.length > 80) errors.push('Please enter a valid name.');
    if (!PHONE_RE.test(phone)) errors.push('Please enter a valid phone number.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push('Please pick a valid date.');
    if (!time) errors.push('Please pick a time.');
    if (!guests) errors.push('Please choose the number of guests.');
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    const booking = {
      id: `bkg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      name,
      phone,
      date,
      time,
      guests,
      notes,
      status: 'new',
      source: 'website',
      createdAt: new Date().toISOString(),
    };

    await createBooking(booking);
    res.status(201).json({ ok: true, booking });
  }),
);

/* ------------------------------- Orders ------------------------------ */

const ORDER_TYPES = new Set(['dine-in', 'takeaway', 'delivery']);

router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const customerName = String(body.customerName || body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const orderType = ORDER_TYPES.has(body.orderType) ? body.orderType : 'dine-in';
    const tableOrAddress = String(body.tableOrAddress || '').trim().slice(0, 200);
    const date = String(body.date || '').trim();
    const time = String(body.time || '').trim();
    const specialRequest = String(body.specialRequest || body.notes || '')
      .trim()
      .slice(0, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    const errors = [];
    if (customerName.length < 2 || customerName.length > 80) {
      errors.push('Please enter a valid customer name.');
    }
    if (!PHONE_RE.test(phone)) errors.push('Please enter a valid phone number.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push('Please pick a valid date.');
    if (!time) errors.push('Please pick a time.');
    if (rawItems.length === 0) errors.push('Please add at least one dish to your order.');
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    const items = [];
    for (const entry of rawItems.slice(0, 50)) {
      const name = String(entry?.name || '').trim();
      const quantity = Math.min(99, Math.max(1, parseInt(entry?.quantity, 10) || 1));
      const unitPrice = Math.max(0, Number(entry?.unitPrice) || 0);
      const priceLabel = String(entry?.priceLabel || (unitPrice > 0 ? `₹${unitPrice}` : 'Ask')).trim();
      const variant = String(entry?.variant || '').trim();
      if (!name) continue;
      items.push({
        itemId: String(entry?.itemId || '').trim(),
        name,
        variant,
        unitPrice,
        priceLabel,
        quantity,
        lineTotal: unitPrice * quantity,
      });
    }

    if (items.length === 0) {
      return res.status(400).json({ error: 'Please add valid dishes to your order.' });
    }

    const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    const order = {
      id: `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      customerName,
      phone,
      orderType,
      tableOrAddress,
      date,
      time,
      specialRequest,
      items,
      itemCount,
      totalAmount,
      status: 'new',
      source: String(body.source || 'menu').trim(),
      createdAt: new Date().toISOString(),
    };

    await createOrder(order);
    res.status(201).json({ ok: true, order });
  }),
);

export default router;
