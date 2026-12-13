# Namaste Darbar

Official restaurant website, admin panel and backend API for **Namaste Darbar** -
A Complete Family Restaurant, Tarapur Main Market (in front of Shiv Market),
Tarapur, Munger, Bihar 813221.

Live website: <https://namastedarbar.vercel.app>

## What's inside

| Folder | What it is | Stack |
| ------ | ---------- | ----- |
| `Frontend/` | Public restaurant website - home page and the full `/menu` page, digital menu, table booking form | Vite + React 19 + Tailwind CSS 4 |
| `Admin-panel/` | Mobile-first owner dashboard - menu manager, dynamic QR links, bookings inbox, settings | Vite + React 19 + Tailwind CSS 4 |
| `Backend-server/` | REST API - serves the menu, resolves QR links, stores bookings, admin auth | Node.js + Express |
| `Menu-PDF/` | Generator for the printable Menu PDF and QR stand cards | Python (PyMuPDF + qrcode) |

## Quick start (local)

Three terminals:

```bash
# 1 - backend API  -> http://localhost:4000
cd Backend-server
pnpm install          # or npm install
pnpm dev

# 2 - website      -> http://localhost:3000
cd Frontend
pnpm install
pnpm dev

# 3 - admin panel  -> http://localhost:5174
cd Admin-panel
pnpm install
pnpm dev
```

Admin panel login: open <http://localhost:5174>, password defaults to
`namaste@2026` (set with `ADMIN_PASSWORD` on first backend start) - change it
from **Settings → Change password** right away.

> The website and admin panel talk to the backend at `VITE_API_URL`
> (default `http://localhost:4000`). Copy each `.env.example` to `.env` to change it.

## The menu

The menu was rebuilt from the printed menu PDF: **25 categories, 179 items** with
exact printed prices.

- Source of truth: `Backend-server/data/menu.seed.json`
- Runtime copy: `Backend-server/data/db.json` (created on first run)
- `Frontend/src/data/menu.json` is a bundled offline fallback - the site always
  tries the live API first and falls back to this copy if the backend is unreachable.
- Edit everything from the Admin panel (no code needed). `pnpm reset-db` in
  `Backend-server` restores the seed menu.

Two prices on one dish (e.g. `180 / 100`) mean dry/full and gravy/half - the same
convention as the printed menu.

## Dynamic QR codes (never reprint a QR again)

Every QR encodes a **stable URL** like `https://namastedarbar.vercel.app/q/menu`.
That page asks the backend where the slug currently points and redirects.
Change the destination any time from **Admin panel → QR & Links** - the printed
QR, table tent or menu keeps working.

Default slugs: `menu` (digital menu), `review` (Google review), `book` (booking).

- The base URL is configured once with `QR_BASE_URL` in `Backend-server/.env`
  and must never change after printing.
- The backend also serves the QR image itself: `GET /api/qr/:slug?size=1024`
- `GET /q/:slug` on the backend does the redirect directly if the backend is
  hosted on the same public domain.

## Bookings

1. Guest submits the form on the website → stored via `POST /api/bookings`
2. The request appears in **Admin panel → Bookings** (status: new → confirmed →
   seated / cancelled)
3. Admin confirms on WhatsApp with one tap (prefilled message)

Email notifications are planned for later - the email field already exists in
Settings and `Backend-server/.env.example` documents where it will plug in.

## Printable Menu PDF & QR cards

Generated from the same menu data:

```bash
cd Menu-PDF
python generate.py            # menu + QR cards
python generate.py menu       # menu only
python generate.py cards      # QR stand cards only
python generate.py --live     # read the menu from the running backend
```

Outputs:

- `Menu-PDF/output/Namaste-Darbar-Menu.pdf` (also copied to
  `Frontend/public/menu/Namaste-Darbar-Menu.pdf` and linked from the website)
- `Menu-PDF/output/qr-cards/qr-menu.pdf`, `qr-review.pdf`, `qr-book.pdf` (A6 stand cards)

Requirements: `pip install pymupdf qrcode pillow`. Fonts: Georgia/Segoe UI when
available (Windows), otherwise DejaVu/PDF base fonts.

The QR card can also be printed straight from the admin panel - **QR & Links →
Print card** opens a print-ready A6 card.

## API overview

```
GET  /api/health
GET  /api/menu
GET  /api/links/:slug          -> { target }  (used by the /q/:slug redirect page)
GET  /api/qr/:slug?size=512    -> QR png
GET  /q/:slug                 -> 302 redirect
POST /api/bookings
POST /api/admin/login         -> { token }   (Bearer token for /api/admin/*)
GET/PUT      /api/admin/menu
GET/POST     /api/admin/links
PUT/DELETE   /api/admin/links/:slug
GET/PATCH/DELETE /api/admin/bookings/:id
GET/PUT      /api/admin/settings
GET          /api/admin/overview
POST         /api/admin/change-password
```

## Deployment notes

- **Frontend** (`Frontend/`): deploy on Vercel. `vercel.json` rewrites all paths
  to `index.html` so `/menu` and `/q/:slug` work. Set `VITE_API_URL` to the
  deployed backend URL.
- **Admin panel** (`Admin-panel/`): deploy on Vercel too (separate project), set
  `VITE_API_URL`. Protect it with Vercel password protection if desired.
- **Backend** (`Backend-server/`): any Node host (Render, Railway, VPS...). Set
  `ADMIN_PASSWORD`, `AUTH_SECRET`, `CORS_ORIGINS` (the two frontends' origins)
  and `QR_BASE_URL`. JSON-file storage needs a persistent disk; for serverless
  platforms swap `src/store.js` for a database (MongoDB/Postgres).
- The backend QR redirect keeps working even if the website changes, because
  the QR only encodes the stable `/q/:slug` URL.

## Housekeeping

- `Backend-server/data/db.json` contains secrets (password hash, auth secret) and
  is git-ignored. Back it up before `pnpm reset-db`.
- Default admin password: change immediately after the first login.
- Prices in the menu are exactly as printed - confirm with the client before
  changing any number.

---

Designed & developed by **GhostCode Dynamics**.
