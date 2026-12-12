package com.dompetdetective

import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.appcompat.app.AppCompatActivity
import java.util.Locale
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dompetdetective.data.backup.BackupCrypto
import com.dompetdetective.data.backup.BackupSchemaValidator
import com.dompetdetective.data.local.TransactionEntity
import com.dompetdetective.domain.FinanceMath
import com.dompetdetective.i18n.LocaleManager
import com.dompetdetective.i18n.SupportedAppLanguage
import com.dompetdetective.reminders.ReminderNotificationContract
import com.dompetdetective.ui.components.QrisViewerDialog
import com.dompetdetective.ui.components.TransactionDialog
import com.dompetdetective.ui.components.TransactionPrefillDraft
import com.dompetdetective.ui.screens.AboutDompetScreen
import com.dompetdetective.ui.screens.HomeDashboardScreen
import com.dompetdetective.ui.screens.InvestigateScreen
import com.dompetdetective.ui.screens.MissionsScreen
import com.dompetdetective.ui.screens.OnboardingScreen
import com.dompetdetective.ui.screens.ProfileScreen
import com.dompetdetective.ui.screens.SupportDevelopmentScreen
import com.dompetdetective.ui.screens.WalletScreen
import com.dompetdetective.ui.theme.DompetTheme
import com.dompetdetective.ui.theme.NeonGreen
import com.dompetdetective.ui.viewmodel.DompetUiState
import com.dompetdetective.ui.viewmodel.DompetViewModel
import com.dompetdetective.update.AndroidUpdateChecker
import com.dompetdetective.update.InAppUpdateBanner
import com.dompetdetective.update.ReleaseDetailDialog
import com.dompetdetective.update.ReleaseMetadata
import com.dompetdetective.update.UpdateCheckStatus
import com.dompetdetective.update.UpdateNotificationManager
import com.dompetdetective.widget.WidgetLaunchContract
import kotlinx.coroutines.launch
import java.time.LocalDate

private data class MainLaunchCommand(
    val id: Long = 0L,
    val quickAddType: String? = null,
    val openTab: String? = null,
    val investigateSubTab: Int? = null,
    val openUpdateDialog: Boolean = false
)

class MainActivity : AppCompatActivity() {
    private val viewModel: DompetViewModel by viewModels()
    private val launchCommandState = mutableStateOf<MainLaunchCommand?>(null)

