# DD_P0_IMPLEMENTATION_READINESS — Dompet Detective

**Task ID:** `DD-P0-01`  
**Phase:** Fase 0 — Implementation Readiness & Safe Execution Audit  
**Mode:** Audit & Planning Only (**Zero source code, schema, dependency, or asset changes made**)  
**Audit Date:** 2026-12-08  

---

## 1. Executive Verdict

**Status Kesiapan Fase 0: SIAP DIEKSEKUSI SECARA BERTAHAP & TERISOLASI** — dengan **4 koreksi penting** terhadap asumsi strategi awal yang berhasil diverifikasi langsung di source code aktual.

### Ringkasan Kondisi Baseline Terverifikasi
| Komponen | Hasil Verifikasi Aktual | Status |
|---|---|---|
| **Web TypeScript (`npm run lint` / `tsc --noEmit`)** | Lulus tanpa error (`exit 0`) | Terverifikasi |
| **Web Unit Tests (`npx tsx --test src/**/*.test.ts`)** | **36 / 36 lulus** (`1.44s`) | Terverifikasi |
| **Git Repository / Snapshot History** | Workspace container **bukan git repository** (tidak ada `.git`) | Wajib backup manual sebelum edit |
| **Android Gradle Build / JUnit (`./gradlew`)** | Tidak dapat dieksekusi di container ini (tidak ada JDK 17 / Android SDK); 6 file JUnit 4 ada di disk (`android/app/src/test/`) | Blocked di container — wajib verifikasi di Windows lokal |

---

## 2. Audit Mendalam 10 Area Prioritas (Verified vs Prior Assumptions)

Setiap temuan di bawah diverifikasi langsung dari source code terbaru per tanggal audit.

### Prioritas 1 — Web Mission Claim Guard
- **Status Temuan:** **TERKONFIRMASI (Bug Aktif)**
- **Bukti Source Code Aktual:**
  - `src/App.tsx:537-558` (`handleClaimMission`): kondisi klaim hanya memeriksa `if (m.id === missionId && !m.claimed)` tanpa memeriksa `m.completed`. Ketika dipanggil pada misi yang belum selesai, handler memaksa `progressCount: m.targetCount, completed: true, claimed: true` dan langsung menambah `xpReward` (`40–320 XP`).
  - `src/components/MissionsView.tsx:254-262`: tombol klaim tetap aktif (`disabled` tidak diset) meski `!m.completed`, menggunakan label `t.missions.completeAndClaim` (`"Complete & Claim +{xp} XP"` / `"Selesaikan & Klaim +{xp} XP"` di seluruh 12 kamus `src/i18n/translations/*.ts:353` dan `src/i18n/types.ts:382`).
  - **Celah Tambahan di Android (Koreksi Audit Sebelumnya):** Di `android/.../ui/screens/MissionsScreen.kt:247`, tombol UI sudah mematuhi `enabled = !m.claimed && m.completed`, **tetapi** di `android/.../ui/viewmodel/DompetViewModel.kt:467-480` (`claimMission`), guard domain hanya memeriksa `if (mission.claimed) return@launch` dan **belum** memeriksa `if (!mission.completed) return@launch`, bahkan memaksa `completed = true` pada baris `472`.
- **Risiko Regresi:** Rendah. Jika tombol Web diubah menjadi non-interaktif saat `!m.completed`, teks `completeAndClaim` menjadi usang secara semantik (harus diganti atau menampilkan progres/status belum selesai menggunakan key yang sudah ada seperti `t.missions.lockedHint` / `claimXp` atau label progres `progressCount/targetCount` agar tidak merusak test i18n parity 12 bahasa di `src/i18n/`).
- **Kesiapan Eksekusi:** **Siap segera sebagai task pertama (terkecil & terukur).**

---

