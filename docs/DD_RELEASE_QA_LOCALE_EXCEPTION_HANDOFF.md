# Handoff Report — DD-RELEASE-QA-LOCALE-EXCEPTION-001

**Task ID:** `DD-RELEASE-QA-LOCALE-EXCEPTION-001`  
**Repository:** `itsmecuya/DompetDetective` (`main`)  
**Target Release:** `v2.0.0` (`versionCode = 200`, `com.dompetdetective`)  
**Prior Baseline Reference:** Commit `e06621046942ec1ba60bd4f2d53ed125f3eb34c7` · Staging Run `48962784063` · Artifact `16612146093` · Prior APK SHA-256 `a705d2582e05bb5d651710a485bfbe46f09ba8f28da424c754eb27d3925d353a`  
**Scope:** Formal QA exception policy, publication workflow gate hardening, release notes transparency, and release checklists for `DEV-39` (zero application code, signing, Room schema, or version changes).

---

## 1. Ringkasan Masalah & Keputusan Founder

- **Temuan QA Perangkat Nyata Sebelumnya (Artifact `16612146093`):**
  - QRIS developer (`qris_papsky.jpg` — `PapSky` / `SURYA ALFARIZKY` / `ID1022193763185`) tampil normal dan fitur inti yang diuji berjalan aman.
  - **DEV-39 (Lokalisasi Bahasa Indonesia):** Opsi **Bahasa Indonesia** tersedia di UI, tetapi ketika dipilih antarmuka tetap menampilkan **Bahasa Inggris**.
- **Keputusan Resmi Founder untuk `v2.0.0`:**
  - **Bahasa Inggris** ditetapkan dan diterima sebagai bahasa antarmuka resmi rilis **`v2.0.0`**.
  - **DEV-39** dicatat secara formal sebagai **`ACCEPTED NON-BLOCKING LIMITATION`** (bukan `PASS`) khusus untuk `v2.0.0`.
  - Perbaikan lokalisasi Bahasa Indonesia dijadwalkan **pasca-rilis `v2.0.0`** tanpa janji tanggal rilis.
  - **Tanpa pelonggaran keamanan/kualitas:** Seluruh pemeriksaan kritis lain (`Play Protect`, `apksigner`, `SHA-256`, QRIS, `DDENC2` backup/restore/rollback, Room `v1`, `UpdateChecker`, dan `logcat` bebas crash/PII) tetap wajib `PASS`; kegagalan di luar `DEV-39` tetap memblokir publikasi.

---

## 2. Daftar File yang Diubah & Ditambah

| File | Perubahan | Rasional |
|---|---|---|
| `.github/workflows/android-release-publish.yml` | Tambah input boolean `accept_dev39_locale_limitation` (`required: true`, `default: false`); perketat `Validate Publication Approval & QA Evidence Format`; wajibkan `inputs.accept_dev39_locale_limitation == true` di kondisi job `publish-github-release`; catat status `DEV-39 Known Limitation Accepted` di `$GITHUB_STEP_SUMMARY`. | Memastikan rilis publik tidak dapat berjalan tanpa persetujuan eksplisit Founder atas keterbatasan `DEV-39` sekaligus bukti QA perangkat nyata yang valid, tanpa melonggarkan `artifact-ids` pinning, `SHA-256`, `apksigner`, `aapt2`, maupun anti-replay. |
| `docs/RELEASE_NOTES_v2.0.0.md` | Tambahkan bagian **Known Limitations** yang jelas mengenai penggunaan Bahasa Inggris pada `v2.0.0` dan perilaku opsi Bahasa Indonesia (`DEV-39`), tanpa mengubah 6 placeholder `{{...}}` maupun blok `Release Integrity & Verification Metadata`. | Transparansi penuh kepada pengguna sebelum instalasi sambil menjaga template `RELEASE_NOTES_GENERATED.md` tetap 100% kompatibel dengan workflow staging & publikasi. |
| `docs/ANDROID_DEVICE_TEST_CHECKLIST.md` | Tambahkan status ke-4 `[x] ACCEPTED NON-BLOCKING LIMITATION` (terpisah dari `PASS`, `FAIL`, `BLOCKED`), perbarui skenario `DEV-39` dengan catatan resmi `v2.0.0` (larangan menandai `PASS`), dan pertegas aturan `Bagian 13` bahwa `FAIL` di luar `DEV-39` tetap memblokir rilis. | Auditability QA agar fitur gagal tidak pernah diklaim sebagai `PASS` dan pengecualian terbatas hanya pada `DEV-39`. |
| `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md` | Perbarui item Section 9 (`accept_dev39_locale_limitation=true`) dan tambahkan **Section 11 (`Known Limitation & Exception Policy (v2.0.0 — DEV-39)`)**. | Menyamakan kebijakan keselamatan rilis dengan aturan gerbang publikasi. |
| `docs/ANDROID_RELEASE_WORKFLOW.md` | Sinkronkan Section 2, Stage 4, Stage 5, dan Failure Triage Guide agar menyertakan `accept_dev39_locale_limitation=true` dan format baru `qa_evidence_summary`. | Menjaga runbook operasional akurat saat Founder menjalankan staging & publikasi berikutnya. |
| `docs/DD_RELEASE_QA_LOCALE_EXCEPTION_HANDOFF.md` | Buat dokumen handoff ini. | Jejak keputusan, pembuktian validasi gate, dan panduan langkah rilis berikutnya. |