    override fun attachBaseContext(newBase: Context) {
        super.attachBaseContext(LocaleManager.wrapBaseContext(newBase))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        LocaleManager.applyInitialLocaleIfNeeded(this)
        parseLaunchIntent(intent)

        setContent {
            val uiState by viewModel.uiState.collectAsStateWithLifecycle()
            val layoutDir = if (uiState.isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr
            val baseContext = LocalContext.current
            val baseConfig = LocalConfiguration.current
            val currentLocale = if (baseConfig.locales.isEmpty) null else baseConfig.locales[0]
            val currentConfigLang = SupportedAppLanguage.fromLocale(currentLocale)

            if (uiState.ready) {
                SideEffect {
                    Locale.setDefault(Locale.forLanguageTag(uiState.activeLanguage.languageTag))
                }
            }

            val effectiveContext = remember(baseContext, baseConfig, uiState.activeLanguage, uiState.ready) {
                if (uiState.ready) {
                    LocaleManager.wrapContextIfLocaleMismatches(baseContext, uiState.activeLanguage)
                } else {
                    baseContext
                }
            }
            val effectiveConfig = remember(
                baseConfig,
                baseContext,
                effectiveContext,
                uiState.activeLanguage,
                uiState.ready,
                currentConfigLang
            ) {
                if (uiState.ready && (currentConfigLang != uiState.activeLanguage || effectiveContext !== baseContext)) {
                    val resolvedLocale = if (!effectiveContext.resources.configuration.locales.isEmpty) {
                        effectiveContext.resources.configuration.locales[0]
                    } else {
                        Locale.forLanguageTag(uiState.activeLanguage.languageTag)
                    }
                    LocaleManager.localizedConfigurationForLocale(baseConfig, resolvedLocale)
                } else {
                    baseConfig
                }
            }

            val launchCmd = launchCommandState.value

            CompositionLocalProvider(
                LocalLayoutDirection provides layoutDir,
                LocalConfiguration provides effectiveConfig,
                LocalContext provides effectiveContext
            ) {
                DompetTheme(darkTheme = uiState.prefs.darkTheme) {
                    DompetDetectiveRoot(
                        uiState = uiState,
                        viewModel = viewModel,
                        launchCommand = launchCmd,
                        onLaunchCommandConsumed = { launchCommandState.value = null }
                    )
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        parseLaunchIntent(intent)
    }

    private fun parseLaunchIntent(intent: Intent?) {
        if (intent == null) return
        val quickAddType = intent.getStringExtra(WidgetLaunchContract.EXTRA_QUICK_ADD_TYPE)
            ?.takeIf { it == "income" || it == "expense" }
        val openTab = intent.getStringExtra(ReminderNotificationContract.EXTRA_OPEN_TAB)
        val investigateSubTab = intent.getIntExtra(ReminderNotificationContract.EXTRA_INVESTIGATE_SUBTAB, -1)
            .takeIf { it in 0..3 }
        val openUpdate = intent.getBooleanExtra(UpdateNotificationManager.EXTRA_OPEN_UPDATE_DIALOG, false)
        if (quickAddType != null || openTab != null || investigateSubTab != null || openUpdate) {
            launchCommandState.value = MainLaunchCommand(
                id = System.nanoTime(),
                quickAddType = quickAddType,
                openTab = openTab,
                investigateSubTab = investigateSubTab,
                openUpdateDialog = openUpdate
            )
        }
    }

    override fun onResume() {
        super.onResume()
        viewModel.onSystemLocaleOrConfigurationChanged()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        viewModel.onSystemLocaleOrConfigurationChanged()
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DompetDetectiveRoot(
    uiState: DompetUiState,
    viewModel: DompetViewModel,
    launchCommand: MainLaunchCommand? = null,
    onLaunchCommandConsumed: () -> Unit = {}
) {
    if (!uiState.ready) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = NeonGreen)
        }
        return
    }

    var lockInitialized by rememberSaveable { mutableStateOf(false) }
    var isVaultLocked by rememberSaveable { mutableStateOf(false) }
    var pinInput by remember { mutableStateOf("") }
    var pinError by remember { mutableStateOf(false) }

    LaunchedEffect(uiState.ready, uiState.prefs.hasAppLockPin) {
        if (!lockInitialized) {
            lockInitialized = true
            isVaultLocked = uiState.prefs.hasAppLockPin
        } else if (!uiState.prefs.hasAppLockPin) {
            isVaultLocked = false
        }
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner, uiState.prefs.hasAppLockPin) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_STOP && uiState.prefs.hasAppLockPin) {
                isVaultLocked = true
                pinInput = ""
                pinError = false
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    if (uiState.prefs.hasAppLockPin && isVaultLocked) {
        BackHandler(enabled = true) {}
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .windowInsetsPadding(WindowInsets.safeDrawing)
                    .imePadding()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Icon(
                        imageVector = Icons.Filled.Lock,
                        contentDescription = null,
                        tint = NeonGreen,
                        modifier = Modifier.size(48.dp)
                    )
                    Text(
                        text = stringResource(R.string.app_lock_title),
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = stringResource(R.string.app_lock_subtitle),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center
                    )
                    OutlinedTextField(
                        value = pinInput,
                        onValueChange = {
                            pinInput = it.filter(Char::isDigit).take(6)
                            pinError = false
                        },
                        label = { Text(stringResource(R.string.app_lock_pin_label)) },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        isError = pinError,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (pinError) {
                        Text(
                            text = stringResource(R.string.app_lock_wrong_pin),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error
                        )
                    }
                    Button(
                        onClick = {
                            if (viewModel.verifyAppLockPin(pinInput)) {
                                isVaultLocked = false
                                pinInput = ""
                                pinError = false
                            } else {
                                pinError = true
                                pinInput = ""
                            }
                        },
                        enabled = pinInput.length in 4..6,
                        colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(stringResource(R.string.app_lock_unlock_btn))
                    }
                }
            }
        }
        return
    }

    if (!uiState.prefs.onboarded) {
        OnboardingScreen(
            initialMode = uiState.prefs.mode,
            initialNickname = uiState.prefs.nickname,
            languagePreference = uiState.prefs.languagePreference,
            activeLanguage = uiState.activeLanguage,
            onSelectManualLanguage = viewModel::selectManualLanguage,
            onReturnAutoLanguage = viewModel::returnToAutomaticLanguage,
            onComplete = viewModel::completeOnboarding
        )
        return
    }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    var currentTab by rememberSaveable { mutableStateOf("home") }
    var requestedInvestigateSubTab by remember { mutableStateOf<Int?>(null) }
    var profileSubScreen by rememberSaveable { mutableStateOf("main") }
    var qrisDialogOpen by rememberSaveable { mutableStateOf(false) }
    var txModalOpen by remember { mutableStateOf(false) }
    var txModalInitialType by remember { mutableStateOf("expense") }
    var editingTx by remember { mutableStateOf<TransactionEntity?>(null) }
    var txPrefillDraft by remember { mutableStateOf<TransactionPrefillDraft?>(null) }
    var pendingRestoreRawJson by remember { mutableStateOf<String?>(null) }
    var pendingRestorePreview by remember { mutableStateOf<BackupSchemaValidator.BackupSnapshot?>(null) }
    var restoreMergeMode by remember { mutableStateOf(true) }
    var pendingEncryptedRestoreRaw by remember { mutableStateOf<String?>(null) }
    var decryptPassphraseInput by remember { mutableStateOf("") }
    var exportOptionsOpen by remember { mutableStateOf(false) }
    var exportEncryptEnabled by remember { mutableStateOf(true) }
    var exportPassphraseInput by remember { mutableStateOf("") }
    var activeExportPassphrase by remember { mutableStateOf<String?>(null) }
    var releaseMetadata by remember { mutableStateOf<ReleaseMetadata?>(null) }
    var updateBannerVisible by rememberSaveable { mutableStateOf(false) }
    var updateDetailDialogOpen by rememberSaveable { mutableStateOf(false) }

    LaunchedEffect(launchCommand?.id, uiState.ready, uiState.prefs.onboarded, isVaultLocked) {
        if (launchCommand != null && uiState.ready && uiState.prefs.onboarded && !isVaultLocked) {
            launchCommand.openTab?.let { targetTab ->
                currentTab = targetTab
                if (targetTab != "profile") {
                    profileSubScreen = "main"
                }
            }
            launchCommand.investigateSubTab?.let { subTab ->
                requestedInvestigateSubTab = subTab
            }
            launchCommand.quickAddType?.let { type ->
                editingTx = null
                txPrefillDraft = null
                txModalInitialType = type
                txModalOpen = true
            }
            if (launchCommand.openUpdateDialog) {
                updateDetailDialogOpen = true
            }
            onLaunchCommandConsumed()
        }
    }

    LaunchedEffect(uiState.ready, uiState.prefs.onboarded) {
        if (uiState.ready && uiState.prefs.onboarded) {
            val res = AndroidUpdateChecker.checkLatestRelease(context, force = false)
            if (res.status != UpdateCheckStatus.ERROR) {
                releaseMetadata = res
                val shouldShow = AndroidUpdateChecker.shouldShowInAppBanner(context, res)
                updateBannerVisible = shouldShow
                if (res.status == UpdateCheckStatus.UPDATE_AVAILABLE) {
                    UpdateNotificationManager.maybePostUpdateNotification(context, res)
                    if (launchCommand?.openUpdateDialog == true) {
                        updateDetailDialogOpen = true
                    }
                }
            }
        }
    }

    LaunchedEffect(uiState.statusNotice) {
        val msg = uiState.statusNotice
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearStatusNotice()
        }
    }

