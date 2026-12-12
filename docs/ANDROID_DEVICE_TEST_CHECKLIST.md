# Android Real-Device Test Checklist — Dompet Detective

**Package ID:** `com.dompetdetective`  
**Target Version:** `2.0.0` (`versionCode = 200`)  
**SDK Baseline:** `minSdk = 26` (Android 8.0) · `compileSdk = 36` · `targetSdk = 36` (Android 16)  
**Pre-Test Build Gate:** Android CI API 36 **PASS** (`testDebugUnitTest` + `lintDebug`) · Web/PWA **PASS** · Prior Reference Staging Run `48962784063` / Artifact `16612146093` (QRIS & core features verified; `DEV-39` accepted as non-blocking known limitation for `v2.0.0`)  
**Device Execution Status:** **PENDING FINAL STAGING APK QA** *(Setiap artifact staging baru setelah sinkronisasi wajib diuji ulang pada perangkat fisik; jangan isi `PASS` sebelum diuji langsung pada APK staging target, dan jangan menandai `DEV-39` sebagai `PASS`.)*

---

## Informasi Sesi Pengujian (Diisi oleh Penguji)

| Field | Nilai |
|---|---|
| Perangkat & Model | *(mis. Redmi Note 8 Pro / Pixel 6 / Samsung Galaxy A54)* |
| Versi Android & API Level | *(mis. Android 13 API 33 / Android 16 API 36)* |
| Tipe Build yang Diuji | `[ ] Debug APK (lokal)`  `[ ] Signed Release APK (lokal)` |
| Bahasa Sistem & Mode Tampilan | *(mis. `id-ID` / `en-US` / `ar`, Light / Dark, Gesture Nav)* |
| Tanggal & Penguji | |

> **Aturan Status:** Tandai setiap skenario dengan salah satu:
> - `[x] PASS` — Perilaku aktual sesuai ekspektasi tanpa error/crash di UI maupun `logcat`.
> - `[x] FAIL` — Perilaku menyimpang, UI rusak, data tidak konsisten, atau muncul exception/crash (wajib lampirkan bukti sesuai **Bagian 13**). **Setiap `FAIL` di luar pengecualian tertulis memblokir publikasi rilis.**
> - `[x] BLOCKED` — Pengujian tidak dapat dijalankan pada sesi ini beserta alasan spesifik (mis. OS di bawah API 33 untuk runtime prompt `POST_NOTIFICATIONS`).
> - `[x] ACCEPTED NON-BLOCKING LIMITATION` — Keterbatasan yang tidak memenuhi perilaku penuh **tetapi secara eksplisit disetujui Founder sebagai non-blocking** pada rilis target (untuk `v2.0.0`, **hanya berlaku untuk `DEV-39`**). **Dilarang menandai item ini sebagai `PASS`**, dan **tidak boleh dipakai untuk meloloskan kegagalan kritis lain** (keamanan, instalasi/Play Protect, QRIS, backup/restore `DDENC2`, Room, atau crash/`logcat`).

---

