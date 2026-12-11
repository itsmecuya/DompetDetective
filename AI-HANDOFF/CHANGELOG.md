# CHANGELOG — DOMPET DETECTIVE (Android Native)

## [2026-12-01] Checkpoint 1 — Android Audit, Core Persistence, Backup Validator & Full Compose UI Foundation
- Fixed `FinanceMath.kt` transfer handling (`"income"` / `"expense"` explicit matching).
- Added build/wrapper config (`proguard-rules.pro`, `gradle-wrapper.properties`, `gradlew`, `gradlew.bat`).
- Implemented offline Room v1 (`DompetEntities.kt`, `DompetDao.kt`, `DompetDatabase.kt`), `DompetPreferencesDataStore.kt`, `DemoSeedFactory.kt`, `BackupSchemaValidator.kt`, `DompetViewModel.kt`, `TransactionDialog.kt`, `QrisViewerDialog.kt`, and all 8 Compose screens.
- Created `/AI-HANDOFF/` checkpoint documentation.

## [2026-12-01] Checkpoint 2 — Multi-Wallet UI, SAF Backup/Restore, Adaptive Icons, 12-Locale Strings & JUnit 4 Tests
- Wired multi-wallet accounts, wallet transfers, wallet picker in `TransactionDialog.kt`, SAF JSON backup/restore & CSV export, adaptive launcher icons, 12-locale `strings.xml` parity, and initial JUnit 4 unit test suite.

## [2026-12-01] Checkpoint 3 — FIX-ANDROID-COMPILE-001
- Deleted obsolete duplicate files `DompetDaos.kt` and `UserPreferencesStore.kt` that broke `:app:compileDebugKotlin`.
- Verified 0 remaining references to `CategoryBudgetEntity`, `DebtRecordEntity`, `UserPreferencesStore`, or `storageKey`.

## [2026-12-01] Checkpoint 4 — AUDIT-LOCALE-ID-001
- Audited and localized all UI strings for Bahasa Indonesia across `values-id/strings.xml` (542 strings, 11 string arrays) and matching keys in `values/strings.xml`, eliminating mixed-English strings across onboarding, home, wallet, budgets, debts, investigate, missions, profile, about, and support flows while keeping the other 11 locales untouched.

## [2026-12-01] Checkpoint 5 — FIX-UI-LOCALE-002
- Redesigned `QrisViewerDialog.kt` to an adaptive full-screen `Dialog` with prominent `PapSky` / `SURYA ALFARIZKY` / `QRIS · ID1022193763185` banner, uncropped `ContentScale.Fit`, pinch/pan/button zoom, `MediaStore` / SAF save, and `FileProvider` share.
- Hardened `LocaleManager.kt`, `MainActivity.kt`, and `DompetViewModel.kt` with Android 13 per-app locale support, `wrapBaseContext`, `wrapContextIfLocaleMismatches`, `LocalConfiguration` + `LocalContext` propagation, and `rememberSaveable` UI tab/dialog state.

## [2026-12-01] Checkpoint 6 — FIX-UI-LOCALE-003 (Data Safety, Locale, QRIS & Founder Profile UI)
- **Financial Data Safety (`DemoSeedFactory.kt`, `DompetViewModel.kt`)**:
  - Removed `localizeUntouchedDemoTransactions`, `localizeUntouchedDemoGoals`, `localizeUntouchedDemoDebts`, and all `txNoteSpecs`/`goalNameSpecs`/`debtNoteSpecs` lookup maps from `DemoSeedFactory.kt`.
  - Added one-time `seedInitialVaultIfFirstRun(...)` in `DemoSeedFactory.kt` (seeds starter data strictly once when `!prefs.demoSeedInitialized`).
  - Removed `syncUntouchedDemoRecords(...)` and all Room mutations from `DompetViewModel.ensureInitialized()`, `onSystemLocaleOrConfigurationChanged()`, `selectManualLanguage()`, and `returnToAutomaticLanguage()`.
- **Locale Resolution & Reactiveness (`LocaleManager.kt`, `DompetViewModel.kt`)**:
  - Added pure JVM-testable `LocaleManager.resolveEffectiveLanguageFromTags(...)` and aligned automatic/manual locale transitions in `DompetViewModel` so `returnToAutomaticLanguage()` clears `AppCompatDelegate` before DataStore sync and never mutates Room records.
- **QRIS Viewer Polish (`FounderDashboardContract.kt`, `QrisViewerDialog.kt`)**:
  - Prioritized `"qris/qris_papsky.jpg"` in `QrisConfig.CANDIDATE_ASSET_PATHS` while retaining fallback filenames and exact `PapSky` / `SURYA ALFARIZKY` / `ID1022193763185` details.
  - Added double-tap zoom toggle, moved zoom percentage readout off the QR canvas into the zoom reset button so nothing overlaps the QR image, unwrapped `Activity` cleanly for `Intent.createChooser` sharing, and ensured white text contrast on `NeonGreen` action buttons across light and dark themes.
- **Founder Profile UI Redesign (`SocialBrandIconsRow.kt`, `AboutDompetScreen.kt`)**:
  - Stacked **Pendiri / Founder** (`SURYA ALFARIZKY`), **Merek / Brand** (`ITSME.CUYA`), and **Peran / Role** (`Pendiri & Kreator` / `about_role_value`) vertically in clear typographic hierarchy cards.
  - Upgraded **Kanal Resmi Pendiri** (`FounderSocialChannelsSection`) to pair recognizable custom `Canvas` brand logos (Instagram, TikTok, WhatsApp — zero emoji, zero text-only buttons) with platform name and official handle/number (`@itsme.cuya`, `@itsme.cuya`, `08172300004`).
