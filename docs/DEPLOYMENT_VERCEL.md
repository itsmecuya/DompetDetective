# Deploying Dompet Detective PWA on Vercel

Dompet Detective ships pre-configured for **zero-cost static edge hosting on Vercel** (`Rp0/month`) while preserving full offline PWA installation and SPA routing.

---

## 1. Included Configuration (`vercel.json`)

The repository root contains [`vercel.json`](../vercel.json):
- **SPA Rewrite:** Routes client paths cleanly to `/index.html`.
- **Service Worker Freshness:** Serves `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` so browser clients immediately pick up new PWA releases without stale Service Worker lock-in.
- **Manifest & Assets:** Serves `/manifest.webmanifest` with `application/manifest+json` and immutable long-lived caching on `/assets/*`.

---

## 2. Deploy Steps

### Option A — Vercel Git Integration (Recommended)
1. Push your synced `main` branch to GitHub (`itsmecuya/DompetDetective`).
2. Import the repository in the Vercel Dashboard.
3. Confirm build settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. *(Optional)* Only if enabling Google Drive / Firebase metadata in production, set public `VITE_*` Firebase environment variables in Vercel Project Settings (never store secrets or API keys).
5. Deploy!

### Option B — Vercel CLI
```bash
npm install
npm run build
npx vercel --prod
```

---

## 3. Post-Deploy PWA Verification Checklist
1. Open the deployed HTTPS URL in Chrome/Edge (desktop or Android) or Safari (iOS).
2. Confirm the **Install App (Offline PWA)** button appears in the header / Profile (or **Add to Home Screen** works in iOS Safari).
3. Toggle Airplane Mode or DevTools Offline mode and reload — verify ledger, Safe-to-Spend, Investigate tabs, and CSV import continue working smoothly.
