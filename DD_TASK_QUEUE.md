# DD_TASK_QUEUE — Dompet Detective

**Task ID:** `DD-MASTER-PRODUCT-STRATEGY-001`  
**Execution Order:** Sequential per Priority Gate (`P0` -> `P1` -> `P2` -> `P3` -> `P4`), selaras dengan `DD_IMPLEMENTATION_ROADMAP.md` dan `DD_PRODUCT_FEATURE_CATALOG.md`.

---

## Legend
- **Platform:** `Android` | `Web` | `Both`
- **Status:** `READY` | `BLOCKED_BY_DEP` | `PENDING_LOCAL_BUILD`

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
| `DD-P1-01` | `DD-F001`, `DD-F002`, `DD-F003` | Add Multi-Wallet (`wallets[]`, `transfers[]`, `feeIdr`) to Web; add Wallet Rename/Edit, Initial Balance Edit, Transfer Edit/Delete & Insufficient Balance Guard to Android | Both | `DD-P0-04` | Per-wallet and global balances match across Android & Web after cross-platform backup/restore. |
| `DD-P1-02` | `DD-F004`, `DD-F019` | Replace Android raw date string input with Material 3 `DatePickerDialog`, add Date-Range & Wallet/Amount filters + Undo Snackbar on transaction delete | Android | `DD-P0-03` | Users cannot enter malformed date strings; Undo restores exact deleted tx with original `createdAtIso`. |
| `DD-P1-03` | `DD-F006`, `DD-F007` | Implement Split Transaction & Refund/Cashback Link (`linkedExpenseId`) | Both | `DD-P0-04` | Split sum == parent receipt total; refund lowers net category spend in reports without hiding historical ledger entries. |
| `DD-P1-04` | `DD-F022`, `DD-F023` | Add Budget Delete/Edit CRUD & proactive 80% warning / 100% exceeded UI indicators | Both | `DD-P0-04` | Deleting a budget creates tombstone & stops alert; reaching 80%/100% displays clear non-blocking indicator. |
| `DD-P1-05` | `DD-F056` | Add Goal Edit (target, name, deadline, icon) & optional **"Deduct from Wallet"** (`Savings Transfer`) deposit flow | Both | `DD-P1-01` | Linked deposit increases goal & subtracts chosen wallet atomically; unlinked deposit keeps wallet balance untouched with explicit UI label. |
| `DD-P1-06` | `DD-F096` | Build Android **Monthly Financial Calendar** view (daily net indicator + tap-day transaction breakdown) | Android | `DD-P0-04` | Matches Web `ProfileView` calendar accuracy and localized date/currency formatting across all 12 languages. |
| `DD-P1-07` | `DD-F086`, `DD-F091`, `DD-F093` | **[DONE]** Add Web local JSON Export/Import + Android Merge Restore mode + Pre-Restore Rollback Snapshot + Recovery Key card & Backup Self-Test *(Web 68/68 tests + Chromium verified; Android pending local Gradle)* | Both | `DD-P0-05` | Web `LocalVaultBackupCard` + `localVaultTransfer.ts` & Android `PreRestoreSnapshotStore` + `BackupCrypto` round-trip self-test, merge restore, and pre-restore rollback verified. |
| `DD-P1-08` | `DD-F087` | **[DONE]** Add Android PIN App Lock (`PinLockEngine` + `ON_STOP` lock overlay) + Balance Privacy Masking ("Eye Toggle") on both platforms *(Web 70/70 tests + Chromium verified; Android pending local Gradle)* | Both | None | Lock cannot be bypassed on task-switcher resume (`PinLockEngineTest.kt`); privacy toggle masks all nominal IDR displays including Mascot & Mystery cards cleanly. |
| `DD-P1-09` | `DD-F106` | Build In-App Feedback & Bug Report Modal wired to `submitFeedbackReport()` (zero financial PII) | Web (+ optional Firestore Android) | None | Submits only non-PII diagnostic/feedback payload; rejected cleanly if offline/unauthenticated. |

---