- **Tests (`DemoSeedFactoryDataSafetyTest.kt`, `LocaleManagerTest.kt`)**:
  - Added JUnit 4 tests verifying one-time initial seeding, zero Room DAO mutations across language switches, preservation of edited financial records, and Indonesian `id`/`in` automatic/manual/Android 13 per-app locale resolution.

## [2026-12-02] Checkpoint 7 — FIX-LOCALE-GLOBAL-004 (Global Localization Audit & Fixes)
- **Locale Resolution & ViewModel/AppCompat Sync (`LocaleManager.kt`, `DompetViewModel.kt`)**:
  - Added `LocaleManager.hasSavedPreference(context)` and API 33+ `android.app.LocaleManager.applicationLocales` fallback in `readSystemConfiguredAppLanguage(context)` so cold-start `attachBaseContext()` sees OS per-app locales before `AppCompatDelegate` initializes.
  - Restricted `LocaleManager.resolveDeviceLanguage()` `LocaleList.getDefault()` fallback to empty `Resources.getSystem().configuration.locales` so `Locale.setDefault(...)` cannot mask real OS system languages.
  - Added synchronous `activeLanguagePref` `StateFlow` in `DompetViewModel`, persisted `SharedPreferences` synchronously before async DataStore/AppCompat updates in `selectManualLanguage` / `returnToAutomaticLanguage`, and prevented stale DataStore reads in `ensureInitialized()` from overwriting newer `SharedPreferences` selections across Activity recreation.
- **Hardcoded String & Resource Fixes (`values/strings.xml`, `values-id/strings.xml`, `FinanceMath.kt`, `WalletScreen.kt`, `TransactionDialog.kt`, `InvestigateScreen.kt`, `ProfileScreen.kt`)**:
  - Fixed `values/strings.xml` `app_tagline` (`"Misi Kecil, Keuangan Lebih Pintar!"` -> `"Small Missions, Smarter Finance!"`).
  - Added `wallet_default_name`, `csv_export_header`, and `csv_unspecified_tag` to `values/strings.xml` (with `tools:ignore="MissingTranslation"`) and `values-id/strings.xml`.
  - Localized UI display of default wallet `"Dompet Utama"`/`"Main Wallet"` in `WalletScreen.kt` (cards, transfer history, transaction badges, transfer dialog) and `TransactionDialog.kt` without mutating Room DB rows.
  - Localized `WalletScreen.kt` transaction search against `CanonicalCategories.labelRes(tx.categoryKey)`.
  - Made `FinanceMath.buildPrivacySafeCsv(context, transactions)` localize CSV headers, income/expense type labels, category labels, and Need/Want/Unspecified tags when `context` is supplied, while preserving legacy signature when `context == null`.
  - Replaced hardcoded `"+Rp10.000"` / `"+Rp25.000"` labels in `InvestigateScreen.kt` with `FinanceMath.formatIdr(..., locale)`.
  - Wired `profile_language_current_indicator` + `profile_language_auto_source` / `profile_language_manual_source` indicator in `ProfileScreen.kt`.
- **Unit Tests (`LocaleManagerTest.kt`, `LocalizationResourcesTest.kt`, `FinanceMathTest.kt`)**:
  - Expanded `LocaleManagerTest.kt` (`Auto -> id -> en -> Auto` sequence, blank tag fallback, all-12-locale round-trip, RTL check) and `FinanceMathTest.kt` (ID vs US IDR grouping separators).
  - Added `LocalizationResourcesTest.kt` verifying all 12 `values*/strings.xml` + `locales_config.xml`, EN/ID key & placeholder parity, lint `MissingTranslation` coverage, and Kotlin `R.string`/`R.array` resolution.


## [2026-12-11] Checkpoint 8 — DD-CONTINUATION-003 (Phase 3–6 Web/PWA Completion, 12-Language Parity & Docs)
- Completed all Phase 3–6 engines (`walletEngine.ts`, `detectiveIntelligence.ts`, `academyCoach.ts`, `csvImporter.ts`, `updateChecker.ts`, `aiCoachService.ts`) and wired them into real local ledger data across `HomeDashboard`, `WalletView`, `InvestigateView`, `MissionsView`, `ProfileView`, `TransactionModal`, and `App.tsx`.
- Built official Surya Alfarizky (Bandar Lampung, Indonesia) Developer Profile (`AboutView`, `AboutDompetView`, `SupportDevelopmentView`) with categorized Social/Website/Support/Contact/QRIS channels, in-app changelog, and live GitHub Releases checker, plus matching Kotlin static updates (`FounderDashboardContract.kt`, `SocialBrandIconsRow.kt`, `AboutDompetScreen.kt`, `UpdateChecker.kt`).
- Configured full installable Offline PWA via `vite-plugin-pwa` (`vite.config.ts`, `public/icon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`, `PWAInstallButton.tsx`, `OfflineIndicator.tsx`, `vercel.json`).
- Completed full 12-language `ext` dictionary parity across `src/i18n/translations/*.ts` and `src/i18n.ts`.
- Added `README.md`, `CHANGELOG.md`, `docs/USER_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT_VERCEL.md`, and updated `DD_EXECUTION_CHECKPOINT.md`, `DD_TASK_QUEUE.md`, and `AI-HANDOFF/*`.
- Verified **79/79 `node:test`**, `tsc --noEmit`, `npx eslint firestore.rules`, `compile_applet`, and `npm run build`; browser screenshots unavailable in container and Android Gradle verification marked pending local JDK/SDK environment.
