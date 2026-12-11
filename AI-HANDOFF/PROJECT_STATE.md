# PROJECT_STATE — DOMPET DETECTIVE (Android Native)

Last Updated: 2026-12-02 (Checkpoint 7 — FIX-LOCALE-GLOBAL-004)
Target Product: **Android Native APK ONLY** (`Kotlin`, `Jetpack Compose`, `Material Design 3`, `Room`, `DataStore`, `Gradle`, `Android SDK`)
Repository: `https://github.com/itsme-cuya/Dompet-Detective` (branch `main`)

---

## 1. Current Project Condition
- **Workspace Root**: `/app/applet` (Android module in `/android/`, legacy web files untouched in `/src/`).
- **Code Status**: All `FIX-LOCALE-GLOBAL-004` localization audit fixes and tests completed on disk atop `FIX-UI-LOCALE-003`.
- **Android Build Status**: **NOT COMPILED IN CONTAINER** — Container lacks JDK (`java`), Gradle, and Android SDK (`ANDROID_HOME`). Unified patch archive `FIX-LOCALE-GLOBAL-004-PATCH.zip` is ready for extraction on local Windows workstation.
- **GitHub Sync Status**: **NOT SYNCED** — No commit/push performed per task constraint.

---

## 2. Active Android Modules
- **Build & Manifest Config**:
  - `android/settings.gradle.kts`, `android/build.gradle.kts`, `android/gradle.properties`
  - `android/app/build.gradle.kts` (`applicationId = "com.dompetdetective"`, `namespace = "com.dompetdetective"`, `minSdk = 26`, `targetSdk = 35`, `compileSdk = 35`)
  - `android/app/src/main/AndroidManifest.xml` (`allowBackup="false"`, `supportsRtl="true"`, `locales_config`, `AppLocalesMetadataHolderService`, `FileProvider`)
- **Persistence Layer (`data/local/`)**:
  - `DompetEntities.kt`, `DompetDao.kt`, `DompetDatabase.kt` (Room v1, 7 entities, non-destructive migration policy — zero schema changes)
  - `DompetPreferencesDataStore.kt` (separates `realXp`/`realStreakDays` from `demoActive` baseline)
  - `DemoSeedFactory.kt` (strictly one-time `seedInitialVaultIfFirstRun`; **zero** post-seed Room localization mutations)
- **Localization (`i18n/`, `res/values*/strings.xml`, `domain/FinanceMath.kt`, `ui/`)**:
  - `LocaleManager.kt` (12 languages, `id`/`in` alias mapping, `hasSavedPreference`, API 33 `android.app.LocaleManager` lookup, `resolveDeviceLanguage` OS isolation, `AppCompatDelegate.setApplicationLocales`, `wrapBaseContext`, `wrapContextIfLocaleMismatches`)
  - `DompetViewModel.kt` (synchronous `activeLanguagePref` `StateFlow`, `SharedPreferences`-first authority in `ensureInitialized`, DataStore/AppCompat ordering on switch, `localeRefreshSignal` recomposition trigger)
  - `values/strings.xml` & `values-id/strings.xml` (**545 `<string>` + 11 `<string-array>`**, 100% key/placeholder parity; `app_tagline` fixed to English in `values/`); other 10 locales intact (518 `<string>` + 11 `<string-array>`, all 27 `values`-only keys carry `tools:ignore="MissingTranslation"`)
  - Localized UI/export updates in `FinanceMath.kt`, `WalletScreen.kt`, `TransactionDialog.kt`, `InvestigateScreen.kt`, and `ProfileScreen.kt`
- **Founder & QRIS (`founder/`, `ui/components/`, `ui/screens/`)**:
  - `FounderDashboardContract.kt`, `QrisViewerDialog.kt`, `SocialBrandIconsRow.kt`, `AboutDompetScreen.kt`, `SupportDevelopmentScreen.kt` (unchanged from `FIX-UI-LOCALE-003`; QRIS binary asset `qris_papsky.jpg` untouched)
- **Unit Tests (`src/test/java/com/dompetdetective/`)**:
  - `i18n/LocaleManagerTest.kt` (expanded)
  - `i18n/LocalizationResourcesTest.kt` (added)
  - `domain/FinanceMathTest.kt` (expanded)
  - `data/local/DemoSeedFactoryDataSafetyTest.kt`
  - `data/backup/BackupSchemaValidatorTest.kt`
  - `founder/SupportPromptEvaluatorTest.kt`

---

## 3. Pending Local Verification (Windows + JDK 17 + Android SDK + Physical Device)
1. Apply `FIX-LOCALE-GLOBAL-004-PATCH.zip` over `C:\Users\SURYA ALFARIZKY\Documents\Dompet-Detective` (after confirming `FIX-UI-LOCALE-003` base or full baseline).
2. Confirm QRIS binary asset `android/app/src/main/assets/qris/qris_papsky.jpg` remains intact.
3. Run `./gradlew testDebugUnitTest lintDebug assembleDebug` inside `android/`.
4. Verify APK on Redmi Note 8 Pro (Android 13) across `Indonesia`, `English`, and `Automatic / System` switches before committing/pushing.
