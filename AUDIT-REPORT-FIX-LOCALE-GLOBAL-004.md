# AUDIT REPORT — FIX-LOCALE-GLOBAL-004 (Global Localization Audit)

**Project**: Dompet Detective (Android Native Kotlin / Jetpack Compose / Room / DataStore)  
**Task ID**: `FIX-LOCALE-GLOBAL-004`  
**Audit Scope**: All **25 Kotlin/Compose files** under `android/app/src/main/java/com/dompetdetective/` and all **12 Android resource directories** under `android/app/src/main/res/values*/strings.xml` + `locales_config.xml`.

---

## 1. Root Causes Found (Locale Switching & Synchronization)

1. **Async DataStore vs `SharedPreferences` vs `AppCompatDelegate` Race Condition (`DompetViewModel.kt`)**:
   - `selectManualLanguage()` and `returnToAutomaticLanguage()` updated `LocaleManager` and triggered `AppCompatDelegate.setApplicationLocales(...)` / `clearAppCompatLocale()` concurrently with async DataStore disk writes, causing `Activity` recreation and `uiState` collectors to briefly observe stale `prefs.languagePreference` values.
   - `ensureInitialized()` could also overwrite an updated `SharedPreferences` choice with an older `prefs.languagePreference` snapshot during startup/recreation races.
   - **Fix**: Added synchronous `activeLanguagePref: MutableStateFlow<String>` backed immediately by `LocaleManager.getSavedPreference(application)`, persisted `SharedPreferences` before awaiting `prefsStore.setLanguagePreference(...)`, deferred `AppCompatDelegate` locale calls until DataStore finished committing, and treated `LocaleManager.hasSavedPreference(appCtx)` as authoritative in `ensureInitialized()`.

2. **Cold-Start Android 13 Per-App Locale Blind Spot (`LocaleManager.kt`)**:
   - Inside `MainActivity.attachBaseContext(newBase)`, `AppCompatDelegate.getApplicationLocales()` can still be empty before `AppCompatDelegate` initializes, masking OS-level Android 13 per-app language preferences.
   - **Fix**: Updated `readSystemConfiguredAppLanguage(context)` to query `android.app.LocaleManager.applicationLocales` on API 33+ when `AppCompatDelegate.getApplicationLocales()` is empty, and passed `context` from `resolveEffectiveLanguage(...)` and `applyInitialLocaleIfNeeded(...)`.

3. **In-Process `Locale.setDefault(...)` Masking Device System Locale (`LocaleManager.kt`)**:
   - `resolveDeviceLanguage()` iterated `LocaleList.getDefault()` alongside `Resources.getSystem().configuration.locales`, allowing in-process `Locale.setDefault(...)` mutations to shadow the real OS system locale when returning to `Automatic`.
   - **Fix**: Restricted `LocaleList.getDefault()` fallback strictly to when `Resources.getSystem().configuration.locales.isEmpty`.

---

## 2. Hardcoded / Non-Localized UI & Export Strings Found & Fixed (6 Categories / 10 Occurrences)

| # | Location | Finding | Resolution |
|---|---|---|---|
| 1 | `res/values/strings.xml` (`app_tagline`) | Default English resource held Indonesian text (`"Misi Kecil, Keuangan Lebih Pintar!"`). | Updated `values/strings.xml` `app_tagline` to `"Small Missions, Smarter Finance!"`; preserved Indonesian copy in `values-id/strings.xml`. |
| 2 | `WalletScreen.kt` (4 UI sites) & `TransactionDialog.kt` (1 UI site) | Default Room wallet name `"Dompet Utama"` displayed verbatim even when English or another locale was active. | Added pure UI `displayWalletName` / default-wallet mapping to `R.string.wallet_default_name` (`"Main Wallet"` / `"Dompet Utama"`) across wallet cards, transfer history, transaction badges, transfer dialog chips, and transaction modal chips without mutating Room rows. |
| 3 | `FinanceMath.kt` (`buildPrivacySafeCsv`) + `MainActivity.kt` call site | CSV export hardcoded English header (`"Date,Type,CategoryKey,Amount_IDR,Needs_Or_Wants,Note"`), raw types, raw English `categoryKey`, and `"Need"`/`"Want"`/`"Unspecified"` tags even when `Context` was passed. | Localized CSV header (`csv_export_header`), income/expense type labels, category display labels (`CanonicalCategories.labelRes`), and tags (`common_need_tag`, `common_want_tag`, `csv_unspecified_tag`) when `context != null`; retained exact legacy signature when `context == null`. |
| 4 | `InvestigateScreen.kt` (2 quick-deposit buttons) | Hardcoded `"+Rp10.000"` and `"+Rp25.000"` strings with fixed dot separators. | Replaced with `"+${FinanceMath.formatIdr(10_000L, locale)}"` and `"+${FinanceMath.formatIdr(25_000L, locale)}"`. |
| 5 | `WalletScreen.kt` (transaction search filter) | Filtered only against raw English `tx.categoryKey`, failing when users searched localized Indonesian category terms (e.g., `"makanan"`). | Included `context.getString(CanonicalCategories.labelRes(tx.categoryKey)).lowercase(locale)` in search matching. |
| 6 | `ProfileScreen.kt` (Language & Region card) | `profile_language_current_indicator` and `profile_language_manual_source` strings existed in `strings.xml` but were not rendered. | Rendered `Active: <Language> (<Automatic / Manual>)` / `Aktif: <Bahasa> (<Otomatis / Pilihan Manual>)` directly above the language chips. |

### Intentionally Preserved Identifiers & Brand Strings
- **Brand / Founder / Payment Identity**: `Dompet Detective`, `DOMPET DETECTIVE`, `SURYA ALFARIZKY`, `ITSME.CUYA`, `PapSky`, `@itsme.cuya`, `08172300004`, `Instagram`, `TikTok`, `WhatsApp`, `ID1022193763185`.
- **Technical Terms & Stored Data**: `QRIS`, `NMID`, `XP`, `IDR`, `CSV`, `JSON`, `SHA-256`, `RBAC`, `founder_admin`, internal sentinel `"Detective"`, internal seeded DB wallet `"Dompet Utama"`, and user-created/edited Room records.

---

## 3. Resource Coverage Across All 12 Supported Languages

- **`values` (English default) & `values-id` (Bahasa Indonesia)**: **545 `<string>` + 11 `<string-array>`** — 100% key parity, 100% array length parity, 100% positional format specifier parity (`%1$s`, `%1$d`, etc.), 0 duplicate keys, 0 empty values, 0 unescaped apostrophes.
- **Secondary 10 Locales Inspected** (`values-ms`, `values-ar`, `values-es`, `values-pt`, `values-fr`, `values-de`, `values-ja`, `values-ko`, `values-zh-rCN`, `values-hi`): **518 `<string>` + 11 `<string-array>`** each — XML well-formed, 0 duplicate keys, 0 empty values, preserved intact without deletions. All 27 keys present only in `values`/`values-id` carry `tools:ignore="MissingTranslation"` in `values/strings.xml` for clean `lintDebug`.
- **`locales_config.xml`**: Declares all 12 matching language tags (`en`, `id`, `ms`, `ar`, `es`, `pt`, `fr`, `de`, `ja`, `ko`, `zh-CN`, `hi`).
- **Kotlin References**: All **388 `R.string.*`** and **5 `R.array.*`** references across all 25 Kotlin files resolve in both `values` and `values-id`.
