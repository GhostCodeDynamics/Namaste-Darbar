import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';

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

function defaultLinks(now) {
  return [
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
  ];
}

function defaultSettings() {
  return {
    restaurantName: 'Namaste Darbar',
    phone: '+91 91109 67991',
    whatsappNumber: '919110967991',
    email: '',
    googleReviewUrl:
      'https://www.google.com/maps/search/?api=1&query=Namaste+Darbar+Tarapur+Bihar+reviews',
    menuPdfUrl: '/menu/Namaste-Darbar-Menu.pdf',
    address: 'Tarapur Main Market, In front of Shiv Market, Tarapur, Munger, Bihar 813221',
  };
}

function createInitialDb() {
  const now = new Date().toISOString();
  return {
    version: 1,
    createdAt: now,
    admin: {
      password: hashPassword(process.env.ADMIN_PASSWORD || 'namaste@2026'),
    },
    authSecret: crypto.randomBytes(32).toString('hex'),
    menu: readMenuSeed(),
    links: defaultLinks(now),
    bookings: [],
    orders: [],
    gallery: [],
    settings: defaultSettings(),
  };
}

/* =========================== JSON File Fallback ========================== */

let jsonCache = null;

function writeAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function getJsonDb() {
  if (jsonCache) return jsonCache;
  if (!fs.existsSync(DB_FILE)) {
    jsonCache = createInitialDb();
    writeAtomic(DB_FILE, jsonCache);
    return jsonCache;
  }
  jsonCache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!Array.isArray(jsonCache.gallery)) jsonCache.gallery = [];
  return jsonCache;
}

function saveJsonDb(next) {
  jsonCache = next;
  writeAtomic(DB_FILE, next);
  return next;
}

function updateJsonDb(mutator) {
  const next = structuredClone(getJsonDb());
  const result = mutator(next);
  saveJsonDb(next);
  return result;
}

/* ============================= MongoDB Store ============================= */

let mongoClient = null;
let mongoDb = null;
let cachedAuthSecret = '';
let initPromise = null;

function mongoUri() {
  return (process.env.MONGODB_URI || '').trim();
}

function mongoDbName() {
  return (process.env.MONGODB_DB_NAME || 'namaste_darbar').trim();
}

export function getDbMode() {
  return mongoUri() ? 'mongodb' : 'json';
}

function collections() {
  return {
    config: mongoDb.collection('config'),
    menu: mongoDb.collection('menu'),
    links: mongoDb.collection('links'),
    bookings: mongoDb.collection('bookings'),
    orders: mongoDb.collection('orders'),
    gallery: mongoDb.collection('gallery'),
  };
}

function stripMongoId(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return rest;
}

async function seedMongoIfEmpty() {
  const cols = collections();
  const now = new Date().toISOString();

  const existingConfig = await cols.config.findOne({ _id: 'app' });
  if (!existingConfig) {
    const initial = createInitialDb();
    await cols.config.insertOne({
      _id: 'app',
      version: 1,
      createdAt: now,
      admin: initial.admin,
      authSecret: initial.authSecret,
      settings: initial.settings,
    });
    cachedAuthSecret = initial.authSecret;
  } else {
    cachedAuthSecret = existingConfig.authSecret || '';
    if (!cachedAuthSecret) {
      cachedAuthSecret = crypto.randomBytes(32).toString('hex');
      await cols.config.updateOne({ _id: 'app' }, { $set: { authSecret: cachedAuthSecret } });
    }
  }

  const existingMenu = await cols.menu.findOne({ _id: 'current' });
  if (!existingMenu) {
    const seedMenu = readMenuSeed();
    await cols.menu.insertOne({ _id: 'current', ...seedMenu });
  }

  const linkCount = await cols.links.countDocuments();
  if (linkCount === 0) {
    await cols.links.insertMany(defaultLinks(now));
  }
}

