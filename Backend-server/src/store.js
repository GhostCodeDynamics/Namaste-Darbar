import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SEED_FILE = path.join(DATA_DIR, 'menu.seed.json');
const DB_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(DATA_DIR, 'db.json');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const candidate = crypto.scryptSync(password, salt, expected.length);
  return expected.length === candidate.length && crypto.timingSafeEqual(candidate, expected);
}

function readMenuSeed() {
  return JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
}

function createInitialDb() {
  const now = new Date().toISOString();
  return {
    version: 1,
    createdAt: now,
    admin: {
      // Seeded from ADMIN_PASSWORD on first run. Change it from the admin panel afterwards.
      password: hashPassword(process.env.ADMIN_PASSWORD || 'namaste@2026'),
    },
    authSecret: crypto.randomBytes(32).toString('hex'),
    menu: readMenuSeed(),
    links: [
      {
        slug: 'menu',
        label: 'Digital Menu',
        target: 'https://namastedarbar.vercel.app/menu',
        scans: 0,
        createdAt: now,
      },
      {
        slug: 'review',
        label: 'Google Review',
        target:
          'https://www.google.com/maps/search/?api=1&query=Namaste+Darbar+Tarapur+Bihar+reviews',
        scans: 0,
        createdAt: now,
      },
      {
        slug: 'book',
        label: 'Table Booking',
        target: 'https://namastedarbar.vercel.app/#reservation',
        scans: 0,
        createdAt: now,
      },
    ],
    bookings: [],
    settings: {
      restaurantName: 'Namaste Darbar',
      phone: '+91 91109 67991',
      whatsappNumber: '919110967991',
      email: '',
      googleReviewUrl:
        'https://www.google.com/maps/search/?api=1&query=Namaste+Darbar+Tarapur+Bihar+reviews',
      menuPdfUrl: '/menu/Namaste-Darbar-Menu.pdf',
      address: 'Tarapur Main Market, In front of Shiv Market, Tarapur, Munger, Bihar 813221',
    },
  };
}

function writeAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

let cache = null;

export function getDb() {
  if (cache) return cache;
  if (!fs.existsSync(DB_FILE)) {
    cache = createInitialDb();
    writeAtomic(DB_FILE, cache);
    return cache;
  }
  cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  return cache;
}

export function saveDb(next) {
  cache = next;
  writeAtomic(DB_FILE, next);
  return next;
}

/** Apply a mutation on a deep copy, persist it, and return the mutation result. */
export function updateDb(mutator) {
  const next = structuredClone(getDb());
  const result = mutator(next);
  saveDb(next);
  return result;
}

export function getDbFile() {
  return DB_FILE;
}

export function resetDb({ keepBookings } = {}) {
  const existing = fs.existsSync(DB_FILE) ? getDb() : null;
  const backupFile = existing
    ? path.join(
        path.dirname(DB_FILE),
        `db.backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
      )
    : null;
  if (existing) fs.copyFileSync(DB_FILE, backupFile);
  const next = createInitialDb();
  if (keepBookings && existing) next.bookings = existing.bookings;
  saveDb(next);
  return { dbFile: DB_FILE, backupFile };
}
