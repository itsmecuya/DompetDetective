# DD_TASK_QUEUE — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001` (Latest Audit: `DD-ANDROID-RELEASE-SAFETY-AUDIT-001`)  
**Execution Order:** Sequential per Priority Gate (`P0` -> `P1` -> `P2` -> `P3` -> `P4`), selaras dengan `DD_IMPLEMENTATION_ROADMAP.md` dan `DD_PRODUCT_FEATURE_CATALOG.md`.

---

## Legend
- **Platform:** `Android` | `Web` | `Both`
- **Status:** `READY` | `BLOCKED_BY_DEP` | `PENDING_LOCAL_BUILD` | `DONE`

> **Release Safety & CI Audit (`DD-ANDROID-RELEASE-SAFETY-AUDIT-001`):** `DONE` statically — AGP `8.9.1`, Gradle `8.11.1`, `compileSdk = 36`, `targetSdk = 36`, `minSdk = 26`, Edge-to-Edge insets, `network_security_config.xml`, `data_extraction_rules.xml`, `UpdateChecker.kt` hardening, `.github/workflows/android-verify.yml`, [`docs/ANDROID_PLAY_PROTECT_READINESS_AUDIT.md`](docs/ANDROID_PLAY_PROTECT_READINESS_AUDIT.md), and [`docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md`](docs/ANDROID_RELEASE_SAFETY_CHECKLIST.md). Gradle execution & real-device Play Protect test remain `PENDING CI / MANUAL VERIFICATION`.

---

## P0 Queue — Security, Data Integrity & Bug Fixes (Fase 0)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P0-01` | `DD-F083` | **[DONE — Web]** Narrow Google OAuth scopes in `src/firebase.ts` to `drive.appdata`/`drive.file` + progressive consent | Web | None | Token request only asks `openid email profile` at sign-in and `drive.appdata` + `drive.file` on Drive connect; `googleDriveService.test.ts` (Scenario 14) & auth flow pass. |
| `DD-P0-02` | `DD-F111`, `DD-F114` | **[DONE]** Guard `claimMission` (`!m.claimed && m.completed`), add auto-streak update, align XP levels (`0/150/400/800/1400`) & Escape Room XP *(Web verified; Android pending local Gradle)* | Both | None | Uncompleted missions return no-op on claim (`missionClaimGuard.test.ts` & `MissionClaimGuardTest.kt`); daily streak increments once per local calendar day (`streakEngine.test.ts` & `StreakEngineTest.kt`); Android & Web rank identical XP. |
| `DD-P0-03` | `DD-F112` | **[DONE]** Preserve original `createdAtIso` on Android tx edit; move Web `localDb.ts` primary & snapshot strictly to IndexedDB; add single-flight sync lock in `DriveBackupPanel.tsx` *(Web verified; Android pending local Gradle)* | Both | None | Editing Android tx keeps original `createdAtIso` (`EditTransactionPreservesCreatedAtTest.kt`); Web primary storage verified in IndexedDB with `lsCleared: true`; single-flight lock serializes cloud sync/restore. |
| `DD-P0-04` | `DD-F084` | **[DONE — Web Tombstones/v2; Android v1-compatible without DB bump]** Canonical Vault Schema v2 (`updatedAtIso`, `deletedAtIso` tombstones) + full v1 backward-compatible reader (`schemaVersion: 1 \| 2`) | Both | `DD-P0-03` | v1 Android & Web JSON restore cleanly into v2; deleted Web items create tombstones (`driveSyncEngine.ts`) and remain deleted after 2-way merge/sync (`googleDriveService.test.ts` Scenario 13). *(Room `version = 1` preserved cleanly per zero-destructive-migration guardrail).* |
| `DD-P0-05` | `DD-F085` | **[DONE]** Implement **AES-256-GCM + PBKDF2-HMAC-SHA256** (`DDENC2`) encryption envelope & SHA-256 canonical digest fix in `BackupSchemaValidator.kt` & Web `driveBackupValidator.ts` *(Web verified; Android pending local Gradle)* | Both | `DD-P0-04` | Canonical JSON digest fixed (`BackupSchemaValidatorTest.kt`); Web `backupCrypto.ts` (`backupCrypto.test.ts` 7/7 PASS) + Android `BackupCrypto.kt` (`BackupCryptoTest.kt` decrypting WebCrypto `DDENC2` vector) byte-compatible. |
| `DD-P0-06` | `DD-F113` | **[DONE — Web cleanup verified; Android local Gradle/device pending]** Remove unused `@google/genai`, `express`, `@types/express` from `package.json`; run Windows Gradle `testDebugUnitTest lintDebug` & Redmi Note 8 Pro checklist (`qris_papsky.jpg` verification) | Both | None (`PENDING_LOCAL_BUILD`) | `npm run build`, `npm run lint` & `npx tsx --test` PASS; Windows Gradle verification pending locally (no APK/AAB build in AI Studio). |