*(Catatan: `.github/workflows/android-release.yml`, seluruh kode aplikasi Android/Web, `build.gradle.kts`, Room schema, signing secrets, QRIS assets, `README.md`, `CHANGELOG.md`, dan `LICENSE` **tidak diubah**.)*

---

## 3. Rincian Hardening Gerbang Publikasi (`.github/workflows/android-release-publish.yml`)

1. **Input Baru Wajib (`default: false`):**
   - `accept_dev39_locale_limitation`: boolean (`required: true`, `default: false`).
   - `device_qa_passed` tetap `default: false`, diperjelas cakupannya untuk seluruh item kritis **di luar** pengecualian `DEV-39` yang disetujui Founder.
   - `publish_github_release` tetap `default: false`.
2. **Validasi Ganda (Step Gate + Job Condition):**
   - Step `Validate Publication Approval & QA Evidence Format` gagal (`exit 1`) bila `ACCEPT_DEV39_LIMITATION != "true"` atau `QA_PASSED != "true"` atau `PUBLISH_CONFIRMED != "true"`.
   - Job `publish-github-release` menambahkan `&& inputs.accept_dev39_locale_limitation == true` pada `if:`.
3. **Validasi Format `qa_evidence_summary`:**
   - Menolak string placeholder (`tbd`, `todo`, `pass`, `ok`, dll.) atau panjang `< 24` karakter.
   - Wajib memuat **model perangkat + versi Android OS / API level** (mis. `Redmi Note 8 Pro Android 11`).
   - Wajib memuat konfirmasi **`PASS`/`passed`** untuk item kritis di luar pengecualian.
   - Wajib memuat rujukan eksplisit **`DEV-39`** beserta status keterbatasan non-blocking (`known limitation` / `limitation` / `non-blocking` / `accepted` / `exception` / `english ui` / `locale`).

---

## 4. Hasil Validasi Lokal & Simulasi Penolakan Gate

