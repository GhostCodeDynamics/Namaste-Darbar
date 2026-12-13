import { Router } from 'express';
import QRCode from 'qrcode';
import { getDb, updateDb } from '../store.js';

const router = Router();

export function qrBaseUrl() {
  return (process.env.QR_BASE_URL || 'https://namastedarbar.vercel.app/q').replace(/\/+$/, '');
}

export function qrUrlFor(slug) {
  return `${qrBaseUrl()}/${slug}`;
}

function findLink(db, slug) {
  return db.links.find((link) => link.slug === slug);
}

function countScan(slug) {
  updateDb((db) => {
    const link = findLink(db, slug);
    if (link) {
      link.scans = (link.scans || 0) + 1;
      link.lastScanAt = new Date().toISOString();
    }
  });
}

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'namaste-darbar-backend', time: new Date().toISOString() });
});

/* ------------------------------- Menu -------------------------------- */

router.get('/menu', (_req, res) => {
  const { menu } = getDb();
  res.json(menu);
});

/* --------------------------- Dynamic QR links ------------------------ */

// Resolve a QR slug to its current target (used by the /q/:slug redirect page).
router.get('/links/:slug', (req, res) => {
  const link = findLink(getDb(), req.params.slug);
  if (!link) return res.status(404).json({ error: 'This QR link does not exist.' });
  countScan(link.slug);
  res.json({ slug: link.slug, label: link.label, target: link.target });
});

// PNG QR image for a slug. Encodes the STABLE url, so the picture never changes.
router.get('/qr/:slug', async (req, res) => {
  const link = findLink(getDb(), req.params.slug);
  if (!link) return res.status(404).json({ error: 'This QR link does not exist.' });

  const size = Math.min(Math.max(parseInt(req.query.size, 10) || 512, 128), 2048);
  const dark = typeof req.query.dark === 'string' ? req.query.dark : '#161412';
  const light = typeof req.query.light === 'string' ? req.query.light : '#FFFFFF';

  try {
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
  } catch (error) {
    res.status(500).json({ error: `Could not generate QR code: ${error.message}` });
  }
});

// Direct server-side redirect (when the backend itself is hosted on a public domain).
router.get('/q/:slug', (req, res) => {
  const link = findLink(getDb(), req.params.slug);
  if (!link) return res.status(404).send('QR link not found.');
  countScan(link.slug);
  res.redirect(302, link.target);
});

/* ------------------------------ Bookings ----------------------------- */

const PHONE_RE = /^[+0-9 ()-]{10,18}$/;

router.post('/bookings', (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const date = String(body.date || '').trim();
  const time = String(body.time || '').trim();
  const guests = String(body.guests || '').trim();
  const notes = String(body.notes || body.specialRequest || '').trim().slice(0, 500);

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

  updateDb((db) => {
    db.bookings.unshift(booking);
    if (db.bookings.length > 2000) db.bookings.length = 2000;
  });

  res.status(201).json({ ok: true, booking });
});

export default router;