### Prioritas 2 — Web Auto-Streak
- **Status Temuan:** **TERKONFIRMASI (Fitur Belum Terhubung di Web + Celah Parsial di Android)**
- **Bukti Source Code Aktual:**
  - **Web:** `src/data/seedData.ts:273-274` memberi nilai awal `streakDays: 3, lastActiveDate: today`; `src/storage/localDb.ts:233` mereset `streakDays: 0` saat wipe; namun **seluruh mutasi state di `src/App.tsx`** (`handleSaveTransaction`, `handleCreateGoal`, `handleDepositGoal`, `handleClaimMission`, `handleSolveCase`, `handleCompleteQuiz`, `handleSolveEscapeRoom`, `handleFinishMiniBusiness`, `handlePayDebt`) **tidak pernah membaca maupun memperbarui `streakDays` atau `lastActiveDate`**.
  - **Android (`DompetPreferencesDataStore.kt:144-197`):**
    - `awardRealXpAndUpdateStreak(xpDelta, todayIso, yesterdayIso)` (dipanggil oleh `saveTransaction`, `depositGoal`, `claimMission`) sudah menghitung transisi `todayIso` / `yesterdayIso` / reset `1`.
    - `markCaseSolved` juga memperbarui streak.
    - **Celah Baru Terverifikasi:** `markQuizCompleted` (baris `180-188`) dan `markEscapeRoomSolved` (baris `190-197`) di Android **tidak memperbarui streak**; selain itu `BackupSchemaValidator.kt` v1 tidak menyimpan `lastRealActivityDateIso` sehingga setelah restore backup Android, `applyRestoredMetadata` (`DompetPreferencesDataStore.kt:233-254`) memulihkan `realStreakDays` dengan `lastRealActivityDateIso` lama/kosong (berisiko mereset streak ke `1` pada aktivitas hari yang sama atau berikutnya).
- **Risiko Regresi:** Sedang-rendah. Harus memastikan aktivitas **demo/onboarding** (`onboarded == false`, `createDemoSeedState`) dan pengeditan transaksi lama (`data.id != null`) **tidak** memanipulasi streak, serta menggunakan tanggal lokal konsisten (`getTodayISO()`, `addDaysISO(today, -1)`).
- **Kesiapan Eksekusi:** Siap setelah Web Mission Claim Guard, menggunakan fungsi murni deterministik (`updateStreakOnActivity`) agar 100% diuji via `node:test`.

---

### Prioritas 3 — Android `createdAtIso` Saat Edit Transaksi
- **Status Temuan:** **TERKONFIRMASI (Bug Aktif)**
- **Bukti Source Code Aktual:**
  - `DompetViewModel.kt:269-304` (`saveTransaction`): variabel `val isNew = id.isNullOrBlank()` sudah dihitung, tetapi saat membangun `TransactionEntity(...)` (baris `292-303`), field `createdAtIso` selalu diisi `Instant.now().toString()` bahkan saat `isNew == false`.
  - `DompetDao.kt:40-57` saat ini hanya menyediakan `observeTransactions()`, `getTransactionsOnce()`, `upsertTransaction()`, `deleteTransactionById()`, dan `deleteDemoTransactions()` — **belum** memiliki query `getTransactionByIdOnce(id: String): TransactionEntity?`.
  - `TransactionDialog.kt:249-258` mengirim `editing?.id` ke `onSave`.
- **Catatan Penting:** Saat user mengedit record yang sebelumnya `isDemo = true`, perubahan `isDemo = false` di baris `301` memang diharapkan agar record tidak ikut terhapus saat "Clear Demo Data", **tetapi** `createdAtIso` wajib dipertahankan dari record lama (`existing?.createdAtIso ?: Instant.now().toString()`).
- **Kesiapan Eksekusi:** Sangat kecil dan terisolasi (`DompetDao.kt` + `DompetViewModel.kt` + unit test Kotlin), namun eksekusi Gradle membutuhkan environment Windows lokal.

---

### Prioritas 4 — Konsistensi XP dan Level Web vs Android
- **Status Temuan:** **TERKONFIRMASI (Banyak Inkonsistensi Terverifikasi)**
- **Tabel Perbandingan Aktual Web vs Android:**

