import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { isImageKitConfigured } from './imagekit.js';
import adminRoutes from './routes/admin.js';
import publicRoutes, { redirectQrHandler } from './routes/public.js';
import { closeDb, initDb } from './store.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

/* CORS: "*" by default (local dev). Set CORS_ORIGINS to a comma separated list in production. */
const originSetting = (process.env.CORS_ORIGINS || '*').trim();
const allowedOrigins =
  !originSetting || originSetting === '*'
    ? true
    : originSetting
        .split(',')
        .map((entry) => entry.trim().replace(/\/+$/, ''))
        .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  }),
);

app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'Namaste Darbar Backend',
    docs: {
      health: 'GET /api/health',
      menu: 'GET /api/menu',
      settings: 'GET /api/settings',
      gallery: 'GET /api/gallery',
      resolveQr: 'GET /api/links/:slug',
      qrImage: 'GET /api/qr/:slug',
      redirect: 'GET /q/:slug',
      createBooking: 'POST /api/bookings',
      admin: 'POST /api/admin/login (then Bearer token on /api/admin/*)',
    },
  });
});

app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);
app.get('/q/:slug', redirectQrHandler);

app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error?.name === 'MulterError') {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Image is too large (maximum 8 MB allowed).' });
    }
    return res.status(400).json({ error: error.message });
  }
  if (typeof error?.message === 'string' && error.message.includes('Only JPG, PNG')) {
    return res.status(400).json({ error: error.message });
  }
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

async function start() {
  try {
    const { mode } = await initDb();
    const server = app.listen(PORT, () => {
      console.log(
        `Namaste Darbar backend running on http://localhost:${PORT} (db: ${mode}, imagekit: ${
          isImageKitConfigured() ? 'ready' : 'not configured'
        })`,
      );
    });

    const shutdown = async () => {
      server.close(async () => {
        await closeDb();
        process.exit(0);
      });
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('Failed to start backend server:', err);
    process.exit(1);
  }
}

void start();