export async function initDb() {
  if (!mongoUri()) {
    const db = getJsonDb();
    cachedAuthSecret = db.authSecret;
    return { mode: 'json' };
  }

  if (mongoDb) return { mode: 'mongodb' };
  if (initPromise) return initPromise;

  initPromise = (async () => {
    mongoClient = new MongoClient(mongoUri(), {
      serverSelectionTimeoutMS: 10000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(mongoDbName());
    await mongoDb.command({ ping: 1 });

    const cols = collections();
    await Promise.all([
      cols.links.createIndex({ slug: 1 }, { unique: true }),
      cols.bookings.createIndex({ id: 1 }, { unique: true }),
      cols.bookings.createIndex({ createdAt: -1 }),
      cols.orders.createIndex({ id: 1 }, { unique: true }),
      cols.orders.createIndex({ createdAt: -1 }),
      cols.gallery.createIndex({ id: 1 }, { unique: true }),
      cols.gallery.createIndex({ order: 1, createdAt: -1 }),
    ]);

    await seedMongoIfEmpty();
    return { mode: 'mongodb' };
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export async function closeDb() {
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
    mongoDb = null;
    initPromise = null;
  }
}

export function getAuthSecret() {
  if (process.env.AUTH_SECRET?.trim()) return process.env.AUTH_SECRET.trim();
  if (cachedAuthSecret) return cachedAuthSecret;
  if (!mongoUri()) return getJsonDb().authSecret;
  throw new Error('Auth secret not initialized yet.');
}

/* ------------------------------- Admin Auth ------------------------------ */

export async function getAdminPasswordHash() {
  if (!mongoUri()) return getJsonDb().admin.password;
  await initDb();
  const doc = await collections().config.findOne({ _id: 'app' });
  return doc?.admin?.password || '';
}

export async function setAdminPasswordHash(passwordHash) {
  if (!mongoUri()) {
    updateJsonDb((db) => {
      db.admin.password = passwordHash;
    });
    return;
  }
  await initDb();
  await collections().config.updateOne(
    { _id: 'app' },
    { $set: { 'admin.password': passwordHash } },
  );
}

/* ---------------------------------- Menu --------------------------------- */

export async function getMenu() {
  if (!mongoUri()) return getJsonDb().menu;
  await initDb();
  const doc = await collections().menu.findOne({ _id: 'current' });
  if (!doc) {
    const seed = readMenuSeed();
    await collections().menu.insertOne({ _id: 'current', ...seed });
    return seed;
  }
  return stripMongoId(doc);
}

export async function saveMenu(menu) {
  const next = { ...menu, updatedAt: new Date().toISOString() };
  if (!mongoUri()) {
    updateJsonDb((db) => {
      db.menu = next;
    });
    return next;
  }
  await initDb();
  await collections().menu.replaceOne({ _id: 'current' }, { _id: 'current', ...next }, { upsert: true });
  return next;
}

/* -------------------------------- QR Links ------------------------------- */

export async function listLinks() {
  if (!mongoUri()) return getJsonDb().links;
  await initDb();
  const docs = await collections().links.find({}).sort({ createdAt: 1 }).toArray();
  return docs.map(stripMongoId);
}

export async function findLink(slug) {
  if (!mongoUri()) return getJsonDb().links.find((l) => l.slug === slug) || null;
  await initDb();
  return stripMongoId(await collections().links.findOne({ slug }));
}

export async function createLink(link) {
  if (!mongoUri()) {
    updateJsonDb((db) => {
      db.links.push(link);
    });
    return link;
  }
  await initDb();
  await collections().links.insertOne({ ...link });
  return link;
}

export async function updateLink(slug, patch) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const found = db.links.find((entry) => entry.slug === slug);
      if (!found) return null;
      Object.assign(found, patch);
      return found;
    });
  }
  await initDb();
  const res = await collections().links.findOneAndUpdate(
    { slug },
    { $set: patch },
    { returnDocument: 'after' },
  );
  return stripMongoId(res);
}

