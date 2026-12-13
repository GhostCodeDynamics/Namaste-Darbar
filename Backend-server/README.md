# Namaste Darbar - Backend Server

Express API jo teen cheezon ko handle karta hai:

1. **Menu** - website ke liye poora menu (admin panel se editable)
2. **Dynamic QR links** - QR ek fixed URL encode karta hai; uska target admin panel se kabhi bhi badla ja sakta hai
3. **Table bookings** - website se aayi booking admin panel mein dikhti hai

## Setup

```bash
npm install
cp .env.example .env    # optional, defaults work for local dev
npm run dev            # http://localhost:4000
```

Default admin password (sirf pehli baar, database banne par): `namaste@2026`
Isko admin panel se turant badal dein.

## API

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/api/health` | Health check |
| GET | `/api/menu` | Public menu |
| GET | `/api/links/:slug` | QR slug ka current target (redirect page use karta hai) |
| GET | `/api/qr/:slug?size=512` | QR PNG image (stable URL encode karti hai) |
| GET | `/q/:slug` | Direct 302 redirect |
| POST | `/api/bookings` | Booking create |
| POST | `/api/admin/login` | `{ password }` → `{ token }` |
| GET/PUT | `/api/admin/menu` | Menu read / save |
| GET/POST | `/api/admin/links` | QR links list / create |
| PUT/DELETE | `/api/admin/links/:slug` | QR link update / delete |
| GET | `/api/admin/bookings` | Bookings list (`?status=new`) |
| PATCH/DELETE | `/api/admin/bookings/:id` | Booking status / delete |
| GET/PUT | `/api/admin/settings` | Restaurant + contact settings |
| GET | `/api/admin/overview` | Dashboard numbers |
| POST | `/api/admin/change-password` | Password change |

Admin endpoints ke liye header: `Authorization: Bearer <token>`

## Data

- `data/menu.seed.json` - menu ka master data (PDF se liya gaya)
- `data/db.json` - runtime database (pehli baar auto-create hota hai)
- `npm run reset-db` - db rebuild (backup ke saath, bookings safe)
- `npm run reset-db -- --all` - sab kuch reset

> Note: JSON file storage single-server deployment ke liye hai. Vercel jaise
> serverless platforms par file persist nahi hoti - wahan MongoDB/Postgres
> jaise database par shift karna hoga (storage layer `src/store.js` mein alag
> rakha gaya hai taaki swap karna aasan ho).
