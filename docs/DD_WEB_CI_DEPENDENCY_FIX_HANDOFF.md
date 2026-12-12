# DD-WEB-CI-DEPENDENCY-FIX-HANDOFF

**Task ID:** `DD-WEB-CI-DEPENDENCY-FIX-001`  
**Repository:** `itsmecuya/DompetDetective`  
**Branch:** `main`  
**Previous Checkpoint Commit:** `3f271b4c22c680efdcaf613f01778402261a1864`  
**Reference Failed CI Run:** GitHub Actions Run `48858322745` (`Verify Android (API 36 Baseline)` PASS; `Verify Web & PWA (Lint, Tests & Build)` FAIL pada `Install Web Dependencies`)

---

## 1. Akar Masalah

1. Pada workflow `.github/workflows/android-verify.yml`, job `Verify Web & PWA (Lint, Tests & Build)` (`verify-web-pwa`) gagal di langkah `Install Web Dependencies` dengan error npm `ERESOLVE`.
2. Root `package.json` menetapkan `"esbuild": "^0.25.0"` di `devDependencies`, sedangkan:
   - `vite@8.4.2` (terpasang dari `"vite": "^8.3.0"`) mensyaratkan `peerOptional` `esbuild: "^0.27.0 || ^0.28.0"`.
   - `tsx@4.23.15` (terpasang dari `"tsx": "^4.21.0"`) mensyaratkan `esbuild: "~0.28.0"`.
3. Root repository belum memiliki `package-lock.json` dan CI masih menjalankan `npm install` alih-alih `npm ci`, sehingga resolusi dependency berjalan non-deterministik dan gagal pada pemeriksaan peer dependency `esbuild`.

---

## 2. File yang Dibuat / Diubah

1. `package.json` (diubah)
   - Mengubah `"esbuild": "^0.25.0"` menjadi `"esbuild": "^0.28.0"`.
   - Tidak mengubah atau menghapus dependency lain dan tidak melakukan upgrade massal.
2. `package-lock.json` (dibuat)
   - Lockfile npm deterministik (`lockfileVersion: 3`) yang dihasilkan dari `package.json` tanpa `--force` maupun `--legacy-peer-deps`.
3. `.github/workflows/android-verify.yml` (diubah)
   - Pada job `verify-web-pwa`, langkah `Install Web Dependencies` diubah dari `npm install --no-audit --no-fund` menjadi `npm ci --no-audit --no-fund`.
4. `docs/DD_WEB_CI_DEPENDENCY_FIX_HANDOFF.md` (dibuat)
   - Dokumen handoff untuk melacak perbaikan, hasil verifikasi, dan langkah lanjutan tanpa audit ulang.

Tidak ada perubahan pada kode Android, Room schema (`version = 1`), `applicationId` (`com.dompetdetective`), versi aplikasi (`2.0.0` / `versionCode 200`), signing, QRIS, updater, `DDENC2` backup, `.github/workflows/android-release.yml`, maupun `.github/workflows/android-release-publish.yml`.

---

## 3. Versi Dependency Final (`package.json` & `package-lock.json`)

| Package | Section | Spec (`package.json`) | Resolved (`package-lock.json`) |
| --- | --- | --- | --- |
| `esbuild` | `devDependencies` | `^0.28.0` | `0.28.2` |
| `vite` | `dependencies` | `^8.3.0` | `8.4.2` |
| `@vitejs/plugin-react` | `dependencies` | `^6.1.1` | `6.3.1` |
| `@tailwindcss/vite` | `dependencies` | `^4.3.3` | `4.3.5` |
| `tailwindcss` | `devDependencies` | `^4.3.3` | `4.3.5` |
| `vite-plugin-pwa` | `devDependencies` | `^2.0.0` | `2.0.0` |
| `tsx` | `devDependencies` | `^4.21.0` | `4.23.15` |
| `typescript` | `devDependencies` | `^7.0.2` | `7.0.2` |
| `react` | `dependencies` | `^19.0.1` | `19.3.1` |
| `react-dom` | `dependencies` | `^19.0.1` | `19.3.1` |
| `firebase` | `dependencies` | `^13.4.0` | `13.5.0` |
| `@firebase/eslint-plugin-security-rules` | `dependencies` | `^0.0.2` | `0.0.2` |
| `eslint` | `dependencies` | `^10.16.0` | `10.17.0` |
| `lucide-react` | `dependencies` | `^0.546.0` | `0.546.0` |
| `motion` | `dependencies` | `^12.23.24` | `12.43.0` |
| `dotenv` | `dependencies` | `^17.2.3` | `17.4.2` |
| `autoprefixer` | `devDependencies` | `^10.4.21` | `10.7.1` |
| `@types/node` | `devDependencies` | `^22.14.0` | `22.20.8` |
| `@types/react` | `devDependencies` | `^19.3.0` | `19.3.3` |
| `@types/react-dom` | `devDependencies` | `^19.3.0` | `19.3.3` |