export async function deleteLink(slug) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const idx = db.links.findIndex((l) => l.slug === slug);
      if (idx === -1) return false;
      db.links.splice(idx, 1);
      return true;
    });
  }
  await initDb();
  const res = await collections().links.deleteOne({ slug });
  return res.deletedCount > 0;
}

export async function incrementLinkScan(slug) {
  const now = new Date().toISOString();
  if (!mongoUri()) {
    updateJsonDb((db) => {
      const link = db.links.find((l) => l.slug === slug);
      if (link) {
        link.scans = (link.scans || 0) + 1;
        link.lastScanAt = now;
      }
    });
    return;
  }
  await initDb();
  await collections().links.updateOne(
    { slug },
    { $inc: { scans: 1 }, $set: { lastScanAt: now } },
  );
}

/* -------------------------------- Bookings ------------------------------- */

export async function listBookings(status) {
  if (!mongoUri()) {
    const all = getJsonDb().bookings;
    return status ? all.filter((b) => b.status === status) : all;
  }
  await initDb();
  const filter = status ? { status } : {};
  const docs = await collections().bookings.find(filter).sort({ createdAt: -1 }).toArray();
  return docs.map(stripMongoId);
}

export async function createBooking(booking) {
  if (!mongoUri()) {
    updateJsonDb((db) => {
      db.bookings.unshift(booking);
      if (db.bookings.length > 2000) db.bookings.length = 2000;
    });
    return booking;
  }
  await initDb();
  await collections().bookings.insertOne({ ...booking });
  return booking;
}

export async function updateBookingStatus(id, status) {
  const updatedAt = new Date().toISOString();
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const found = db.bookings.find((entry) => entry.id === id);
      if (!found) return null;
      found.status = status;
      found.updatedAt = updatedAt;
      return found;
    });
  }
  await initDb();
  const res = await collections().bookings.findOneAndUpdate(
    { id },
    { $set: { status, updatedAt } },
    { returnDocument: 'after' },
  );
  return stripMongoId(res);
}

export async function deleteBooking(id) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return false;
      db.bookings.splice(idx, 1);
      return true;
    });
  }
  await initDb();
  const res = await collections().bookings.deleteOne({ id });
  return res.deletedCount > 0;
}

/* -------------------------------- Gallery -------------------------------- */

export async function listGallery() {
  if (!mongoUri()) return getJsonDb().gallery || [];
  await initDb();
  const docs = await collections()
    .gallery.find({})
    .sort({ order: 1, createdAt: -1 })
    .toArray();
  return docs.map(stripMongoId);
}

export async function createGalleryItem(item) {
  if (!mongoUri()) {
    updateJsonDb((db) => {
      if (!Array.isArray(db.gallery)) db.gallery = [];
      db.gallery.unshift(item);
    });
    return item;
  }
  await initDb();
  await collections().gallery.insertOne({ ...item });
  return item;
}

export async function deleteGalleryItem(id) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const list = db.gallery || [];
      const idx = list.findIndex((entry) => entry.id === id);
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      return removed;
    });
  }
  await initDb();
  const res = await collections().gallery.findOneAndDelete({ id });
  return stripMongoId(res);
}

/* -------------------------------- Settings ------------------------------- */

export async function getSettings() {
  if (!mongoUri()) return getJsonDb().settings;
  await initDb();
  const doc = await collections().config.findOne({ _id: 'app' });
  return doc?.settings || defaultSettings();
}

export async function updateSettings(patch) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      Object.assign(db.settings, patch);
      return db.settings;
    });
  }
  await initDb();
  const current = await getSettings();
  const next = { ...current, ...patch };
  await collections().config.updateOne({ _id: 'app' }, { $set: { settings: next } });
  return next;
}

/* --------------------------------- Orders -------------------------------- */