| Aturan XP / Level | Web (Actual Code) | Android (Actual Code) | Target Parity |
|---|---|---|---|
| **Level 1–5 Thresholds** | `[0, 150, 400, 800, 1400]` (`src/utils/financeMath.ts:35-41`) | `[0, 120, 300, 600, 1000]` (`FinanceMath.kt:49-55`) | **`[0, 150, 400, 800, 1400]`** |
| **Log Transaksi Baru** | `+15 XP` (`App.tsx:277`) | `+15 XP` (`DompetViewModel.kt:308`) | `+15 XP` (Selaras) |
| **Solve Money Mystery** | `+30 XP` (`App.tsx:454`) | `+30 XP` (`DompetViewModel.kt:414`) | `+30 XP` (Selaras) |
| **Create Savings Goal** | `+25 XP` (`App.tsx:488`) | `0 XP` (`DompetViewModel.kt:422-445`) | **Putuskan/Selaraskan** (`+25 XP` once/per goal atau seragam) |
| **Deposit Savings Goal** | `+20 XP` / `+60 XP` jika capai target (`App.tsx:514`) | `+15 XP` (`DompetViewModel.kt:453`) | **Selaraskan** (`+20 XP` / `+60 XP` saat capai target) |
| **Quiz Academy** | `45 / 50 / 55 / 60 / 60 XP` (`src/data/education.ts`), Needs vs Wants `40 XP` (`MissionsView.tsx:402`) | `30 XP` hardcoded untuk 3 quiz (`MissionsScreen.kt:319`) | **Selaraskan** (`45/50/55 XP` sesuai ID quiz) |
| **Escape Room** | `+100 XP` first time, `+15 XP` replay (`App.tsx:592`) | `+80 XP` sekali saja (`DompetViewModel.kt:491`) | **Selaraskan** (`+100 XP` sekali saja / tanpa farm replay tak terbatas) |
| **Max Level String Arg** | `DETECTIVE_LEVELS.length` (`5`) | Hardcoded `"5"` (`MissionsScreen.kt:157`) | Gunakan konstanta/properti `levelThresholds.size` |

- **Risiko Regresi:** Mengubah `levelThresholds` Android memengaruhi `FinanceMathTest.kt:91` (`assertEquals(120, lvl1.nextLevelXp)`), dan mengubah XP Escape Room Web menghapus "+15 replay" (atau membatasinya agar tidak bisa di-farm). Semua unit test threshold wajib diperbarui bersamaan dalam task yang sama.

---

### Prioritas 5 — Google Drive OAuth Scope
- **Status Temuan:** **TERKONFIRMASI + KOREKSI KRITIS ARSITEKTUR**
- **Bukti Source Code Aktual:**
  - `src/firebase.ts:22-36`: `DRIVE_SCOPES` menambahkan **13 scope penuh** (`drive`, `drive.activity`, `drive.activity.readonly`, `drive.appdata`, `drive.apps.readonly`, `drive.file`, `drive.install`, `drive.meet.readonly`, `drive.metadata`, `drive.metadata.readonly`, `drive.photos.readonly`, `drive.readonly`, `drive.scripts`) langsung pada `GoogleAuthProvider` utama (`googleSignIn` di baris `70-78`).
  - **Temuan Kritis yang Tidak Boleh Diabaikan (`src/services/googleDriveService.ts:116-165`):**
    - `listDompetBackups` (`baris 120`) memanggil `GET .../drive/v3/files?q=...name contains 'dompet-detective-backup'` **TANPA** parameter `spaces=appDataFolder`.
    - `createDriveBackup` (`baris 151-161`) mengunggah file ke **My Drive root pengguna** (bukan `parents: ['appDataFolder']`).
  - **Implikasi Teknis:**
    1. Jika `DRIVE_SCOPES` di `src/firebase.ts` langsung dipersempit hanya menjadi `drive.appdata` **tanpa** mengubah `googleDriveService.ts` dan alur migrasi/UI, seluruh daftar backup yang sudah pernah dibuat di My Drive root pengguna lama **akan hilang dari daftar (HTTP 200 list kosong atau 403/404)**.
    2. Jika memilih `drive.file`, aplikasi tetap dapat mengelola file di My Drive yang dibuat oleh OAuth client yang sama, namun tetap butuh opsi fallback/Picker atau edukasi jika file dibuat dari client/sesi lain.
    3. Perubahan `DRIVE_SCOPES` di `src/firebase.ts` juga harus disinkronkan dengan konfigurasi OAuth AI Studio (`set_up_oauth` / `remove_oauth`) serta memisahkan login Firebase dasar (`openid email profile`) dari *progressive Drive consent*.
- **Keputusan Isolasi Wajib:** **WAJIB menjadi task terisolasi penuh (`DD-P0-OAUTH-01`)**, TIDAK BOLEH digabung ke bug fix ringan mana pun.

---