---

## 4. Hasil Verifikasi Lokal Aktual

Seluruh perintah berikut dijalankan secara lokal pada instalasi bersih (`npm ci`) tanpa `--force` dan tanpa `--legacy-peer-deps`:

| Pemeriksaan | Perintah | Status | Catatan |
| --- | --- | --- | --- |
| Clean Dependency Install | `npm ci --no-audit --no-fund` | **PASS** | Exit code `0`, tidak ada `ERESOLVE` |
| TypeScript Lint | `npm run lint` (`tsc --noEmit`) | **PASS** | Exit code `0` |
| Firestore Rules Lint | `npx eslint firestore.rules` | **PASS** | Exit code `0` |
| Web Unit Tests | `find src -name '*.test.ts' \| sort \| xargs npx tsx --test` | **PASS** | `92/92` test lulus, `0` gagal |
| Production Web & PWA Build | `npm run build` (`vite build`) | **PASS** | Exit code `0`, menghasilkan bundle produksi & SW |
| PWA Artifacts Check | `test -f dist/manifest.webmanifest && test -f dist/sw.js` | **PASS** | Kedua file tersedia di `dist/` |

**Status Keseluruhan:**
- **Verifikasi Lokal Web & PWA:** **PASS**
- **Status GitHub Actions CI untuk perubahan ini:** **PENDING** (belum berjalan di GitHub karena perubahan di workspace masih harus disinkronkan dan di-push ke `itsmecuya/DompetDetective` branch `main`).
- **Status Kesiapan Release:** Belum dijalankan (menunggu CI hijau pada commit HEAD baru di `main`).

---

## 5. Pekerjaan yang Masih Tertunda

1. **Sinkronisasi ke GitHub (`main`):**
   - Lakukan **Pull Changes** dari workspace AI Studio lalu commit dan **Push** ke `itsmecuya/DompetDetective` branch `main` (`package.json`, `package-lock.json`, `.github/workflows/android-verify.yml`, `docs/DD_WEB_CI_DEPENDENCY_FIX_HANDOFF.md`).
2. **Verifikasi GitHub Actions CI pada HEAD Terbaru:**
   - Pastikan workflow `Android Verify (Quota-Efficient)` terpicu pada commit `main` terbaru dan **kedua** job (`Verify Android (API 36 Baseline)` dan `Verify Web & PWA (Lint, Tests & Build)`) berakhir dengan status `SUCCESS`.
3. **Proses Official Release (hanya setelah CI `main` PASS):**
   - Jalankan `android-release.yml` (staging build & signing).
   - Unduh staging artifact dan lakukan QA pada perangkat Android nyata; catat `staging_run_id`, `staging_artifact_id`, dan `apk_sha256`.
   - Jalankan `android-release-publish.yml` menggunakan bukti staging & QA tersebut (zero rebuild, zero re-signing).

---

## 6. Instruksi Melanjutkan Tanpa Audit Ulang

1. Mulai dari commit hasil sinkronisasi perbaikan ini di branch `main` (kelanjutan dari checkpoint `3f271b4c22c680efdcaf613f01778402261a1864`).
2. Jangan mengulang audit seluruh proyek, kode Android, Room schema, DDENC2 backup, QRIS, maupun workflow release gate yang sudah diverifikasi sebelumnya.
3. Periksa langsung status run `Android Verify (Quota-Efficient)` pada commit terbaru di GitHub Actions:
   - Jika job `Verify Android (API 36 Baseline)` dan `Verify Web & PWA (Lint, Tests & Build)` keduanya `SUCCESS`, lanjutkan ke tahap **Official Android Staging Release** (`.github/workflows/android-release.yml`).
   - Jika salah satu step gagal, fokus hanya pada log error aktual dari run tersebut.
