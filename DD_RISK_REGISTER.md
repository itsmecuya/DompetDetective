# DD_RISK_REGISTER — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Scope:** Risiko Teknis, Keamanan & Privasi, Batasan Kuota Free-Tier (Google Drive / Firebase Spark / OAuth Verification), Risiko Regresi & Offline Edge Cases.

---

## 1. Risk Matrix (Ranked by Severity × Likelihood)

| Risk ID | Kategori | Deskripsi Risiko (Kondisi Nyata) | Severity | Likelihood | Dampak | Strategi Mitigasi Konkret |
|---|---|---|---|---|---|---|
| **R-01** | **Security & OAuth Verification** | `src/firebase.ts` saat ini meminta **13 scope** termasuk `https://www.googleapis.com/auth/drive` penuh. Google Cloud OAuth App Verification menolak atau memberi layar *"Unverified App"* untuk scope `drive` tanpa audit keamanan CASA Tier-2 berbayar! | **CRITICAL** | **HIGH** | Pengguna tidak bisa login Drive di produksi / biaya verifikasi melanggar Rp0. | **P0 (`DD-F083`):** Hapus 11 scope berlebih, gunakan **`drive.appdata`** (atau `drive.file` yang jauh lebih ringan syarat verifikasinya) dan pisahkan consent login vs Drive sync. |
| **R-02** | **Security & Privacy** | Backup JSON Web & Android saat ini masih **plaintext** (SHA-256 hanya cek integritas). Jika file SAF/Drive bocor, seluruh riwayat keuangan terbaca. | **HIGH** | **MEDIUM** | Kebocoran data finansial sensitif pengguna & ketidakcocokan klaim "Encrypted". | **P0 (`DD-F085`):** Implementasikan enkripsi **AES-256-GCM + PBKDF2-HMAC-SHA256** (`DDENC2`) dengan Recovery Key offline. |
| **R-03** | **Data Loss / Resurrection** | Tidak adanya `deletedAtIso` tombstones membuat item yang dihapus di Device A hidup kembali saat sinkronisasi dua arah dengan Device B. | **HIGH** | **HIGH** | Saldo menjadi salah setelah menghapus transaksi salah atau duplikat. | **P0 (`DD-F084`):** Tambahkan `updatedAtIso` & `deletedAtIso` tombstones pada Vault Schema v2 dan retensi 90 hari di sync engine. |
| **R-04** | **Data Integrity / Race** | `DriveBackupPanel.tsx` menghitung `applyVaultMerge` dua kali (sebelum dan sesudah `await updateDriveBackup`), dan Android `BackupSchemaValidator` membuang `!isDemo` & `missions` serta memakai format inkompatibel dengan Web. | **HIGH** | **MEDIUM** | Data yang diupload ke cloud berbeda dari state lokal saat ada mutasi cepat; restore Android menghilangkan progres misi. | **P0 (`DD-P0-03`, `DD-P0-04`):** Lock UI/state snapshot tunggal saat sync + sertakan `missions` & kompatibilitas v1->v2 penuh. |
| **R-05** | **Browser Quota Overflow** | `src/storage/localDb.ts` menyimpan duplikat full state & pre-restore snapshot di `window.localStorage` (batas keras ~5MB). | **MEDIUM** | **MEDIUM** | `QuotaExceededError` membuat pengguna Web jangka panjang gagal menyimpan transaksi baru. | **P0 (`DD-F112`):** Simpan state & snapshot murni di IndexedDB; `localStorage` hanya untuk preferensi ringan (<5KB). |
| **R-06** | **Toolchain & Device Gap** | Kontainer development saat ini tidak memiliki JDK 17 / Gradle / Android SDK, dan file `qris_papsky.jpg` belum berada di workspace kontainer. | **HIGH** | **HIGH** | APK Android & JUnit 4 tidak teruji runtime sebelum rilis ke Redmi Note 8 Pro. | **P0 (`DD-F113`):** Wajib jalankan `./gradlew testDebugUnitTest lintDebug assembleDebug` & verifikasi asset QRIS di mesin Windows sebelum merge/tag rilis. |
| **R-07** | **Gamification Integrity** | Di Web (`App.tsx`) user dapat mengklaim XP misi yang belum selesai; `streakDays` tidak bertambah otomatis; threshold level XP Android vs Web berbeda. | **MEDIUM** | **HIGH** | XP & badge kehilangan makna motivasi dan tidak konsisten antar perangkat. | **P0 (`DD-F111`, `DD-F114`):** Validasi `m.completed` sebelum klaim di ViewModel/App, aktifkan auto-streak, dan satukan tabel XP. |
| **R-08** | **Room Schema Migration Crash** | Penambahan tabel/kolom pada Fase 0–4 berisiko `IllegalStateException` Room jika skema/migrasi tidak cocok. | **CRITICAL** | **LOW** (jika terkelola) | App crash saat startup setelah update APK, berisiko kehilangan data. | Selalu set `exportSchema = true` untuk history schema, tulis `Migration(N, N+1)` eksplisit + `MigrationTestHelper` JUnit, **jangan pernah pakai `fallbackToDestructiveMigration()`**. |
| **R-09** | **Play Store Policy Violation** | Fitur otomatisasi (mis. pembacaan SMS transaksi) dapat memicu penolakan Play Store atau penangguhan akun. | **CRITICAL** | **LOW** (sudah diblok) | App ditolak/dihapus dari Play Store. | Jangan pernah tambah `READ_SMS`; gunakan impor CSV manual lokal (`DD-F043`) & OCR foto struk via SAF/Kamera opt-in (`DD-F044`). |
| **R-10** | **False-Positive Detective Alerts** | Suspicious Detector atau Survival Mode yang terlalu sensitif saat transaksi sedikit dapat membuat pengguna panik atau kesal. | **MEDIUM** | **MEDIUM** | Pengguna mematikan/meninggalkan fitur Detektif. | Wajib syarat sampel minimum (>= 5 tx kategori / >= 14 hari DNA), bahasa non-judgmental, dan tombol persisten **"Tandai Wajar (Dismiss)"**. |
| **R-11** | **Passphrase Loss on Encrypted Backup** | Enkripsi zero-knowledge AES-256-GCM berarti developer tidak bisa mereset password file Drive pengguna jika mereka lupa. | **HIGH** | **MEDIUM** | File backup cloud tidak bisa dipulihkan pada HP baru. | Tampilkan layar wajib simpan **Recovery Key / Passphrase Hint** saat mengaktifkan enkripsi, dan biarkan data lokal tetap aman. |
| **R-12** | **Cost Trap / Free-Tier Exceedance** | Menambah Firebase Cloud Functions (butuh Blaze plan), backend AI berbayar, atau menyimpan transaksi di Firestore akan memicu tagihan kartu kredit pribadi. | **HIGH** | **LOW** | Melanggar mandat biaya operasional **Rp0**. | Terapkan batas keras: 0 financial data di Firestore, 0 Cloud Functions berbayar, 0 API key berbayar di app; seluruh analitik berjalan di perangkat pengguna. |

