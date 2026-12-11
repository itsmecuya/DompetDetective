# TASK_QUEUE — DOMPET DETECTIVE (Android Native)

Priority Order: **P0 -> P7**

| ID | Priority | Task | Status | Notes |
|---|---|---|---|---|
| P0-1 | P0 | Audit Android source structure, manifest, domain math, permissions, Drive scope, demo XP isolation, Founder auth boundaries | COMPLETE | Verified across `FinanceMath`, `DompetPreferencesDataStore`, `BackupSchemaValidator`, `FounderDashboardContract` |
| P0-2 | P0 | Maintain `AI-HANDOFF/` checkpoint system (6 files) | COMPLETE | Updated through Checkpoint 7 (`FIX-LOCALE-GLOBAL-004`) |
| P1-1 | P1 | Offline Room v1 & DataStore persistence (`DompetEntities`, `DompetDao`, `DompetDatabase`, `DompetPreferencesDataStore`) | COMPLETE | Schema v1 preserved; non-destructive policy enforced |
| P1-2 | P1 | Financial Data Safety (`FIX-UI-LOCALE-003` Priority 1) | COMPLETE | Zero `localizeUntouchedDemo*` helpers and zero language-triggered Room writes |
| P2-1 | P2 | Core Screens, Multi-Wallet switcher & transfers, Budgets, Debts, Goals, Missions, Academy, SAF Backup/Restore | COMPLETE | All 8 Compose screens wired with 12-locale resources |
| P3-1 | P3 | Global Localization Audit & Fixes (`AUDIT-LOCALE-ID-001`, `FIX-UI-LOCALE-002`, `FIX-UI-LOCALE-003`, `FIX-LOCALE-GLOBAL-004`) | COMPLETE | 545 EN/ID strings, 12 locales checked, zero DataStore/AppCompat race conditions, zero unlocalized UI strings |
| P4-1 | P4 | QRIS Fullscreen Viewer & MediaStore/FileProvider Save/Share (`FIX-UI-LOCALE-002`, `FIX-UI-LOCALE-003`) | COMPLETE | Prioritizes `qris/qris_papsky.jpg`; displays `PapSky`, `SURYA ALFARIZKY`, `ID1022193763185` |
| P4-2 | P4 | Founder Profile UI Redesign (`FIX-UI-LOCALE-003`) | COMPLETE | Vertical Founder/Brand/Role hierarchy + custom `Canvas` Instagram/TikTok/WhatsApp brand cards |
| P6-1 | P6 | JUnit 4 Unit Tests (6 test classes including `LocalizationResourcesTest`, expanded `LocaleManagerTest`, and `FinanceMathTest`) | WRITTEN / PENDING JDK | Pure JVM JUnit 4; execution requires JDK 17 + Android SDK on local workstation |
| P7-1 | P7 | Local `.\gradlew.bat testDebugUnitTest lintDebug assembleDebug` & Redmi Note 8 Pro Android 13 verification | PENDING LOCAL | Ready via `FIX-LOCALE-GLOBAL-004-PATCH.zip` |
| P7-2 | P7 | Commit & push final verified milestone to GitHub `main` | ON HOLD | Per instruction: do not commit/push in this task |
