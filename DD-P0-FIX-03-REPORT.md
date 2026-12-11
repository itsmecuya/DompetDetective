# DD-P0-FIX-03-REPORT — Android Mission Claim Guard

- **Task ID:** `DD-P0-FIX-03`
- **Priority:** `P0`
- **Scope:** Android Only (Isolated Bug Fix)
- **Previous Checkpoint:** `DD-P0-FIX-01` & `DD-P0-FIX-02` COMPLETED
- **Status:** `DONE` *(Code & JUnit 4 tests completed; Android Gradle execution pending user run on Windows)*

---

## 1. Root Cause

Audit kode aktual Android menemukan tiga celah pada mekanisme klaim misi (`android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt:467–480`):

1. **Tidak ada validasi status selesai (`completed` & `progressCount >= targetCount`):** `DompetViewModel.claimMission(missionId)` hanya mengecek `if (mission.claimed) return@launch`, lalu memaksa `nextProgress = mission.progressCount.coerceAtLeast(mission.targetCount)` dan menulis `completed = true, claimed = true` ke Room meskipun misi belum diselesaikan atau memiliki `xpReward`/`targetCount` tidak valid.
2. **Race condition klik ganda / pemanggilan berulang:** Setiap tap pada `claimMission` meluncurkan coroutine baru tanpa kunci konkurensi (`Mutex`) dan menggunakan query `UPDATE` yang tidak mensyaratkan `completed = 1 AND claimed = 0`, sehingga dua eksekusi berdekatan berisiko memberi XP ganda sebelum pembacaan ulang dari Room selesai.
3. **Klaim misi memutasi streak:** Handler memanggil `prefsStore.awardRealXpAndUpdateStreak(...)`, padahal klaim misi seharusnya hanya memberikan `xpReward` dan tidak boleh menambah atau mengubah streak harian (selaras dengan aturan `DD-P0-FIX-01`/`DD-P0-FIX-02`).

---

## 2. Files Changed

| File | Jenis | Ringkasan Perubahan |
|---|---|---|
| `android/app/src/main/java/com/dompetdetective/domain/MissionClaimGuard.kt` | Ditambahkan | Pure domain evaluator (`evaluateClaim`, `isMissionEligibleToClaim`) + koordinator atomik `executeClaimMission` dengan `NonCancellable` dan kompensasi rollback `revertMissionClaimAtomically` bila persistensi DataStore gagal (`PERSISTENCE_FAILED_ROLLED_BACK`). |
| `android/app/src/main/java/com/dompetdetective/data/local/DompetDao.kt` | Diubah | Menambahkan `claimCompletedMissionAtomically(id: String): Int` dan `revertMissionClaimAtomically(id: String): Int` dengan klausa SQL `WHERE id = :id AND completed = 1 AND claimed = 0 AND progressCount >= targetCount AND targetCount > 0 AND xpReward > 0`. |
| `android/app/src/main/java/com/dompetdetective/data/local/DompetPreferencesDataStore.kt` | Diubah | Menambahkan `awardRealXpOnly(xpDelta: Int)` yang hanya memperbarui `REAL_XP` (`if (xpDelta <= 0) return`) tanpa menyentuh streak, badge, kuis, atau kasus terselesaikan. |
| `android/app/src/main/java/com/dompetdetective/ui/viewmodel/DompetViewModel.kt` | Diubah | Menambahkan `missionClaimMutex = Mutex()` dan mengarahkan `claimMission(missionId)` melalui `MissionClaimGuard.executeClaimMission(...)` + `prefsStore.awardRealXpOnly(...)`. |
| `android/app/src/main/java/com/dompetdetective/ui/screens/MissionsScreen.kt` | Diubah | Menyelaraskan `enabled` tombol klaim menjadi `!m.claimed && m.completed && m.progressCount >= m.targetCount && m.xpReward > 0`. |
| `android/app/src/test/java/com/dompetdetective/data/local/DemoSeedFactoryDataSafetyTest.kt` | Diubah | Menambahkan implementasi `claimCompletedMissionAtomically` & `revertMissionClaimAtomically` pada `RecordingFakeDompetDao` agar test suite tetap konsisten terhadap interface `DompetDao`. |
| `android/app/src/test/java/com/dompetdetective/domain/MissionClaimGuardTest.kt` | Ditambahkan | 10 unit test JUnit 4 + Kotlin Coroutines mencakup penolakan misi belum selesai, progres tidak sinkron (`completed = true` tapi `progressCount < targetCount`), klaim valid, penolakan klaim ulang, double-claim berurutan & 12 coroutine konkuren, rollback Room otomatis saat DataStore gagal + retry sukses, dan starter missions dari `DemoSeedFactory`. |
| `DD_TASK_QUEUE.md`, `DD_IMPLEMENTATION_ROADMAP.md`, `DD_EXECUTION_CHECKPOINT.md` | Diubah / Ditambahkan | Sinkronisasi status checkpoint `DD-P0-FIX-03`. |

---

## 3. Verification & Test Results

1. **Android JUnit 4 (`MissionClaimGuardTest.kt`, 10 test cases):**
   - **Status:** Ditulis dan diverifikasi secara statis (import, tipe Kotlin, override DAO, query SQL Room).
   - **Batasan Environment:** Container sandbox ini tidak memiliki JDK, `kotlinc`, maupun Android SDK/Gradle (`which java gradle kotlinc` kosong), sehingga eksekusi Gradle Android belum dapat dijalankan di container dan **tidak pernah diklaim sudah lulus**.
   - **Perintah Verifikasi Lokal Windows (Non-APK):**
     ```powershell
     cd android
     .\gradlew.bat testDebugUnitTest lintDebug
     ```
2. **Web Baseline Regression Check (setelah seluruh perubahan Android):**
   - `npx tsx --test src/**/*.test.ts`: **56/56 PASS** (0 regression)
   - `npm run lint` (`tsc --noEmit`): **PASS**
   - `npm run build` (`vite build`): **PASS**

---

## 4. Scope, Git & APK Confirmation

- **Out-of-Scope Untouched:** Web production code, Room database schema/version (`version = 1`), format backup JSON v1, `src/firebase.ts`, `src/storage/localDb.ts`, dan aset QRIS (`qris_papsky.jpg`) tidak diubah.
- **Git Status:** `No commit / No push`
- **APK Status:** `No APK generated / No APK workflow triggered`
- **Next Task:** `DD-P0-FIX-04 (Android Auto-Streak)`