    val exportJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        val pass = activeExportPassphrase
        activeExportPassphrase = null
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            runCatching {
                val jsonPayload = viewModel.exportJsonBackup(pass)
                context.contentResolver.openOutputStream(uri)?.use { stream ->
                    stream.write(jsonPayload.toByteArray(Charsets.UTF_8))
                }
            }.onSuccess {
                viewModel.setStatusNotice(context.getString(R.string.notice_backup_json_exported))
            }.onFailure { err ->
                viewModel.setStatusNotice(
                    context.getString(
                        R.string.notice_export_failed,
                        err.message ?: context.getString(R.string.notice_unknown_error)
                    )
                )
            }
        }
    }

    val exportCsvLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("text/csv")
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            runCatching {
                val csv = FinanceMath.buildPrivacySafeCsv(context, uiState.transactions)
                context.contentResolver.openOutputStream(uri)?.use { stream ->
                    stream.write(csv.toByteArray(Charsets.UTF_8))
                }
            }.onSuccess {
                viewModel.setStatusNotice(context.getString(R.string.notice_export_csv_success))
            }.onFailure { err ->
                viewModel.setStatusNotice(
                    context.getString(
                        R.string.notice_export_csv_failed,
                        err.message ?: context.getString(R.string.notice_unknown_error)
                    )
                )
            }
        }
    }

    val restoreJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        val raw = runCatching {
            context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }
        }.getOrNull()
        if (raw.isNullOrBlank()) {
            viewModel.setStatusNotice(context.getString(R.string.notice_backup_read_failed))
            return@rememberLauncherForActivityResult
        }
        if (BackupCrypto.isEncryptedEnvelope(raw)) {
            decryptPassphraseInput = ""
            pendingEncryptedRestoreRaw = raw
            return@rememberLauncherForActivityResult
        }
        when (val validated = BackupSchemaValidator.validateAndParse(raw)) {
            is BackupSchemaValidator.ValidationResult.Valid -> {
                restoreMergeMode = true
                pendingRestoreRawJson = raw
                pendingRestorePreview = validated.snapshot
            }
            is BackupSchemaValidator.ValidationResult.Invalid -> {
                viewModel.setStatusNotice(DompetViewModel.formatBackupValidationError(context, validated))
            }
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.app_name)) },
                actions = {
                    IconButton(onClick = viewModel::togglePrivacyMask) {
                        Icon(
                            imageVector = if (uiState.prefs.privacyMaskEnabled) {
                                Icons.Filled.VisibilityOff
                            } else {
                                Icons.Filled.Visibility
                            },
                            contentDescription = stringResource(
                                if (uiState.prefs.privacyMaskEnabled) {
                                    R.string.privacy_mask_show
                                } else {
                                    R.string.privacy_mask_hide
                                }
                            )
                        )
                    }
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = {
                    editingTx = null
                    txPrefillDraft = null
                    txModalInitialType = "expense"
                    txModalOpen = true
                },
                containerColor = NeonGreen
            ) {
                Icon(Icons.Filled.Add, contentDescription = stringResource(R.string.app_add_clue))
            }
        },
        bottomBar = {
            NavigationBar {
                listOf(
                    Triple("home", R.string.nav_home, Icons.Filled.Home),
                    Triple("wallet", R.string.nav_wallet, Icons.Filled.AccountBalanceWallet),
                    Triple("investigate", R.string.nav_investigate, Icons.Filled.Search),
                    Triple("missions", R.string.nav_missions, Icons.Filled.EmojiEvents),
                    Triple("profile", R.string.nav_profile, Icons.Filled.Person)
                ).forEach { (tabId, labelRes, icon) ->
                    NavigationBarItem(
                        selected = currentTab == tabId,
                        onClick = {
                            currentTab = tabId
                            if (tabId != "profile") {
                                profileSubScreen = "main"
                            }
                        },
                        icon = { Icon(icon, contentDescription = stringResource(labelRes)) },
                        label = { Text(stringResource(labelRes)) }
                    )
                }
            }
        }
    ) { innerPadding ->
        Column(modifier = Modifier.padding(innerPadding)) {
            val activeRelease = releaseMetadata
            if (activeRelease != null &&
                updateBannerVisible &&
                activeRelease.status == UpdateCheckStatus.UPDATE_AVAILABLE
            ) {
                InAppUpdateBanner(
                    release = activeRelease,
                    onViewDetails = { updateDetailDialogOpen = true },
                    onDismissLater = {
                        activeRelease.latestVersion?.let { ver ->
                            AndroidUpdateChecker.snoozeUpdateLater(context, ver)
                        }
                        updateBannerVisible = false
                    }
                )
            }
            Box(modifier = Modifier.weight(1f)) {
                when (currentTab) {
                    "home" -> HomeDashboardScreen(
                        uiState = uiState,
                        onAddTransaction = { type ->
                            editingTx = null
                            txPrefillDraft = null
                            txModalInitialType = type
                            txModalOpen = true
                        },
                        onScanReceipt = {
                            editingTx = null
                            txPrefillDraft = null
                            txModalInitialType = "expense"
                            txModalOpen = true
                        },
                        onNavigateToTab = { currentTab = it },
                        onClearDemoData = viewModel::clearDemoData,
                        onOpenQrisDialog = { qrisDialogOpen = true },
                        onSnoozeSupport = viewModel::snoozeSupportPrompt,
                        onDismissSupportForever = viewModel::dismissSupportPromptPermanently
                    )
                    "wallet" -> WalletScreen(
                        uiState = uiState,
                        onAddTransaction = { type ->
                            editingTx = null
                            txPrefillDraft = null
                            txModalInitialType = type
                            txModalOpen = true
                        },
                        onEditTransaction = { tx ->
                            editingTx = tx
                            txPrefillDraft = null
                            txModalInitialType = tx.type
                            txModalOpen = true
                        },
                        onDeleteTransaction = viewModel::deleteTransaction,
                        onCreateWallet = viewModel::createWallet,
                        onDeleteWallet = viewModel::deleteWallet,
                        onTransferWallets = { fromId, toId, amt, note ->
                            viewModel.transferBetweenWallets(fromId, toId, amt, note)
                        },
                        onUpsertBudget = viewModel::upsertBudget,
                        onAddDebt = viewModel::addDebt,
                        onToggleDebtSettled = viewModel::toggleDebtSettled,
                        onDeleteDebt = viewModel::deleteDebt
                    )
                    "investigate" -> InvestigateScreen(
                        uiState = uiState,
                        requestedSubTab = requestedInvestigateSubTab,
                        onSubTabConsumed = { requestedInvestigateSubTab = null },
                        onSolveCase = viewModel::markCaseSolved,
                        onCreateGoal = viewModel::createGoal,
                        onDepositGoal = viewModel::depositGoal,
                        onDeleteGoal = viewModel::deleteGoal,
                        onAddCoolingItem = viewModel::addCoolingItem,
                        onSkipCoolingItem = viewModel::skipCoolingItem,
                        onPurchaseCoolingItem = { item ->
                            editingTx = null
                            txPrefillDraft = TransactionPrefillDraft(
                                type = "expense",
                                amountIdr = item.amountIdr,
                                categoryKey = item.categoryKey,
                                note = item.itemName,
                                isNeed = false,
                                fromCoolingVaultId = item.id
                            )
                            txModalInitialType = "expense"
                            txModalOpen = true
                        },
                        onDeleteCoolingItem = viewModel::deleteCoolingItem
                    )
                    "missions" -> MissionsScreen(
                        uiState = uiState,
                        onClaimMission = viewModel::claimMission,
                        onCompleteQuiz = viewModel::completeQuiz,
                        onSolveEscapeRoom = viewModel::completeEscapeRoom
                    )
                    else -> when (profileSubScreen) {
                        "about" -> AboutDompetScreen(
                            onBack = { profileSubScreen = "main" },
                            onOpenSupportScreen = { profileSubScreen = "support" },
                            onOpenQrisDialog = { qrisDialogOpen = true },
                            sharedReleaseState = releaseMetadata,
                            onReleaseChecked = { nextRelease, isManual ->
                                if (nextRelease.status != UpdateCheckStatus.ERROR) {
                                    releaseMetadata = nextRelease
                                    if (isManual) {
                                        AndroidUpdateChecker.clearUpdateSnooze(context)
                                    }
                                    updateBannerVisible =
                                        AndroidUpdateChecker.shouldShowInAppBanner(context, nextRelease)
                                }
                            }
                        )
                        "support" -> SupportDevelopmentScreen(
                            onBack = { profileSubScreen = "main" },
                            onOpenQrisDialog = { qrisDialogOpen = true }
                        )
                        else -> ProfileScreen(
                            uiState = uiState,
                            onSelectManualLanguage = viewModel::selectManualLanguage,
                            onReturnAutoLanguage = viewModel::returnToAutomaticLanguage,
                            onSetMode = viewModel::setExperienceMode,
                            onSaveNickname = viewModel::setNickname,
                            onToggleTheme = viewModel::toggleDarkTheme,
                            onTogglePrivacyMask = viewModel::togglePrivacyMask,
                            onSetRemindersEnabled = viewModel::setRemindersEnabled,
                            onSetReminderHour = viewModel::setReminderHour,
                            onRunReminderCheckNow = viewModel::runReminderCheckNow,
                            onNotifyMessage = viewModel::setStatusNotice,
                            onSetAppLockPin = viewModel::setAppLockPin,
                            onDisableAppLock = viewModel::disableAppLock,
                            onClearDemoData = viewModel::clearDemoData,
                            onWipeAllData = viewModel::wipeAllLocalData,
                            onExportJsonBackup = {
                                exportOptionsOpen = true
                            },
                            onRestoreJsonBackup = {
                                restoreJsonLauncher.launch(arrayOf("application/json", "text/plain"))
                            },
                            onRollbackLastRestore = viewModel::rollbackLastRestore,
                            onExportCsvReport = {
                                exportCsvLauncher.launch("dompet_detective_report_${LocalDate.now()}.csv")
                            },
                            onOpenAbout = { profileSubScreen = "about" },
                            onOpenSupport = { profileSubScreen = "support" },
                            onOpenQrisDialog = { qrisDialogOpen = true }
                        )
                    }
                }
            }
        }
    }

    if (txModalOpen) {
        TransactionDialog(
            initialType = txModalInitialType,
            editing = editingTx,
            wallets = uiState.wallets,
            prefill = txPrefillDraft,
            onDismiss = {
                txModalOpen = false
                editingTx = null
                txPrefillDraft = null
            },
            onSave = { id, type, amt, cat, note, dateIso, isNeed, walletId ->
                val coolingId = txPrefillDraft?.fromCoolingVaultId
                viewModel.saveTransaction(id, type, amt, cat, note, dateIso, isNeed, walletId)
                if (!coolingId.isNullOrBlank()) {
                    viewModel.markCoolingPurchased(coolingId)
                }
                txModalOpen = false
                editingTx = null
                txPrefillDraft = null
            }
        )
    }

    if (exportOptionsOpen) {
        AlertDialog(
            onDismissRequest = { exportOptionsOpen = false },
            title = {
                Text(
                    text = stringResource(R.string.profile_export_options_title),
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(
                            checked = exportEncryptEnabled,
                            onCheckedChange = { exportEncryptEnabled = it }
                        )
                        Text(
                            text = stringResource(R.string.profile_export_encrypt_toggle),
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    if (exportEncryptEnabled) {
                        OutlinedTextField(
                            value = exportPassphraseInput,
                            onValueChange = { exportPassphraseInput = it },
                            label = { Text(stringResource(R.string.profile_passphrase_label)) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedButton(
                            onClick = { exportPassphraseInput = BackupCrypto.generateRecoveryKey() }
                        ) {
                            Text(stringResource(R.string.profile_generate_recovery_key_btn))
                        }
                        Text(
                            text = stringResource(R.string.profile_recovery_key_warning),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    enabled = !exportEncryptEnabled || exportPassphraseInput.isNotBlank(),
                    onClick = {
                        activeExportPassphrase = if (exportEncryptEnabled) exportPassphraseInput.trim() else null
                        exportOptionsOpen = false
                        val suffix = if (exportEncryptEnabled) "encrypted.json" else "json"
                        exportJsonLauncher.launch("dompet_detective_backup_${LocalDate.now()}.$suffix")
                    }
                ) {
                    Text(stringResource(R.string.profile_export_json_btn))
                }
            },
            dismissButton = {
                TextButton(onClick = { exportOptionsOpen = false }) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }

    pendingEncryptedRestoreRaw?.let { encryptedRaw ->
        AlertDialog(
            onDismissRequest = {
                pendingEncryptedRestoreRaw = null
                decryptPassphraseInput = ""
            },
            title = {
                Text(
                    text = stringResource(R.string.profile_unlock_ddenc2_title),
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = stringResource(R.string.profile_unlock_ddenc2_desc),
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedTextField(
                        value = decryptPassphraseInput,
                        onValueChange = { decryptPassphraseInput = it },
                        label = { Text(stringResource(R.string.profile_passphrase_label)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    enabled = decryptPassphraseInput.isNotBlank(),
                    onClick = {
                        when (val dec = BackupCrypto.decrypt(encryptedRaw, decryptPassphraseInput)) {
                            is BackupCrypto.CryptoResult.Success -> {
                                when (val validated = BackupSchemaValidator.validateAndParse(dec.text)) {
                                    is BackupSchemaValidator.ValidationResult.Valid -> {
                                        restoreMergeMode = true
                                        pendingRestoreRawJson = dec.text
                                        pendingRestorePreview = validated.snapshot
                                    }
                                    is BackupSchemaValidator.ValidationResult.Invalid -> {
                                        viewModel.setStatusNotice(
                                            DompetViewModel.formatBackupValidationError(context, validated)
                                        )
                                    }
                                }
                                pendingEncryptedRestoreRaw = null
                                decryptPassphraseInput = ""
                            }
                            is BackupCrypto.CryptoResult.Failure -> {
                                viewModel.setStatusNotice(context.getString(R.string.notice_backup_wrong_passphrase))
                            }
                        }
                    }
                ) {
                    Text(stringResource(R.string.profile_unlock_btn))
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        pendingEncryptedRestoreRaw = null
                        decryptPassphraseInput = ""
                    }
                ) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }

    pendingRestorePreview?.let { preview ->
        val rawToApply = pendingRestoreRawJson
        AlertDialog(
            onDismissRequest = {
                pendingRestorePreview = null
                pendingRestoreRawJson = null
            },
            title = {
                Text(
                    text = stringResource(R.string.profile_restore_confirm_title),
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = stringResource(
                            R.string.profile_restore_confirm_desc,
                            preview.transactions.size,
                            preview.wallets.size
                        )
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(
                            selected = restoreMergeMode,
                            onClick = { restoreMergeMode = true }
                        )
                        Text(
                            text = stringResource(R.string.profile_restore_mode_merge),
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(
                            selected = !restoreMergeMode,
                            onClick = { restoreMergeMode = false }
                        )
                        Text(
                            text = stringResource(R.string.profile_restore_mode_replace),
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = NeonGreen),
                    onClick = {
                        if (!rawToApply.isNullOrBlank()) {
                            val selectedMerge = restoreMergeMode
                            scope.launch {
                                viewModel.restoreJsonBackup(rawToApply, mergeMode = selectedMerge)
                            }
                        }
                        pendingRestorePreview = null
                        pendingRestoreRawJson = null
                    }
                ) {
                    Text(stringResource(R.string.common_confirm))
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        pendingRestorePreview = null
                        pendingRestoreRawJson = null
                    }
                ) {
                    Text(stringResource(R.string.common_cancel))
                }
            }
        )
    }

    if (updateDetailDialogOpen) {
        releaseMetadata?.let { activeRel ->
            ReleaseDetailDialog(
                release = activeRel,
                onDismiss = { updateDetailDialogOpen = false },
                onSnoozeLater = {
                    activeRel.latestVersion?.let { ver ->
                        AndroidUpdateChecker.snoozeUpdateLater(context, ver)
                    }
                    updateBannerVisible = false
                    updateDetailDialogOpen = false
                }
            )
        }
    }

    if (qrisDialogOpen) {
        QrisViewerDialog(onDismiss = { qrisDialogOpen = false })
    }
}