## P2 Queue — Android Drive Sync, Debt Parity & Detective Identity A–E (Fase 2 & 3)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P2-01` | `DD-F057`, `DD-F058`, `DD-F119` | Port `DebtPayoffEngine` (Snowball vs Avalanche) to Kotlin + add Partial Debt Payment, Edit Debt, APR%, Min Payment & optional Wallet Expense link on Android | Android | `DD-P1-01`, `DD-P0-04` | Identical Snowball/Avalanche payoff months & interest output against Web `debtPayoffEngine.test.ts` fixtures. |
| `DD-P2-02` | `DD-F088`, `DD-F090`, `DD-F092` | Implement Android Google Drive `drive.appdata` Sync (`VaultDiffEngine.kt`), Side-by-Side Conflict Diff UI, & Scheduled Auto-Local SAF Backup | Android | `DD-P0-05`, `DD-P1-07` | All 10 failure/recovery scenarios pass in `DriveSyncEngineTest`; conflict never silently overwrites. |
| `DD-P2-03` | `DD-F024`, `DD-F025`, `DD-F059` | Implement Recurring Transactions / Subscriptions, Custom Payday Cycle (`1..28`), & Emergency Fund Runway Calculator | Both | `DD-P1-01`, `DD-P1-04` | Custom cycle e.g. 25th–24th shifts Safe-to-Spend & Budget period accurately across Feb 28/29. |
| `DD-P2-04` | `DD-F021` (**Identity C**) | Build **Daily Safe-to-Spend Engine & Home Gauge** | Both | `DD-P2-03` | Correct breakdown (`Liquid - CommittedBills - Reserves / DaysLeft`); handles `<= 0` cleanly. |
| `DD-P2-05` | `DD-F037` (**Identity B**) | Build **Suspicious Transaction Detector** (Duplicate Window, MAD Spike, Late-Night Impulse, Micro-Burst, Price Hike) + Dismissal Registry | Both | `DD-P0-03` | Zero false alarms on demo items; dismissed alert never re-triggers for same fingerprint. |
| `DD-P2-06` | `DD-F039` (**Identity E**) | Build **Money Leak Map** (Category × Day-of-Week × Time Slot Heatmap + Annualized Burn vs Goal %) | Both | `DD-P1-02` | Clicking heatmap cell shows exact matching expense rows; computation < 100ms on 5k records. |
| `DD-P2-07` | `DD-F038` (**Identity D**) | Build **Financial Survival Mode** (Trigger Detector, Essential-Only Triage, Daily Survival Ration, Non-blocking Wants Guard) | Both | `DD-P2-04` | Triggers suggestion cleanly when Safe-to-Spend critical; reversible anytime with 0 ledger mutation. |
| `DD-P2-08` | `DD-F036` (**Identity A**), `DD-F115` | Build **Detective Case Report** (Weekly/Monthly Dossier, A–D Verdict Grade, Top 3 Leaks & Actions) + Offline PDF/Markdown Export | Both | `DD-P2-04`..`DD-P2-07` | Generates deterministic dossier & opens valid offline PDF on Android. |

---

## P3 Queue — Identity F–H, Offline Automation & Academy Parity (Fase 4 & 5)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P3-01` | `DD-F040` (**Identity F**) | Build unified **What-If Simulator** (Leak Reduction -> Goal Time Machine & Debt Avalanche/Snowball impact) | Both | `DD-P2-01`, `DD-P2-06` | Zero real DB mutation during simulation; math matches both sub-engines identically. |
| `DD-P3-02` | `DD-F041` (**Identity G**) | Build **Financial DNA** 6-Axis Engine, Archetypes & Accessible Radar Chart (`< 5 tx` Collecting Clues guard) | Both | `DD-P2-01`, `DD-P2-06` | All 6 scores clamped `0..100`; zero penalty when user has no debt; accessible TalkBack table fallback. |
| `DD-P3-03` | `DD-F042` (**Identity H**) | Build **Impulse Purchase Cooling Period Vault** (24/48/72h Timer, Goal Impact Preview, Skip->XP+Savings Action) | Both | `DD-P0-04`, `DD-P3-05` | Cooling item does not reduce wallet balance until `bought`; skipping grants +40 XP cleanly. |
| `DD-P3-04` | `DD-F071`–`DD-F076` | Android Academy Parity: Needs vs Wants Game, Mini-Business 5-Day Sim, Badges, Mode Quiz Packs, Streak Freeze | Android | `DD-P0-02` | All mini-games localized in 12 languages & reward XP strictly once per rule. |
| `DD-P3-05` | `DD-F046`, `DD-F062` | Implement `WorkManager` Offline Local Notifications (Cooling Ready, Debt Due H-3, Recurring H-1, Optional Daily Nudge) with Android 13 Permission UX | Android | `DD-P2-03` | Denying `POST_NOTIFICATIONS` degrades silently without crash or nagging loops. |
| `DD-P3-06` | `DD-F043`, `DD-F044`, `DD-F045` | Build Local CSV Bank/E-Wallet Importer, On-Device ML Kit Receipt OCR Scanner, & Android Glance Home Widget | Both / Android | `DD-P1-02`, `DD-P2-04` | OCR & CSV import run 100% offline in Airplane Mode and always preview before saving. |

---

## P4 Queue — Ecosystem, PWA & Optional Zero-PII AI (Fase 6)

| Queue ID | Feature ID | Task Title | Platform | Dependencies | Acceptance Gate |
|---|---|---|---|---|---|
| `DD-P4-01` | `DD-F101` | Configure Web PWA (`manifest.webmanifest`, offline Service Worker cache, install prompt) | Web | `DD-P0-03` | Full offline launch & ledger CRUD after initial load; Lighthouse PWA checks pass. |
| `DD-P4-02` | `DD-F107`, `DD-F108`, `DD-F110` | Wire In-App Changelog, Public `announcements` Feed Reader, & Open-Source Privacy Audit View | Both | None | Works offline gracefully if Firestore unreachable; strictly read-only for users. |
| `DD-P4-03` | `DD-F109` | Resolve Founder Dashboard `UserStatsStubCard` & `FeatureAnalyticsStubCard` (remove deceptive stubs or wire strictly opt-in zero-PII aggregate counter) | Web | `DD-P1-09` | Zero hardcoded fake stats; explicit "Opt-In Telemetry Disabled by Default" privacy compliance. |
| `DD-P4-04` | `DD-F122` | Optional Zero-PII AI Coach (Android AICore/Gemini Nano or Web BYOK sending anonymous % ratios only, behind explicit opt-in toggle) | Both | `DD-P2-08` | Zero developer server cost; disabling AI leaves 100% features functional. |