---

## 2. Analisis Kuota Free-Tier & Keberlanjutan Rp0

| Layanan | Paket | Batas Kuota Gratis | Pemakaian Dompet Detective | Aman Hingga Skala |
|---|---|---|---|---|
| **Room SQLite / IndexedDB** | Lokal Perangkat | Kapasitas disk perangkat (IDB umumnya 50MB–ratusan MB) | 10.000 transaksi ~ 3–5 MB | Tidak terbatas per user (Rp0) |
| **Google Drive (`drive.appdata` / `drive.file`)** | Kuota Drive Pribadi User | 15 GB per akun Google pengguna (API quota 12.000 req/menit project-wide Google Drive API default, gratis) | 1 file vault ~ 50KB–2MB per sync manual | Ratusan ribu MAU gratis selama sync dipicu manual / terjadwal wajar (bukan polling tiap detik) |
| **Firebase Auth** | Spark (Gratis) | Google Sign-In gratis hingga 50.000 MAU (Identity Platform limits) | Hanya dipakai jika user mengaktifkan cloud sync / admin | 50.000 MAU gratis (Rp0) |
| **Firebase Firestore** | Spark (Gratis) | 1 GiB storage, 50k reads/day, 20k writes/day, 20k deletes/day | Hanya `announcements`, `feedbackReports`, `driveBackupsMeta`, `users/{uid}` | Aman bila Web client membaca `announcements` dengan cache lokal/TTL (>= 6 jam) & tidak polling realtime listener berlebihan |
| **GitHub Pages / Cloudflare Pages / Vercel Hobby** | Static Web Hosting Gratis | Bandwidth 100GB+/bulan | Host companion SPA statis tanpa server Node.js | Ribuan pengguna aktif/bulan (Rp0) |
| **On-Device ML Kit OCR / PDF / WorkManager** | Android Built-in / Unbundled | Gratis 100% di perangkat | Dipakai saat scan struk / ekspor laporan | Tidak terbatas (Rp0) |

---

## 3. Operational Guardrails (Agar Tetap Rp0 Saat Tumbuh)
1. **Firestore Read Budgeting:** Jangan pasang `onSnapshot` permanen untuk koleksi `announcements` atau `driveBackupsMeta`; gunakan one-shot `getDocs` + cache memori/IDB TTL minimal 6 jam agar 50.000 reads/day Spark tidak cepat habis.
2. **Drive Sync Throttling:** Terapkan debounce & manual/daily schedule (maksimal 1 auto-sync per perubahan bermakna / 24 jam) agar kuota Google Drive API tidak terbebani.
3. **Zero Unverified Telemetry:** Jangan aktifkan `UserStatsStubCard` dengan penulisan event per-klik ke Firestore (itu akan menghabiskan 20.000 writes/day Spark dalam hitungan jam!). Jika kelak butuh statistik Founder, gunakan hanya ping mingguan/bulanan opt-in ke counter teragregasi atau tetap berbasis feedback sukarela pengguna.
