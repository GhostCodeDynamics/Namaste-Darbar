# Deployment Guide

Repo: <https://github.com/GhostCodeDynamics/Namaste-Darbar>

| Part | Platform | Folder |
| ---- | -------- | ------ |
| Website | Vercel | `Frontend/` |
| Admin panel | Vercel (separate project) | `Admin-panel/` |
| API | Render (Web Service) | `Backend-server/` |

Deploy in this order: **Backend (Render) → Admin panel (Vercel) → Website (Vercel)**.
The two frontends need the backend URL, so the backend must exist first.

---

## 1. Backend on Render

### Create the service

1. <https://dashboard.render.com> → **New +** → **Web Service**
2. Connect GitHub and select the `Namaste-Darbar` repo
3. Settings:

| Setting | Value |
| ------- | ----- |
| Name | `namaste-darbar-api` |
| Region | Singapore (closest to India) |
| Root Directory | `Backend-server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `node src/index.js` |
| Instance Type | Starter (paid) for always-on, Free for testing |

4. **Environment variables** (Add from `.env.example`):

| Key | Value | Notes |
| --- | ----- | ----- |
| `ADMIN_PASSWORD` | strong password | Only used the first time the DB is seeded |
| `AUTH_SECRET` | 64 random hex chars | e.g. `openssl rand -hex 32` output |
| `MONGODB_URI` | MongoDB Atlas connection string | Keeps menu, bookings, QR links, and gallery persistent |
| `MONGODB_DB_NAME` | `namaste_darbar` | Database name inside MongoDB Atlas |
| `QR_BASE_URL` | `https://namastedarbar.vercel.app/q` | NEVER change after QR codes are printed |
| `CORS_ORIGINS` | `https://namastedarbar.vercel.app,https://<admin-app>.vercel.app` | Comma separated, no spaces |
| `IMAGEKIT_ID` | your ImageKit ID | e.g. `itidhtbzz` |
| `IMAGEKIT_URL_ENDPOINT` | `https://ik.imagekit.io/<id>` | ImageKit CDN endpoint |
| `IMAGEKIT_PUBLIC_KEY` | ImageKit public key | From ImageKit dashboard → Developer Options |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit private key | Keep secret on Render only |

> Do **not** set `PORT` - Render provides it automatically.

### Persistent data (MongoDB + ImageKit)

The backend uses **MongoDB** (`MONGODB_URI`) for menu, bookings, QR links, settings, and gallery metadata, and **ImageKit** for image uploads/CDN delivery. Because nothing critical is stored on the local disk, even Render's Free instance keeps all data safely across deploys and restarts (just make sure MongoDB Atlas Network Access allows `0.0.0.0/0` so Render's dynamic IPs can connect).

### Verify

Open `https://<service>.onrender.com/api/health` → `{ "ok": true, "db": "mongodb", "imagekit": true, ... }`

---

## 2. Admin panel on Vercel

1. <https://vercel.com/new> → import the same GitHub repo
2. Settings:

| Setting | Value |
| ------- | ----- |
| Project Name | `namaste-darbar-admin` |
| Framework Preset | Vite |
| Root Directory | `Admin-panel` |
| Build Command | `pnpm build` (default) |
| Output Directory | `dist` |

3. **Environment Variables**:

| Key | Value |
| --- | ----- |
| `VITE_API_URL` | `https://<service>.onrender.com` |

4. **Deploy**, then copy the admin URL (e.g. `https://namaste-darbar-admin.vercel.app`)
5. Go back to Render → `CORS_ORIGINS` mein admin URL add karein → save (service restarts)
6. Admin khol kar login karein (password = `ADMIN_PASSWORD`) aur turant password badlein

`vercel.json` already rewrites all routes to `index.html`.

---

## 3. Website on Vercel

1. <https://vercel.com/new> → import the repo again (second project)
2. Settings:

| Setting | Value |
| ------- | ----- |
| Project Name | `namastedarbar` (existing project) |
| Framework Preset | Vite |
| Root Directory | `Frontend` |
| Build Command | `pnpm build` (default) |
| Output Directory | `dist` |

3. **Environment Variables**:

| Key | Value |
| --- | ----- |
| `VITE_API_URL` | `https://<service>.onrender.com` |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps key (if the map is used) |

4. **Deploy**
5. Render → `CORS_ORIGINS` mein `https://namastedarbar.vercel.app` add karein (agar pehle se nahi hai)

---

## 4. Post-deploy checklist

- [ ] `https://<service>.onrender.com/api/health` → ok
- [ ] `https://namastedarbar.vercel.app/menu` → menu page khulti hai (live data)
- [ ] `https://namastedarbar.vercel.app/q/menu` → menu par redirect
- [ ] `https://namastedarbar.vercel.app/q/review` → Google review par redirect
- [ ] Admin login → Menu Manager mein ek edit → Save → website par dikhe
- [ ] Website form se ek test booking → Admin → Bookings mein aaye
- [ ] QR cards/PDF ke QR scan karke test karein
- [ ] Admin password change karein

---

## Updates kaise karein

- **Menu / prices**: Admin panel → Menu Manager → Save (redeploy ki zaroorat nahi)
- **QR ka destination**: Admin panel → QR & Links → target badlein (QR same rehta hai)
- **Code changes**: `git push` → Vercel auto-deploy; Render auto-deploy (toggle on hai to)
- **Menu PDF dobara banana ho**:
  ```bash
  cd Menu-PDF
  python generate.py --live      # live menu se (backend chal raha ho)
  ```
  Phir `Frontend/public/menu/` ka PDF commit karein.

## Common problems

| Problem | Fix |
| ------- | --- |
| Admin/website par "Backend se connect nahi ho pa raha" | `VITE_API_URL` check karein, Render service chal rahi ho, CORS_ORIGINS mein frontend origin ho |
| QR scan par 404 | `QR_BASE_URL` backend env mein sahi ho; `Frontend` par `/q/:slug` route deployed ho |
| QR par "khul nahi paaya" | Backend so raha ho sakta hai (free instance). Paid instance ya 4s ke baad fallback link use hota hai |
| Menu purana dikh raha hai | Backend restart hua ho (disk missing) → `DATA_FILE` + disk check karein |
| Login ke baad turant logout | DB reset hua (auth secret badal gaya) - dobara login karein |
| Booking admin mein nahi aayi | Backend band tha ya `DATA_FILE` reset - Render logs check karein |
