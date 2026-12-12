# DD-QA-BUGFIX-001 — QRIS Image Recovery & Indonesian Localization Fix

**Task ID:** `DD-QA-BUGFIX-001`  
**Repository:** `itsmecuya/DompetDetective`  
**Branch:** `main`  
**Reference Staging Build (Pre-Fix):**
- Staging Run ID: `48957948065`
- Artifact ID: `16610326801`
- Commit: `7a40b7cb2df8ec6048bd4df5511b1ff521082292`
- Package / Version: `com.dompetdetective` / `2.0.0` (`versionCode 200`)

---

## 1. Daftar File yang Ditambahkan / Diubah

### Ditambahkan
1. **`android/app/src/main/assets/qris/qris_papsky.jpg`** — Salinan biner identik (214.650 bytes, SHA-256 `ff9df22751e3cc5217739684f634a05de73ad49912a7c90695d47a3747a32c1f`) dari gambar QRIS autentik developer (`PapSky` / `SURYA ALFARIZKY` / NMID `ID1022193763185`) ke lokasi asset utama Android (`QrisConfig.CANDIDATE_ASSET_PATHS[0]`).
2. **`public/qris/qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg`** — Salinan biner identik ke asset publik companion Web/PWA (`QRIS_CONFIG.candidatePublicPaths[0]`).
3. **`android/app/src/main/java/com/dompetdetective/founder/QrisImageRepository.kt`** — Repository permanen + engine penyimpanan & pemulihan QRIS (`QrisStorageCore`, `QrisImageRepository`, `SharedPrefsQrisMetadataStore`, `QrisImageSignatureValidator`) yang memisahkan penyimpanan QRIS dari Room/`DDENC2`, menyimpan gambar pilihan lokal ke `filesDir/qris/`, menyimpan izin SAF persistable URI, dan memulihkan path/URI yang rusak secara otomatis tanpa menghapus data pengguna.
4. **`android/app/src/test/java/com/dompetdetective/founder/QrisImageRepositoryTest.kt`** — Unit test regresi untuk keberadaan/checksum asset QRIS autentik, persistensi setelah restart/overwrite update, pemulihan path/URI rusak, penolakan file rusak non-destruktif, dan perlindungan metadata saat akses gagal.
5. **`docs/DD_QA_BUGFIX_001_HANDOFF.md`** — Dokumen handoff perbaikan QA ini.

### Diubah
1. **`android/app/src/main/java/com/dompetdetective/ui/components/QrisViewerDialog.kt`** — Terhubung penuh ke `QrisImageRepository` untuk pemuatan asinkron (IO + decode bitmap), tombol pemulihan/pemilihan file lokal SAF (`ActivityResultContracts.OpenDocument`) dengan `takePersistableUriPermission`, indikator sumber gambar, status diagnostik jelas saat file kustom tak dapat diakses, opsi kembali ke QRIS resmi (`support_qris_use_official_btn`), serta Save/Share biner asli tanpa kompresi ulang.
2. **`android/app/src/main/java/com/dompetdetective/i18n/LocaleManager.kt`** — Menambahkan verifikasi resolusi string resource (`nav_home`) pada `localizedContext`, `wrapBaseContext`, dan `wrapContextIfLocaleMismatches`, dukungan fallback urutan Java `Locale` (`id` -> `in` -> `id-ID` -> `in-ID`) bila OEM/ART mengembalikan resource bawaan Inggris, serta penjagaan `createConfigurationContext` pada `ContextWrapper` agar `AppCompatDelegate` Night/Day override saat inisialisasi `Activity` tidak menimpa bahasa kembali ke Inggris.
3. **`android/app/src/main/java/com/dompetdetective/MainActivity.kt`** — Memperbarui `effectiveContext` dan `effectiveConfig` di `setContent` agar `LocalConfiguration` selalu ikut diperbarui ketika `effectiveContext` dibungkus ulang (termasuk jika `Configuration.locales[0]` sudah terbaca `"id"` tetapi `Resources` sebelumnya masih melayani string Inggris), sehingga seluruh screen Compose dan dialog langsung merekomposisi ke Bahasa Indonesia.
4. **`android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt`** — Memastikan panggilan `AppCompatDelegate.setApplicationLocales` / `clearAppCompatLocale` berjalan pada `Dispatchers.Main.immediate` dan memicu `WidgetUpdater.refreshAll(...)` saat bahasa diubah.
5. **`android/app/src/main/res/values/strings.xml`** & **`android/app/src/main/res/values-id/strings.xml`** — Penambahan 9 key UI recovery/status QRIS (`support_qris_use_official_btn`, `support_qris_recovered_notice`, `support_qris_custom_loaded_notice`, `support_qris_official_restored_notice`, `support_qris_custom_missing_title`, `support_qris_custom_missing_desc`, `support_qris_invalid_image_notice`, `support_qris_source_official`, `support_qris_source_custom`) lengkap dengan `tools:ignore="MissingTranslation"` pada `values/strings.xml`, serta terjemahan Bahasa Indonesia untuk `update_detail_download_btn` dan `investigate_tabs_cooling`.
6. **`android/app/src/test/java/com/dompetdetective/i18n/LocaleManagerTest.kt`** & **`android/app/src/test/java/com/dompetdetective/i18n/LocalizationResourcesTest.kt`** — Penambahan uji regresi untuk fallback `id`/`in`, deteksi resource Inggris basi oleh `shouldUseWrappedContext`, verifikasi `nav_home == "Beranda"`, dan key terjemahan baru.

