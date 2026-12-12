package com.dompetdetective.ui.viewmodel

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dompetdetective.R
import com.dompetdetective.data.backup.BackupCrypto
import com.dompetdetective.data.backup.BackupSchemaValidator
import com.dompetdetective.data.backup.PreRestoreSnapshotStore
import com.dompetdetective.data.local.BudgetEntity
import com.dompetdetective.data.local.DebtEntity
import com.dompetdetective.data.local.DemoSeedFactory
import com.dompetdetective.data.local.DompetDatabase
import com.dompetdetective.data.local.DompetPreferences
import com.dompetdetective.data.local.DompetPreferencesDataStore
import com.dompetdetective.data.local.ExperienceMode
import com.dompetdetective.data.local.MissionEntity
import com.dompetdetective.data.local.SavingsGoalEntity
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.data.local.WalletAccountEntity
import com.dompetdetective.data.local.WalletTransferEntity
import com.dompetdetective.domain.CoolingVaultEngine
import com.dompetdetective.domain.CoolingVaultItem
import com.dompetdetective.domain.DailyBarPoint
import com.dompetdetective.domain.DetectiveLevelInfo
import com.dompetdetective.domain.DetectiveXpRules
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.domain.InvestigationCase
import com.dompetdetective.domain.MissionClaimGuard
import com.dompetdetective.domain.MysteryEngine
import com.dompetdetective.domain.PeriodSummary
import com.dompetdetective.domain.StreakEngine
import com.dompetdetective.domain.TransactionSavePlanner
import com.dompetdetective.founder.SupportPromptEvaluator
import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.i18n.SupportedAppLanguage
import com.dompetdetective.reminders.ReminderScheduler
import com.dompetdetective.widget.WidgetUpdater
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.util.Locale
import java.util.UUID

data class DompetUiState(
    val ready: Boolean = false,
    val prefs: DompetPreferences = DompetPreferences(),
    val activeLanguage: SupportedAppLanguage = SupportedAppLanguage.ENGLISH,
    val isRtl: Boolean = false,
    val wallets: List<WalletAccountEntity> = emptyList(),
    val transfers: List<WalletTransferEntity> = emptyList(),
    val transactions: List<TransactionEntity> = emptyList(),
    val goals: List<SavingsGoalEntity> = emptyList(),
    val budgets: List<BudgetEntity> = emptyList(),
    val debts: List<DebtEntity> = emptyList(),
    val missions: List<MissionEntity> = emptyList(),
    val totalBalanceIdr: Long = 0L,
    val todaySummary: PeriodSummary = PeriodSummary(0L, 0L, 0L),
    val monthSummary: PeriodSummary = PeriodSummary(0L, 0L, 0L),
    val weeklyBars: List<DailyBarPoint> = emptyList(),
    val levelInfo: DetectiveLevelInfo = FinanceMath.detectiveLevel(0),
    val cases: List<InvestigationCase> = emptyList(),
    val coolingItems: List<CoolingVaultItem> = emptyList(),
    val showGentleSupportPrompt: Boolean = false,
    val hasPreRestoreSnapshot: Boolean = false,
    val statusNotice: String? = null
) {
    fun walletBalance(walletId: String): Long {
        val wallet = wallets.firstOrNull { it.id == walletId }
        val base = wallet?.initialBalanceIdr ?: 0L
        val txDelta = transactions.filter { it.walletId == walletId }.sumOf {
            when (it.type) {
                "income" -> it.amountIdr
                "expense" -> -it.amountIdr
                else -> 0L
            }
        }
        val incomingTransfers = transfers.filter { it.toWalletId == walletId }.sumOf { it.amountIdr }
        val outgoingTransfers = transfers.filter { it.fromWalletId == walletId }.sumOf { it.amountIdr }
        return base + txDelta + incomingTransfers - outgoingTransfers
    }
}

private data class FinancialCollectionsBundle(
    val wallets: List<WalletAccountEntity>,
    val transfers: List<WalletTransferEntity>,
    val transactions: List<TransactionEntity>,
    val goals: List<SavingsGoalEntity>,
    val budgets: List<BudgetEntity>,
    val debts: List<DebtEntity>,
    val missions: List<MissionEntity>
)

