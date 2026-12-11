# Progressive Web App (PWA) & Vercel Deployment Guide

Dompet Detective ships pre-configured for **zero-cost static edge hosting on Vercel** (`Rp0/month`) with full offline Workbox precaching and installability.

---

## 1. Included Build & Hosting Artifacts

- **[`vite.config.ts`](../vite.config.ts):** Uses `vite-plugin-pwa` (`registerType: 'autoUpdate'`) generating:
  - `dist/manifest.webmanifest` (`id: "/"`, `display: "standalone"`, `theme_color: "#0F1E3D"`, `background_color: "#0B1528"`)
  - `dist/sw.js` (Workbox offline Service Worker)
  - Standard `192x192`, `512x512`, `maskable` `512x512`, `apple-touch-icon.png`, `favicon-32x32.png`, and `og-preview.png`
- **[`vercel.json`](../vercel.json):**
  - Clean SPA fallback rewrite (`/* -> /index.html`)
  - `Cache-Control: no-cache, no-store, must-revalidate` on `/sw.js` and `/manifest.webmanifest` so browsers fetch updates immediately
  - Long-lived immutable caching on hashed `/assets/*`

---

## 2. Deploying to Vercel

### Option A — Vercel Git Integration (Recommended)
1. Push your synced `main` branch to `https://github.com/itsmecuya/DompetDetective`.
2. Open the Vercel Dashboard -> **Add New... -> Project** -> import `itsmecuya/DompetDetective`.
3. Verify settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. *(Optional)* Only if enabling Firebase announcements/feedback or Google Auth client IDs, configure public `VITE_*` variables in Vercel Project Settings (never store secrets).
5. Click **Deploy**.

### Option B — Vercel CLI
```bash
npm install
npm run lint
npx tsx --test src/**/*.test.ts
npm run build
npx vercel --prod
```

*(See [`docs/DEPLOYMENT_REPORT.md`](./DEPLOYMENT_REPORT.md) for current automated environment deployment status.)*

---

## 3. Post-Deploy Verification Checklist

1. Open the HTTPS production URL in Chrome (Android/Desktop) or Safari (iOS).
2. Confirm `/manifest.webmanifest`, `/og-preview.png`, `/favicon-32x32.png`, and `/sw.js` return HTTP `200`.
3. Confirm the **Install App (Offline PWA)** prompt or iOS **Add to Home Screen** works cleanly.
4. Switch browser DevTools or device Airplane Mode **Offline** and reload — verify Dashboard, Multi-Wallet, Investigate (`A–H`), CSV Import, and Encrypted Export work normally.