*(Tidak ada perubahan pada `.github/workflows/android-release*.yml`, `applicationId`, `versionName`/`versionCode`, signing config, Room schema v1, `DDENC2`, atau sistem updater.)*

---

## 2. Akar Masalah & Solusi yang Diterapkan

### Masalah 1 — Foto QRIS Tidak Muncul Setelah Instalasi / Pembaruan
- **Akar Masalah:**
  1. Direktori asset Android `android/app/src/main/assets/qris/` dan asset publik Web `public/qris/` tidak ada di repositori saat build APK/Web, sementara gambar autentik developer hanya berada di `public/assets/aistudio/Qris_ff9df227.jpeg`. Akibatnya `loadAuthenticQrisAsset(context)` di `QrisViewerDialog.kt` selalu mengembalikan `null`.
  2. `QrisViewerDialog.kt` belum memiliki penyimpanan persisten internal (`filesDir/qris/`), penyimpanan metadata sumber QRIS terpisah dari Room/`DDENC2`, pelestarian izin SAF (`takePersistableUriPermission`), maupun alur `OpenDocument` dan pemulihan bila path/URI rusak.
- **Solusi:**
  1. Menyalin byte-for-byte gambar QRIS asli (`Qris_ff9df227.jpeg`, SHA-256 `ff9df22751e3cc5217739684f634a05de73ad49912a7c90695d47a3747a32c1f`) ke `android/app/src/main/assets/qris/qris_papsky.jpg` dan `public/qris/qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg`.
  2. Membangun `QrisImageRepository` / `QrisStorageCore` yang memuat asset resmi bawaan secara aman di fresh install maupun overwrite update, menyimpan gambar pilihan pengguna ke internal `filesDir/qris/` secara atomik, memulihkan otomatis file internal yang hilang dari `sourceUriString`/`legacyFilePath` yang tersimpan, serta menjaga metadata tetap utuh dan menawarkan tombol pilih ulang (`OpenDocument`) atau pakai QRIS resmi bila akses file benar-benar terputus.

### Masalah 2 — Memilih Bahasa Indonesia Tetap Menampilkan Bahasa Inggris
- **Akar Masalah:**
  1. `LocaleManager.wrapContextIfLocaleMismatches(base, language)` dan `wrapBaseContext(base)` hanya memeriksa kesamaan tag bahasa pada `configuration.locales[0] == language` tanpa memverifikasi apakah `base.resources` benar-benar memuat resource `values-id`. Pada perangkat fisik tertentu / siklus `AppCompatActivity` (`ContextThemeWrapper.applyOverrideConfiguration` + `AppCompatDelegate`), `Activity` dapat mempertahankan atau menimpa `Resources` menjadi default Inggris meskipun konfigurasi atau preferensi terbaca `"id"`.
  2. `wrapBaseContext` mengembalikan `ConfigurationContext` polos tanpa mengunci `createConfigurationContext` terhadap override konfigurasi `AppCompatDelegate`, dan `MainActivity` tidak memperbarui `LocalConfiguration` saat `baseConfig.locales[0]` cocok namun `effectiveContext` tetap perlu membungkus ulang `Resources`.
  3. `AppCompatDelegate.setApplicationLocales` pada sebagian ROM/Android `libcore` perlu fallback `id`/`in` yang terverifikasi secara nyata terhadap resource `values-id` (`R.string.nav_home` = `"Beranda"`, bukan `"Home"`), serta panggilan pada `Dispatchers.Main.immediate`.
