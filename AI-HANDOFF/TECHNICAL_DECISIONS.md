# TECHNICAL_DECISIONS — DOMPET DETECTIVE (Android Native)

## 1. Platform & Stack (Zero Cost / Offline-First)
- **Strict Target**: Android Native APK (`Kotlin 2.0.21`, `Jetpack Compose`, `Material 3`, `Room 2.6.1`, `DataStore Preferences 1.1.1`, `AGP 8.6.1`, `compileSdk 35`, `minSdk 26`).
- **Zero External Cost (`Rp0`)**: Uses built-in `org.json`, `java.security.MessageDigest` (SHA-256), `java.time.*`, AndroidX Room, DataStore, and Storage Access Framework (SAF).

## 2. Database, Schema & Locale Data-Safety Policy (`FIX-UI-LOCALE-003` + `FIX-LOCALE-GLOBAL-004`)
- **Offline Single Source of Truth**: Room SQLite (`dompet_detective_vault.db`, schema version 1, `exportSchema = false`).
- **Non-Destructive Guarantee**: `fallbackToDestructiveMigration()` is intentionally NOT used; Room schema remains unchanged.
- **Zero Room Mutation on Language Switch**: Starter demo records are seeded once (`!prefs.demoSeedInitialized`). Default wallet `"Dompet Utama"` / `"Main Wallet"` localization in UI is resolved dynamically at render time via `R.string.wallet_default_name` rather than mutating Room rows.

## 3. Global Locale Resolution & Reactiveness (`FIX-LOCALE-GLOBAL-004`)
- **12 Languages Supported**: `id`, `en`, `ms`, `ar` (RTL), `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`.
- **Legacy `in` vs BCP-47 `id` Mapping**: `SupportedAppLanguage.fromTag` and `fromLocale` normalize both `"in"`/`"in-ID"` and `"id"`/`"id-ID"` to `SupportedAppLanguage.INDONESIAN`.
- **Race-Free State Architecture**:
  - `DompetViewModel` maintains a synchronous `activeLanguagePref: MutableStateFlow<String>` backed immediately by `SharedPreferences.commit()` so `uiState.activeLanguage` never reverts to a stale async DataStore value during Activity recreation.
  - `selectManualLanguage()` and `returnToAutomaticLanguage()` commit `SharedPreferences`, update `activeLanguagePref`, await `prefsStore.setLanguagePreference(...)`, and only then trigger `AppCompatDelegate.setApplicationLocales(...)` / `clearAppCompatLocale()`.
  - `LocaleManager.readSystemConfiguredAppLanguage(context)` checks both `AppCompatDelegate.getApplicationLocales()` and API 33+ `android.app.LocaleManager.applicationLocales` so `MainActivity.attachBaseContext()` resolves per-app settings early.
  - `LocaleManager.resolveDeviceLanguage()` reads `Resources.getSystem().configuration.locales` without allowing `Locale.setDefault(...)` to shadow OS locales (only falling back to `LocaleList.getDefault()` if `deviceLocales.isEmpty`).
- **CSV Export Localization**: `FinanceMath.buildPrivacySafeCsv(context, transactions)` uses localized column headers, type labels, category labels, and tags when `context` is provided, while keeping `context = null` backwards-compatible for existing JVM tests.

## 4. QRIS Viewer & Official Payment Asset Integrity
- **Authentic Binary Asset**: Loads `assets/qris/qris_papsky.jpg` (falling back cleanly to legacy filenames if present) without re-encoding or overlaying graphics on the QR scan canvas.
- **Fullscreen Adaptive UI**: `QrisViewerDialog` retains `FIX-UI-LOCALE-003` features (portrait/landscape layout, pinch/pan/double-tap/button zoom, `MediaStore`/SAF save, `FileProvider` share).

## 5. Founder Profile UI & Privacy Boundaries
- **Official Channels (`FounderSocialChannelsSection`)**: Renders custom Jetpack Compose `Canvas` brand logos for Instagram (`@itsme.cuya`), TikTok (`@itsme.cuya`), and WhatsApp (`08172300004`).
- **Security Policy (`FounderAuthSecurityPolicy`)**: Never authorize Founder/Admin privileges by username alone; zero admin credentials/secrets in APK; `FounderAnalyticsSanitizer` strips all financial keys.
