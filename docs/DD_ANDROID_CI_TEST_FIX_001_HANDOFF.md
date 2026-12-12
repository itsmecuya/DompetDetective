# DD-ANDROID-CI-TEST-FIX-001 — Android CI Unit Test Fix Handoff

**Task ID:** `DD-ANDROID-CI-TEST-FIX-001`  
**Repository:** `itsmecuya/DompetDetective`  
**Branch:** `main`  
**Reference Commit:** `86225982832e3716f54bac96ec482b32643c3691`  
**Reference Failed CI Run:** `48961821875` (`Android Verify (Quota-Efficient)`)

---

## 1. Akar Masalah

Pada CI run `48961821875`, job `verify-web-pwa` lulus penuh, sedangkan job `verify-android-api36` gagal pada task `./gradlew testDebugUnitTest` tepat di 1 unit test:
- **Test gagal:** `LocaleManagerTest > preferredJavaLocales_includesIndonesianLegacyInFallbacks` (`LocaleManagerTest.kt:193`).
- **Penyebab teknis pada JDK 17 (`temurin` 17):**
  1. Mulai **JDK 17** (`java.locale.useOldISOCodes` default `false`), `java.util.Locale` memperlakukan kode ISO 639-1 modern (`"id"`) sebagai bentuk kanonis dan **langsung menormalisasi alias lama `"in"` menjadi `"id"`** saat pembuatan objek melalui `Locale.Builder().setLanguage("in")`, `Locale.forLanguageTag("in")`, maupun `Locale("in")`.
  2. Akibatnya, seluruh elemen yang dihasilkan `LocaleManager.preferredJavaLocales(SupportedAppLanguage.INDONESIAN)` pada JVM JDK 17 memiliki `locale.language == "id"` dan `locale.toLanguageTag()` diawali `"id"` (`"id"` / `"id-ID"`).
  3. Baris `LocaleManagerTest.kt:193` mewajibkan `locales.any { it.language == "in" || it.toLanguageTag().startsWith("in") }` sehingga gagal di JDK 17 karena JVM tidak mempertahankan representasi string `"in"` setelah normalisasi ISO 639-1.

*(Catatan: Di lingkungan runtime Android `libcore`/ART versi lama yang masih menggunakan kode lama `"in"`, blok `Locale.Builder().setLanguage("in")` tetap mempertahankan `"in"` sesuai perilaku runtime tersebut.)*

---

## 2. File yang Diubah

1. **`android/app/src/main/java/com/dompetdetective/i18n/LocaleManager.kt`**
   - Menambahkan `.distinct()` pada `preferredJavaLocales(SupportedAppLanguage.INDONESIAN)` sehingga di JDK 17 (di mana `"id"` dan `"in"` menormalisasi ke `Locale` yang identik) list tidak mengulang `createConfigurationContext` untuk `Locale` yang sama, namun pada Android runtime yang membedakan `"id"` dan `"in"` seluruh varian tetap terpakai.
2. **`android/app/src/test/java/com/dompetdetective/i18n/LocaleManagerTest.kt`**
   - Memperbarui `preferredJavaLocales_includesIndonesianLegacyInFallbacks()` agar kompatibel dengan JDK 17 sekaligus Android ART:
     - Memverifikasi tersedianya minimal 2 varian kanonis (`"id"` tanpa region dan `"id-ID"` dengan region `"ID"`).
     - Memverifikasi `locale.language` valid (`"id"` atau `"in"`).
     - Memverifikasi kompatibilitas alias input lengkap (`"id"`, `"id-ID"`, `"in"`, `"in-ID"` via `SupportedAppLanguage.fromTag`, `Locale.forLanguageTag`, dan `Locale.Builder().setLanguage("in")`) seluruhnya memetakan ke `SupportedAppLanguage.INDONESIAN`.
3. **`docs/DD_ANDROID_CI_TEST_FIX_001_HANDOFF.md`** *(dibuat)*
   - Dokumen handoff perbaikan CI test ini.

*(Tidak ada perubahan pada perbaikan QRIS, kontrak lokalisasi UI, package ID `com.dompetdetective`, versi `2.0.0` / `versionCode 200`, signing, Room schema, `DDENC2`, updater, maupun workflow release.)*

---

## 3. Hasil Verifikasi

| Pemeriksaan | Hasil | Keterangan |
| --- | --- | --- |
| `npx eslint firestore.rules` | **PASS** | Exit code 0 |
| Seluruh Web unit test (`find src -name '*.test.ts' \| sort \| xargs npx tsx --test`) | **PASS** | Seluruh 16 file suite tes Web/PWA lulus |
| `npm run lint` (`tsc --noEmit`) & `lint_applet` | **PASS** | 0 error |
| `npm run build` & `compile_applet` | **PASS** | `dist/manifest.webmanifest` & `dist/sw.js` terbentuk |
| `./gradlew testDebugUnitTest` & `./gradlew lintDebug` | **BELUM TERVERIFIKASI LOKAL (NO JDK/SDK)** | Container AI Studio ini tidak memiliki JDK 17 (`java`/`javac`) maupun Android SDK, sehingga Gradle tidak dapat dieksekusi di sandbox ini |

---

## 4. Checklist Status (`DONE / PENDING / NEXT`)

- **DONE:** Identifikasi akar masalah JDK 17 `Locale` normalization pada `LocaleManagerTest.kt:193`, pembaruan `.distinct()` di `LocaleManager.preferredJavaLocales`, penyesuaian assertion lintas JDK 17 / Android ART di `LocaleManagerTest.kt`, verifikasi Web/PWA lint/test/build, dan pembuatan handoff `docs/DD_ANDROID_CI_TEST_FIX_001_HANDOFF.md`.
- **PENDING:** Eksekusi `./gradlew testDebugUnitTest` dan `./gradlew lintDebug` pada GitHub Actions `Android Verify (Quota-Efficient)` setelah commit di-push ke `main`, diikuti rebuild staging APK dan QA perangkat Android fisik.
- **NEXT:**
  1. Pull Changes → Sync/Push ke `itsmecuya/DompetDetective` branch `main`.
  2. Tunggu dan verifikasi workflow `Android Verify (Quota-Efficient)` di GitHub Actions hingga `Verify Android (API 36 Baseline)` (`testDebugUnitTest` + `lintDebug`) dan `Verify Web & PWA` berstatus **PASS** penuh.
  3. Baru setelah Android CI PASS, jalankan `Official Android Staging Release (Build & Sign APK Only)` dan lakukan QA ulang pada perangkat fisik (QRIS + Bahasa Indonesia).
