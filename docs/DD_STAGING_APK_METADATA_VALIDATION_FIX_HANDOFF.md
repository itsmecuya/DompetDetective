# DD-STAGING-APK-METADATA-VALIDATION-FIX-HANDOFF

**Task ID:** `DD-STAGING-APK-METADATA-VALIDATION-FIX-001`  
**Repository:** `itsmecuya/DompetDetective`  
**Branch:** `main`  
**Previous Checkpoint Commit:** `93e7d417bbb2547129ae37880cb9b953ecb87bea`  
**Reference Failed Staging Run:** `https://github.com/itsmecuya/DompetDetective/actions/runs/48956136978`

---

## 1. Akar Masalah

Pada GitHub Actions staging run `48956136978`, tahap preflight, keystore official, unit test/lint, build APK release, dan `apksigner verify` seluruhnya lulus. Namun step `Verify Signed Release APK, Metadata, Checksums & Notes` pada `.github/workflows/android-release.yml` gagal tepat setelah mencetak baris `Badging: ...` tanpa pesan error yang menjelaskan pemeriksaan mana yang gagal:

1. **Bahaya `SIGPIPE` (`exit 141`) pada `set -euo pipefail` dengan `grep -q`:**
   - Implementasi lama menyalurkan output penuh `aapt2 dump badging` melalui pipe (`printf '%s\n' "${BADGING}" | grep -q "sdkVersion:'26'"` dan `targetSdkVersion:'36'`, serta `head -n1`).
   - Karena `grep -q` langsung keluar segera setelah menemukan baris pertama yang cocok, `printf` yang masih menulis output `aapt2 dump badging` (berisi banyak baris label/fitur/izin dari Compose, AppCompat, ML Kit, dan Glance) dapat menerima `SIGPIPE` (`141`), yang oleh `set -euo pipefail` langsung menggagalkan step secara diam-diam tanpa pesan diagnostik.
2. **Pencocokan `grep -q` tanpa diagnostik spesifik:**
   - Jika suatu pemeriksaan `badging` gagal atau format baris berbeda (misalnya `sdkVersion` vs `minSdkVersion`, variasi spasi/tanda kutip pada output `aapt2` Build Tools `36.0.0`, atau `compileSdkVersion`), `set -e` berhenti dengan exit code `1` tanpa mencetak baris SDK aktual maupun alasan kegagalan.

---

## 2. Perubahan yang Dilakukan

Hanya 2 file yang ditambahkan/diubah:

1. **`.github/workflows/android-release.yml`** *(diubah pada step `Verify Signed Release APK, Metadata, Checksums & Notes`)*:
   - Memeriksa exit code `apksigner verify --verbose --print-certs` secara eksplisit dengan pesan `::error::`, dan mengganti `printf ... | grep -qi` / `head -n1` menjadi here-string (`<<<`) sehingga bebas `SIGPIPE`.
   - Menulis output `aapt2 dump badging` langsung ke file sementara `${RUNNER_TEMP}/aapt2-badging.txt` (bebas `SIGPIPE` dan batas ukuran environment variable) lalu membersihkannya setelah validasi.
   - Memvalidasi metadata APK melalui skrip Python yang mencetak `Badging:` dan seluruh `Badging SDK:` serta mewajibkan dengan pesan `::error::` spesifik untuk setiap kondisi gagal:
     - `package:` `name` wajib `com.dompetdetective`
     - `versionCode` wajib `200` (`VER_CODE`)
     - `versionName` wajib `2.0.0` (`VER_NAME`)
     - `compileSdkVersion` (bila ada pada baris `package:`) wajib `36`
     - `minSdk` (`sdkVersion` atau `minSdkVersion`) wajib `26`
     - `targetSdk` (`targetSdkVersion`) wajib `36`
   - Menambahkan verifikasi eksplisit `APK_SHA256` 64-hex, pengecekan `sha256sum -c SHA256SUMS.txt` setelah pembuatan checksum, serta awalan `::error::` pada kegagalan `stat`, `sha256sum`, dan unresolved release note placeholders.
   - Menjaga `APK_NAME`, `SHA256SUMS.txt`, `release-metadata.json`, `RELEASE_NOTES_GENERATED.md`, `ARTIFACT_NAME`, dan seluruh GitHub Actions outputs tetap konsisten dengan `.github/workflows/android-release-publish.yml`.
2. **`docs/DD_STAGING_APK_METADATA_VALIDATION_FIX_HANDOFF.md`** *(dibuat)*:
   - Dokumen handoff perbaikan ini.

Tidak ada perubahan pada keystore/alias/password/certificate, package ID, versi aplikasi (`2.0.0` / `versionCode 200`), kode sumber Android, Room schema, QRIS, updater, `DDENC2`, maupun `.github/workflows/android-release-publish.yml`.

---

## 3. Hasil Pemeriksaan Lokal

| Pemeriksaan | Hasil | Detail |
| --- | --- | --- |
| Sintaks shell (`bash -n`) seluruh `run:` block di `.github/workflows/android-release.yml` | **PASS** | 8/8 block valid |
| Simulasi validator Python `aapt2 dump badging` | **PASS** | 1 kasus positif realistis Build Tools `36.0.0` (>80 KB, tanpa `SIGPIPE`) + 8 kasus negatif error spesifik (`::error::`) lulus |
| Simulasi parsing `apksigner verify --verbose --print-certs` | **PASS** | Digest `325bc61cad4859b0f5989c7494d5e120a56c190f0c05d066ba2678ab08802cd5` & format kolon terekstrak akurat |
| Simulasi `release-metadata.json` & `RELEASE_NOTES_GENERATED.md` | **PASS** | Schema, metadata, dan semua placeholder `docs/RELEASE_NOTES_v2.0.0.md` cocok dengan `android-release-publish.yml` |
| YAML whitespace/tab & build/lint applet (`compile_applet` + `lint_applet`) | **PASS** | Tidak ada tab YAML; `compile_applet` dan `lint_applet` sukses |

**Status Keseluruhan:**
- **Perbaikan & Verifikasi Lokal:** **PASS**
- **GitHub Actions Staging (`android-release.yml`):** **PENDING** (belum berjalan di GitHub karena perubahan belum disinkronkan/di-push ke branch `main`).
- **Tag / GitHub Release / Publikasi:** Belum dibuat dan belum dijalankan.

---

## 4. Langkah Berikutnya

1. **Pull Changes & Sync/Push ke GitHub `main`:**
   - Tarik perubahan (`.github/workflows/android-release.yml` dan `docs/DD_STAGING_APK_METADATA_VALIDATION_FIX_HANDOFF.md`) dari workspace AI Studio, commit, lalu push ke `itsmecuya/DompetDetective` branch `main`.
2. **Jalankan Ulang Workflow Staging:**
   - Pada GitHub Actions, jalankan manual `Official Android Staging Release (Build & Sign APK Only)` (`workflow_dispatch`) pada branch `main` (`release_tag=v2.0.0`).
   - Pastikan step `Verify Signed Release APK, Metadata, Checksums & Notes`, `Upload Verified Staging Release Artifact`, dan job `Staging Gate Status (Waiting for Device QA)` seluruhnya berstatus `SUCCESS`.
3. **Real-Device QA & Publication Gate:**
   - Unduh staging artifact dari run tersebut, jalankan pengujian perangkat fisik (`docs/ANDROID_DEVICE_TEST_CHECKLIST.md` + `docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`), lalu lanjutkan ke `.github/workflows/android-release-publish.yml` hanya setelah QA perangkat fisik PASS.
