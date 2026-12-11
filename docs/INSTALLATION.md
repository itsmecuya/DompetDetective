# Installation Guide — Web PWA & Android Companion

Dompet Detective runs both as a zero-install **Offline Progressive Web App (PWA)** and as a native **Android (`Kotlin + Jetpack Compose`)** application.

---

## Option 1 — Install Web PWA (Desktop, Android Chrome, iOS Safari)

### Android (Chrome / Edge / Brave)
1. Open the deployed HTTPS PWA URL (see [`docs/PWA_DEPLOYMENT.md`](./PWA_DEPLOYMENT.md)) or local preview server.
2. Tap **Install App (Offline PWA)** inside the app header or **Profile** (or select browser menu **⋮ -> Install app**).
3. Launch Dompet Detective directly from your Android home screen—the Workbox Service Worker caches app assets for 100% offline usage.

### iOS / iPadOS (Safari)
1. Open the PWA URL in **Safari**.
2. Tap the **Share** button (`⬆︎` square icon).
3. Select **Add to Home Screen** (`Tambah ke Layar Utama`), then tap **Add**.

### Desktop (Windows, macOS, Linux)
1. Open the URL in Google Chrome or Microsoft Edge.
2. Click the install icon in the address bar (or **Install App** button in Profile) to pin Dompet Detective as a standalone window.

---

## Option 2 — Install Android Native APK (Local Build / GitHub Releases)

> **Note:** Official signed APK builds require compiling via Android Studio / Gradle locally or downloading a published release from [`https://github.com/itsmecuya/DompetDetective/releases`](https://github.com/itsmecuya/DompetDetective/releases). See [`docs/ANDROID_VERIFICATION.md`](./ANDROID_VERIFICATION.md) for local Gradle commands.

### Minimum Requirements
- **Android OS:** Android 8.0 Oreo (`API 26`) or higher (`targetSdk 35`, `compileSdk 35`)
- **Offline Capable:** Works offline out of the box once installed.

### In-App Update Verification
When a newer release is published on official GitHub Releases:
1. Open **Profile -> About Dompet Detective**.
2. Tap **Check for Updates** (automatic throttled checks run every 12 hours when online).
3. If a verified release APK is attached, Dompet Detective validates the **GitHub release host**, checks **SHA-256 integrity**, and verifies **signing certificate parity** before launching Android's package installer prompt.

---

## Option 3 — Run From Source (Local Web Dev)

```bash
git clone https://github.com/itsmecuya/DompetDetective.git
cd DompetDetective
npm install
npm run dev
```
Visit `http://localhost:3000`.
