import {
  DreamIconType,
  ExperienceMode,
  TransactionCategory,
} from '../types/dompet';

export type SupportedLanguage =
  | 'id'
  | 'en'
  | 'ms'
  | 'ar'
  | 'es'
  | 'pt'
  | 'fr'
  | 'de'
  | 'ja'
  | 'ko'
  | 'zh-CN'
  | 'hi';

export type LanguagePreference = 'auto' | SupportedLanguage;

export interface LanguageMetadata {
  code: SupportedLanguage;
  bcp47: string;
  nativeName: string;
  englishName: string;
  rtl: boolean;
  androidQualifier: string;
}

export const SUPPORTED_LANGUAGES: ReadonlyArray<LanguageMetadata> = [
  { code: 'id', bcp47: 'id-ID', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', rtl: false, androidQualifier: 'values-id' },
  { code: 'en', bcp47: 'en-US', nativeName: 'English', englishName: 'English', rtl: false, androidQualifier: 'values' },
  { code: 'ms', bcp47: 'ms-MY', nativeName: 'Bahasa Melayu', englishName: 'Malay', rtl: false, androidQualifier: 'values-ms' },
  { code: 'ar', bcp47: 'ar-SA', nativeName: 'العربية', englishName: 'Arabic', rtl: true, androidQualifier: 'values-ar' },
  { code: 'es', bcp47: 'es-ES', nativeName: 'Español', englishName: 'Spanish', rtl: false, androidQualifier: 'values-es' },
  { code: 'pt', bcp47: 'pt-BR', nativeName: 'Português', englishName: 'Portuguese', rtl: false, androidQualifier: 'values-pt' },
  { code: 'fr', bcp47: 'fr-FR', nativeName: 'Français', englishName: 'French', rtl: false, androidQualifier: 'values-fr' },
  { code: 'de', bcp47: 'de-DE', nativeName: 'Deutsch', englishName: 'German', rtl: false, androidQualifier: 'values-de' },
  { code: 'ja', bcp47: 'ja-JP', nativeName: '日本語', englishName: 'Japanese', rtl: false, androidQualifier: 'values-ja' },
  { code: 'ko', bcp47: 'ko-KR', nativeName: '한국어', englishName: 'Korean', rtl: false, androidQualifier: 'values-ko' },
  { code: 'zh-CN', bcp47: 'zh-CN', nativeName: '简体中文', englishName: 'Chinese Simplified', rtl: false, androidQualifier: 'values-zh-rCN' },
  { code: 'hi', bcp47: 'hi-IN', nativeName: 'हिन्दी', englishName: 'Hindi', rtl: false, androidQualifier: 'values-hi' },
];

export interface TranslationDictionary {
  app: {
    name: string;
    tagline: string;
    loadingVault: string;
    addClue: string;
    switchTheme: string;
  };
  nav: {
    home: string;
    wallet: string;
    investigate: string;
    missions: string;
    profile: string;
    primaryLabel: string;
    bottomLabel: string;
  };
  errorBoundary: {
    title: string;
    fallbackMessage: string;
    operationError: string;
    unknownPath: string;
    tryAgain: string;
    reloadApp: string;
  };
  common: {
    cancel: string;
    confirm: string;
    save: string;
    edit: string;
    delete: string;
    add: string;
    close: string;
    playAgain: string;
    sampleTag: string;
    needTag: string;
    wantTag: string;
    selected: string;
    comingSoon: string;
    dayUnit: string;
    daysUnit: string;
    perDay: string;
    perWeek: string;
    perMonth: string;
    weekdaysShort: [string, string, string, string, string, string, string];
  };
  modes: Record<ExperienceMode, {
    title: string;
    shortTitle: string;
    subtitle: string;
    highlights: [string, string, string];
  }>;
  onboarding: {
    headline: string;
    description: string;
    privacyNote: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    chooseModeLabel: string;
    languageLabel: string;
    startButton: string;
  };
  mascot: {
    moodLabel: string;
    moods: {
      happy: string;
      curious: string;
      celebrating: string;
      thinking: string;
    };
    headlines: {
      goalAchievedJunior: string;
      goalAchievedDefault: string;
      highSpendingJunior: string;
      highSpendingDefault: string;
      lowBalance: string;
      healthyPro: string;
      healthyDefault: string;
    };
    messages: {
      goalReachedWithName: string;
      goalReachedGeneric: string;
      negativeBalance: string;
      highSpendingPct: string;
      remainingForGoal: string;
      healthyWithGoal: string;
      healthyNoGoal: string;
    };
  };
  home: {
    greetingPrefix: string;
    demoBannerTitle: string;
    demoBannerDesc: string;
    removeDemoBtn: string;
    quickIncome: string;
    quickExpense: string;
    quickQuiz: string;
    quickTimeMachine: string;
    currentBalanceLabel: string;
    offlineVault: string;
    todayIncome: string;
    todayExpense: string;
    weeklySummaryTitle: string;
    weeklySummarySub: string;
    openWallet: string;
    weeklyLegend: string;
    monthNetPrefix: string;
    levelLabel: string;
    streakSuffix: string;
    xpToNext: string;
    maxRankReached: string;
    dailyMissionLabel: string;
    viewAll: string;
    savingsProgressTitle: string;
    manageGoals: string;
    goalAchievedShort: string;
    suggestedPaceWeekly: string;
    noGoalsYet: string;
    latestInvestigationTitle: string;
    openCaseBoard: string;
    noExpensesYet: string;
  };
  wallet: {
    balanceLabel: string;
    addIncome: string;
    addExpense: string;
    periods: {
      today: string;
      week: string;
      month: string;
      all: string;
    };
    incomeLabel: string;
    expenseLabel: string;
    netLabel: string;
    tabs: {
      transactions: string;
      budgets: string;
      debts: string;
    };
    searchPlaceholder: string;
    allTypes: string;
    incomeOnly: string;
    expensesOnly: string;
    allCategories: string;
    noTxMatch: string;
    noTxMatchHint: string;
    budgetsTitle: string;
    budgetsDesc: string;
    categoryLabel: string;
    monthlyLimitLabel: string;
    setBudgetBtn: string;
    overLimitBy: string;
    remainingThisMonth: string;
    debtsTitle: string;
    debtsDesc: string;
    recordTypeLabel: string;
    receivableOption: string;
    debtOption: string;
    personLabel: string;
    personPlaceholder: string;
    amountIdrLabel: string;
    addRecordBtn: string;
    noDebts: string;
    owesYou: string;
    youOwe: string;
    noNote: string;
    settledLabel: string;
    openLabel: string;
    reopenBtn: string;
    markSettledBtn: string;
    aprPercentLabel: string;
    minMonthlyPaymentLabel: string;
    payBtn: string;
    payAmountPlaceholder: string;
    payConfirmBtn: string;
    paidProgressLabel: string;
    aprTag: string;
    debtCalc: {
      kicker: string;
      title: string;
      subtitle: string;
      progressLabel: string;
      xpSummary: string;
      commitStrategyBtn: string;
      strategyClaimedBtn: string;
      strategyLabel: string;
      snowballName: string;
      snowballDesc: string;
      avalancheName: string;
      avalancheDesc: string;
      extraPaymentLabel: string;
      totalMonthlyBudget: string;
      kpiPayoffTime: string;
      kpiMonthsValue: string;
      kpiTargetDate: string;
      kpiTotalInterest: string;
      kpiTotalPaid: string;
      kpiComparison: string;
      avalancheSaves: string;
      snowballEqualHint: string;
      snowballFirstWinHint: string;
      unpayableWarning: string;
      chartTitle: string;
      chartSelectedLegend: string;
      chartCompareLegend: string;
      chartMonthAxis: string;
      payoffOrderTitle: string;
      payoffOrderItem: string;
      rateInputLabel: string;
      minPayInputLabel: string;
      emptyTitle: string;
      emptyDesc: string;
      useSandboxBtn: string;
      sandboxBanner: string;
      exitSandboxBtn: string;
    };
  };
  txModal: {
    editTitle: string;
    addTitle: string;
    expenseTab: string;
    incomeTab: string;
    amountLabel: string;
    formattedPrefix: string;
    categoryLabel: string;
    dateLabel: string;
    needWantPrompt: string;
    essentialNeed: string;
    funWant: string;
    noteLabel: string;
    notePlaceholder: string;
    saveChanges: string;
    saveTransaction: string;
  };
  validation: {
    invalidAmount: string;
    amountPositive: string;
    wholeRupiah: string;
    amountMax: string;
    selectCategory: string;
    invalidDate: string;
    noteTooLong: string;
    goalNameShort: string;
    goalNameLong: string;
    negativeSavings: string;
    personNameShort: string;
  };
  investigate: {
    tabs: {
      mysteries: string;
      savings: string;
      timemachine: string;
    };
    mysteryBannerKicker: string;
    mysteryBannerTitle: string;
    mysteryBannerSub: string;
    noCluesTitle: string;
    noCluesSub: string;
    potentialSavings: string;
    clueReviewed: string;
    markClueReviewed: string;
    cases: {
      largestTitle: string;
      largestHeadline: string;
      largestDetail: string;
      frequentTitle: string;
      frequentHeadline: string;
      frequentDetail: string;
      smallLeaksTitle: string;
      smallLeaksHeadline: string;
      smallLeaksDetail: string;
      spikeTitle: string;
      spikeHeadline: string;
      spikeDetail: string;
      needsWantsTitle: string;
      needsWantsHeadline: string;
      needsWantsDetailHigh: string;
      needsWantsDetailGood: string;
    };
    savingsTitle: string;
    savingsSub: string;
    closeForm: string;
    newDreamGoal: string;
    createGoalTitle: string;
    goalNameLabel: string;
    goalNamePlaceholder: string;
    dreamIconLabel: string;
    targetAmountLabel: string;
    startingSavingsLabel: string;
    targetDateLabel: string;
    saveGoalBtn: string;
    emptyWishlistTitle: string;
    emptyWishlistSub: string;
    flexibleTimeline: string;
    targetPrefix: string;
    savedPrefix: string;
    goalPrefix: string;
    goalReachedMsg: string;
    suggestedGoalPace: string;
    addSavingsBtn: string;
    timeMachineKicker: string;
    timeMachineTitle: string;
    timeMachineSub: string;
    needGoalForTm: string;
    selectGoalLabel: string;
    remainingLabel: string;
    dailyPaceLabel: string;
    estimatedArrivalFor: string;
    alreadyAchieved: string;
    savedPerWeek: string;
    scenarios: {
      gentle: string;
      steady: string;
      turbo: string;
    };
    reachedToday: string;
    arrivesOn: string;
  };
  missions: {
    rankHeader: string;
    levelOf: string;
    streakGentle: string;
    tabs: {
      missions: string;
      academy: string;
    };
    challengesTitle: string;
    cadence: {
      daily: string;
      weekly_7d: string;
      monthly_30d: string;
    };
    claimed: string;
    claimXp: string;
    completeAndClaim: string;
    badgesTitle: string;
    unlocked: string;
    lockedHint: string;
    academyTabs: {
      quizzes: string;
      needswants: string;
      escape: string;
      business: string;
      lessons: string;
    };
    nwKicker: string;
    nwTitle: string;
    scoreLabel: string;
    itemOf: string;
    nwFeedbackRightNeed: string;
    nwFeedbackWrongNeed: string;
    nwFeedbackRightWant: string;
    nwFeedbackWrongWant: string;
    nwComplete: string;
    quizCompleted: string;
    quizCorrectPrefix: string;
    quizWrongPrefix: string;
    escapeStageOf: string;
    escapeTitle: string;
    escapeUnlockedTitle: string;
    escapeUnlockedDesc: string;
    escapeReplay: string;
    escapeCluePrefix: string;
    bizKicker: string;
    bizTitle: string;
    bizCashLabel: string;
    bizDayCupsLabel: string;
    bizIngredientCost: string;
    bizPriceLabel: string;
    bizPriceTip: string;
    bizOpenStand: string;
    bizComplete: string;
    bizCapitalNote: string;
    bizNewRun: string;
    bizTable: {
      day: string;
      cost: string;
      sold: string;
      revenue: string;
      profit: string;
      cupsUnit: string;
    };
    lessonExamplePrefix: string;
    items: Record<string, { title: string; description: string }>;
    badges: Record<string, { title: string; description: string }>;
    quizzes: Record<string, { topic: string; question: string; options: string[]; explanation: string }>;
    nwItems: Array<{ item: string; tip: string }>;
    escapeStages: Array<{ title: string; story: string; clue: string; options: Array<{ label: string; feedback: string }> }>;
    lessons: Record<string, { title: string; summary: string; example: string }>;
  };
  profile: {
    title: string;
    subtitle: string;
    lightModeBtn: string;
    darkModeBtn: string;
    nicknameLabel: string;
    ageRangeLabel: string;
    ageOptions: {
      prefer_not: string;
      under_13: string;
      '13_17': string;
      '18_24': string;
      '25_plus': string;
    };
    modeLabel: string;
    countryLabel: string;
    provinceLabel: string;
    provincePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    noGpsNote: string;
    profileSavedBtn: string;
    saveProfileBtn: string;
    languageSectionTitle: string;
    languageSectionSub: string;
    languageCurrentIndicator: string;
    languageAutoSource: string;
    languageManualSource: string;
    languageUseAutoBtn: string;
    languageSelectLabel: string;
    moneyWrappedKicker: string;
    moneyWrappedTitle: string;
    monthlyIncome: string;
    monthlySpending: string;
    savedInGoals: string;
    topCategory: string;
    exportCsvBtn: string;
    calendarTitle: string;
    calendarHint: string;
    activityOn: string;
    noActivityOnDay: string;
    roadmapTitle: string;
    roadmapDesc: string;
    driveBackupTitle: string;
    driveBackupSub: string;
    privacyTitle: string;
    privacyDesc: string;
    removeDemoBtn: string;
    confirmDeleteAllBtn: string;
    deleteAllBtn: string;
  };
  about: {
    entryTitle: string;
    entrySub: string;
    openAboutBtn: string;
    pageTitle: string;
    backToProfile: string;
    founderLabel: string;
    brandLabel: string;
    roleLabel: string;
    versionLabel: string;
    yearLabel: string;
    officialChannelsTitle: string;
    instagramAria: string;
    tiktokAria: string;
    whatsappAria: string;
    founderDashboardTitle: string;
    founderDashboardStatus: string;
    founderDashboardDesc: string;
    founderCapabilitiesTitle: string;
    founderCapabilities: string[];
    founderSecurityTitle: string;
    founderSecurityRules: string[];
    openFounderDashboardBtn: string;
  };
  founderAdmin: {
    pageTitle: string;
    backToAbout: string;
    statusBadge: string;
    rbacNoticeTitle: string;
    rbacNoticeDesc: string;
    privacyBoundaryTitle: string;
    privacyBoundaryDesc: string;
    awaitingBackendLabel: string;
    placeholderDash: string;
    serverActionDisabledBtn: string;
    userStatsTitle: string;
    userStatsSub: string;
    totalUsersLabel: string;
    dauLabel: string;
    mauLabel: string;
    growth30dLabel: string;
    languageDistLabel: string;
    regionDistLabel: string;
    editionBreakdownLabel: string;
    editionFreeLabel: string;
    editionProLabel: string;
    featureAnalyticsTitle: string;
    featureAnalyticsSub: string;
    popularFeaturesLabel: string;
    appVersionsLabel: string;
    feedbackQueueTitle: string;
    feedbackQueueEmpty: string;
    announcementsTitle: string;
    announcementsSub: string;
    announcementTitlePlaceholder: string;
    announcementBodyPlaceholder: string;
    publishServerOnlyBtn: string;
    announcementsEmpty: string;
  };
  support: {
    entryTitle: string;
    entrySub: string;
    openSupportBtn: string;
    pageTitle: string;
    backBtn: string;
    headline: string;
    bodyParagraph1: string;
    bodyParagraph2: string;
    bodyParagraph3: string;
    bodyParagraph4: string;
    recipientCardTitle: string;
    recipientNameLabel: string;
    ownerLabel: string;
    methodLabel: string;
    nmidLabel: string;
    supportViaQrisBtn: string;
    gentlePromptTitle: string;
    gentlePromptDesc: string;
    laterBtn: string;
    neverShowBtn: string;
    qrisModalTitle: string;
    qrisManualNote: string;
    qrisZoomIn: string;
    qrisZoomOut: string;
    qrisResetZoom: string;
    qrisSaveBtn: string;
    qrisShareBtn: string;
    qrisCloseBtn: string;
    qrisBackBtn: string;
    qrisSavedNotice: string;
    qrisShareCopiedNotice: string;
    qrisMissingTitle: string;
    qrisMissingDesc: string;
    qrisAttachLocalBtn: string;
  };
  cloudDrive: {
    signInWithGoogle: string;
    signOutBtn: string;
    connectDriveBtn: string;
    reconnectDriveBtn: string;
    signedInAs: string;
    driveConnectedBadge: string;
    tokenNeededNotice: string;
    backupNowBtn: string;
    refreshListBtn: string;
    overwriteBtn: string;
    restoreBtn: string;
    deleteBtn: string;
    noBackupsYet: string;
    loadingBackups: string;
    backupSuccess: string;
    overwriteSuccess: string;
    restoreSuccess: string;
    deleteSuccess: string;
    confirmOverwriteTitle: string;
    confirmOverwriteDesc: string;
    confirmRestoreTitle: string;
    confirmRestoreDesc: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    restoreSummaryLabel: string;
    liveAnnouncementsTitle: string;
    publishLiveBtn: string;
    archiveBtn: string;
    activateBtn: string;
    errorListBackups: string;
    errorProfileSync: string;
    errorCreateBackup: string;
    errorPreviewBackup: string;
    errorOperationFailed: string;
    errorPublishAnnouncement: string;
    statusSectionTitle: string;
    statusOfflineBadge: string;
    statusExpiredBadge: string;
    statusDisconnectedBadge: string;
    lastBackupLabel: string;
    lastSyncLabel: string;
    neverLabel: string;
    activeFileLabel: string;
    syncNowBtn: string;
    restoreMenuBtn: string;
    syncFileBtn: string;
    syncNoDiff: string;
    syncSuccessSummary: string;
    restoreResultSummary: string;
    restoreModeMergeLabel: string;
    restoreModeReplaceLabel: string;
    restorePreviewCounts: string;
    restoreConflictWarning: string;
    snapshotRollbackBtn: string;
    snapshotRollbackDone: string;
    conflictModalTitle: string;
    conflictModalDesc: string;
    conflictLocalTitle: string;
    conflictCloudTitle: string;
    conflictKeepLocalBtn: string;
    conflictKeepCloudBtn: string;
    conflictChooseAllLocal: string;
    conflictChooseAllCloud: string;
    conflictReviewBothBtn: string;
    conflictHideDetailsBtn: string;
    conflictApplyBtn: string;
    historyTitle: string;
    historyEmpty: string;
    historyActionBackupCreate: string;
    historyActionBackupUpdate: string;
    historyActionRestoreMerge: string;
    historyActionRestoreReplace: string;
    historyActionRollback: string;
    historyActionSyncManual: string;
    historyStatusSuccess: string;
    historyStatusConflict: string;
    historyStatusCancelled: string;
    historyStatusFailed: string;
    manualSyncNote: string;
    errorOffline: string;
    errorTokenExpired: string;
  };
  localVault: {
    title: string;
    subtitle: string;
    encryptToggleLabel: string;
    passphraseLabel: string;
    passphrasePlaceholder: string;
    generateKeyBtn: string;
    copyKeyBtn: string;
    keyCopiedNotice: string;
    recoveryKeyWarning: string;
    exportBtn: string;
    exportSuccessEncrypted: string;
    exportSuccessPlain: string;
    exportEmptyPassphraseErr: string;
    importBtn: string;
    passphrasePromptTitle: string;
    passphrasePromptDesc: string;
    decryptBtn: string;
    wrongPassphraseErr: string;
    previewTitle: string;
    rollbackBtn: string;
    rollbackDoneNotice: string;
  };
  privacy: {
    hideAmounts: string;
    showAmounts: string;
    maskedBadge: string;
  };
  feedback: {
    cardTitle: string;
    cardDesc: string;
    openBtn: string;
    modalTitle: string;
    modalSubtitle: string;
    categoryLabel: string;
    categoryFeedback: string;
    categoryBug: string;
    messageLabel: string;
    messagePlaceholder: string;
    privacyHint: string;
    sensitiveWarning: string;
    consentLabel: string;
    submitBtn: string;
    submittingBtn: string;
    authRequiredNotice: string;
    offlineNotice: string;
    successNotice: string;
    errorShortMessage: string;
    errorConsentRequired: string;
    errorSubmitFailed: string;
  };
  levels: Record<number, string>;
  categories: Record<TransactionCategory, string>;
  dreamIcons: Record<DreamIconType, string>;
}