### Prioritas 6 — Penyimpanan IndexedDB & Risiko Duplikasi `localStorage`
- **Status Temuan:** **TERKONFIRMASI (Risiko Kuota & Main-Thread Blocking)**
- **Bukti Source Code Aktual:**
  - `src/storage/localDb.ts:57-94` (`loadAppState`): membaca dan mem-parse `localStorage` (`dompet_detective_state_v1`) secara sinkron terlebih dahulu, lalu membuka IndexedDB (`dompet_detective_idb` store `app_state` key `primary_state`). Jika IDB ada, `localParsed` langsung dibuang.
  - `src/storage/localDb.ts:96-117` (`saveAppState`): dipanggil setiap perubahan `state` (`src/App.tsx:127`) dan selalu memanggil `window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))` secara sinkron dengan `catch {}` yang menelan `QuotaExceededError`.
  - `src/storage/localDb.ts:119-140` (`savePreRestoreSnapshot`): juga menduplikasi penuh `PreRestoreSnapshot` ke `localStorage` (`dompet_detective_pre_restore_snapshot_v1`) selain IndexedDB.
- **Risiko Jika Migrasi Dilakukan Ceroboh:**
  - Jika kode baru langsung berhenti membaca `localStorage` sebelum migrasi satu kali selesai, user lama yang browser-nya pernah gagal menulis ke IndexedDB (mis. private mode lama atau transisi versi) bisa kehilangan akses ke state di `localStorage`.
  - `saveAppState(state)` dipanggil tanpa write-queue/debounce di `App.tsx:127`; perubahan cepat beruntun bisa memicu balapan transaksi IDB (`out-of-order write`).
- **Keputusan Isolasi Wajib:** **WAJIB menjadi task terisolasi (`DD-P0-STORAGE-01`)** dengan skrip migrasi satu kali IDB-first + test 5.000+ record.

---

### Prioritas 7 — Sync Lock & Potensi Race Condition (`DriveBackupPanel.tsx`)
- **Status Temuan:** **TERKONFIRMASI (Stale Closure & Async React State Lock)**
- **Bukti Source Code Aktual (`src/components/DriveBackupPanel.tsx`):**
  1. **Async React Lock (`baris 95, 238, 290, 481, 583, 682`):** `busyAction` menggunakan React `useState`, yang tidak mengunci sinkron secara instan di frame klik yang sama bila user menekan dua aksi berbeda berurutan sebelum re-render.
  2. **Stale Snapshot Split-Brain pada `executeTwoWaySync` (`baris 376-473`):**
     - Baris `392` menyimpan `PreRestoreSnapshot` memakai `state` dari closure render saat operasi dimulai.
     - Baris `398` menghitung `mergeResult = applyVaultMerge({ localState: state, ... })`, lalu `await updateDriveBackup(...)` (`baris 414`) dan `await recordDriveBackupMeta(...)` (`baris 421`) melakukan jaringan asinkron.
     - Baris `440-447` kemudian memanggil `commitState((prev) => applyVaultMerge({ localState: prev, ... }))` menggunakan `plan` lama yang dihitung terhadap `state` lama — jika `prev` berubah saat modal konflik terbuka atau selama `await`, **payload yang diunggah ke Drive berbeda dengan state yang disimpan lokal**.
     - Baris `463` menyetel `cloudExportedAtIso: new Date().toISOString()` secara lokal alih-alih memakai timestamp dari respons Drive (`updatedDriveFile.modifiedTime` atau timestamp deterministik yang sama dengan payload yang dikirim).
  3. **Stale Snapshot di `executeRestoreApply` (`baris 313-374`) & `overwrite` (`baris 635-660`)**, serta fallback `commitState` (`baris 107-116`) yang bergantung pada closure `state` bila `onMutateVaultState` tidak diteruskan.
- **Keputusan Eksekusi:** Dapat dikerjakan sebagai task terisolasi setelah atau bersamaan dengan Storage Hardening, tanpa menyentuh Schema v2 maupun enkripsi.

---

### Prioritas 8 — Canonical Vault Schema v2 & Tombstones
- **Status Temuan:** **TERKONFIRMASI (Belum Ada di Kedua Platform)**
- **Bukti Source Code Aktual:**
  - **Web:** `driveBackupValidator.ts:322` menolak keras semua file kecuali `record.format === 'dompet-detective-backup' && record.schemaVersion === 1`. `src/types/dompet.ts` belum memiliki `wallets[]`, `transfers[]`, `debtPayments[]`, maupun `deletedAt`. `driveSyncEngine.ts:250-253, 284-290` memperlakukan record yang hanya ada di salah satu sisi sebagai `toAdd` / `toPushLocal`, sehingga **record yang dihapus akan hidup kembali (resurrection)** saat 2-way sync.
  - **Android:** `BackupSchemaValidator.kt:22-24` mengunci `CURRENT_SCHEMA_VERSION = 1` dan `APP_SIGNATURE = "DOMPET_DETECTIVE_ANDROID"`, membuang `isDemo`, tidak mengekspor `missions` (`baris 219` reset ke `defaultMissions()`), tidak memiliki `updatedAtIso` dan `deletedAtIso`. `DompetDatabase.kt:18-19` masih `version = 1, exportSchema = false` tanpa `Migration(1, 2)`.
