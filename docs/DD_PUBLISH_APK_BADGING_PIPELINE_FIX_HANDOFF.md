# Handoff Report — DD-PUBLISH-APK-BADGING-PIPELINE-FIX-001

**Task ID:** `DD-PUBLISH-APK-BADGING-PIPELINE-FIX-001`  
**Repository:** `itsmecuya/DompetDetective` (`main`)  
**Baseline Commit:** `b014aa532e0c350b950c67018da03884a9f97cf6`  
**Failed Publication Run:** `48967451819`  
**Prior Staging Run / Artifact ID (Obsolete After Push):** `48965537509` / `16612718059`

---

## 1. Root Cause Analysis

Pada publication run `48967451819`, step **`Verify Downloaded APK Checksum, Metadata, Signature & Invariants`** di `.github/workflows/android-release-publish.yml` lolos pemeriksaan checksum, `apksigner` signature/certificate parity, dan mencetak `Badging: package: ...`, lalu keluar gagal tepat setelah baris tersebut.

Akar masalahnya adalah **early-exit pipe (`SIGPIPE` / exit code `141`) di bawah `set -euo pipefail`**:
1. Blok badging lama menjalankan:
   - `PKG_LINE=$(printf '%s\n' "${BADGING}" | head -n1)`
   - `printf '%s\n' "${BADGING}" | grep -q "sdkVersion:'26'"`
   - `printf '%s\n' "${BADGING}" | grep -q "targetSdkVersion:'36'"`
   Karena output `aapt2 dump badging` untuk APK Android (`Compose` + `ML Kit` + multi-locale resources) berukuran besar (sering melebihi kapasitas pipe buffer Linux 64 KB), `head -n1` dan `grep -q` langsung keluar segera setelah menemukan kecocokan baris awal dan menutup stdin pipe, sehingga `printf` menerima sinyal **`SIGPIPE` (exit 141)** dan `set -o pipefail` menggagalkan seluruh step.
2. Pola early-exit pipe serupa juga ditemukan pada:
   - `.github/workflows/android-release-publish.yml`:
     - `sed -nE ... android/app/build.gradle.kts | head -n1`
     - `if printf '%s\n' "${VERIFY_LOG}" | grep -qi "Android Debug"; then` *(berisiko salah mengevaluasi `false` akibat exit `141` jika log `apksigner` besar)*
     - `printf '%s\n' "${VERIFY_LOG}" | sed ... | head -n1`
     - `git ls-remote --tags origin "refs/tags/${INPUT_TAG}" | grep -q .` (2 lokasi)
   - `.github/workflows/android-release.yml`:
     - `sed -nE ... android/app/build.gradle.kts | head -n1`
     - `git ls-remote --tags origin "refs/tags/${INPUT_TAG}" | grep -q .`
     - `printf '%s\n' "${KEYTOOL_OUT}" | sed ... | head -n1`

---

## 2. File yang Berubah

| File | Perubahan |
|---|---|
| `.github/workflows/android-release-publish.yml` | (1) Menyimpan output `aapt2 dump badging` langsung ke `${RUNNER_TEMP}/aapt2-badging-publish.txt` dan memvalidasi `package` (`name`), `versionCode`, `versionName`, `compileSdkVersion` (jika ada), `sdkVersion`/`minSdkVersion`, dan `targetSdkVersion` secara eksplisit di Python dengan pesan error spesifik per invariant (selaras dengan `android-release.yml`).<br>(2) Mengganti seluruh early-exit pipe (`| head -n1`, `printf | grep -qi`, `printf | sed | head`, `git ls-remote | grep -q .`) menggunakan `<<<` here-string, bash parameter expansion `${VAR%%$'\n'*}`, dan pengecekan `[[ -n ... ]]`.<br>(3) Tetap mempertahankan `set -euo pipefail` serta seluruh gate keamanan (`artifact-ids` pinning, `SHA-256`, `apksigner`, `DEV-39` explicit acceptance, anti-replay, least-privilege permissions, dan `commitSha` parity). |
| `.github/workflows/android-release.yml` | Menghilangkan sisa early-exit pipe (`sed ... | head -n1`, `git ls-remote | grep -q .`, `printf | sed | head -n1`) dengan tetap mempertahankan validasi staging `aapt2 dump badging` berbasis temp-file + Python yang sudah ada. |
| `docs/DD_PUBLISH_APK_BADGING_PIPELINE_FIX_HANDOFF.md` | Membuat laporan handoff ini. |

*(Tidak ada perubahan pada source code Kotlin/Web, `build.gradle.kts`, Room schema v1, signing secrets, aset QRIS, maupun `docs/RELEASE_NOTES_v2.0.0.md`.)*

---

## 3. Hasil Pengujian & Verifikasi