---

## P1 Queue — Core All-in-One Ledger & Parity (Fase 1)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P1-01` | `DD-F001`, `DD-F002`, `DD-F003` | **[DONE — Web]** Multi-Wallet (`wallets[]`, `transfers[]`, `feeIdr`) & transfers on Web; Android Wallet/Transfer parity ready locally | Both | `DD-P0-04` | Web multi-wallet & transfer math verified in `walletEngine.test.ts`; Android Gradle run pending local SDK. |
| `DD-P1-02` | `DD-F004`, `DD-F019` | Android `DatePickerDialog`, filters & Undo Snackbar on transaction delete | Android | `DD-P0-03` | Pending local Android SDK verification. |
| `DD-P1-03` | `DD-F006`, `DD-F007` | **[DONE — Web]** Split Transaction & Refund/Cashback Link (`linkedExpenseId`) | Both | `DD-P0-04` | Split exact-sum enforcement & refund net spend verified on Web (`walletEngine.test.ts`). |
| `DD-P1-04` | `DD-F022`, `DD-F023` | **[DONE — Web]** Budget Delete/Edit CRUD & proactive 80% warning / 100% exceeded UI indicators | Both | `DD-P0-04` | Tombstone deletion & 80%/100% alerts wired and verified in `WalletView` + `HomeDashboard`. |
| `DD-P1-05` | `DD-F056` | **[DONE — Web]** Goal Edit & optional **"Deduct from Wallet"** (`Savings Transfer`) deposit flow | Both | `DD-P1-01` | Linked deposit increases goal & subtracts chosen wallet atomically (`walletEngine.test.ts`). |
| `DD-P1-06` | `DD-F096` | Android **Monthly Financial Calendar** view | Android | `DD-P0-04` | Pending local Android SDK verification. |
| `DD-P1-07` | `DD-F086`, `DD-F091`, `DD-F093` | **[DONE — Web]** Local JSON Export/Import, Merge Restore, Pre-Restore Rollback Snapshot, Recovery Key & Backup Self-Test *(Android pending local Gradle)* | Both | `DD-P0-05` | `backupCrypto.test.ts` & `localVaultTransfer` verified. |
| `DD-P1-08` | `DD-F087` | **[DONE — Web]** Balance Privacy Masking ("Eye Toggle") + Android PIN App Lock *(Android pending local Gradle)* | Both | None | Privacy masking verified across Web dashboard, ledger, mascot & mystery views. |
| `DD-P1-09` | `DD-F106` | **[DONE — Web]** In-App Feedback & Bug Report Modal wired to `submitFeedbackReport()` (zero financial PII) | Web | None | Strict non-PII payload validation & offline guard verified. |

---

## P2 Queue — Android Drive Sync, Debt Parity & Detective Identity A–E (Fase 2 & 3)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P2-01` | `DD-F057`, `DD-F058`, `DD-F119` | **[DONE — Web; Android pending SDK]** Debt Payoff Engine (Snowball vs Avalanche), Partial Payment & Terms | Both | `DD-P1-01`, `DD-P0-04` | Web `debtPayoffEngine.test.ts` verified; Android parity pending local Gradle. |
| `DD-P2-02` | `DD-F088`, `DD-F090`, `DD-F092` | **[DONE — Web; Android Drive pending SDK]** Google Drive `drive.appdata`/`drive.file` Sync & Tombstone Merge | Both | `DD-P0-05`, `DD-P1-07` | Web `googleDriveService.test.ts` verified. |
| `DD-P2-03` | `DD-F024`, `DD-F025`, `DD-F059` | **[DONE — Web]** Recurring Rules, Custom Payday Cycle (`1..28`), & Emergency Fund Runway Calculator | Both | `DD-P1-01`, `DD-P1-04` | Verified in `walletEngine.test.ts` & `detectiveIntelligence.test.ts`. |
| `DD-P2-04` | `DD-F021` (**Identity C**) | **[DONE — Web]** **Daily Safe-to-Spend Engine & Home Gauge** | Both | `DD-P2-03` | Verified in `detectiveIntelligence.test.ts` & `HomeDashboard`. |
| `DD-P2-05` | `DD-F037` (**Identity B**) | **[DONE — Web]** **5-Rule Suspicious Transaction Detector** + Persistent Dismissal Registry | Both | `DD-P0-03` | Verified in `detectiveIntelligence.test.ts` & `InvestigateView`. |
| `DD-P2-06` | `DD-F039` (**Identity E**) | **[DONE — Web]** **Money Leak Map** (7-day × time-slot & category heatmap + annualized `12x` + drilldown) | Both | `DD-P1-02` | Verified in `detectiveIntelligence.test.ts` & `MoneyLeakMapSection`. |
| `DD-P2-07` | `DD-F038` (**Identity D**) | **[DONE — Web]** **Financial Survival Mode** (trigger advisor, non-blocking Wants guard, toggle) | Both | `DD-P2-04` | Verified with 0 ledger blocking in `HomeDashboard` & `TransactionModal`. |
| `DD-P2-08` | `DD-F036` (**Identity A**), `DD-F115` | **[DONE — Web]** **Detective Case Report Dossier** (`A–D` grade, Markdown copy/download, Printable HTML) | Both | `DD-P2-04`..`DD-P2-07` | Verified in `CaseReportSection` & `detectiveIntelligence.test.ts`. |