class DompetViewModel(application: Application) : AndroidViewModel(application) {
    private val db = DompetDatabase.getInstance(application)
    private val dao = db.dompetDao()
    private val prefsStore = DompetPreferencesDataStore(application)
    private val statusNotice = MutableStateFlow<String?>(null)
    private val hasPreRestoreSnapshot = MutableStateFlow(PreRestoreSnapshotStore.hasSnapshot(application))
    private val activeLanguagePref = MutableStateFlow(LocaleManager.getSavedPreference(application))
    private val localeRefreshSignal = MutableStateFlow(0)
    private val missionClaimMutex = Mutex()

    private val collectionsFlow = combine(
        dao.observeWallets(),
        dao.observeTransfers(),
        dao.observeTransactions(),
        dao.observeGoals(),
        dao.observeBudgets(),
        dao.observeDebts(),
        dao.observeMissions()
    ) { arr ->
        @Suppress("UNCHECKED_CAST")
        FinancialCollectionsBundle(
            wallets = arr[0] as List<WalletAccountEntity>,
            transfers = arr[1] as List<WalletTransferEntity>,
            transactions = arr[2] as List<TransactionEntity>,
            goals = arr[3] as List<SavingsGoalEntity>,
            budgets = arr[4] as List<BudgetEntity>,
            debts = arr[5] as List<DebtEntity>,
            missions = arr[6] as List<MissionEntity>
        )
    }

    private val noticeAndSnapshotFlow = combine(
        statusNotice,
        hasPreRestoreSnapshot
    ) { notice, hasSnap -> notice to hasSnap }

