# CHANGELOG — FIX-UI-LOCALE-003

**Project**: Dompet Detective (Android Native Kotlin / Jetpack Compose / Room / DataStore)  
**Task ID**: `FIX-UI-LOCALE-003`  
**Scope**: Financial Data Safety, Bahasa Indonesia Locale Resolution, QRIS Viewer Polish, Founder Profile UI Redesign, Unit Tests & AI-HANDOFF Documentation

---

## 1. Financial Data Safety (Priority 1 — Mandatory)
- **`android/app/src/main/java/com/dompetdetective/data/local/DemoSeedFactory.kt`**
  - Removed `txNoteSpecs`, `goalNameSpecs`, `debtNoteSpecs`, and all `localizeUntouchedDemoTransactions`, `localizeUntouchedDemoGoals`, and `localizeUntouchedDemoDebts` functions.
  - Added `seedInitialVaultIfFirstRun(...)` so starter sample data (`isDemo = true`) is seeded strictly once when `!prefs.demoSeedInitialized`. Once seeded, existing Room financial rows are never modified on language changes.
- **`android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt`**
  - Removed `syncUntouchedDemoRecords(...)` completely.
  - Removed all Room database mutations from `ensureInitialized()` (`else if (prefs.demoActive)` branch), `onSystemLocaleOrConfigurationChanged()`, `selectManualLanguage()`, and `returnToAutomaticLanguage()`.
  - Room v1 schema and non-destructive migration policy remain unchanged.

## 2. Bahasa Indonesia Locale Resolution (Priority 2)
- **`android/app/src/main/java/com/dompetdetective/i18n/LocaleManager.kt`**
  - Added pure JVM-testable `resolveEffectiveLanguageFromTags(...)` aligning automatic system resolution (`in`, `in-ID`, `id-ID`), Android 13 per-app overrides, manual selection, and fallback resolution.
- **`android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt`**
  - Ordered `returnToAutomaticLanguage()` so `AppCompatDelegate` locale override is cleared synchronously before persisting `PREF_AUTO` to DataStore and bumping `localeRefreshSignal`, ensuring immediate Indonesian resolution when returning to automatic system mode without touching Room.
  - Synced DataStore manual language preference with `AppCompatDelegate` cleanly inside `ensureInitialized()`.

## 3. QRIS Fullscreen & Asset Priority (Priority 3)
- **`android/app/src/main/java/com/dompetdetective/founder/FounderDashboardContract.kt`**
  - Prioritized `qris/qris_papsky.jpg` (`QrisConfig.EXPECTED_FILENAME` and first item in `CANDIDATE_ASSET_PATHS`) while preserving fallback filenames and original payment metadata (`PapSky`, `SURYA ALFARIZKY`, `QRIS`, `NMID: ID1022193763185`).
- **`android/app/src/main/java/com/dompetdetective/ui/components/QrisViewerDialog.kt`**
  - Added double-tap zoom toggle alongside pinch-to-zoom, pan, and +/-/Reset zoom controls.
  - Moved the zoom percentage readout into the Reset Zoom button so no badge overlays the QRIS scan canvas.
  - Unwrapped host `Activity` via `Context.findActivity()` before launching `Intent.createChooser` for sharing (falling back to `FLAG_ACTIVITY_NEW_TASK`).
  - Set explicit white `contentColor` on `NeonGreen` Save action button for crisp contrast in both Light and Dark themes.
  - Binary asset `android/app/src/main/assets/qris/qris_papsky.jpg` was not modified or recompressed.

## 4. Founder Profile UI Redesign (Priority 4)
- **`android/app/src/main/java/com/dompetdetective/ui/components/SocialBrandIconsRow.kt`**
  - Extracted reusable custom Compose `Canvas` brand logos (`InstagramBrandIcon`, `TikTokBrandIcon`, `WhatsAppBrandIcon`) with zero emoji usage.
  - Added `FounderSocialChannelsSection` rendering full-width accessible cards pairing each brand icon with platform name and official handle/number (`Instagram · @itsme.cuya`, `TikTok · @itsme.cuya`, `WhatsApp · 08172300004`) linked to official `FounderIdentity` URLs.
- **`android/app/src/main/java/com/dompetdetective/ui/screens/AboutDompetScreen.kt`**
  - Replaced cramped horizontal 3-column Founder/Brand/Role row with vertical hierarchy cards (`1. Pendiri: SURYA ALFARIZKY`, `2. Merek: ITSME.CUYA`, `3. Peran: Pendiri & Kreator`).
  - Replaced text-only social channel buttons with `FounderSocialChannelsSection`.
  - Refined responsive top bar title wrapping and `FlowRow` support action buttons for Redmi Note 8 Pro and compact screens.

## 5. Unit Tests & AI-HANDOFF Documentation (Priority 5)
- **`android/app/src/test/java/com/dompetdetective/data/local/DemoSeedFactoryDataSafetyTest.kt`**
  - Added pure JVM JUnit 4 tests with `RecordingFakeDompetDao` verifying one-time initial seeding, zero Room DAO mutations across locale switches, preservation of user-edited financial records, and removal of `localizeUntouchedDemo*` methods.
- **`android/app/src/test/java/com/dompetdetective/i18n/LocaleManagerTest.kt`**
  - Expanded tests covering `in`/`in-ID`/`id-ID` auto detection, manual `id` override, Android 13 per-app locale priority, returning to auto mode, and unsupported locale fallback.
- **`AI-HANDOFF/*`**
  - Updated `CHANGELOG.md`, `PROJECT_STATE.md`, `RESUME.md`, `TASK_QUEUE.md`, `TECHNICAL_DECISIONS.md`, and `TEST_REPORT.md` through Checkpoint 6 (`FIX-UI-LOCALE-003`).