| Pemeriksaan | Status | Detail Hasil |
|---|---|---|
| Audit zero early-exit pipes (`\| grep -q`, `\| grep -qi`, `\| head`) pada seluruh `.github/workflows/*.yml` | **PASS** | 0 early-exit pipe ditemukan di `android-release-publish.yml`, `android-release.yml`, dan `android-verify.yml`; 0 tab character. |
| Validasi sintaks Bash (`bash -n`) pada seluruh blok `run: \|` | **PASS** | `android-release-publish.yml` (6/6 blok PASS), `android-release.yml` (8/8 blok PASS), `android-verify.yml` (3/3 blok PASS). |
| Validasi YAML workflow | **PASS (Struktural)** | Struktur indentasi & bebas-tab terverifikasi; modul parser YAML penuh (`PyYAML`/`js-yaml`/`ruby`) tidak terpasang di container sandbox, sehingga validasi YAML penuh oleh runner GitHub Actions akan terkonfirmasi saat workflow berjalan di GitHub. |
| Simulasi Validator APK Badging (Staging & Publication parity + 11 skenario + payload besar `>512 KB`) | **PASS** | - Paritas logika validator staging vs publication: **PASS**<br>- Positif format standar & payload besar `>512 KB`: **PASS (`rc=0`)**<br>- Positif format alternatif (`minSdkVersion` & kutip ganda): **PASS (`rc=0`)**<br>- 9 skenario negatif (`wrong_package`, `wrong_versionCode`, `wrong_versionName`, `wrong_compileSdk`, `wrong_minSdk`, `wrong_targetSdk`, `missing_minSdk`, `missing_targetSdk`, `missing_package_line`): **9/9 REJECTED (`rc=1`)** dengan pesan `::error::` spesifik. |
| Uji `<<<` here-string `VERIFY_LOG` ukuran besar (`>512 KB`) | **PASS** | Baik kasus sertifikat release valid maupun kasus `"Android Debug"` pada log `>512 KB` dievaluasi tanpa `SIGPIPE/141`. |
| Web/PWA (`tsc --noEmit`, `eslint firestore.rules`, `npx tsx --test`, Vite PWA build) | **PASS** | `92/92` Web unit test PASS, `tsc --noEmit` PASS, `eslint firestore.rules` PASS, dan bundle produksi Vite PWA (`dist/manifest.webmanifest`, `dist/sw.js`) terbentuk bersih. |
| Gradle Android (`./gradlew testDebugUnitTest lintDebug`) | **BLOCKED (Sandbox)** | Environment sandbox tidak memiliki JDK/Android SDK. Wajib dijalankan via GitHub Actions `android-verify.yml`. |

---

## 4. Peringatan Wajib — Artifact Lama Tidak Berlaku

- Workflow `android-release-publish.yml` mewajibkan **`staging_run.head_sha == GITHUB_SHA`** (`Verify Staging Workflow Run & Artifact Identity via GitHub API`).
- Setelah perbaikan workflow ini di-push ke `main`, **staging run lama (`48965537509`) dan artifact ID lama (`16612718059`) TIDAK BOLEH digunakan lagi** untuk publikasi karena berasal dari commit lama `b014aa532e0c350b950c67018da03884a9f97cf6`.
- Anda **wajib** menjalankan staging run baru pada commit `main` terbaru dan menguji ulang APK hasil staging baru secara fisik sebelum menjalankan publication workflow.

---

## 5. Status & Langkah Berikutnya (`DONE / PENDING / NEXT`)

### DONE
- Root cause `SIGPIPE/141` pada step badging & seluruh early-exit pipe di workflow staging/publikasi telah diperbaiki tanpa melemahkan satu pun guard keamanan.
- Simulasi positif/negatif & uji beban `>512 KB` pada validator badging telah lulus 100%.

### PENDING (Untuk Founder)
1. **Pull Changes** dari AI Studio ke lokal lalu **Sync / Push** ke `main` di GitHub (`itsmecuya/DompetDetective`).
2. Pastikan **`Android Verify (Quota-Efficient)`** (`.github/workflows/android-verify.yml`) selesai **PASS** pada commit terbaru.
3. Jalankan **Staging Workflow Baru** (`.github/workflows/android-release.yml` di branch `main`).
4. **Unduh & install APK** dari artifact staging **terbaru** (verifikasi `SHA256SUMS.txt` & `apksigner`).
5. **Ulangi QA perangkat fisik** pada APK yang persis sama tersebut (tetap catat `DEV-39` sebagai `ACCEPTED NON-BLOCKING LIMITATION`, bukan `PASS`).
6. Baru jalankan **Publication Workflow** (`.github/workflows/android-release-publish.yml`) di branch `main` menggunakan **`staging_run_id` baru**, **`staging_artifact_id` baru**, **`qa_tested_apk_sha256` baru**, `qa_evidence_summary` lengkap, serta `device_qa_passed=true`, `accept_dev39_locale_limitation=true`, dan `publish_github_release=true`.

### NEXT (Pasca-Rilis `v2.0.0`)
- Investigasi dan perbaikan lokalisasi runtime Bahasa Indonesia (`DEV-39`) pada rilis penerus setelah `v2.0.0` resmi terbit.
