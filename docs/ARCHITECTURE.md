# Dompet Detective — Architecture & Privacy Reference

## 1. Core Architectural Principles

1. **Pure Local-First Storage (`IndexedDB` & `Room`):**
   - Web primary state and pre-restore rollback snapshots live strictly inside browser IndexedDB (`src/storage/localDb.ts`), avoiding `localStorage`'s ~5 MB ceiling.
   - Android uses Room SQLite (`version = 1`) + Preferences DataStore with non-destructive migration guarantees.
2. **Rp0 Developer Operational Cost & Zero Financial PII:**
   - No backend server stores user transactions, wallets, balances, debts, or goals.
   - Firebase/Firestore is restricted to strictly non-PII public announcements and opt-in bug feedback reports (`firestore.rules` audited clean via `@firebase/eslint-plugin-security-rules`).
   - Optional BYOK AI Coaching (`src/services/aiCoachService.ts`) keeps API credentials exclusively in volatile `sessionStorage` and submits only anonymized percentage ratios (zero transaction notes, merchant strings, or IDR balances).
3. **Pure Deterministic Domain Engines (`src/utils/`):**
   - Business logic is separated from React UI into unit-tested pure functions (`financeMath.ts`, `walletEngine.ts`, `detectiveIntelligence.ts`, `academyCoach.ts`, `csvImporter.ts`, `debtPayoffEngine.ts`, `streakEngine.ts`, `missionClaimGuard.ts`).
   - Cross-language switching in `src/i18n.ts` updates display labels cleanly while keeping canonical category keys and numerical accounting invariant.

---

## 2. Canonical Vault Schema v2 & Encryption (`DDENC2`)

- **Tombstone Sync Integrity:** Deletions of transactions, goals, budgets, debts, wallets, transfers, rules, and vault entries emit `{ entityType, id, deletedAtIso }` tombstones merged deterministically by `src/services/driveSyncEngine.ts` so deleted items do not resurrect during multi-device sync.
- **v1 Backward Compatibility:** Both Web (`src/services/driveBackupValidator.ts`) and Android (`BackupSchemaValidator.kt`) accept legacy `schemaVersion: 1` backups alongside `schemaVersion: 2`.
- **Encryption Envelope (`DDENC2`):** Uses WebCrypto / JCA `PBKDF2-HMAC-SHA256` key derivation with `AES-256-GCM` authenticated encryption and canonical key-sorted SHA-256 digest checks.

---

## 3. Progressive Web App (PWA) Architecture

- **Builder:** `vite-plugin-pwa` (`generateSW` autoUpdate strategy in `vite.config.ts`).
- **Offline Precaching:** Workbox precaches HTML, JS chunks, CSS, SVG, and PNG app icons (`dist/sw.js`).
- **Manifest & Icons:** `dist/manifest.webmanifest` declares `id: "/"`, `display: "standalone"`, `theme_color: "#0F1E3D"`, `background_color: "#0B1528"`, standard `192x192` / `512x512` PNGs, and safe-zone padded `512x512` maskable icon plus `180x180` Apple touch icon.

---

## 4. Verification Summary (Current Build)

- **Automated Tests:** `npx tsx --test src/**/*.test.ts` — **85 / 85 passing** across math, multi-wallet accounting, Detective Intelligence A–H, CSV import, DDENC2 encryption, Drive sync conflict matrix, Streak Freeze, GitHub Update Checker, and 12-language dictionary key parity.
- **TypeScript & Static Checks:** `npm run lint` (`tsc --noEmit`), `npx eslint firestore.rules`, and `npm run build` all pass with 0 errors.
- **Android Native Modules:** Updated Kotlin parity modules (`FounderDashboardContract.kt`, `SocialBrandIconsRow.kt`, `AboutDompetScreen.kt`, `UpdateChecker.kt`) and adaptive launcher icons on disk; Gradle/device verification remains pending on a local JDK 17 + Android SDK environment.