---

## P3 Queue — Identity F–H, Offline Automation & Academy Parity (Fase 4 & 5)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P3-01` | `DD-F040` (**Identity F**) | **[DONE — Web]** Unified **What-If Simulator** (Leak Reduction -> Goal Time Machine & Debt Snowball/Avalanche) | Both | `DD-P2-01`, `DD-P2-06` | Zero real DB mutation; verified in `detectiveIntelligence.test.ts` & `InvestigateView`. |
| `DD-P3-02` | `DD-F041` (**Identity G**) | **[DONE — Web]** **Financial DNA** 6-Axis Engine, Archetypes & SVG Radar (`< 5 tx` Collecting Clues guard) | Both | `DD-P2-01`, `DD-P2-06` | All 6 scores clamped `0..100`; verified in `FinancialDnaRadar` & tests. |
| `DD-P3-03` | `DD-F042` (**Identity H**) | **[DONE — Web]** **Impulse Purchase Cooling Vault** (24/48/72h Timer, Resisted->Goal Savings + +40 XP) | Both | `DD-P0-04` | Does not reduce balance until purchased; verified in `ImpulseVaultSection` & tests. |
| `DD-P3-04` | `DD-F071`–`DD-F076` | **[DONE — Web]** Adaptive Academy Coach, Daily Micro-Tips, Streak Freeze (2 tokens), & Minimal Gamification Mode | Both | `DD-P0-02` | Verified in `MissionsView`, `ProfileView`, `academyCoach.ts`, and tests. |
| `DD-P3-05` | `DD-F046`, `DD-F062` | Android `WorkManager` Offline Local Notifications | Android | `DD-P2-03` | Pending local Android SDK build/test. |
| `DD-P3-06` | `DD-F043`, `DD-F044`, `DD-F045` | **[DONE — Web CSV]** Local CSV Bank/E-Wallet Statement Importer (`csvImporter.ts`, `CsvImportModal.tsx`) | Both / Web | `DD-P1-02`, `DD-P2-04` | 100% offline preview + duplicate check verified in unit tests. |

---

## P4 Queue — Ecosystem, PWA & Optional Zero-PII AI (Fase 6)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P4-01` | `DD-F101` | **[DONE — Web]** Web PWA (`manifest.webmanifest`, Workbox `sw.js`, PNG + maskable icons, `PWAInstallButton`, `OfflineIndicator`, `vercel.json`) | Web | `DD-P0-03` | Verified in `dist/manifest.webmanifest` & `dist/sw.js` production build output. |
| `DD-P4-02` | `DD-F107`, `DD-F108`, `DD-F110` | **[DONE — Web & Kotlin static sources]** Official Surya Alfarizky Profile, In-App Changelog, GitHub Update Checker & Privacy Audit | Both | None | `founderConfig.test.ts` passes; Kotlin parity files updated cleanly. |
| `DD-P4-03` | `DD-F109` | Founder Admin Console boundary isolated behind `FOUNDER_EMAIL` + `isFounderSession` | Web | `DD-P1-09` | Verified zero unauthenticated telemetry leakage & `founderDashboard.test.ts` pass. |
| `DD-P4-04` | `DD-F122` | **[DONE — Web]** Optional Zero-PII BYOK AI Coach (`sessionStorage` credentials, sanitized ratio summary only) | Web | `DD-P2-08` | Verified disabled-by-default & payload privacy in `detectiveIntelligence.test.ts`. |

