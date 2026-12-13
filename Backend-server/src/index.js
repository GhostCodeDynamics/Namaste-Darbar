import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

/* CORS: "*" by default (local dev). Set CORS_ORIGINS to a comma separated list in production. */
const originSetting = (process.env.CORS_ORIGINS || '*').trim();
app.use(
  cors({
    origin: originSetting === '*' ? true : originSetting.split(',').map((entry) => entry.trim()),
  }),
);

app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'Namaste Darbar Backend',
    docs: {
      health: 'GET /api/health',
      menu: 'GET /api/menu',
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

app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`Namaste Darbar backend running on http://localhost:${PORT}`);
});