- **Solusi:**
  1. Menambahkan probing resource ringan berbasis JVM-safe (`R.string.nav_home` vs `"Home"`) dan fallback `preferredJavaLocales` (`id` -> `in` -> `id-ID` -> `in-ID`) di `LocaleManager.localizedContext`, `wrapBaseContext`, dan `wrapContextIfLocaleMismatches`.
  2. Mengunci `createConfigurationContext` pada `ContextWrapper` di `wrapBaseContext` & `wrapContextIfLocaleMismatches`, memperbarui pembaruan `effectiveConfig` di `MainActivity.kt`, mengeksekusi `AppCompatDelegate` di `Dispatchers.Main.immediate`, serta menyegarkan Glance widget saat bahasa berubah.

---

## 3. Matriks Cakupan Uji (7 Persyaratan QA)

| # | Persyaratan Verifikasi | Cakupan Kode & Unit Test | Status di Workspace Ini |
|---|---|---|---|
| 1 | Gambar QRIS dapat dimuat | `QrisImageRepositoryTest.authenticBundledQrisAssetExistsAndMatchesExpectedChecksum` & `resolve_defaultsToBundledAuthenticQrisAssetAndSurvivesOverwriteUpdate` + cek SHA-256 Python & build `dist/qris/` | **Asset & logika terverifikasi lokal** (Gradle JVM & device QA pending CI/perangkat) |
| 2 | Gambar QRIS tetap tersimpan setelah restart | `QrisImageRepositoryTest.attachCustomImage_persistsAcrossRestartAndOverwriteUpdate` & `resolve_defaultsToBundledAuthenticQrisAssetAndSurvivesOverwriteUpdate` | **Logika unit test ditambahkan** (eksekusi Gradle pending CI) |
| 3 | Gambar QRIS tetap dapat diakses setelah overwrite update & pemulihan path rusak | `QrisImageRepositoryTest.resolve_recoversBrokenInternalPathFromPersistedUriOrLegacyPath` & `resolve_unavailableCustomImagePreservesMetadataWithoutDeletingAndAllowsExplicitOfficialFallback` | **Logika unit test ditambahkan** (eksekusi Gradle pending CI) |
| 4 | Memilih Bahasa Indonesia mengganti teks UI ke Bahasa Indonesia | `LocaleManager.kt` (`shouldUseWrappedContext`, `preferredJavaLocales`), `LocaleManagerTest.shouldUseWrappedContext_detectsStaleEnglishStringsEvenWhenLocaleMatchesIndonesian`, `LocalizationResourcesTest.criticalEnglishAndIndonesianTranslationsAreDistinctAndAccurate`, plus skrip Python verifikasi 670 key XML & 503 `R.string` | **Verifikasi XML/Python PASS; Compose runtime menunggu CI/perangkat** |
| 5 | Pilihan Bahasa Indonesia tetap bertahan setelah restart | `SharedPrefs` synchronous `.commit()` + DataStore + `wrapBaseContext` + `LocaleManagerTest.resolveEffectiveLanguageFromTags_*` | **Logika & kontrak terverifikasi** (eksekusi Gradle & restart fisik pending CI/perangkat) |
| 6 | Bahasa Inggris tetap berfungsi sebagai default/fallback | `LocaleManagerTest.resolveEffectiveLanguageFromTags_fallsBackToEnglishWhenUnsupported` & `isAnchorResourceValidForLanguage_rejectsEnglishHomeForIndonesian` + skrip Python | **Verifikasi statis PASS** (eksekusi Gradle pending CI) |
| 7 | Backup, restore, DDENC2, dan data finansial tidak mengalami regresi | Tidak ada perubahan schema Room v1, `BackupCrypto.kt`, `BackupSchemaValidator.kt`, atau repository finansial; seluruh tes Web/PWA termasuk `backupCrypto.test.ts`, `financeMath.test.ts`, `walletEngine.test.ts`, `missionClaimGuard.test.ts`, `streakEngine.test.ts` lulus 100% | **Tes Web/PWA PASS; Gradle Android `testDebugUnitTest` pending CI** |

---