- **Keputusan Isolasi Wajib:** **WAJIB terpisah penuh (`DD-P0-SCHEMA-01`)** dan hanya dimulai setelah `createdAtIso`, IndexedDB hardening, dan sync lock selesai. Wajib menyertakan backward-compatible reader untuk v1 Android & v1 Web + `Migration(1, 2)` non-destruktif.

---

### Prioritas 9 — Backup Encryption & Backward Compatibility
- **Status Temuan:** **TERKONFIRMASI + TEMUAN COPY UI MENYESATKAN**
- **Bukti Source Code Aktual:**
  - **Web:** `googleDriveService.ts:160, 205` menulis plaintext `JSON.stringify(payload, null, 2)`. Zero penggunaan `crypto.subtle` / `SubtleCrypto` / AES di seluruh `src/`.
  - **Android:** `BackupSchemaValidator.kt:151-174` menulis plaintext JSON dengan wrapper `checksumSha256 = sha256Hex(payloadObj.toString())`. **Celah tambahan terverifikasi (`baris 169`):** `sha256Hex(payload.toString())` memverifikasi hash terhadap re-serialisasi `org.json.JSONObject.toString()`, yang sensitif terhadap perubahan urutan key atau formatting JSON.
  - **Temuan Copy UI Menyesatkan:** `android/app/src/main/res/values-id/strings.xml:414` menyebut fitur ini *"Cadangan Terenkripsi Google Drive"* padahal belum terenkripsi!
- **Keputusan Isolasi Wajib:** **WAJIB terpisah penuh (`DD-P0-CRYPTO-01`)** setelah Schema v2, karena membutuhkan desain format envelope (`DDENC2`), UX passphrase + recovery key, zero-knowledge fallback, serta test lintas platform Web Crypto ↔ Android `javax.crypto`.

---

### Prioritas 10 — Dependencies yang Benar-Benar Tidak Digunakan
- **Status Temuan:** **TERKONFIRMASI DENGAN KOREKSI PENTING**
- **Hasil Verifikasi `grep` Menyeluruh atas `package.json`:**

| Dependency (`package.json`) | Versi | Dipakai di Kode / Config? | Verdict Audit |
|---|---|---|---|
| `@google/genai` | `^2.4.0` | **0 referensi** di `src/`, `vite.config.ts`, config mana pun | **UNUSED — Aman dihapus** |
| `express` | `^4.21.2` | **0 referensi** (tidak ada `server.ts` / backend Express) | **UNUSED — Aman dihapus** |
| `@types/express` | `^4.17.21` | **0 referensi** | **UNUSED — Aman dihapus** |
| `dotenv` | `^17.2.3` | **0 referensi** (Vite SPA client-only, tidak ada script server) | **UNUSED — Aman dihapus** |
| `autoprefixer` | `^10.4.21` | **0 referensi** (memakai `@tailwindcss/vite` v4 di `vite.config.ts:1`, tidak ada `postcss.config.*`) | **UNUSED — Aman dihapus** |
| `esbuild` | `^0.25.0` | Tidak diimpor langsung; disediakan sebagai transitive dari `vite` & `tsx` | **Opsional Review** (tunda atau verifikasi `npm run build` / `tsx`) |
| `@firebase/eslint-plugin-security-rules` | `^0.0.2` | **AKTIF DIPAKAI** di `eslint.config.js:1,7` | **KEEP — JANGAN HAPUS** |
| `eslint` | `^10.16.0` | **AKTIF DIPAKAI** bersama `eslint.config.js` | **KEEP — JANGAN HAPUS** |
| `motion` | `^12.23.24` | **AKTIF DIPAKAI** di `src/components/MascotStage.tsx:1,50,59,78` | **KEEP — JANGAN HAPUS** |