| Pemeriksaan | Status | Bukti / Catatan |
|---|---|---|
| Simulasi Gerbang `validate_inputs` (9 skenario: 7 negatif, 2 positif) | **PASS** | `accept_dev39_locale_limitation=false` -> **REJECTED**; `device_qa_passed=false` -> **REJECTED**; `publish_github_release=false` -> **REJECTED**; `qa_evidence_summary="PASS"` -> **REJECTED**; tanpa `DEV-39` -> **REJECTED**; tanpa device/Android OS -> **REJECTED**; tanpa `PASS` -> **REJECTED**; bukti lengkap (`Redmi Note 8 Pro Android 11 DEV-01..43 PASS except DEV-39 accepted known limitation` & `Samsung Galaxy A54 API 33 QA passed; DEV-39 known limitation accepted`) -> **PASS**. |
| Uji Substitusi Template `docs/RELEASE_NOTES_v2.0.0.md` | **PASS** | Seluruh 6 placeholder (`{{RELEASE_TAG}}`, `{{APK_NAME}}`, `{{APK_SIZE_BYTES}}`, `{{APK_SHA256}}`, `{{CERT_SHA256_COLON}}`, `{{COMMIT_SHA}}`) tersubstitusi bersih (0 placeholder tersisa), serta memuat `sha256:`, `minSdk: 26`, `applicationId: com.dompetdetective`, `versionName: 2.0.0`, `versionCode: 200`, sertifikat, dan bagian `Known Limitations` (`DEV-39`). |
| Pemeriksaan Sintaks Bash (`bash -n`) pada 6 blok `run:` di `android-release-publish.yml` + Cek Tab YAML | **PASS** | 6/6 blok `run:` valid secara sintaks; 0 karakter tab di YAML. *(Catatan: modul `PyYAML`/`js-yaml`/`ruby` tidak terpasang di container sandbox; parse YAML penuh oleh runner GitHub Actions akan terverifikasi saat workflow dijalankan di GitHub.)* |
| Invariants (`applicationId`, `versionName`, `versionCode`, `minSdk`, `compileSdk`, `targetSdk`, Room `version = 1`) | **PASS** | Tidak berubah (`com.dompetdetective`, `2.0.0`, `200`, `26`, `36`, `36`, Room `version = 1`). |
| Web/PWA Lint (`tsc --noEmit`), Build PWA, & Unit Test (`npx tsx --test`) + `eslint firestore.rules` | **PASS** | `92/92` Web unit test PASS, `tsc --noEmit` PASS, `eslint firestore.rules` PASS, dan Vite PWA production build PASS (`dist/manifest.webmanifest` + `dist/sw.js`). |
| Gradle Android (`./gradlew testDebugUnitTest lintDebug`) di sandbox | **BLOCKED** | Sandbox tidak memiliki JDK / Android SDK; dijalankan di GitHub Actions CI (`android-verify.yml`). |

---

## 5. Status & Langkah Selanjutnya (`DONE / PENDING / NEXT`)

### DONE
- Aturan pengecualian terbatas `DEV-39` (`ACCEPTED NON-BLOCKING LIMITATION`, dilarang ditandai `PASS`) resmi diterapkan pada dokumen checklist & release safety.
- `.github/workflows/android-release-publish.yml` mewajibkan `accept_dev39_locale_limitation=true` (`default: false`) dan bukti QA perangkat yang lengkap sebelum publikasi.
- `docs/RELEASE_NOTES_v2.0.0.md` menambahkan pemberitahuan **Known Limitations** Bahasa Inggris / `DEV-39` tanpa merusak metadata integritas.

### PENDING (Wajib Dilakukan di GitHub & Perangkat Fisik)
1. **Pull Changes** dari workspace AI Studio ke repositori lokal Anda.
2. **Sync / Push ke `main`** di GitHub (`itsmecuya/DompetDetective`).
3. Pastikan **Android Verify CI** (`.github/workflows/android-verify.yml`) selesai **PASS** pada commit `main` terbaru.
4. Jalankan **Staging Release Baru** (`.github/workflows/android-release.yml` pada `main`) untuk membangun APK staging yang terikat ke commit `main` terbaru (*ingat: `android-release-publish.yml` mewajibkan `staging_run.head_sha == GITHUB_SHA`*).
5. **Download & Uji Fisik APK Staging Baru** pada perangkat Android nyata (verifikasi `SHA256SUMS.txt` & `apksigner`, jalankan checklist termasuk Play Protect, QRIS, Backup `DDENC2`, dan `logcat`; tandai `DEV-39` sebagai `ACCEPTED NON-BLOCKING LIMITATION`, bukan `PASS`).
6. Jalankan **Publication Workflow** (`.github/workflows/android-release-publish.yml`) pada commit `main` yang sama dengan input:
   - `staging_run_id` = ID run staging baru
   - `staging_artifact_id` = ID artifact staging baru
   - `qa_tested_apk_sha256` = SHA-256 64-hex APK staging baru
   - `qa_evidence_summary` = mis. `Redmi Note 8 Pro Android 11 DEV-01..43 PASS except DEV-39 accepted known limitation`
   - `device_qa_passed` = `true`
   - `accept_dev39_locale_limitation` = `true`
   - `publish_github_release` = `true`

### NEXT (Pasca-Rilis `v2.0.0`)
- Investigasi dan perbaiki peralihan runtime Bahasa Indonesia (`DEV-39`) pada rilis Android berikutnya (`v2.0.1` / `v2.1.0`) setelah `v2.0.0` terbit.