## 4. Hasil Pemeriksaan yang Dijalankan Secara Aktual

| Pemeriksaan | Hasil | Detail |
|---|---|---|
| Verifikasi SHA-256 asset QRIS autentik (`android/app/src/main/assets/qris/qris_papsky.jpg` & `public/qris/...`) | **PASS** | `ff9df22751e3cc5217739684f634a05de73ad49912a7c90695d47a3747a32c1f` (214.650 bytes, JPEG valid) |
| Pemeriksaan XML & referensi `strings.xml` Python (seluruh 12 bahasa, 670 string, 11 `string-array`, placeholder parity, `tools:ignore="MissingTranslation"`, 503 `R.string`, 3 `R.array`, `locales_config.xml`, `build.gradle.kts`) | **PASS** | 0 error, seluruh referensi Kotlin terselesaikan di `values` & `values-id` |
| `npx eslint firestore.rules` | **PASS** | Exit code 0 |
| `find src -name '*.test.ts' \| sort \| xargs npx tsx --test` (seluruh 16 suite tes Web) | **PASS** | 100% lulus (`i18n.test.ts`, `founderConfig.test.ts`, `backupCrypto.test.ts`, dll.) |
| `npm run lint` (`tsc --noEmit`) | **PASS** | 0 error |
| `npm run build` (`vite build`) + verifikasi output PWA & QRIS di `dist/` | **PASS** | `dist/manifest.webmanifest`, `dist/sw.js`, dan `dist/qris/qr_ID1022193763185_30.11.26_1796006711_1796006731218.jpeg` tersedia dengan SHA-256 identik |
| `./gradlew testDebugUnitTest` & `./gradlew lintDebug` | **BELUM DIJALANKAN (LIMITASI LINGKUNGAN)** | Container AI Studio ini tidak memiliki JDK maupun Android SDK (`java: not found`). Wajib diverifikasi di GitHub Actions `Android Verify (Quota-Efficient)` |

---

## 5. Keterbatasan Lingkungan, Risiko Tersisa & Langkah Berikutnya

### Keterbatasan Lingkungan
- Container sandbox ini tidak memiliki Java/JDK maupun Android SDK, sehingga kompilasi Kotlin/Compose, `./gradlew testDebugUnitTest`, `./gradlew lintDebug`, dan build APK release bertanda tangan hanya dapat dijalankan melalui GitHub Actions (`android-verify.yml` dan `android-release.yml`).

### Risiko Tersisa
- Perbedaan implementasi `AppCompatDelegate.setApplicationLocales` pada ROM OEM spesifik (MIUI/HyperOS/ColorOS) sebelum atau saat `Activity.recreate()` baru dapat dikonfirmasi tuntas saat uji ulang pada perangkat Android fisik setelah Staging APK baru terbit.

### Checklist Status (`DONE / PENDING / NEXT`)
- **DONE:** Pemulihan gambar QRIS autentik ke asset APK & Web, implementasi `QrisImageRepository` + integrasi `QrisViewerDialog`, perbaikan pipeline lokal Bahasa Indonesia (`LocaleManager`, `MainActivity`, `DompetViewModel`, `values-id/strings.xml`), penambahan unit test regresi Android, verifikasi statis XML/SHA-256, dan seluruh lint/test/build Web/PWA (`compile_applet` + `lint_applet`).
- **PENDING:** Push commit ke GitHub `itsmecuya/DompetDetective` branch `main`, eksekusi CI `Android Verify (Quota-Efficient)` (`testDebugUnitTest` + `lintDebug`), build ulang Official Staging Release APK (`android-release.yml`), serta QA perangkat Android fisik.
- **NEXT:**
  1. Sinkronkan & push seluruh perubahan ke branch `main`.
  2. Pastikan workflow `Android Verify (Quota-Efficient)` PASS (baik job Android API 36 maupun Web/PWA).
  3. Jalankan ulang `Official Android Staging Release (Build & Sign APK Only)` dan unduh APK staging terbaru dari artifact run tersebut.
  4. Lakukan QA perangkat Android nyata untuk 7 skenario: QRIS tampil, QRIS bertahan setelah restart, QRIS bertahan setelah overwrite update di atas build lama, Bahasa Indonesia mengganti UI penuh, Bahasa Indonesia bertahan setelah restart, fallback Bahasa Inggris tetap normal, serta backup/restore/`DDENC2` & saldo finansial bebas regresi.