- **Catatan Lingkungan:** `metadata.json:5` masih mencantumkan `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]` dan `.env.example:4` mencantumkan `GEMINI_API_KEY`. Sesuai constraint runtime AI Studio, jangan ubah `metadata.json` kecuali diminta eksplisit oleh owner; cleanup dependency difokuskan hanya ke `package.json` + `bun.lock` / `package-lock.json` pada task terpisah.

---

## 3. Matriks Klasifikasi Task Fase 0 (Standalone vs Coupled)

| Task ID | Judul Task | Kategori | Platform | Ketergantungan | Kompleksitas & Risiko |
|---|---|---|---|---|---|
| `DD-P0-FIX-01` | **Web Mission Claim Guard** | Standalone Bug Fix | Web | Tidak ada | **S** (Sangat Rendah) |
| `DD-P0-FIX-02` | **Android `createdAtIso` Edit Preservation + ViewModel Claim Guard** | Standalone Bug Fix | Android | Tidak ada (verifikasi butuh Windows Gradle) | **S** (Rendah) |
| `DD-P0-FIX-03` | **Web Auto-Streak Engine (Pure Logic + App Integration)** | Standalone Bug Fix | Web (+ gap minor Android quiz/escape) | Tidak ada | **S–M** (Rendah) |
| `DD-P0-FIX-04` | **XP & Level Parity Alignment (`[0,150,400,800,1400]` & Rewards)** | Standalone Parity Fix | Both (Web + Android) | Sebaiknya setelah `DD-P0-FIX-01` | **M** (Sedang — menyentuh UI & test kedua platform) |
| `DD-P0-FIX-05` | **Unused Dependencies Cleanup (`package.json`)** | Standalone Hygiene | Web | Tidak ada | **S** (Sangat Rendah) |
| `DD-P0-SYNC-01` | **Sync Lock (`useRef` Mutex) & Deterministic Merge Snapshot in `DriveBackupPanel.tsx`** | Isolated Sync Hardening | Web | Tidak ada | **M** (Sedang) |
| `DD-P0-STORAGE-01` | **IndexedDB-Only Primary & Snapshot + One-Time `localStorage` Migration** | Isolated Storage Migration | Web | Sebaiknya setelah `DD-P0-SYNC-01` | **M–L** (Sedang — risiko migrasi data lokal user lama) |
| `DD-P0-OAUTH-01` | **Google Drive OAuth Scope Narrowing + `appDataFolder`/Picker Strategy & Progressive Consent** | Isolated Security / Integration | Web (+ AI Studio OAuth config) | Wajib keputusan strategi `drive.appdata` vs `drive.file` | **L** (Tinggi — risiko putus akses backup user lama) |
| `DD-P0-SCHEMA-01` | **Canonical Vault Schema v2 + Tombstones + Room `Migration(1,2)` + v1 Readers** | Coupled Cross-Platform Architecture | Both | `DD-P0-FIX-02`, `DD-P0-SYNC-01`, `DD-P0-STORAGE-01` | **XL** (Tinggi) |
| `DD-P0-CRYPTO-01` | **Backup Encryption (`DDENC2` AES-256-GCM + PBKDF2) & Canonical Digest + Copy Fix** | Coupled Security / UX | Both | `DD-P0-SCHEMA-01` | **XL** (Tinggi) |

---

## 4. Rekomendasi Task Pertama Tunggal (`DD-P0-FIX-01`)

**Task Pertama yang Direkomendasikan:** **`DD-P0-FIX-01` — Web Mission Claim Guard**

Alasan objektif pemilihan task ini dibanding task lain:
1. **Ukuran perubahan paling kecil:** Hanya menyentuh 2 file React (`src/App.tsx`, `src/components/MissionsView.tsx`) + 1 modul helper murni/unit test (`src/utils/gamificationGuards.ts` atau langsung di `src/utils/financeMath.test.ts`).
2. **Dapat diverifikasi 100% langsung di environment saat ini:** `npm run lint` (`tsc --noEmit`), `npx tsx --test src/**/*.test.ts`, `npm run build`, dan uji browser Playwright di `http://localhost:3000` seluruhnya berjalan lokal tanpa terhalang absennya JDK/Android SDK.
3. **Risiko regresi mendekati nol:** Tidak mengubah schema IndexedDB, tidak mengubah OAuth scope, tidak mengubah format backup JSON, dan tidak menyentuh data finansial pengguna.
4. **Dampak langsung terukur:** Menutup celah eksploitasi di mana misi belum selesai (`completed: false`) dapat langsung diklaim untuk mendapatkan `+40` s.d. `+320 XP`.