## 1. Instalasi dan Pembukaan Aplikasi

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-01** | Pasang APK hasil build lokal ke perangkat Android asli (untuk Signed Release APK: lakukan sideload normal melalui File Manager dengan Google Play Protect aktif, selain uji via `adb install`). | Paket `com.dompetdetective` terpasang tanpa error signature/conflict; Play Protect tidak memblokir atau melaporkan peringatan malware; ikon adaptif Navy/Gold/Cyan dan nama **Dompet Detective** tampil rapi di launcher (circle/squircle/rounded square). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-02** | Buka aplikasi (cold start) dan tunggu hingga layar pertama selesai dimuat. | Aplikasi terbuka mulus tanpa freeze/ANR/crash; database Room (`dompet_detective_vault.db`, v1) dan DataStore siap pakai; pada instalasi baru tampil layar Onboarding. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-03** | Tutup penuh aplikasi dari Recents (*swipe away*), lalu buka kembali dari launcher dan dari Launcher Shortcut (tekan tahan ikon aplikasi -> **Add Expense** / **Add Income**). | Cold relaunch stabil; shortcut langsung membuka dialog transaksi sesuai tipe (`expense` atau `income`) tanpa crash. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 2. Onboarding dan App Lock

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-04** | Pada layar Onboarding (`OnboardingScreen`), uji pemilihan bahasa (`Auto` / manual), isi **Nickname**, pilih salah satu Experience Mode (**Junior** / **Teen** / **Pro**), buka keyboard lunak, lalu selesaikan Onboarding. | Layout Edge-to-Edge (`safeDrawing` + `imePadding`) tidak tertutup status bar, gesture bar, atau keyboard; nickname & mode tersimpan dan masuk ke tab **Home**. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-05** | Periksa banner data demo awal di **Home** (`demoActive`), verifikasi data sampel tampil, lalu ketuk **Clear Demo Data** (atau di **Profile -> Privacy Controls**). | Banner dan transaksi demo terhapus bersih tanpa merusak transaksi riil yang dibuat pengguna. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-06** | Buka **Profile -> App Lock & Privacy Mask**, buat PIN 4–6 digit, lalu tekan Home/Recents untuk memindahkan aplikasi ke background (`ON_STOP`), kemudian buka aplikasi kembali. | Saat aplikasi kembali ke foreground, layar terkunci otomatis dengan overlay **App Lock** (`PinLockEngine`); tombol Back sistem tidak dapat mem-bypass layar kunci. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-07** | Masukkan PIN salah pada layar **App Lock**, lalu masukkan PIN yang benar. Uji juga tombol **Disable PIN** di **Profile**. | PIN salah menampilkan pesan error dan menjaga vault tetap terkunci; PIN benar membuka vault ke state aplikasi sebelumnya; menonaktifkan PIN mengembalikan pembukaan tanpa kunci. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 3. Tambah, Edit, Hapus Transaksi (dan OCR Struk Offline)

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-08** | Ketuk FAB `+` (atau tombol cepat **+ Income** / **+ Expense** di **Home**/**Wallet**), masukkan nominal > 0, pilih kategori, pilih wallet, tanggal (`YYYY-MM-DD`), status **Needs/Wants**, catatan, lalu simpan. | Transaksi langsung muncul di **Wallet -> Transactions**, saldo total & saldo wallet terbarui akurat, dan streak harian bertambah maksimal 1x per hari kalender lokal. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-09** | Uji input tidak valid pada dialog transaksi (nominal `0` / kosong / non-angka atau format tanggal invalid) lalu ketuk Simpan. | Validasi UI menolak penyimpanan dan menampilkan pesan error yang jelas tanpa crash atau mutasi saldo/streak. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-10** | Buka **Wallet -> Transactions**, ketuk **Edit** pada transaksi hari sebelumnya, ubah nominal & kategori, lalu simpan. | Perubahan nominal/kategori/catatan langsung memperbarui saldo dan ringkasan periode; `createdAtIso` dan streak harian tidak bertambah dari aktivitas edit. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-11** | Ketuk **Delete** pada transaksi percobaan di **Wallet -> Transactions**. | Transaksi hilang permanen dari daftar dan SQLite Room; saldo terhitung ulang akurat dan streak tidak ikut bertambah atau rusak. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-12** | Pada `TransactionDialog`, ketuk **Scan Receipt** -> pilih foto struk dari **Gallery** (dan coba **Take Photo** dengan kamera) pada struk ritel (mis. Indomaret/Alfamart) atau struk F&B (coffee shop/warteg). | ML Kit Text Recognition berjalan **offline** mengisi draft nominal, tanggal, merchant, dan kategori (`Shopping` untuk struk minimarket meski ada item `roti`/`kopi`) untuk **review manual pengguna** sebelum ketuk Simpan (tidak auto-save). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 4. Saldo, Anggaran, dan Kategori

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-13** | Di **Wallet -> Transactions**, buat wallet tambahan (mis. `E-Wallet`) dengan saldo awal, lalu lakukan **Transfer** dari `Main Wallet` ke wallet baru tersebut. | Saldo masing-masing wallet dan total saldo gabungan konsisten (`total` tidak menggandakan nilai transfer); riwayat transfer tercatat pada daftar **Recent Transfers**; filter chip per wallet menampilkan transaksi & saldo wallet tersebut. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-14** | Uji filter periode (`Today`, `Week`, `Month`, `All`), filter tipe (`All`, `Income`, `Expense`), dan kolom pencarian berdasarkan catatan/nama kategori terlokalisasi. | Ringkasan pemasukan/pengeluaran dan daftar transaksi terfilter secara akurat dan real-time. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-15** | Buka **Wallet -> Budgets**, pilih kategori pengeluaran (mis. `Snacks & Drinks`), atur batas bulanan Rp 100.000, lalu tambahkan pengeluaran kategori tersebut di bawah limit dan satu lagi hingga melewati limit. | Progress bar anggaran terisi proporsional, status sisa anggaran berubah menjadi indikator over-limit (warna error + selisih) saat total bulan berjalan melampaui batas. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-16** | Ketuk ikon mata (**Privacy Mask**) pada TopAppBar (atau switch di **Profile**) dan verifikasi seluruh nominal di **Home**, **Wallet**, **Investigate**, dan **Profile**. | Seluruh nominal saldo, pemasukan, pengeluaran, dan budget tersamarkan aman secara konsisten; menonaktifkan mask mengembalikan angka asli tanpa kehilangan data. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 5. Safe-to-Spend dan Survival Mode *(Cakupan Lintas Platform)*

> **Catatan Implementasi Aktual:**
> - Pada **Android Native (`com.dompetdetective`)**, kontrol kehati-hatian belanja harian tersedia melalui **Home** (saldo saat ini + pemasukan/pengeluaran hari ini + grafik 7 hari), **Wallet -> Budgets** (batas kategori bulanan & indikator over-limit), **Investigate -> Cooling Vault** (jeda belanja impulsif 24–72 jam), dan **Investigate -> Time Machine** (simulasi target tabungan harian). Tidak ada kartu *Safe-to-Spend* atau toggle *Survival Mode* terpisah di UI native Android.
> - Mesin penuh **`computeSafeToSpend`** dan **`evaluateSurvivalMode`** berjalan di **Web/PWA Companion** (`HomeDashboard.tsx`), yang dapat sekaligus diverifikasi di browser Android / PWA terpasang pada perangkat yang sama.

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-17** | *(Android Native)* Buka **Investigate -> Cooling Vault**, tambahkan barang keinginan dengan timer (24/48/72 jam), lalu uji **Skip & Save to Goal** serta **Buy Anyway** setelah cooldown selesai. | Item Cooling Vault tampil dengan status countdown; *Skip* mencatat dana terselamatkan dan dapat menyetor ke target tabungan; *Buy Anyway* membuka `TransactionDialog` pre-filled untuk review manual sebelum disimpan. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-18** | *(Android Native)* Buka **Investigate -> Savings Goals** & **Time Machine**, buat target tabungan lalu uji simulasi nominal harian pada **Time Machine**. | Progres target (%) dan estimasi jumlah hari / tanggal tercapai (Gentle / Steady / Turbo) dihitung akurat. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-19** | *(Opsional Web/PWA di Browser Android)* Buka Web/PWA Dompet Detective, cek kartu **Safe-to-Spend Today** dan aktifkan **Survival Mode** (atau saat kas menipis), lalu buka modal tambah pengeluaran **Wants**. | Batas aman harian (`Safe-to-Spend`), komitmen tagihan, dan banner/saran **Survival Mode** muncul non-blocking tanpa memblokir pencatatan transaksi. *(Tandai `BLOCKED` jika hanya APK native yang diuji tanpa URL Web/PWA.)* | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 6. Case Report dan Suspicious Detector

> **Catatan Implementasi Aktual:**
> - Pada **Android Native**, deteksi anomali & temuan otomatis dijalankan oleh `MysteryEngine` pada **Home -> Latest Investigation** dan **Investigate -> Mysteries** (`largest category`, `frequent category >= 2 tx`, `small leaks <= Rp 35.000`, `unusual spike >= 2x median`, dan `Needs vs Wants balance`).
> - Pada **Web/PWA Companion**, tersedia engine lanjutan **Detective A–H** termasuk **Case Report (Identity A)** dan **Suspicious Detector MAD/duplicate/late-night (Identity B)**.

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-20** | *(Android Native — `MysteryEngine`)* Tambahkan minimal 3 transaksi pengeluaran pada **Wallet**, termasuk 2 pengeluaran kecil (`<= Rp 35.000`) dan 1 pengeluaran besar (`>= 2x` median), lalu buka **Home -> Latest Investigation** dan **Investigate -> Mysteries**. | Kasus terdeteksi otomatis secara offline: kategori terbesar, kategori tersering, kebocoran kecil (`case-small-leaks`), lonjakan tidak wajar (`case-spike-*` dengan severity ALERT), dan rasio Needs vs Wants. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-21** | Pada salah satu kasus di **Investigate -> Mysteries**, ketuk **Solve Case** (atau selesaikan misi terkait di tab **Missions**). | Kasus ditandai *Solved*, XP bertambah **tepat 1x** (claim ganda ditolak oleh `MissionClaimGuard`), dan streak tidak ikut bertambah secara keliru. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-22** | *(Opsional Web/PWA di Browser Android)* Uji transaksi duplikat/outlier di Web/PWA lalu buka panel **Case Report** & **Suspicious Detector**. | Temuan anomali duplikat, jam malam, micro-burst, dan outlier MAD tampil konsisten dengan data transaksi lokal. *(Tandai `BLOCKED` jika hanya APK native yang diuji.)* | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 7. Backup, Restore, dan Validasi Data

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-23** | Buka **Profile -> Offline JSON Backup & Restore**, ketuk **Export JSON Backup** dengan opsi enkripsi **ON** (`DDENC2`, passphrase kuat), simpan file `.json` melalui Storage Access Framework, lalu ulangi ekspor versi plain JSON (SHA-256). | File `.json` tersimpan ke lokasi pilihan pengguna tanpa crash; label *Last backup* terbarui; catatan ekspor tampil di Snackbar. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-24** | Ketuk **Restore JSON Backup**, pilih file terenkripsi `DDENC2`, masukkan **passphrase salah**, lalu ulangi dengan **passphrase benar** dan tinjau dialog pratinjau (**Merge** vs **Replace**). | Passphrase salah ditolak dengan pesan error yang aman tanpa mengubah data Room; passphrase benar menampilkan pratinjau jumlah transaksi/wallet/goal/budget/debt dengan akurat. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-25** | Uji **Restore JSON Backup** pada file invalid/rusak: (a) file teks kosong / JSON rusak, dan (b) file plain JSON valid yang salah satu nominal transaksinya diubah manual sehingga SHA-256 tidak cocok. | Kedua file ditolak oleh `BackupSchemaValidator` (`EMPTY_FILE` / `INVALID_JSON` / `CHECKSUM_FAILED`); data dan saldo Room sebelumnya tetap utuh 100%. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-26** | Lakukan **Restore (Replace)** dengan snapshot valid yang datanya berbeda, lalu ketuk **Rollback Last Restore** (`PreRestoreSnapshotStore`) di **Profile**. | Data sebelum restore (transaksi, wallet, budget, debt, goal, dan progress) pulih kembali persis seperti sebelum restore dijalankan. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-27** | Ketuk **Export CSV** di **Profile**, buka file `.csv` yang dihasilkan, lalu periksa kolom & isinya. | CSV valid (`Date,Type,CategoryKey,Amount_IDR,Needs_Or_Wants,Note`), karakter kutip ter-escape aman, dan ID internal perangkat/database tidak bocor. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 8. Mode Offline dan Pemulihan Koneksi

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-28** | Aktifkan **Airplane Mode** (Wi-Fi & data seluler OFF), lalu tutup & buka kembali aplikasi dan jalankan tambah/edit/hapus transaksi, OCR struk foto lokal, Cooling Vault, Backup/Restore lokal, dan `Check Reminders Now`. | Seluruh fitur inti offline berfungsi normal tanpa error jaringan yang memblokir atau menyebabkan crash; pemeriksaan update latar belakang gagal secara senyap (`NO_RELEASES`/`ERROR` ditangani aman). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-29** | Saat masih **Airplane Mode**, buka **Profile -> About Dompet Detective -> Check for Updates**. | UI menampilkan status gagal/offline yang informatif tanpa crash atau hang. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-30** | Matikan **Airplane Mode** hingga koneksi pulih, lalu ketuk ulang **Check for Updates** di **About**. | Endpoint GitHub Releases (`https://api.github.com/repos/itsmecuya/DompetDetective/releases/latest`) terhubung lewat HTTPS (`usesCleartextTraffic=false`) dan merespons bersih (`NO_RELEASES` / `UP_TO_DATE` / `UPDATE_AVAILABLE`). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 9. Reminder dan Notifikasi

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-31** | Di **Wallet -> Debts**, tambahkan utang (`debt`) dengan tanggal jatuh tempo hari ini atau lewat jatuh tempo (`YYYY-MM-DD`); aktifkan **Smart Reminders** di **Profile** (pilih jam terdekat), lalu ketuk **Check Reminders Now**. | Channel `dompet_local_reminders` terbuat di Android Settings; notifikasi utang tampil di status bar; mengetuk notifikasi langsung membuka tab **Wallet**. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-32** | Uji reminder **Cooling Vault** (item yang sudah melewati masa cooldown) dan **Daily Reminder** (saat belum ada transaksi hari ini) melalui `Check Reminders Now` / WorkManager. | Ketuk notifikasi Cooling Vault mengarahkan tepat ke **Investigate -> Subtab Cooling Vault** (`subTab = 3`); ketuk Daily Reminder membuka **Home**; tidak mengirim spam duplikat pada hari yang sama. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-33** | Jika rilis baru tersedia dari GitHub Releases (`UPDATE_AVAILABLE`), verifikasi notifikasi update (`dompet_app_updates`) dan tombol **Later** snooze. | Notifikasi update hanya dikirim 1x per versi (tidak spam saat reopen), dan mengetuknya membuka `ReleaseDetailDialog`. *(Tandai `BLOCKED` jika belum ada rilis tag > `2.0.0` di GitHub Releases.)* | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 10. Permission Android dan Penolakan Izin

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-34** | *(Android 13+ / API 33+)* Pada kondisi izin notifikasi belum diberikan, aktifkan switch **Smart Reminders** di **Profile** dan pilih **Deny / Tolak** pada dialog izin `POST_NOTIFICATIONS`. | Aplikasi menampilkan notice penolakan izin (`reminders_permission_denied_notice`), menjaga switch reminder tetap OFF, tidak memicu `SecurityException` atau crash di `DompetReminderWorker` / `UpdateNotificationManager`, dan tidak menandai reminder terkirim. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-35** | Berikan izin `POST_NOTIFICATIONS`, lalu matikan toggle notifikasi sistem untuk **Dompet Detective** di **Settings -> Apps -> Notifications**, kemudian ketuk **Check Reminders Now**. | `areNotificationsEnabled()` mendeteksi status mati secara aman; aplikasi tidak crash dan tidak menandai status reminder terkirim (`shouldRecordReminderDelivered == false`). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-36** | Pada dialog transaksi -> **Scan Receipt -> Take Photo**, tolak izin Kamera (jika diminta sistem), lalu coba pilih gambar melalui **Pick Photo (Photo Picker)**. | Penolakan kamera tidak membuat aplikasi crash; Photo Picker tetap berjalan normal tanpa meminta izin penyimpanan luas (`READ_EXTERNAL_STORAGE` / `MANAGE_EXTERNAL_STORAGE`). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-37** | Buka **Android Settings -> Apps -> Dompet Detective -> Permissions** (dan periksa info izin paket). | Hanya izin yang sah yang terdaftar (`INTERNET`, `POST_NOTIFICATIONS`, dan pada build GitHub APK `REQUEST_INSTALL_PACKAGES`); tidak ada izin sensitif seperti SMS, Lokasi, Aksesibilitas, Overlay, atau Notification Listener. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 11. Responsif UI, Navigasi, Widget, dan QRIS

| ID | Langkah Pengujian | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-38** | Jelajahi seluruh 5 tab bawah (**Home**, **Wallet**, **Investigate**, **Missions**, **Profile**), **About Dompet Detective**, dan **Support Development** dalam **Light Mode** dan **Dark Mode**, serta uji tombol **Back / Predictive Back** dan rotasi layar / multi-window. | Tidak ada teks terpotong/overlap, tidak ada elemen tertutup NavigationBar/StatusBar, kontras Light & Dark terbaca jelas, dan tombol Back mengembalikan subscreen ke halaman utama secara wajar. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-39** | Di **Profile**, ganti bahasa ke **Bahasa Indonesia**, **English**, dan **العربية (Arabic RTL)** lalu navigasi ke **Home**, **Wallet**, dan **About**. | Arah tata letak berpindah rapi ke RTL untuk bahasa Arab (`LocalLayoutDirection`), label tombol/kategori terlokalisasi tanpa key mentah yang bocor, dan format nominal/tanggal menyesuaikan locale.<br>**Pengecualian Resmi `v2.0.0` (Known Limitation):** Opsi **Bahasa Indonesia** tampil, tetapi saat dipilih UI tetap menampilkan Bahasa Inggris. Founder menerima **Bahasa Inggris** sebagai bahasa UI rilis `v2.0.0` dan menetapkan **DEV-39** sebagai **`ACCEPTED NON-BLOCKING LIMITATION`** (perbaikan dijadwalkan pasca-rilis tanpa janji tanggal). **Wajib dicatat sebagai `ACCEPTED NON-BLOCKING LIMITATION` — JANGAN tandai `PASS`.** | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` `[ ] ACCEPTED NON-BLOCKING LIMITATION` |
| **DEV-40** | Tambahkan widget **Dompet Detective** (`DompetGlanceWidget`) ke Home Screen perangkat, lalu tambah/hapus transaksi di aplikasi dan ketuk tombol refresh/quick-add pada widget. | Widget menampilkan saldo terbaru (atau tersamarkan jika Privacy Mask aktif) dan pengeluaran hari ini; mengetuk quick action membuka aplikasi ke dialog transaksi yang sesuai. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-41** | Buka **Profile -> Support via QRIS** (atau **About** -> Support QRIS) untuk membuka `QrisViewerDialog`; uji pinch-to-zoom, pan, tombol zoom/reset, Share QRIS, dan Save to Gallery. | Gambar `qris_papsky.jpg` (`PapSky` / `SURYA ALFARIZKY` / `ID1022193763185`) tampil tajam, tidak tertutup system bars, dan aksi Save/Share berjalan bersih tanpa crash. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 12. Pemeriksaan Logcat untuk Crash

Jalankan pemantauan `adb logcat` dari komputer host selama seluruh skenario **DEV-01** s.d. **DEV-41** berlangsung (bersihkan buffer sebelum memulai sesi uji):

```bash
adb logcat -c
adb logcat -v threadtime *:E AndroidRuntime:E ActivityManager:W SQLiteDatabase:W DompetDetective:V
```

Untuk menyaring log khusus proses aplikasi beserta crash/ANR lintas tag:

```bash
adb logcat -v threadtime | grep -E "com\.dompetdetective|FATAL EXCEPTION|AndroidRuntime|SecurityException|SQLiteException|ANR in"
```

*(Windows PowerShell:)*

```powershell
adb logcat -v threadtime | Select-String -Pattern "com\.dompetdetective|FATAL EXCEPTION|AndroidRuntime|SecurityException|SQLiteException|ANR in"
```

| ID | Kriteria Pemeriksaan Logcat | Hasil yang Diharapkan | Status |
|---|---|---|---|
| **DEV-42** | Periksa seluruh output `logcat` setelah menyelesaikan skenario **DEV-01** s.d. **DEV-41**. | **Nol** `FATAL EXCEPTION`, **nol** `UncaughtException` di `AndroidRuntime`, **nol** `ANR in com.dompetdetective`, **nol** `SQLiteException` / error migrasi Room, dan **nol** `SecurityException` tak tertangani (termasuk saat izin notifikasi/kamera ditolak). | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |
| **DEV-43** | Periksa `logcat` terkait kebocoran data sensitif selama alur App Lock, Backup `DDENC2`, dan Transaksi. | **Nol** log yang mencetak PIN pengguna, passphrase backup `DDENC2`, raw isi transaksi pengguna, maupun secret/token apa pun. | `[ ] PASS` `[ ] FAIL` `[ ] BLOCKED` |

---

## 13. Prosedur Pengumpulan Bukti Jika Pengujian Gagal

Jika **minimal satu** item bernilai **FAIL** (di luar pengecualian tertulis resmi **`ACCEPTED NON-BLOCKING LIMITATION`**, yang untuk `v2.0.0` **hanya berlaku bagi `DEV-39`**), hentikan klaim lulus rilis, blokir publikasi, dan kumpulkan paket bukti dengan kode unik **`DD-FAIL-<ID>-YYYYMMDD-HHMM`** (contoh: `DD-FAIL-DEV-24-20261212-1430`):

1. **Catat Konteks Lingkungan:**
   - Model perangkat, versi Android & API level, tipe build (Debug / Signed Release), bahasa aktif, status koneksi (Online / Airplane Mode), dan `versionCode`/`versionName` (`200` / `2.0.0`).
2. **Dokumentasikan Langkah Reproduksi:**
   - Kondisi awal data (apakah fresh install, mode demo, atau restore backup) dan urutan klik langkah demi langkah hingga kegagalan muncul, beserta perbandingan *Expected* vs *Actual*.
3. **Ambil Bukti Visual:**
   - Screenshot atau screen recording saat bug/error terjadi (tutup atau blur informasi pribadi/keuangan sensitif apabila menggunakan data nyata).
4. **Simpan Logcat & Bugreport Segera Setelah Error Muncul:**
   ```bash
   adb logcat -d -v threadtime > evidence/DD-FAIL-<ID>-logcat.txt
   adb shell dumpsys package com.dompetdetective > evidence/DD-FAIL-<ID>-package.txt
   ```
   Untuk crash/ANR berat atau masalah izin sistem/Play Protect:
   ```bash
   adb bugreport evidence/DD-FAIL-<ID>-bugreport.zip
   ```
5. **Validasi Privasi Bukti Sebelum Dibagikan:**
   - Pastikan bukti log/screenshot **tidak** mengandung PIN, passphrase backup, keystore, atau data pribadi pengguna.
6. **Tindak Lanjut:**
   - Catat temuan sebagai blocker pada `DD_EXECUTION_CHECKPOINT.md` dan perbaiki akar masalah sebelum mengulang verifikasi di perangkat.