    val uiState: StateFlow<DompetUiState> = combine(
        prefsStore.preferencesFlow,
        collectionsFlow,
        noticeAndSnapshotFlow,
        activeLanguagePref,
        localeRefreshSignal
    ) { prefs, bundle, noticeAndSnap, currentLangPref, _ ->
        val (notice, hasSnap) = noticeAndSnap
        val effectivePrefs = if (prefs.languagePreference == currentLangPref) {
            prefs
        } else {
            prefs.copy(languagePreference = currentLangPref)
        }
        val lang = LocaleManager.resolveEffectiveLanguage(getApplication(), currentLangPref)
        val locale = Locale.forLanguageTag(lang.languageTag)
        val today = LocalDate.now()

        val initialWalletsSum = bundle.wallets.sumOf { it.initialBalanceIdr }
        val totalBalance = initialWalletsSum + FinanceMath.calculateBalance(bundle.transactions)
        val todaySummary = FinanceMath.summarizePeriod(bundle.transactions, "today", today)
        val monthSummary = FinanceMath.summarizePeriod(bundle.transactions, "month", today)
        val weeklyBars = FinanceMath.weeklyBreakdown(bundle.transactions, today)
        val levelInfo = FinanceMath.detectiveLevel(effectivePrefs.displayedXp)
        val localizedCtx = LocaleManager.localizedContext(getApplication(), lang)
        val cases = MysteryEngine.analyze(
            context = localizedCtx,
            transactions = bundle.transactions,
            locale = locale,
            privacyMasked = effectivePrefs.privacyMaskEnabled
        )

        val showPrompt = SupportPromptEvaluator.shouldShowGentlePrompt(
            onboarded = effectivePrefs.onboarded,
            dismissedPermanently = effectivePrefs.supportDismissedPermanently,
            snoozedUntilEpochMs = effectivePrefs.supportSnoozedUntilMs,
            lastShownEpochMs = effectivePrefs.supportLastShownMs,
            transactions = bundle.transactions,
            missions = bundle.missions,
            completedQuizzesCount = effectivePrefs.completedQuizIds.size
        )

        val coolingItems = CoolingVaultEngine.parseList(effectivePrefs.coolingVaultJson)

        DompetUiState(
            ready = true,
            prefs = effectivePrefs,
            activeLanguage = lang,
            isRtl = lang.isRtl,
            wallets = bundle.wallets,
            transfers = bundle.transfers,
            transactions = bundle.transactions,
            goals = bundle.goals,
            budgets = bundle.budgets,
            debts = bundle.debts,
            missions = bundle.missions,
            totalBalanceIdr = totalBalance,
            todaySummary = todaySummary,
            monthSummary = monthSummary,
            weeklyBars = weeklyBars,
            levelInfo = levelInfo,
            cases = cases,
            coolingItems = coolingItems,
            showGentleSupportPrompt = showPrompt,
            hasPreRestoreSnapshot = hasSnap,
            statusNotice = notice
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = DompetUiState(ready = false)
    )

    init {
        viewModelScope.launch {
            ensureInitialized()
        }
    }

    private suspend fun ensureInitialized() {
        val prefs = prefsStore.preferencesFlow.first()
        val appCtx = getApplication<Application>()
        val resolvedPref = if (LocaleManager.hasSavedPreference(appCtx)) {
            val savedPref = LocaleManager.getSavedPreference(appCtx)
            if (prefs.languagePreference != savedPref) {
                prefsStore.setLanguagePreference(savedPref)
            }
            savedPref
        } else {
            LocaleManager.syncSavedPreferenceIfNeeded(appCtx, prefs.languagePreference)
            prefs.languagePreference
        }
        activeLanguagePref.value = resolvedPref
        val effectiveLang = LocaleManager.resolveEffectiveLanguage(appCtx, resolvedPref)
        Locale.setDefault(Locale.forLanguageTag(effectiveLang.languageTag))
        if (resolvedPref != LocaleManager.PREF_AUTO &&
            LocaleManager.readSystemConfiguredAppLanguage(appCtx) != effectiveLang
        ) {
            withContext(Dispatchers.Main.immediate) {
                LocaleManager.applyAppCompatManualLocale(effectiveLang)
            }
        }
        val localizedCtx = LocaleManager.localizedContext(appCtx, effectiveLang)
        DemoSeedFactory.seedInitialVaultIfFirstRun(
            dao = dao,
            alreadySeeded = prefs.demoSeedInitialized,
            context = localizedCtx,
            onSeedCompleted = { prefsStore.markDemoSeeded() }
        )
        ReminderScheduler.syncPeriodicSchedule(appCtx, prefs.remindersEnabled)
        WidgetUpdater.refreshAll(appCtx)
        localeRefreshSignal.value += 1
    }

    fun onSystemLocaleOrConfigurationChanged() {
        val effectiveLang = LocaleManager.resolveEffectiveLanguage(getApplication(), activeLanguagePref.value)
        Locale.setDefault(Locale.forLanguageTag(effectiveLang.languageTag))
        localeRefreshSignal.value += 1
    }

    fun selectManualLanguage(language: SupportedAppLanguage) {
        LocaleManager.saveManualLanguagePreference(getApplication(), language)
        activeLanguagePref.value = language.languageTag
        localeRefreshSignal.value += 1
        viewModelScope.launch {
            prefsStore.setLanguagePreference(language.languageTag)
            localeRefreshSignal.value += 1
            WidgetUpdater.refreshAll(getApplication())
            withContext(Dispatchers.Main.immediate) {
                LocaleManager.applyAppCompatManualLocale(language)
            }
        }
    }

    fun returnToAutomaticLanguage() {
        LocaleManager.saveAutomaticLanguagePreference(getApplication())
        activeLanguagePref.value = LocaleManager.PREF_AUTO
        localeRefreshSignal.value += 1
        viewModelScope.launch {
            prefsStore.setLanguagePreference(LocaleManager.PREF_AUTO)
            localeRefreshSignal.value += 1
            WidgetUpdater.refreshAll(getApplication())
            withContext(Dispatchers.Main.immediate) {
                LocaleManager.clearAppCompatLocale()
            }
        }
    }

    fun completeOnboarding(nickname: String, mode: ExperienceMode) {
        viewModelScope.launch {
            prefsStore.completeOnboarding(nickname, mode)
        }
    }

    fun setExperienceMode(mode: ExperienceMode) {
        viewModelScope.launch {
            prefsStore.setMode(mode)
        }
    }

    fun setNickname(nickname: String) {
        viewModelScope.launch {
            prefsStore.setNickname(nickname)
        }
    }

    fun toggleDarkTheme() {
        viewModelScope.launch {
            prefsStore.toggleDarkTheme()
        }
    }

    fun saveTransaction(
        id: String?,
        type: String,
        amountIdr: Long,
        categoryKey: String,
        note: String,
        dateIso: String,
        isNeed: Boolean?,
        walletId: String = TransactionEntity.DEFAULT_WALLET_ID
    ) {
        if (amountIdr <= 0L) return
        if (type != "income" && type != "expense") return

        viewModelScope.launch {
            val walletIds = dao.getWalletsOnce().map { it.id }.toSet()
            val existingTx = if (!id.isNullOrBlank()) {
                dao.getTransactionsOnce().firstOrNull { it.id == id }
            } else {
                null
            }
            val planned = TransactionSavePlanner.planSave(
                id = id,
                type = type,
                amountIdr = amountIdr,
                categoryKey = categoryKey,
                note = note,
                dateIso = dateIso,
                isNeed = isNeed,
                walletId = walletId,
                existingTx = existingTx,
                availableWalletIds = walletIds
            ) ?: return@launch

            dao.upsertTransaction(planned.entity)
            if (planned.isNew) {
                val todayIso = StreakEngine.getLocalCalendarDateIso()
                prefsStore.awardRealXpAndUpdateStreak(
                    xpDelta = DetectiveXpRules.TRANSACTION_XP,
                    todayIso = todayIso
                )
                advanceMissionProgress("mission-log-today", 1)
                advanceMissionProgress("challenge-30d-budget", 1)
            }
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun deleteTransaction(id: String) {
        viewModelScope.launch {
            dao.deleteTransactionById(id)
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun createWallet(name: String, initialBalanceIdr: Long) {
        val clean = name.trim().take(40)
        if (clean.isEmpty() || initialBalanceIdr < 0L) return
        viewModelScope.launch {
            dao.upsertWallet(
                WalletAccountEntity(
                    id = "wallet-${UUID.randomUUID()}",
                    name = clean,
                    initialBalanceIdr = initialBalanceIdr,
                    createdAtIso = LocalDate.now().toString(),
                    isDefault = false
                )
            )
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun deleteWallet(walletId: String) {
        viewModelScope.launch {
            dao.deleteNonDefaultWallet(walletId)
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun transferBetweenWallets(
        fromWalletId: String,
        toWalletId: String,
        amountIdr: Long,
        note: String,
        dateIso: String = LocalDate.now().toString()
    ) {
        if (fromWalletId == toWalletId || amountIdr <= 0L) return
        viewModelScope.launch {
            dao.insertTransfer(
                WalletTransferEntity(
                    id = "tr-${UUID.randomUUID()}",
                    fromWalletId = fromWalletId,
                    toWalletId = toWalletId,
                    amountIdr = amountIdr,
                    note = note.trim().take(120),
                    dateIso = dateIso,
                    createdAtIso = Instant.now().toString()
                )
            )
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun upsertBudget(categoryKey: String, limitAmountIdr: Long) {
        if (limitAmountIdr <= 0L) return
        viewModelScope.launch {
            dao.upsertBudget(BudgetEntity(categoryKey = categoryKey, limitAmountIdr = limitAmountIdr))
        }
    }

    fun addDebt(kind: String, personName: String, amountIdr: Long, note: String, dueDateIso: String?) {
        val cleanPerson = personName.trim().take(60)
        if (cleanPerson.length < 2 || amountIdr <= 0L) return
        if (kind != "receivable" && kind != "debt") return
        viewModelScope.launch {
            dao.upsertDebt(
                DebtEntity(
                    id = "debt-${UUID.randomUUID()}",
                    kind = kind,
                    personName = cleanPerson,
                    amountIdr = amountIdr,
                    note = note.trim().take(120),
                    dueDateIso = dueDateIso?.takeIf { it.isNotBlank() },
                    settled = false,
                    createdAtIso = Instant.now().toString(),
                    isDemo = false
                )
            )
        }
    }

    fun toggleDebtSettled(id: String) {
        viewModelScope.launch {
            val target = dao.getDebtsOnce().firstOrNull { it.id == id } ?: return@launch
            dao.toggleDebtSettled(id)
            if (!target.settled) {
                prefsStore.recordRealActivityStreak(StreakEngine.getLocalCalendarDateIso())
            }
        }
    }

    fun deleteDebt(id: String) {
        viewModelScope.launch {
            dao.deleteDebtById(id)
        }
    }

    fun markCaseSolved(caseId: String) {
        if (caseId.isBlank()) return
        viewModelScope.launch {
            prefsStore.markCaseSolved(
                caseId = caseId,
                xpReward = DetectiveXpRules.CASE_SOLVED_XP,
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
            advanceMissionProgress("mission-solve-case", 1)
        }
    }

    fun createGoal(
        name: String,
        targetAmountIdr: Long,
        startingAmountIdr: Long,
        targetDateIso: String?,
        iconKey: String
    ) {
        val clean = name.trim().take(50)
        if (clean.length < 2 || targetAmountIdr <= 0L || startingAmountIdr < 0L) return
        viewModelScope.launch {
            dao.upsertGoal(
                SavingsGoalEntity(
                    id = "goal-${UUID.randomUUID()}",
                    name = clean,
                    targetAmountIdr = targetAmountIdr,
                    currentAmountIdr = startingAmountIdr,
                    targetDateIso = targetDateIso?.takeIf { it.isNotBlank() },
                    iconKey = iconKey.ifBlank { "gift" },
                    createdAtIso = Instant.now().toString(),
                    isDemo = false
                )
            )
            prefsStore.awardRealXpAndUpdateStreak(
                xpDelta = DetectiveXpRules.GOAL_CREATE_XP,
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
        }
    }

    fun depositGoal(goalId: String, amountIdr: Long) {
        if (goalId.isBlank() || amountIdr <= 0L) return
        viewModelScope.launch {
            val targetGoal = dao.getGoalsOnce().firstOrNull { it.id == goalId } ?: return@launch
            dao.addToGoalSavings(goalId, amountIdr)
            val hitGoal = targetGoal.currentAmountIdr + amountIdr >= targetGoal.targetAmountIdr
            prefsStore.awardRealXpAndUpdateStreak(
                xpDelta = if (hitGoal) DetectiveXpRules.GOAL_HIT_XP else DetectiveXpRules.GOAL_DEPOSIT_XP,
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
            advanceMissionProgress("challenge-7d-savings", 1)
        }
    }

    fun deleteGoal(goalId: String) {
        viewModelScope.launch {
            dao.deleteGoalById(goalId)
        }
    }

    fun claimMission(missionId: String) {
        if (missionId.isBlank()) return
        viewModelScope.launch {
            MissionClaimGuard.executeClaimMission(
                missionId = missionId,
                dao = dao,
                mutex = missionClaimMutex,
                awardXpOnly = { xpDelta -> prefsStore.awardRealXpOnly(xpDelta) }
            )
        }
    }

    fun completeQuiz(quizId: String, earnedXp: Int) {
        if (quizId.isBlank() || earnedXp < 0) return
        viewModelScope.launch {
            prefsStore.markQuizCompleted(
                quizId = quizId,
                xpReward = earnedXp.coerceAtLeast(0),
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
            advanceMissionProgress("mission-quiz-daily", 1)
        }
    }

    fun completeEscapeRoom() {
        viewModelScope.launch {
            prefsStore.markEscapeRoomSolved(
                xpReward = DetectiveXpRules.ESCAPE_ROOM_FIRST_XP,
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
        }
    }

    fun clearDemoData() {
        viewModelScope.launch {
            dao.clearDemoRecordsAtomically()
            prefsStore.clearDemoActive()
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun wipeAllLocalData() {
        viewModelScope.launch {
            dao.wipeAllFinancialTablesAtomically(
                defaultWallet = DemoSeedFactory.defaultWallet(),
                defaultMissions = DemoSeedFactory.defaultMissions()
            )
            prefsStore.resetAllForWipe()
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun snoozeSupportPrompt() {
        val now = System.currentTimeMillis()
        viewModelScope.launch {
            prefsStore.snoozeSupport(
                untilEpochMs = now + SupportPromptEvaluator.SNOOZE_DURATION_MS,
                nowEpochMs = now
            )
        }
    }

    fun dismissSupportPromptPermanently() {
        viewModelScope.launch {
            prefsStore.dismissSupportPermanently(System.currentTimeMillis())
        }
    }

    suspend fun exportJsonBackup(passphrase: String? = null): String {
        val prefs = prefsStore.preferencesFlow.first()
        val snapshot = BackupSchemaValidator.BackupSnapshot(
            schemaVersion = BackupSchemaValidator.CURRENT_SCHEMA_VERSION,
            exportedAtIso = Instant.now().toString(),
            nickname = prefs.nickname,
            mode = prefs.mode,
            realXp = prefs.realXp,
            realStreakDays = prefs.realStreakDays,
            solvedCaseIds = prefs.solvedCaseIds,
            completedQuizIds = prefs.completedQuizIds,
            escapeRoomSolved = prefs.escapeRoomSolved,
            wallets = dao.getWalletsOnce(),
            transfers = dao.getTransfersOnce(),
            transactions = dao.getTransactionsOnce(),
            goals = dao.getGoalsOnce(),
            budgets = dao.getBudgetsOnce(),
            debts = dao.getDebtsOnce(),
            missions = dao.getMissionsOnce()
        )
        val plainJson = BackupSchemaValidator.serialize(snapshot)
        val cleanPass = passphrase?.trim().orEmpty()
        val output = if (cleanPass.isNotEmpty()) {
            when (val enc = BackupCrypto.encrypt(plainJson, cleanPass)) {
                is BackupCrypto.CryptoResult.Failure ->
                    throw IllegalStateException(enc.message)
                is BackupCrypto.CryptoResult.Success -> {
                    val verify = BackupCrypto.decrypt(enc.text, cleanPass)
                    if (verify !is BackupCrypto.CryptoResult.Success || verify.text != plainJson) {
                        val localizedCtx = LocaleManager.localizedContext(
                            getApplication(),
                            LocaleManager.resolveEffectiveLanguage(getApplication(), activeLanguagePref.value)
                        )
                        throw IllegalStateException(localizedCtx.getString(R.string.notice_backup_selftest_failed))
                    }
                    enc.text
                }
            }
        } else {
            plainJson
        }
        prefsStore.setLastBackupIso(snapshot.exportedAtIso)
        return output
    }

    suspend fun restoreJsonBackup(
        rawJson: String,
        mergeMode: Boolean = true
    ): BackupSchemaValidator.ValidationResult {
        val result = BackupSchemaValidator.validateAndParse(rawJson)
        val localizedCtx = LocaleManager.localizedContext(
            getApplication(),
            LocaleManager.resolveEffectiveLanguage(getApplication(), activeLanguagePref.value)
        )
        if (result is BackupSchemaValidator.ValidationResult.Valid) {
            val preSnapshotJson = exportJsonBackup(passphrase = null)
            PreRestoreSnapshotStore.saveSnapshot(getApplication(), preSnapshotJson)
            hasPreRestoreSnapshot.value = true

            val s = result.snapshot
            if (mergeMode) {
                val currentPrefs = prefsStore.preferencesFlow.first()
                dao.mergeSnapshotAtomically(
                    wallets = s.wallets,
                    transfers = s.transfers,
                    transactions = s.transactions,
                    goals = s.goals,
                    budgets = s.budgets,
                    debts = s.debts,
                    missions = s.missions
                )
                prefsStore.applyRestoredMetadata(
                    nickname = currentPrefs.nickname.ifBlank { s.nickname },
                    mode = currentPrefs.mode,
                    realXp = maxOf(currentPrefs.realXp, s.realXp),
                    realStreakDays = maxOf(currentPrefs.realStreakDays, s.realStreakDays),
                    solvedCases = currentPrefs.solvedCaseIds + s.solvedCaseIds,
                    completedQuizzes = currentPrefs.completedQuizIds + s.completedQuizIds,
                    escapeSolved = currentPrefs.escapeRoomSolved || s.escapeRoomSolved
                )
            } else {
                dao.restoreSnapshotAtomically(
                    wallets = s.wallets,
                    transfers = s.transfers,
                    transactions = s.transactions,
                    goals = s.goals,
                    budgets = s.budgets,
                    debts = s.debts,
                    missions = s.missions
                )
                prefsStore.applyRestoredMetadata(
                    nickname = s.nickname,
                    mode = s.mode,
                    realXp = s.realXp,
                    realStreakDays = s.realStreakDays,
                    solvedCases = s.solvedCaseIds,
                    completedQuizzes = s.completedQuizIds,
                    escapeSolved = s.escapeRoomSolved
                )
            }
            statusNotice.value = localizedCtx.getString(R.string.notice_restore_success, s.transactions.size)
            WidgetUpdater.refreshAll(getApplication())
        } else if (result is BackupSchemaValidator.ValidationResult.Invalid) {
            statusNotice.value = formatBackupValidationError(localizedCtx, result)
        }
        return result
    }

    fun rollbackLastRestore() {
        viewModelScope.launch {
            val localizedCtx = LocaleManager.localizedContext(
                getApplication(),
                LocaleManager.resolveEffectiveLanguage(getApplication(), activeLanguagePref.value)
            )
            val snapJson = PreRestoreSnapshotStore.loadSnapshot(getApplication())
            if (snapJson.isNullOrBlank()) {
                hasPreRestoreSnapshot.value = false
                statusNotice.value = localizedCtx.getString(R.string.notice_rollback_empty)
                return@launch
            }
            when (val validated = BackupSchemaValidator.validateAndParse(snapJson)) {
                is BackupSchemaValidator.ValidationResult.Valid -> {
                    val s = validated.snapshot
                    dao.restoreSnapshotAtomically(
                        wallets = s.wallets,
                        transfers = s.transfers,
                        transactions = s.transactions,
                        goals = s.goals,
                        budgets = s.budgets,
                        debts = s.debts,
                        missions = s.missions
                    )
                    prefsStore.applyRestoredMetadata(
                        nickname = s.nickname,
                        mode = s.mode,
                        realXp = s.realXp,
                        realStreakDays = s.realStreakDays,
                        solvedCases = s.solvedCaseIds,
                        completedQuizzes = s.completedQuizIds,
                        escapeSolved = s.escapeRoomSolved
                    )
                    PreRestoreSnapshotStore.clearSnapshot(getApplication())
                    hasPreRestoreSnapshot.value = false
                    statusNotice.value = localizedCtx.getString(R.string.notice_rollback_success)
                    WidgetUpdater.refreshAll(getApplication())
                }
                is BackupSchemaValidator.ValidationResult.Invalid -> {
                    statusNotice.value = formatBackupValidationError(localizedCtx, validated)
                }
            }
        }
    }

    fun setStatusNotice(message: String) {
        statusNotice.value = message
    }

    fun clearStatusNotice() {
        statusNotice.value = null
    }

    fun togglePrivacyMask() {
        viewModelScope.launch {
            prefsStore.togglePrivacyMask()
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun setRemindersEnabled(enabled: Boolean) {
        viewModelScope.launch {
            prefsStore.setRemindersEnabled(enabled)
            ReminderScheduler.syncPeriodicSchedule(getApplication(), enabled)
        }
    }

    fun setReminderHour(hour: Int) {
        viewModelScope.launch {
            prefsStore.setReminderHour(hour)
        }
    }

    fun runReminderCheckNow() {
        ReminderScheduler.triggerImmediateCheck(getApplication())
    }

    fun addCoolingItem(
        itemName: String,
        amountIdr: Long,
        categoryKey: String,
        coolingHours: Int
    ) {
        val created = CoolingVaultEngine.createItem(
            itemName = itemName,
            amountIdr = amountIdr,
            categoryKey = categoryKey,
            coolingHours = coolingHours
        ) ?: return
        viewModelScope.launch {
            val prefs = prefsStore.preferencesFlow.first()
            val current = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
            val updated = listOf(created) + current
            prefsStore.saveCoolingVaultJson(CoolingVaultEngine.serializeList(updated))
            if (prefs.remindersEnabled) {
                ReminderScheduler.scheduleCoolingCheck(
                    getApplication(),
                    created.unlockAtMs - System.currentTimeMillis()
                )
            }
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun skipCoolingItem(itemId: String, depositGoalId: String? = null) {
        if (itemId.isBlank()) return
        viewModelScope.launch {
            val prefs = prefsStore.preferencesFlow.first()
            val current = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
            val target = current.firstOrNull { it.id == itemId && it.status == CoolingVaultEngine.STATUS_COOLING }
                ?: return@launch
            val updated = CoolingVaultEngine.markStatus(current, itemId, CoolingVaultEngine.STATUS_SKIPPED)
            prefsStore.saveCoolingVaultJson(CoolingVaultEngine.serializeList(updated))
            prefsStore.awardRealXpAndUpdateStreak(
                xpDelta = DetectiveXpRules.COOLING_SKIP_XP,
                todayIso = StreakEngine.getLocalCalendarDateIso()
            )
            if (!depositGoalId.isNullOrBlank()) {
                val goal = dao.getGoalsOnce().firstOrNull { it.id == depositGoalId }
                if (goal != null) {
                    dao.addToGoalSavings(depositGoalId, target.amountIdr)
                    advanceMissionProgress("challenge-7d-savings", 1)
                }
            }
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun markCoolingPurchased(itemId: String) {
        if (itemId.isBlank()) return
        viewModelScope.launch {
            val prefs = prefsStore.preferencesFlow.first()
            val current = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
            val updated = CoolingVaultEngine.markStatus(current, itemId, CoolingVaultEngine.STATUS_PURCHASED)
            prefsStore.saveCoolingVaultJson(CoolingVaultEngine.serializeList(updated))
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun deleteCoolingItem(itemId: String) {
        if (itemId.isBlank()) return
        viewModelScope.launch {
            val prefs = prefsStore.preferencesFlow.first()
            val current = CoolingVaultEngine.parseList(prefs.coolingVaultJson)
            val updated = CoolingVaultEngine.removeItem(current, itemId)
            prefsStore.saveCoolingVaultJson(CoolingVaultEngine.serializeList(updated))
            WidgetUpdater.refreshAll(getApplication())
        }
    }

    fun setAppLockPin(pin: String): Boolean {
        if (!com.dompetdetective.domain.PinLockEngine.isValidPin(pin)) return false
        viewModelScope.launch {
            prefsStore.setAppLockPin(pin)
        }
        return true
    }

    fun disableAppLock() {
        viewModelScope.launch {
            prefsStore.clearAppLockPin()
        }
    }

    fun verifyAppLockPin(candidatePin: String): Boolean {
        val prefs = uiState.value.prefs
        return com.dompetdetective.domain.PinLockEngine.verifyPin(
            candidatePin = candidatePin,
            saltB64 = prefs.appLockPinSalt,
            expectedHashB64 = prefs.appLockPinHash
        )
    }

    private suspend fun advanceMissionProgress(missionId: String, delta: Int) {
        val mission = dao.getMissionsOnce().firstOrNull { it.id == missionId } ?: return
        if (mission.claimed) return
        val next = (mission.progressCount + delta).coerceAtMost(mission.targetCount)
        dao.updateMissionState(
            id = missionId,
            progress = next,
            completed = next >= mission.targetCount,
            claimed = false
        )
    }

    companion object {
        fun formatBackupValidationError(
            context: Context,
            invalid: BackupSchemaValidator.ValidationResult.Invalid
        ): String {
            return when (invalid.errorCode) {
                BackupSchemaValidator.ValidationErrorCode.EMPTY_FILE ->
                    context.getString(R.string.backup_err_empty_file)
                BackupSchemaValidator.ValidationErrorCode.MISSING_PAYLOAD ->
                    context.getString(R.string.backup_err_missing_payload)
                BackupSchemaValidator.ValidationErrorCode.CHECKSUM_FAILED ->
                    context.getString(R.string.backup_err_checksum_failed)
                BackupSchemaValidator.ValidationErrorCode.BAD_SIGNATURE ->
                    context.getString(R.string.backup_err_bad_signature)
                BackupSchemaValidator.ValidationErrorCode.UNSUPPORTED_VERSION ->
                    context.getString(R.string.backup_err_unsupported_version, invalid.errorArg.orEmpty())
                BackupSchemaValidator.ValidationErrorCode.INVALID_JSON ->
                    context.getString(
                        R.string.backup_err_invalid_json,
                        invalid.errorArg ?: context.getString(R.string.notice_unknown_error)
                    )
            }
        }
    }
}