export async function listOrders(status) {
  if (!mongoUri()) {
    const all = getJsonDb().orders || [];
    return status ? all.filter((o) => o.status === status) : all;
  }
  await initDb();
  const filter = status ? { status } : {};
  const docs = await collections().orders.find(filter).sort({ createdAt: -1 }).toArray();
  return docs.map(stripMongoId);
}

export async function createOrder(order) {
  if (!mongoUri()) {
    updateJsonDb((db) => {
      if (!Array.isArray(db.orders)) db.orders = [];
      db.orders.unshift(order);
      if (db.orders.length > 2000) db.orders.length = 2000;
    });
    return order;
  }
  await initDb();
  await collections().orders.insertOne({ ...order });
  return order;
}

export async function updateOrderStatus(id, status) {
  const updatedAt = new Date().toISOString();
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const found = (db.orders || []).find((entry) => entry.id === id);
      if (!found) return null;
      found.status = status;
      found.updatedAt = updatedAt;
      return found;
    });
  }
  await initDb();
  const res = await collections().orders.findOneAndUpdate(
    { id },
    { $set: { status, updatedAt } },
    { returnDocument: 'after' },
  );
  return stripMongoId(res);
}

export async function deleteOrder(id) {
  if (!mongoUri()) {
    return updateJsonDb((db) => {
      const list = db.orders || [];
      const idx = list.findIndex((o) => o.id === id);
      if (idx === -1) return false;
      list.splice(idx, 1);
      return true;
    });
  }
  await initDb();
  const res = await collections().orders.deleteOne({ id });
  return res.deletedCount > 0;
}

/* -------------------------------- Overview ------------------------------- */

export async function getOverview() {
  const [menu, bookings, orders, links, gallery] = await Promise.all([
    getMenu(),
    listBookings(),
    listOrders(),
    listLinks(),
    listGallery(),
  ]);
  const itemCount = menu.categories.reduce((sum, category) => sum + category.items.length, 0);
  const bookingsByStatus = { new: 0, confirmed: 0, seated: 0, cancelled: 0 };
  for (const booking of bookings) {
    bookingsByStatus[booking.status] = (bookingsByStatus[booking.status] || 0) + 1;
  }
  const ordersByStatus = { new: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 };
  for (const order of orders) {
    ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
  }
  return {
    categories: menu.categories.length,
    items: itemCount,
    bookings: bookings.length,
    bookingsByStatus,
    orders: orders.length,
    ordersByStatus,
    links: links.map(({ slug, label, target, scans }) => ({ slug, label, target, scans })),
    galleryCount: gallery.length,
    menuUpdatedAt: menu.updatedAt,
  };
}

/* --------------------------------- Reset --------------------------------- */

export function getDbFile() {
  return DB_FILE;
}

export async function resetDb({ keepBookings } = {}) {
  if (!mongoUri()) {
    const existing = fs.existsSync(DB_FILE) ? getJsonDb() : null;
    const backupFile = existing
      ? path.join(
          path.dirname(DB_FILE),
          `db.backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
        )
      : null;
    if (existing) fs.copyFileSync(DB_FILE, backupFile);
    const next = createInitialDb();
    if (keepBookings && existing) next.bookings = existing.bookings;
    saveJsonDb(next);
    return { mode: 'json', dbFile: DB_FILE, backupFile };
  }

  await initDb();
  const cols = collections();
  const now = new Date().toISOString();
  const initial = createInitialDb();

  await cols.config.replaceOne(
    { _id: 'app' },
    {
      _id: 'app',
      version: 1,
      createdAt: now,
      admin: initial.admin,
      authSecret: initial.authSecret,
      settings: initial.settings,
    },
    { upsert: true },
  );
  await cols.menu.replaceOne(
    { _id: 'current' },
    { _id: 'current', ...initial.menu },
    { upsert: true },
  );
  await cols.links.deleteMany({});
  await cols.links.insertMany(initial.links);
  if (!keepBookings) {
    await cols.bookings.deleteMany({});
  }
  return { mode: 'mongodb', dbName: mongoDbName() };
}
