# Contributing to Dompet Detective

Thank you for helping strengthen **Dompet Detective** — a privacy-first, offline-first personal finance and financial literacy companion.

Official repository: `https://github.com/itsmecuya/DompetDetective`

---

## Core Engineering Guardrails

Every contribution must preserve these non-negotiable architectural invariants:

1. **Rp0 Developer Server Cost & Zero Financial PII:**
   - Never add backend servers, analytics tables, or Firestore collections that store balances, transactions, wallet names, notes, debts, or goals.
   - Any AI or external helper must stay strictly opt-in and never transmit identifiable financial figures or raw user notes.
2. **Offline-First & Non-Destructive Persistence:**
   - Web primary state & rollback snapshots remain in IndexedDB (`src/storage/localDb.ts`); Android state lives in Room (`version = 1`) + Preferences DataStore.
   - Maintain Schema v2 tombstones (`updatedAtIso`, `deletedAtIso`) and Schema v1 backward compatibility across backup validators.
3. **12-Language & RTL Localization Parity:**
   - Update all 12 Web language dictionaries (`src/i18n/`) when adding UI strings so `src/i18n/i18n.test.ts` passes with 100% key parity.
   - Keep Android string keys mirrored between `values/strings.xml` and `values-id/strings.xml` so `LocalizationResourcesTest.kt` passes cleanly.
4. **No Browser Dialogs or Untrusted Links:**
   - Never introduce `window.alert`, `window.open`, or `window.confirm`.
   - Preserve official developer identity and never modify or replace the official QRIS image asset (`android/app/src/main/assets/qris/qris_papsky.jpg`).

---

## Development Workflow

```bash
# 1. Fork & clone the official repository
git clone https://github.com/itsmecuya/DompetDetective.git
cd DompetDetective

# 2. Install Web / PWA dependencies (Node.js >= 20)
npm install

# 3. Start local dev server (http://localhost:3000)
npm run dev

# 4. Run full verification before opening a Pull Request
npm run lint
npx tsx --test src/**/*.test.ts
npx eslint firestore.rules
npm run build
```

For Android local verification instructions, see [`docs/ANDROID_VERIFICATION.md`](./docs/ANDROID_VERIFICATION.md).

---

## Pull Request Checklist

- [ ] New domain logic includes unit tests under `src/**/*.test.ts` (and `android/app/src/test/` where applicable).
- [ ] All Web automated tests, `tsc --noEmit`, `eslint firestore.rules`, and `npm run build` succeed cleanly.
- [ ] All 12 language dictionaries match key-for-key.
- [ ] No API keys, OAuth client secrets, or personal data appear in commits.
- [ ] `README.md`, `CHANGELOG.md`, and relevant `docs/` reflect user-facing changes accurately.
