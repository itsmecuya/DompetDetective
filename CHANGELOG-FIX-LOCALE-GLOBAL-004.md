# CHANGELOG — FIX-LOCALE-GLOBAL-004

**Project**: Dompet Detective (Android Native Kotlin / Jetpack Compose / Room / DataStore)  
**Task ID**: `FIX-LOCALE-GLOBAL-004`  
**Base Milestone**: `FIX-UI-LOCALE-003`  
**Scope**: Global Localization Audit, Race-Free Locale Switching (`Indonesia` / `English` / `Automatic`), Hardcoded String Extraction, Pure JVM Localization Unit Tests & AI-HANDOFF Documentation

---

## 1. Locale Resolution & State Synchronization
- **`android/app/src/main/java/com/dompetdetective/i18n/LocaleManager.kt`**
  - Added `hasSavedPreference(context)` to distinguish explicit user preference (`"auto"` or explicit tag) from first-run initialization.
  - Updated `readSystemConfiguredAppLanguage(context)` to fall back to API 33+ `android.app.LocaleManager.applicationLocales` when `AppCompatDelegate.getApplicationLocales()` is empty during early `attachBaseContext`.
  - Updated `resolveEffectiveLanguage(...)` and `applyInitialLocaleIfNeeded(...)` to pass `context` to `readSystemConfiguredAppLanguage(context)`.
  - Fixed `resolveDeviceLanguage()` so `LocaleList.getDefault()` is only queried if `Resources.getSystem().configuration.locales.isEmpty`, preventing in-process `Locale.setDefault(...)` calls from masking system OS locales.
- **`android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt`**
  - Added synchronous `activeLanguagePref: MutableStateFlow<String>` backed by `LocaleManager.getSavedPreference(application)` and combined it into `uiState`.
  - Persisted `SharedPreferences` synchronously and updated `activeLanguagePref` before awaiting DataStore writes and calling `AppCompatDelegate.setApplicationLocales(...)` / `clearAppCompatLocale()`.
  - Updated `ensureInitialized()` to treat `LocaleManager.hasSavedPreference(appCtx)` as authoritative so stale DataStore emissions never overwrite active user language selections.
  - Updated `onSystemLocaleOrConfigurationChanged()` and `restoreJsonBackup()` to use `activeLanguagePref.value`.

## 2. Hardcoded Strings & Resource Parity Fixes
- **`android/app/src/main/res/values/strings.xml`**
  - Fixed `app_tagline` from Indonesian (`"Misi Kecil, Keuangan Lebih Pintar!"`) to English (`"Small Missions, Smarter Finance!"`).
  - Added `wallet_default_name`, `csv_export_header`, and `csv_unspecified_tag` (annotated with `tools:ignore="MissingTranslation"` for secondary locale lint compatibility).
- **`android/app/src/main/res/values-id/strings.xml`**
  - Kept Indonesian `app_tagline` and added matching Indonesian translations for `wallet_default_name`, `csv_export_header`, and `csv_unspecified_tag`.
- **`android/app/src/main/java/com/dompetdetective/domain/FinanceMath.kt`**
  - Updated `buildPrivacySafeCsv(context, transactions)` to export localized headers, transaction types, localized category names, and localized Need/Want/Unspecified tags when `context` is passed, while retaining legacy behavior when `context == null`.
- **`android/app/src/main/java/com/dompetdetective/ui/screens/WalletScreen.kt`**
  - Added UI display helper rendering `R.string.wallet_default_name` for default wallet `"Dompet Utama"` / `"Main Wallet"` across wallet cards, transfer history, transaction badges, and transfer dialogs without mutating Room rows.
  - Expanded transaction search filter to match localized category names alongside `categoryKey`, notes, and dates.
- **`android/app/src/main/java/com/dompetdetective/ui/components/TransactionDialog.kt`**
  - Updated wallet selector chips to render `R.string.wallet_default_name` for the default wallet without mutating Room data.
- **`android/app/src/main/java/com/dompetdetective/ui/screens/InvestigateScreen.kt`**
  - Replaced hardcoded `"+Rp10.000"` and `"+Rp25.000"` quick-deposit labels with `"+${FinanceMath.formatIdr(10_000L, locale)}"` and `"+${FinanceMath.formatIdr(25_000L, locale)}"`.
- **`android/app/src/main/java/com/dompetdetective/ui/screens/ProfileScreen.kt`**
  - Displayed `R.string.profile_language_current_indicator` with active native language name and `Automatic` / `Manual Selection` source label.

## 3. Unit Tests
- **`android/app/src/test/java/com/dompetdetective/i18n/LocaleManagerTest.kt`**
  - Added switching sequence (`Auto -> id -> en -> Auto`), blank preference handling, all-12-language round-trip mapping, and RTL verification.
- **`android/app/src/test/java/com/dompetdetective/i18n/LocalizationResourcesTest.kt`** *(New)*
  - Added pure JVM JUnit 4 verification of all 12 `values*/strings.xml` bundles, `locales_config.xml`, EN/ID key & placeholder parity, `MissingTranslation` lint coverage, and Kotlin `R.string`/`R.array` resolution.
- **`android/app/src/test/java/com/dompetdetective/domain/FinanceMathTest.kt`**
  - Added Indonesian vs US English locale IDR grouping separator tests.

## 4. Handoff & Packaging Documentation
- Updated `AI-HANDOFF/*` (`CHANGELOG.md`, `PROJECT_STATE.md`, `RESUME.md`, `TASK_QUEUE.md`, `TECHNICAL_DECISIONS.md`, `TEST_REPORT.md`).
- Added `AUDIT-REPORT-FIX-LOCALE-GLOBAL-004.md`, `CHANGELOG-FIX-LOCALE-GLOBAL-004.md`, `APPLY-PATCH-WINDOWS-POWERSHELL.md`, and updated `MANIFEST.json`.
- Zero changes to Room v1 schema, Backup/Restore validation, QRIS binary asset `qris_papsky.jpg`, or `QrisViewerDialog` behavior.
