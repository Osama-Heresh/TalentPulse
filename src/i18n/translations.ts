import type {
  CompanySize,
  EmployeeStatus,
  Industry,
  JobLevel,
  Locale,
  NavModuleId,
  OrgUnitType,
  Role,
} from '@/src/types/domain';

export interface TranslationBundle {
  brand: {
    name: string;
    nameAr: string;
    subtitle: string;
    tagline: string;
  };
  common: {
    language: string;
    english: string;
    arabic: string;
    loading: string;
    save: string;
    saving: string;
    cancel: string;
    create: string;
    edit: string;
    view: string;
    archive: string;
    approve: string;
    reject: string;
    search: string;
    filterAll: string;
    active: string;
    archived: string;
    status: string;
    actions: string;
    back: string;
    continue: string;
    signOut: string;
    retry: string;
    refresh: string;
    close: string;
    noResults: string;
    demoTag: string;
    liveTag: string;
    exportExcel: string;
    draft: string;
    approved: string;
    pending: string;
    rejected: string;
  };
  industries: Record<Industry, string>;
  sizes: Record<CompanySize, string>;
  roles: Record<Role, { label: string; scope: string }>;
  unitTypes: Record<OrgUnitType, string>;
  jobLevels: Record<JobLevel, string>;
  employeeStatuses: Record<EmployeeStatus, string>;
  navGroups: {
    intelligence: string;
    organization: string;
    performance: string;
    administration: string;
  };
  nav: Record<NavModuleId, string>;
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    forgotTitle: string;
    forgotSubtitle: string;
    googleContinue: string;
    orEmail: string;
    fullName: string;
    workEmail: string;
    password: string;
    confirmPassword: string;
    signInBtn: string;
    createAccountBtn: string;
    sendResetBtn: string;
    forgotPasswordLink: string;
    noAccountPrompt: string;
    registerLink: string;
    haveAccountPrompt: string;
    loginLink: string;
    backToLogin: string;
    resetSentTitle: string;
    resetSentBody: string;
    verifyTitle: string;
    verifySubtitle: string;
    verifyResend: string;
    verifyCheck: string;
    verifySentToast: string;
    emailProviderNoticeTitle: string;
    emailProviderNoticeBody: string;
    passwordMismatch: string;
    passwordMinLength: string;
    heroHeadline: string;
    heroBody: string;
    heroPillar1: string;
    heroPillar2: string;
    heroPillar3: string;
    supportedSectors: string;
    membershipSuspendedTitle: string;
    membershipSuspendedBody: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    stepBadge: string;
    companyName: string;
    companyNamePlaceholder: string;
    companyNameAr: string;
    companyNameArPlaceholder: string;
    website: string;
    websitePlaceholder: string;
    emailDomain: string;
    emailDomainPlaceholder: string;
    country: string;
    countryPlaceholder: string;
    industry: string;
    industryPlaceholder: string;
    size: string;
    sizePlaceholder: string;
    logoLabel: string;
    logoHint: string;
    uploadLogo: string;
    removeLogo: string;
    submitBtn: string;
    submittingBtn: string;
    storageFallbackNote: string;
    successToast: string;
    cancelToWorkspace: string;
  };
  topbar: {
    notifications: string;
    markAllRead: string;
    noNotifications: string;
    switchCompany: string;
    newCompany: string;
    myRole: string;
    tenantId: string;
    viewAllNotifications: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    modeLive: string;
    modeDemo: string;
    demoBannerTitle: string;
    demoBannerDesc: string;
    switchToLive: string;
    previewDemo: string;
    emptyStateTitle: string;
    emptyStateBody: string;
    emptyActionDept: string;
    emptyActionPreviewDemo: string;
    kpiWorkforce: string;
    kpiEvaluationCycle: string;
    kpiDepartments: string;
    kpiPendingReviews: string;
    kpiUnitEmployees: string;
    kpiUnitCompletion: string;
    kpiUnitActiveUnits: string;
    kpiUnitActionRequired: string;
    deptOverviewTitle: string;
    deptOverviewDesc: string;
    deptColName: string;
    deptColCode: string;
    deptColTarget: string;
    deptColManager: string;
    deptColScore: string;
    deptColStatus: string;
    rbacCardTitle: string;
    rbacCardDesc: string;
    currentAccess: string;
    aiBriefTitle: string;
    aiBriefDesc: string;
    aiBriefGenerate: string;
    aiBriefGenerating: string;
    aiBriefNotConfigured: string;
    aiBriefPriorityKpis: string;
    aiBriefGovernance: string;
    aiBriefNextStep: string;
    aiBriefEmpty: string;
    wpTotalEmployees: string;
    wpActiveEmployees: string;
    wpBranches: string;
    wpApprovedPositions: string;
    wpOccupiedPositions: string;
    wpVacantPositions: string;
    wpHeadcountByDept: string;
    wpHeadcountByBranch: string;
    wpPositionDistribution: string;
    wpMatchingStats: string;
    wpAvgMatchScore: string;
    wpPendingMatches: string;
    wpApprovedMatches: string;
    wpUsersSuffix: string;
    wpUnitsSuffix: string;
    wpFilledSuffix: string;
    wpActiveSuffix: string;
    wpTotalSuffix: string;
    wpTemplatesSuffix: string;
    wpPendingSuffix: string;
  };
  departments: {
    title: string;
    subtitle: string;
    addBtn: string;
    editTitle: string;
    createTitle: string;
    dialogDesc: string;
    nameEn: string;
    nameAr: string;
    code: string;
    codeHint: string;
    headcountTarget: string;
    managerName: string;
    emptyTitle: string;
    emptyDesc: string;
    readOnlyNotice: string;
    createdToast: string;
    updatedToast: string;
    archivedToast: string;
  };
  orgBuilder: {
    title: string;
    subtitle: string;
    tabHierarchy: string;
    tabUnits: string;
    tabBranches: string;
    addBranch: string;
    addUnit: string;
    branchNameEn: string;
    branchNameAr: string;
    branchCode: string;
    city: string;
    isHq: string;
    unitType: string;
    parentUnit: string;
    branch: string;
    description: string;
    approvedHeadcount: string;
    currentHeadcount: string;
    rootLevel: string;
    noBranchesTitle: string;
    noBranchesDesc: string;
    noHierarchyTitle: string;
    noHierarchyDesc: string;
    reportingTree: string;
    branchCreated: string;
    branchUpdated: string;
    managerEmployee: string;
    selfParentError: string;
  };
  positions: {
    title: string;
    subtitle: string;
    tabCatalog: string;
    tabAiBuilder: string;
    tabLibrary: string;
    tabMatching: string;
    addManual: string;
    generateWithAi: string;
    titleEn: string;
    titleAr: string;
    code: string;
    department: string;
    jobFamily: string;
    jobLevel: string;
    reportsTo: string;
    approvedPositions: string;
    occupiedPositions: string;
    vacancies: string;
    jobPurpose: string;
    responsibilities: string;
    dailyDuties: string;
    qualifications: string;
    experienceYears: string;
    techCompetencies: string;
    behavCompetencies: string;
    certifications: string;
    skills: string;
    kpisTitle: string;
    generateKpisBtn: string;
    kpiWeightTotal: string;
    kpiWeightWarning: string;
    evalWeights: string;
    additionalInstructions: string;
    regenerate: string;
    approvePosition: string;
    useTemplate: string;
    emptyTitle: string;
    emptyDesc: string;
    aiBuilderDesc: string;
    kpiName: string;
    kpiTarget: string;
    kpiUnit: string;
    kpiWeight: string;
    kpiDesc: string;
    kpiMethod: string;
    kpiEvidence: string;
    freqMonthly: string;
    freqQuarterly: string;
    freqSemiAnnual: string;
    freqAnnual: string;
    evalKpisPct: string;
    evalCompsPct: string;
    evalBehaviorPct: string;
    requireKpiApproval: string;
    normalizeWeights: string;
    templateLoadedToast: string;
    enterTitleToast: string;
    jdGeneratedToast: string;
    kpisGeneratedToast: string;
    selectDeptToast: string;
    titleCodeRequiredToast: string;
    evalWeightsWarning: string;
    updatedToast: string;
    createdToast: string;
    selectMatchInputsToast: string;
    matchCompleteToast: string;
    matchApprovedToast: string;
    matchRejectedToast: string;
    kpisLabel: string;
    roleKpisSuffix: string;
  };
  employees: {
    title: string;
    subtitle: string;
    addBtn: string;
    editTitle: string;
    profileTitle: string;
    employeeNumber: string;
    fullNameEn: string;
    fullNameAr: string;
    email: string;
    phone: string;
    nationalIdRef: string;
    hireDate: string;
    directManager: string;
    employmentHistory: string;
    trainingHistory: string;
    education: string;
    languages: string;
    previousEvaluations: string;
    documentsTitle: string;
    uploadDocument: string;
    sortBy: string;
    sortName: string;
    sortDept: string;
    sortPosition: string;
    sortManager: string;
    sortHireDate: string;
    sortStatus: string;
    emptyTitle: string;
    emptyDesc: string;
    protectedPiiNotice: string;
    selectDeptError: string;
    updatedToast: string;
    createdToast: string;
    docUploadedToast: string;
    docUploadFailedToast: string;
    docSizeError: string;
    docTypeError: string;
    loadingPii: string;
    downloadDocument: string;
    deleteDocument: string;
    docDeletedToast: string;
    docDeletedMetadataOnlyToast: string;
    downloadFailedToast: string;
    downloadCv: string;
  };
  cvProcessing: {
    title: string;
    subtitle: string;
    dropTitle: string;
    dropHint: string;
    selectFiles: string;
    processQueue: string;
    processingStatus: string;
    reviewQueueTitle: string;
    duplicateWarning: string;
    approveCreate: string;
    approveLink: string;
    rejectBtn: string;
    targetDept: string;
    targetBranch: string;
    targetPosition: string;
    achievements: string;
    relevantQuals: string;
    emptyTitle: string;
    emptyDesc: string;
    clearQueue: string;
    linkExistingLabel: string;
    createNewOption: string;
    linkedPrefix: string;
    unsupportedFile: string;
    fileTooLarge: string;
    extractedToast: string;
    selectDeptToast: string;
    nameRequiredToast: string;
    approvedLinkToast: string;
    approvedCreateToast: string;
    rejectedToast: string;
    selectDeptPlaceholder: string;
    downloadCv: string;
    storageNotDeployedNotice: string;
    storageDisabledNotice: string;
  };
  matching: {
    title: string;
    subtitle: string;
    selectEmployee: string;
    selectPosition: string;
    runMatchBtn: string;
    runningMatch: string;
    matchScore: string;
    matchingQuals: string;
    relevantExp: string;
    matchingSkills: string;
    missingComps: string;
    trainingReq: string;
    explanation: string;
    approveAssignment: string;
    rejectMatch: string;
    meritDisclaimer: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabProfile: string;
    tabAccess: string;
    tabAudit: string;
    profileTitle: string;
    profileDesc: string;
    isolationTitle: string;
    isolationDesc: string;
    membersTitle: string;
    membersDesc: string;
    roleMatrixTitle: string;
    roleMatrixDesc: string;
    auditTitle: string;
    auditDesc: string;
    saveSuccess: string;
    memberColName: string;
    memberColRole: string;
    memberColTitle: string;
    memberColStatus: string;
    auditColAction: string;
    auditColSummary: string;
    auditColActor: string;
    auditColTimestamp: string;
    auditColRole: string;
    tierLabel: string;
    logoSizeError: string;
    logoUploadedToast: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    unreadFilter: string;
    markRead: string;
    markAllRead: string;
    allReadToast: string;
    emptyTitle: string;
    emptyDesc: string;
    categoryFilterLabel: string;
    priorityFilterLabel: string;
    openRecord: string;
    preferencesBtn: string;
    preferencesTitle: string;
    preferencesDesc: string;
    rolePolicyLabel: string;
    userPreferenceLabel: string;
    inAppChannelLabel: string;
    externalChannelLabel: string;
    externalNoticeTitle: string;
    externalNoticeBody: string;
    minPriorityLabel: string;
    savePreferencesBtn: string;
    preferencesSavedToast: string;
    priorities: {
      low: string;
      medium: string;
      high: string;
      urgent: string;
    };
    categories: {
      evaluations: string;
      objectives_kpis: string;
      tasks: string;
      learning_development: string;
      talent_succession: string;
      hr_approvals: string;
      system_announcements: string;
    };
    channels: {
      none: string;
      email_when_configured: string;
      sms_when_configured: string;
    };
  };
  foundation: {
    stageTag: string;
    capabilitiesTitle: string;
    permissionsTitle: string;
    readinessTitle: string;
    readinessBody: string;
    goToDashboard: string;
    goToDepartments: string;
  };
  evaluations: {
    title: string;
    subtitle: string;
    tabDashboard: string;
    tabMyEvaluations: string;
    tabTeamReviews: string;
    tabCycles: string;
    tabTemplates: string;
    tabFrameworks: string;
    liveMode: string;
    demoMode: string;
    demoBannerTitle: string;
    demoBannerDesc: string;
    kpiTotalIncluded: string;
    kpiAssigned: string;
    kpiNotStarted: string;
    kpiInProgress: string;
    kpiAwaitingManager: string;
    kpiCompleted: string;
    kpiOverdue: string;
    kpiAvgScore: string;
    insufficientAvg: string;
    gradeDistribution: string;
    statusBreakdown: string;
    filterCycle: string;
    filterBranch: string;
    filterDept: string;
    filterPosition: string;
    filterManager: string;
    allCycles: string;
    allBranches: string;
    allDepts: string;
    allPositions: string;
    allManagers: string;
    createFramework: string;
    editFramework: string;
    frameworkNameEn: string;
    frameworkNameAr: string;
    categoriesTitle: string;
    totalWeightLabel: string;
    weightsMustEqual100: string;
    addCategory: string;
    scaleMin: string;
    scaleMax: string;
    gradesTitle: string;
    frequencyLabel: string;
    workflowLabel: string;
    wfManagerOnly: string;
    wfManagerThenHr: string;
    wfHrCalibration: string;
    freqQuarterly: string;
    freqMidYear: string;
    freqAnnual: string;
    applicabilityTitle: string;
    createTemplate: string;
    editTemplate: string;
    selectPositionSource: string;
    templateTitleEn: string;
    templateTitleAr: string;
    inheritFromPosition: string;
    previewForm: string;
    publishApprove: string;
    criteriaTitle: string;
    addCriterion: string;
    requiredEvidenceLabel: string;
    sourcePositionKpi: string;
    sourceCompetency: string;
    sourceFramework: string;
    sourceCustom: string;
    createCycle: string;
    cycleNameEn: string;
    cycleNameAr: string;
    periodLabel: string;
    startDate: string;
    endDate: string;
    selfDeadline: string;
    managerDeadline: string;
    openCycle: string;
    closeCycle: string;
    assignEmployees: string;
    assignModalTitle: string;
    assignModalDesc: string;
    selectTemplate: string;
    selectEmployees: string;
    overrideEvaluator: string;
    defaultDirectManager: string;
    confirmAssign: string;
    openWorkspace: string;
    selfAssessmentTab: string;
    managerReviewTab: string;
    evidenceTab: string;
    historyTab: string;
    achievementLabel: string;
    completionPercent: string;
    employeeComment: string;
    overallEmployeeComments: string;
    saveDraft: string;
    submitSelfBtn: string;
    lockedSelfNotice: string;
    managerScoreLabel: string;
    managerCommentLabel: string;
    evidenceNoteLabel: string;
    strengthsLabel: string;
    weaknessesLabel: string;
    trainingRecsLabel: string;
    overallManagerComments: string;
    submitManagerBtn: string;
    returnRevisionBtn: string;
    returnReasonPrompt: string;
    approveEvalBtn: string;
    missingDataTitle: string;
    missingDataDesc: string;
    uploadEvidenceTitle: string;
    evidenceCriterion: string;
    evidenceTitle: string;
    evidenceNotes: string;
    chooseFile: string;
    uploadEvidenceBtn: string;
    snapshotNotice: string;
    statuses: {
      not_started: string;
      in_progress: string;
      awaiting_manager: string;
      returned_for_revision: string;
      manager_submitted: string;
      approved: string;
      closed: string;
    };
    emptyEvaluations: string;
    emptyEvaluationsDesc: string;
    noLinkedEmployeeNotice: string;
  };
  continuousPerf: {
    title: string;
    subtitle: string;
    liveMode: string;
    demoMode: string;
    demoToggle: string;
    demoBanner: string;
    exportExcel: string;
    tabs: {
      dashboard: string;
      objectives: string;
      tasks: string;
      kpis: string;
      checkIns: string;
      timeline: string;
    };
    metrics: {
      objectiveCompletion: string;
      taskCompletion: string;
      overdueTasks: string;
      blockedTasks: string;
      kpiAchievement: string;
      checkInCompletion: string;
      totalObjectives: string;
      completedTasks: string;
    };
    filters: {
      allDepartments: string;
      allBranches: string;
      allPositions: string;
      allManagers: string;
      allEmployees: string;
      allStatuses: string;
      allTypes: string;
      allCategories: string;
      searchPlaceholder: string;
      fromDate: string;
      toDate: string;
      milestonesOnly: string;
      overdueOnly: string;
    };
    analytics: {
      deptProgress: string;
      branchComparison: string;
      employeeTrends: string;
      department: string;
      branch: string;
      employee: string;
      objectivesCount: string;
      avgProgress: string;
      kpiAvg: string;
      tasksOverdue: string;
      checkInsDone: string;
      noData: string;
    };
    objectives: {
      assignBtn: string;
      editTitle: string;
      createTitle: string;
      titleLabel: string;
      descLabel: string;
      typeLabel: string;
      scopeLabel: string;
      parentObjective: string;
      noParent: string;
      department: string;
      position: string;
      employee: string;
      manager: string;
      startDate: string;
      dueDate: string;
      targetValue: string;
      measurementUnit: string;
      weight: string;
      priority: string;
      linkedKpi: string;
      noLinkedKpi: string;
      successCriteria: string;
      status: string;
      progress: string;
      evidenceNotes: string;
      updateProgressBtn: string;
      cascadingBadge: string;
      childObjectives: string;
      empty: string;
      emptyDesc: string;
      types: {
        strategic: string;
        department: string;
        individual: string;
        operational: string;
        development: string;
      };
      scopes: {
        company: string;
        department: string;
        employee: string;
      };
      statuses: {
        draft: string;
        active: string;
        at_risk: string;
        completed: string;
        cancelled: string;
      };
    };
    tasks: {
      createBtn: string;
      createTitle: string;
      objectiveLabel: string;
      employeeLabel: string;
      titleLabel: string;
      descLabel: string;
      priorityLabel: string;
      startDate: string;
      dueDate: string;
      deliverable: string;
      isMilestone: string;
      requiresApproval: string;
      updateProgressBtn: string;
      progressPercent: string;
      statusLabel: string;
      employeeComment: string;
      managerComment: string;
      evidenceSummary: string;
      attachFile: string;
      downloadAttachment: string;
      approveCompletion: string;
      requestRevision: string;
      historyTitle: string;
      noHistory: string;
      overdueBadge: string;
      approachingBadge: string;
      milestoneBadge: string;
      empty: string;
      statuses: {
        not_started: string;
        in_progress: string;
        blocked: string;
        completed: string;
        cancelled: string;
      };
      approvalStatuses: {
        not_required: string;
        pending_review: string;
        approved: string;
        revision_requested: string;
      };
      priorities: {
        low: string;
        medium: string;
        high: string;
        critical: string;
      };
    };
    kpis: {
      createBtn: string;
      syncFromPositionBtn: string;
      createTitle: string;
      employeeLabel: string;
      objectiveLabel: string;
      kpiName: string;
      periodLabel: string;
      metricType: string;
      direction: string;
      targetValue: string;
      unit: string;
      weight: string;
      actualValue: string;
      achievement: string;
      recordBtn: string;
      recordTitle: string;
      qualitativeNote: string;
      evidenceSummary: string;
      approveBtn: string;
      markInvalidBtn: string;
      excludedNotice: string;
      zeroTargetBlocked: string;
      empty: string;
      metricTypes: {
        numeric: string;
        percentage: string;
        currency: string;
        quantity: string;
        time: string;
        quality_compliance: string;
        qualitative: string;
      };
      directions: {
        higher_is_better: string;
        lower_is_better: string;
      };
      statuses: {
        pending_measurement: string;
        submitted: string;
        approved: string;
        invalid: string;
      };
    };
    checkIns: {
      createBtn: string;
      createTitle: string;
      employeeLabel: string;
      cadenceLabel: string;
      sessionDate: string;
      linkedObjectives: string;
      progressSummary: string;
      challenges: string;
      managerFeedback: string;
      obstacles: string;
      correctiveActions: string;
      developmentNeeds: string;
      followUpDate: string;
      acknowledgeBtn: string;
      acknowledgeNote: string;
      acknowledgedBadge: string;
      empty: string;
      cadences: {
        weekly: string;
        monthly: string;
        quarterly: string;
        ad_hoc: string;
      };
      statuses: {
        scheduled: string;
        completed: string;
        acknowledged: string;
      };
    };
    timeline: {
      empty: string;
      visibilityMgmt: string;
      visibilityAll: string;
      categories: {
        objective: string;
        task: string;
        kpi: string;
        checkin: string;
        feedback: string;
        milestone: string;
        evaluation: string;
        development: string;
        training: string;
        talent: string;
        succession: string;
      };
    };
    evalIntegration: {
      cutoffDateLabel: string;
      cutoffHelp: string;
      panelTitle: string;
      panelDesc: string;
      loadEvidenceBtn: string;
      attachSelectedBtn: string;
      targetCriterionLabel: string;
      alreadyLinked: string;
      immutableNotice: string;
      noCandidates: string;
      summaryStats: string;
    };
  };
  learningDev: {
    title: string;
    subtitle: string;
    liveMode: string;
    demoMode: string;
    demoBanner: string;
    exportExcel: string;
    fairnessBanner: string;
    tabs: {
      overview: string;
      skillsGap: string;
      idps: string;
      catalog: string;
      enrollments: string;
      effectiveness: string;
      advisor: string;
    };
    filters: {
      allDepartments: string;
      allBranches: string;
      allJobFamilies: string;
      allPositions: string;
      fromDate: string;
      toDate: string;
      reset: string;
    };
    metrics: {
      participationRate: string;
      completionRate: string;
      confirmedGaps: string;
      insufficientEvidence: string;
      avgIdpProgress: string;
      certificationCoverage: string;
      trainingInvestment: string;
      postTrainingKpiDelta: string;
      deptNeedsTitle: string;
      topGapsTitle: string;
      effectivenessTrendTitle: string;
    };
    skillsGap: {
      runTitle: string;
      selectEmployee: string;
      runBtn: string;
      running: string;
      saveBtn: string;
      reviewBtn: string;
      reviewerNotes: string;
      demonstratedSkills: string;
      improvementSkills: string;
      missingCompetencies: string;
      strengths: string;
      developmentPriorities: string;
      evidenceCitations: string;
      insufficientBanner: string;
      empty: string;
      statuses: {
        confirmed_gap: string;
        insufficient_evidence: string;
        meeting_requirements: string;
      };
      categories: {
        technical: string;
        behavioral: string;
        kpi: string;
        certification: string;
        leadership: string;
      };
    };
    idp: {
      generateAiBtn: string;
      generating: string;
      createManualBtn: string;
      selectEmployee: string;
      linkedGapLabel: string;
      targetDateLabel: string;
      planTitle: string;
      desiredLevel: string;
      objectives: string;
      skillGaps: string;
      activities: string;
      successCriteria: string;
      reviewDates: string;
      approveBtn: string;
      requestChangesBtn: string;
      markCompleteBtn: string;
      managerComments: string;
      acknowledgeBtn: string;
      acknowledgeNote: string;
      acknowledgedBadge: string;
      updateProgressBtn: string;
      employeeNotes: string;
      evidenceNotes: string;
      verifiedCourseBadge: string;
      internalCustomBadge: string;
      humanReviewNotice: string;
      empty: string;
      statuses: {
        draft: string;
        pending_approval: string;
        approved: string;
        changes_requested: string;
        completed: string;
      };
      activityStatuses: {
        planned: string;
        in_progress: string;
        completed: string;
      };
    };
    catalog: {
      addCourseBtn: string;
      editCourseTitle: string;
      recommendAiBtn: string;
      recommending: string;
      focusTopicLabel: string;
      titleEn: string;
      titleAr: string;
      provider: string;
      category: string;
      deliveryMethod: string;
      description: string;
      skillsAddressed: string;
      learningObjectives: string;
      durationHours: string;
      durationLabel: string;
      costAmount: string;
      verifiedUrl: string;
      jobFamilies: string;
      prerequisites: string;
      certAvailable: string;
      activeLabel: string;
      inactiveLabel: string;
      assignBtn: string;
      unverifiedTopicWarning: string;
      empty: string;
      methods: {
        online_course: string;
        certification: string;
        technical_training: string;
        soft_skills: string;
        leadership: string;
        compliance: string;
        on_the_job: string;
        mentoring: string;
        coaching: string;
        knowledge_sharing: string;
        workshop: string;
      };
    };
    enrollments: {
      assignBtn: string;
      assignTitle: string;
      selectEmployee: string;
      selectCourse: string;
      customTitle: string;
      dueDate: string;
      linkIdp: string;
      acceptBtn: string;
      updateProgressBtn: string;
      feedbackLabel: string;
      ratingLabel: string;
      uploadCertBtn: string;
      downloadCertBtn: string;
      verifyBtn: string;
      rejectCertBtn: string;
      verifierComment: string;
      protectedCertNotice: string;
      empty: string;
      statuses: {
        assigned: string;
        accepted: string;
        in_progress: string;
        completed: string;
        cancelled: string;
      };
      verificationStatuses: {
        not_submitted: string;
        pending_verification: string;
        verified: string;
        rejected: string;
      };
    };
    effectiveness: {
      title: string;
      subtitle: string;
      causationCallout: string;
      preKpi: string;
      postKpi: string;
      kpiDelta: string;
      preTasks: string;
      postTasks: string;
      preEval: string;
      postEval: string;
      idpProgress: string;
      certVerified: string;
      adequacy: {
        sufficient_comparison: string;
        partial_evidence: string;
        insufficient_baseline: string;
      };
      empty: string;
    };
    advisor: {
      title: string;
      subtitle: string;
      scopeEmployeeNotice: string;
      scopeLeaderNotice: string;
      placeholder: string;
      sendBtn: string;
      thinking: string;
      starterPromptsTitle: string;
      starterLeader: string[];
      starterEmployee: string[];
    };
  };
  talentIntel: {
    title: string;
    subtitle: string;
    liveMode: string;
    demoMode: string;
    demoBanner: string;
    governanceBanner: string;
    employeePersonalTitle: string;
    employeePersonalDesc: string;
    employeePersonalEmpty: string;
    tabs: {
      dashboard: string;
      nineBox: string;
      succession: string;
      retention: string;
      capabilities: string;
      advisor: string;
      reports: string;
    };
    filters: {
      allBranches: string;
      allDepartments: string;
      allPositions: string;
      allJobFamilies: string;
      allJobLevels: string;
      allPeriods: string;
      allStatuses: string;
      reset: string;
    };
    dashboard: {
      assessedEmployees: string;
      highPerformance: string;
      highPotential: string;
      readyPromotion: string;
      needsDevelopment: string;
      criticalNoSuccessor: string;
      skillsCoverage: string;
      avgIdpProgress: string;
      deptDistributionTitle: string;
      capabilityGapsSummary: string;
      noData: string;
    };
    nineBox: {
      title: string;
      subtitle: string;
      computeBtn: string;
      computing: string;
      periodLabel: string;
      configureBtn: string;
      configTitle: string;
      highThreshold: string;
      medThreshold: string;
      minSignals: string;
      perfAxisHigh: string;
      perfAxisMed: string;
      perfAxisDev: string;
      potAxisHigh: string;
      potAxisMed: string;
      potAxisDev: string;
      insufficientTitle: string;
      insufficientDesc: string;
      overrideBtn: string;
      overrideReasonLabel: string;
      hrApproveBtn: string;
      hrRejectBtn: string;
      hrNotesLabel: string;
      evidenceTitle: string;
      perfEvidenceLabel: string;
      potSignalsLabel: string;
      draftsExcludedNote: string;
      manualOverrideTag: string;
      approvalStatuses: {
        draft: string;
        pending_hr_approval: string;
        hr_approved: string;
        rejected: string;
      };
      readinessStatuses: {
        ready_for_consideration: string;
        developing_readiness: string;
        not_ready: string;
        insufficient_evidence: string;
      };
      signals: {
        learningAgility: string;
        competencyGrowth: string;
        responsibilityComplexity: string;
        leadershipEvidence: string;
        objectiveConsistency: string;
        idpProgress: string;
        additionalResponsibilities: string;
      };
    };
    succession: {
      title: string;
      subtitle: string;
      advisoryBanner: string;
      createBtn: string;
      editBtn: string;
      positionLabel: string;
      criticalityLabel: string;
      importanceLabel: string;
      incumbentLabel: string;
      vacancyImpactLabel: string;
      addCandidateBtn: string;
      candidateLabel: string;
      readinessLabel: string;
      missingCompetenciesLabel: string;
      missingQualificationsLabel: string;
      linkedIdpLabel: string;
      activitiesLabel: string;
      progressLabel: string;
      notesLabel: string;
      empty: string;
      criticalities: {
        mission_critical: string;
        high: string;
        medium: string;
      };
      coverageStatuses: {
        covered_ready_now: string;
        pipeline_in_progress: string;
        no_identified_successor: string;
      };
      readinessLevels: {
        ready_now: string;
        ready_1_2_years: string;
        ready_3_5_years: string;
        development_required: string;
        no_identified_successor: string;
      };
    };
    retention: {
      title: string;
      subtitle: string;
      ethicsBanner: string;
      addRecordBtn: string;
      recordTitle: string;
      activeHeadcount: string;
      historicalExits: string;
      turnoverRate: string;
      stabilityRate: string;
      internalTransfers: string;
      trainingParticipation: string;
      avgEngagement: string;
      tenureTitle: string;
      deptTableTitle: string;
      criticalExposureTitle: string;
      themesTitle: string;
      indicatorsTitle: string;
      suppressedTag: string;
      historicalFactTag: string;
      statisticalTrendTag: string;
      periodField: string;
      deptField: string;
      headcountStartField: string;
      headcountEndField: string;
      voluntaryExitsField: string;
      involuntaryExitsField: string;
      retirementsField: string;
      transfersInField: string;
      transfersOutField: string;
      engagementField: string;
      themesField: string;
      notesField: string;
      trends: {
        improving: string;
        stable: string;
        declining: string;
        insufficient_data: string;
      };
    };
    capabilities: {
      title: string;
      subtitle: string;
      competencyCoverage: string;
      certificationCoverage: string;
      positionsAnalyzed: string;
      heatmapTitle: string;
      deptCoverageTitle: string;
      shortagesTitle: string;
      positionGapsTitle: string;
      requiredExpLabel: string;
      recommendedTrainingLabel: string;
      noShortages: string;
    };
    advisor: {
      title: string;
      subtitle: string;
      fairnessNotice: string;
      scopeDepartmentLabel: string;
      periodUsedLabel: string;
      dataSourcesLabel: string;
      placeholder: string;
      sendBtn: string;
      thinking: string;
      starterTitle: string;
      starterQuestions: string[];
    };
    reports: {
      title: string;
      subtitle: string;
      exportWorkbookBtn: string;
      printPdfBtn: string;
      generatedLabel: string;
      selectReportLabel: string;
      types: {
        talent_distribution: string;
        nine_box_talent: string;
        succession_planning: string;
        critical_position_coverage: string;
        workforce_retention: string;
        skills_competency_coverage: string;
        org_development_priorities: string;
      };
    };
  };
  copilot: {
    title: string;
    subtitle: string;
    governanceNotice: string;
    scopeDepartmentLabel: string;
    allDepartmentsOption: string;
    clearChat: string;
    placeholder: string;
    sendBtn: string;
    thinking: string;
    starterTitle: string;
    starterEmployeeTitle: string;
    starterLeadershipQuestions: string[];
    starterEmployeeQuestions: string[];
    factsTitle: string;
    analysisTitle: string;
    recommendationsTitle: string;
    periodLabel: string;
    sourcesLabel: string;
    scopeLabel: string;
    relatedModulesLabel: string;
    suggestedActionsTitle: string;
    suggestedActionsHint: string;
    reviewAndConfirmBtn: string;
    actionExecutedLabel: string;
    confirmModalTitle: string;
    confirmModalDesc: string;
    targetRecordLabel: string;
    recipientLabel: string;
    optionalNoteLabel: string;
    confirmExecuteBtn: string;
    executingBtn: string;
    actionSuccessToast: string;
    openDraftBriefingBtn: string;
    liveModeNotice: string;
  };
  inbox: {
    title: string;
    subtitle: string;
    totalPending: string;
    overdueItems: string;
    highPriorityItems: string;
    allTypesFilter: string;
    allPrioritiesFilter: string;
    commentPlaceholder: string;
    openOriginalBtn: string;
    approveBtn: string;
    acknowledgeBtn: string;
    markReviewedBtn: string;
    returnBtn: string;
    rejectBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    fullReviewHint: string;
    demoReadonlyHint: string;
    approvedToast: string;
    returnedToast: string;
    rejectedToast: string;
    acknowledgedToast: string;
    reviewedToast: string;
    types: {
      evaluation_self_review: string;
      evaluation_manager_review: string;
      evaluation_hr_approval: string;
      idp_approval: string;
      certificate_verification: string;
      task_completion_approval: string;
      kpi_review: string;
      nine_box_approval: string;
      succession_review: string;
      employee_acknowledgment: string;
    };
  };
  briefings: {
    title: string;
    subtitle: string;
    tabBriefings: string;
    tabReminders: string;
    cadenceLabel: string;
    cadences: {
      daily: string;
      weekly: string;
      monthly: string;
      quarterly: string;
    };
    periodLabelField: string;
    startDateField: string;
    endDateField: string;
    departmentScopeField: string;
    computeMetricsBtn: string;
    draftAiNarrativeBtn: string;
    draftingAi: string;
    briefingTitleField: string;
    narrativeField: string;
    saveDraftBtn: string;
    approveLockBtn: string;
    lockedImmutableBadge: string;
    printPdfBtn: string;
    exportExcelBtn: string;
    historyTitle: string;
    historyEmpty: string;
    attentionAreasTitle: string;
    noAttentionAreas: string;
    draftSavedToast: string;
    approvedLockedToast: string;
    aiDraftedToast: string;
    metrics: {
      completedEvals: string;
      overdueEvals: string;
      pendingInbox: string;
      objectiveProgress: string;
      trainingCompletion: string;
      competencyCoverage: string;
      turnoverRate: string;
      criticalGaps: string;
    };
    reminders: {
      title: string;
      subtitle: string;
      schedulerHonestNoticeTitle: string;
      schedulerHonestNoticeBody: string;
      scopeLabel: string;
      companyDefaultScope: string;
      departmentOverrideScope: string;
      masterToggleLabel: string;
      leadDaysLabel: string;
      priorityLabel: string;
      saveConfigBtn: string;
      savedToast: string;
      runNowBtn: string;
      runningBtn: string;
      runCompleteToast: string;
      workflowLogTitle: string;
      workflowLogEmpty: string;
      categories: {
        upcoming_evaluation_deadlines: string;
        overdue_self_assessments: string;
        manager_review_deadlines: string;
        incomplete_objectives: string;
        delayed_tasks: string;
        overdue_idp_activities: string;
        training_completion_deadlines: string;
        upcoming_certificate_expiry: string;
        scheduled_succession_reviews: string;
      };
    };
  };
  strategicWorkforce: {
    title: string;
    subtitle: string;
    modeLive: string;
    modeDemo: string;
    demoBannerTitle: string;
    demoBannerDesc: string;
    demoProfiles: {
      demo_hospital_group: string;
      demo_manufacturing_co: string;
      demo_university: string;
    };
    tabs: {
      executiveAnalytics: string;
      forecasting: string;
      costIntelligence: string;
      scenarios: string;
      futureSkills: string;
      advisor: string;
      reports: string;
    };
    filters: {
      branch: string;
      department: string;
      jobFamily: string;
      position: string;
      jobLevel: string;
      period: string;
      all: string;
      reset: string;
    };
    kpis: {
      currentHeadcount: string;
      activeVsTarget: string;
      vacancyRate: string;
      competencyCoverage: string;
      successionCoverage: string;
      trainingParticipation: string;
      idpProgress: string;
      monthlyPayroll: string;
    };
    analytics: {
      deptHeadcountTitle: string;
      posHeadcountTitle: string;
      hiringTrendTitle: string;
      tenureTitle: string;
      perfTitle: string;
      dataQualityTitle: string;
      costPreviewTitle: string;
      costRestrictedNotice: string;
    };
    forecasting: {
      title: string;
      horizon1Y: string;
      horizon3Y: string;
      horizon5Y: string;
      assumptionsTitle: string;
      growthRate: string;
      attritionRate: string;
      useHistoricalAttrition: string;
      internalPromotionFill: string;
      leadTimeDays: string;
      newDeptsCount: string;
      newDeptHeadcount: string;
      automationEff: string;
      avgEmpCost: string;
      recCostPerHire: string;
      trnBudgetPerEmp: string;
      saveModelBtn: string;
      lockSnapshotBtn: string;
      confidenceLabel: string;
      insufficientWarningTitle: string;
      limitationsDisclaimer: string;
      yearlyTableTitle: string;
      deptProjectionTitle: string;
      snapshotsHistoryTitle: string;
    };
    cost: {
      title: string;
      privacyBanner: string;
      accessDeniedTitle: string;
      accessDeniedDesc: string;
      totalPayrollAnnual: string;
      monthlyCost: string;
      recruitmentBudget: string;
      trainingBudget: string;
      overtimeSupplied: string;
      totalBudget: string;
      budgetVariance: string;
      deptAllocTitle: string;
      branchCostTitle: string;
      salaryBandsTitle: string;
      editPlanTitle: string;
      savePlanBtn: string;
      notSupplied: string;
    };
    scenarios: {
      title: string;
      isolationBanner: string;
      builderTitle: string;
      comparisonTitle: string;
      versionsTitle: string;
      archetypeLabel: string;
      scenarioName: string;
      scenarioNameAr: string;
      deltaPct: string;
      newRoles: string;
      restructuringPct: string;
      automationPct: string;
      reskillingMult: string;
      outsourcingPct: string;
      freezeToggle: string;
      requiredSkills: string;
      saveScenarioBtn: string;
      approveBtn: string;
      archetypes: {
        company_expansion: string;
        new_department: string;
        new_hospital_branch: string;
        factory_production_expansion: string;
        recruitment_freeze: string;
        restructuring: string;
        automation: string;
        increased_training: string;
        outsourcing: string;
      };
    };
    futureSkills: {
      title: string;
      subtitle: string;
      totalSkills: string;
      criticalGaps: string;
      catalogCoverage: string;
      activeIdps: string;
      openTrainingModule: string;
    };
    advisor: {
      title: string;
      subtitle: string;
      demoNotice: string;
      placeholder: string;
      askBtn: string;
      askingBtn: string;
      secFacts: string;
      secAssumptions: string;
      secProjections: string;
      secLimitations: string;
      secRecommendations: string;
    };
    reports: {
      title: string;
      subtitle: string;
      printBtn: string;
      excelBtn: string;
      types: {
        annual_workforce_planning: string;
        three_year_strategy: string;
        five_year_outlook: string;
        workforce_cost_report: string;
        department_staffing_report: string;
        skills_gap_forecast: string;
        scenario_comparison_report: string;
        executive_workforce_briefing: string;
      };
    };
  };
}

export const TRANSLATIONS: Record<Locale, TranslationBundle> = {
  en: {
    brand: {
      name: 'TalentPulse',
      nameAr: 'نبض المواهب',
      subtitle: 'AI Workforce Intelligence',
      tagline: 'Enterprise Performance Evaluation & Workforce Development Platform',
    },
    common: {
      language: 'Language',
      english: 'English',
      arabic: 'العربية',
      loading: 'Loading...',
      save: 'Save Changes',
      saving: 'Saving...',
      cancel: 'Cancel',
      create: 'Create',
      edit: 'Edit',
      view: 'View',
      archive: 'Archive',
      approve: 'Approve',
      reject: 'Reject',
      search: 'Search...',
      filterAll: 'All',
      active: 'Active',
      archived: 'Archived',
      status: 'Status',
      actions: 'Actions',
      back: 'Back',
      continue: 'Continue',
      signOut: 'Sign Out',
      retry: 'Retry',
      refresh: 'Refresh',
      close: 'Close',
      noResults: 'No matching records found.',
      demoTag: 'DEMO',
      liveTag: 'LIVE',
      exportExcel: 'Export Excel',
      draft: 'Draft',
      approved: 'Approved',
      pending: 'Pending Review',
      rejected: 'Rejected',
    },
    industries: {
      healthcare: 'Healthcare & Medical Services',
      education: 'Education & Academic Institutions',
      manufacturing: 'Manufacturing & Industrial Operations',
      construction: 'Construction & Engineering',
      finance: 'Finance, Banking & Insurance',
      hospitality: 'Hospitality & Tourism',
      trade: 'Trade, Retail & Distribution',
      technology: 'Technology & Digital Services',
    },
    sizes: {
      '50-100': '50–100 employees',
      '101-250': '101–250 employees',
      '251-500': '251–500 employees',
      '501-1000': '501–1,000 employees',
      '1000+': '1,000+ employees',
    },
    roles: {
      super_admin: {
        label: 'SaaS Super Admin',
        scope: 'Platform-wide governance, tenant lifecycle, and security oversight',
      },
      company_owner: {
        label: 'Company Owner',
        scope: 'Full tenant administration, billing, departments, and executive analytics',
      },
      hr_manager: {
        label: 'HR Manager',
        scope: 'Workforce directory, evaluation cycles, KPIs, training, and HR policies',
      },
      dept_manager: {
        label: 'Department Manager',
        scope: 'Department structure, team KPIs, supervisor reviews, and comparisons',
      },
      supervisor: {
        label: 'Supervisor',
        scope: 'Direct report evaluations, shift/team KPI tracking, and coaching',
      },
      employee: {
        label: 'Employee',
        scope: 'Personal KPIs, self-evaluations, CV profile, and development plans',
      },
    },
    unitTypes: {
      department: 'Department',
      subdepartment: 'Subdepartment',
      org_unit: 'Organizational Unit',
      team: 'Team',
    },
    jobLevels: {
      entry: 'Entry Level',
      specialist: 'Specialist',
      senior: 'Senior',
      lead: 'Team Lead / Supervisor',
      manager: 'Manager',
      director: 'Director',
      executive: 'Executive',
    },
    employeeStatuses: {
      active: 'Active',
      on_leave: 'On Leave',
      suspended: 'Suspended',
      resigned: 'Resigned',
      terminated: 'Terminated',
      retired: 'Retired',
    },
    navGroups: {
      intelligence: 'Executive Intelligence',
      organization: 'Organization & Talent',
      performance: 'Performance & Growth',
      administration: 'Governance & Billing',
    },
    nav: {
      'executive-dashboard': 'Workforce Dashboard',
      'ai-copilot': 'AI HR Copilot',
      'organization-builder': 'Organization Builder',
      departments: 'Departments',
      'positions-jds': 'Positions & Job Descriptions',
      employees: 'Employees',
      'cv-management': 'CV Management',
      'performance-evaluations': 'Performance Evaluations',
      'kpis-objectives': 'KPIs & Objectives',
      'approval-inbox': 'Approval & Task Inbox',
      'employee-comparisons': 'Employee Comparisons',
      'development-training': 'Development & Training',
      'talent-intelligence': 'Talent & Retention Intelligence',
      'management-briefings': 'Briefings & Automation',
      'analytics-reports': 'Analytics & Reports',
      notifications: 'Notifications',
      'company-settings': 'Company Settings',
      'subscription-billing': 'Subscription & Billing',
      'integration-center': 'Integration Center & API',
    },
    auth: {
      loginTitle: 'Sign in to TalentPulse',
      loginSubtitle: 'Access your organization workspace with enterprise role isolation.',
      registerTitle: 'Create your enterprise account',
      registerSubtitle: 'Start setting up your organization workforce intelligence workspace.',
      forgotTitle: 'Reset your password',
      forgotSubtitle: 'Enter your work email address to receive a Firebase password reset link.',
      googleContinue: 'Continue with Google',
      orEmail: 'or continue with work email',
      fullName: 'Full Name',
      workEmail: 'Work Email',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      signInBtn: 'Sign In',
      createAccountBtn: 'Create Account',
      sendResetBtn: 'Send Reset Link',
      forgotPasswordLink: 'Forgot password?',
      noAccountPrompt: 'New to TalentPulse?',
      registerLink: 'Create account',
      haveAccountPrompt: 'Already have an account?',
      loginLink: 'Sign in',
      backToLogin: 'Back to Sign In',
      resetSentTitle: 'Password reset link sent',
      resetSentBody: 'Check your inbox for instructions to reset your password.',
      verifyTitle: 'Verify your email address',
      verifySubtitle: 'Security rules require a verified email before creating or accessing tenant records.',
      verifyResend: 'Resend Verification Email',
      verifyCheck: 'I Have Verified — Continue',
      verifySentToast: 'Verification email sent. Please check your inbox.',
      emailProviderNoticeTitle: 'Email/Password Sign-In Not Yet Enabled',
      emailProviderNoticeBody:
        'Use "Continue with Google" for instant access, or enable Email/Password in Firebase Console (Authentication > Sign-in method).',
      passwordMismatch: 'Passwords do not match.',
      passwordMinLength: 'Password must be at least 8 characters.',
      heroHeadline: 'Workforce intelligence built for multi-site enterprises',
      heroBody:
        'Unify organizational structure, bilingual performance evaluations, KPI alignment, and AI-assisted workforce development inside isolated tenant workspaces.',
      heroPillar1: 'Strict multi-tenant isolation with 6-tier role-based access control',
      heroPillar2: 'Full English & Arabic support with native RTL workspace mirroring',
      heroPillar3: 'Server-side Gemini workforce intelligence ready for staged rollout',
      supportedSectors: 'Healthcare · Education · Manufacturing · Construction · Finance · Hospitality · Trade · Technology',
      membershipSuspendedTitle: 'Workspace Access Restricted',
      membershipSuspendedBody: 'Your membership or organization workspace is currently suspended or inactive. Contact your Company Owner or Platform Administrator.',
    },
    onboarding: {
      title: 'Configure your organization workspace',
      subtitle: 'Establish your isolated company tenant, industry profile, and branding.',
      stepBadge: 'Company Onboarding · Tenant Initialization',
      companyName: 'Company Name (English)',
      companyNamePlaceholder: 'e.g. Al Noor Medical Group',
      companyNameAr: 'Company Name (Arabic — Optional)',
      companyNameArPlaceholder: 'مثال: مجموعة النور الطبية',
      website: 'Corporate Website',
      websitePlaceholder: 'https://company.com',
      emailDomain: 'Corporate Email Domain',
      emailDomainPlaceholder: 'company.com',
      country: 'Headquarters Country',
      countryPlaceholder: 'e.g. Saudi Arabia, UAE, Egypt, United Kingdom',
      industry: 'Industry Sector',
      industryPlaceholder: 'Select industry',
      size: 'Company Size',
      sizePlaceholder: 'Select workforce size',
      logoLabel: 'Company Logo',
      logoHint: 'PNG, JPG, or WebP up to 2MB. Stored securely in Firebase Storage.',
      uploadLogo: 'Upload Logo',
      removeLogo: 'Remove',
      submitBtn: 'Initialize Organization Workspace',
      submittingBtn: 'Creating Isolated Tenant...',
      storageFallbackNote: 'Logo upload failed or Storage is not initialized yet. You can continue without a logo and upload it later in Company Settings.',
      successToast: 'Organization workspace created successfully.',
      cancelToWorkspace: 'Return to Workspace',
    },
    topbar: {
      notifications: 'Notifications',
      markAllRead: 'Mark read',
      noNotifications: 'No notifications in this workspace.',
      switchCompany: 'Switch Organization',
      newCompany: 'Register New Organization',
      myRole: 'Active Role',
      tenantId: 'Tenant ID',
      viewAllNotifications: 'Open Notifications Center',
    },
    dashboard: {
      title: 'Workforce Planning & Executive Dashboard',
      subtitle: 'Live tenant headcount, branches, position vacancies, and AI matching intelligence.',
      modeLive: 'Live Workspace',
      modeDemo: 'Demo Preview',
      demoBannerTitle: 'DEMO DATA · SAMPLE ENTERPRISE DATASET',
      demoBannerDesc:
        'The metrics and sample structures below are demonstration figures clearly labeled as DEMO. Switch to Live Workspace to inspect your actual Firestore records.',
      switchToLive: 'View Live Workspace',
      previewDemo: 'Preview DEMO Dataset',
      emptyStateTitle: 'Your live organization workspace is initialized and ready',
      emptyStateBody:
        'Start by configuring branches and departments in Organization Builder, generating positions with Gemini AI, or registering employees.',
      emptyActionDept: 'Open Organization Builder',
      emptyActionPreviewDemo: 'Preview DEMO Dataset',
      kpiWorkforce: 'Workforce Headcount',
      kpiEvaluationCycle: 'Evaluation Readiness',
      kpiDepartments: 'Active Org Units',
      kpiPendingReviews: 'Pending Match Reviews',
      kpiUnitEmployees: 'Active records',
      kpiUnitCompletion: 'Position coverage',
      kpiUnitActiveUnits: 'Structured units',
      kpiUnitActionRequired: 'Awaiting manager decision',
      deptOverviewTitle: 'Headcount & Capacity by Department',
      deptOverviewDesc: 'Approved headcount targets compared with active employees per department.',
      deptColName: 'Department',
      deptColCode: 'Code',
      deptColTarget: 'Approved',
      deptColManager: 'Department Lead',
      deptColScore: 'Occupied / Match',
      deptColStatus: 'Status',
      rbacCardTitle: 'Access Governance & Role Structure',
      rbacCardDesc: 'Six-tier RBAC enforced at the Firestore tenant boundary.',
      currentAccess: 'Current session role',
      aiBriefTitle: 'Executive AI Workforce Brief',
      aiBriefDesc: 'Server-side Gemini analysis tailored to your organization profile and sector.',
      aiBriefGenerate: 'Generate AI Brief',
      aiBriefGenerating: 'Generating Brief...',
      aiBriefNotConfigured: 'Server-side Gemini API key is not configured in environment secrets.',
      aiBriefPriorityKpis: 'Recommended Priority KPIs',
      aiBriefGovernance: 'Recommended Evaluation Cadence',
      aiBriefNextStep: 'Immediate Next Setup Step',
      aiBriefEmpty: 'Run a real server-side Gemini brief grounded in your company industry, size, and department count.',
      wpTotalEmployees: 'Total Employees',
      wpActiveEmployees: 'Active Employees',
      wpBranches: 'Branches',
      wpApprovedPositions: 'Approved Positions',
      wpOccupiedPositions: 'Occupied Positions',
      wpVacantPositions: 'Vacant Positions',
      wpHeadcountByDept: 'Headcount by Department',
      wpHeadcountByBranch: 'Headcount by Branch',
      wpPositionDistribution: 'Position Distribution & Vacancies',
      wpMatchingStats: 'AI Position Matching Statistics',
      wpAvgMatchScore: 'Avg. Match Score',
      wpPendingMatches: 'Pending Reviews',
      wpApprovedMatches: 'Approved Assignments',
      wpUsersSuffix: 'users',
      wpUnitsSuffix: 'units',
      wpFilledSuffix: 'filled',
      wpActiveSuffix: 'active',
      wpTotalSuffix: 'total',
      wpTemplatesSuffix: 'job templates',
      wpPendingSuffix: 'pending reviews',
    },
    departments: {
      title: 'Departments',
      subtitle: 'Manage tenant-isolated organizational units and headcount targets.',
      addBtn: 'Add Department',
      editTitle: 'Edit Department',
      createTitle: 'Create Department',
      dialogDesc: 'Departments are strictly isolated to your active company tenant.',
      nameEn: 'Department Name (English)',
      nameAr: 'Department Name (Arabic)',
      code: 'Department Code',
      codeHint: 'Uppercase letters, numbers, hyphens, or underscores (e.g. OPS-01).',
      headcountTarget: 'Approved Headcount',
      managerName: 'Department Manager Name',
      emptyTitle: 'No departments configured yet',
      emptyDesc: 'Create your first department to anchor positions, employees, and departmental KPIs.',
      readOnlyNotice: 'Your current role has read-only access to department structure.',
      createdToast: 'Department created in Firestore.',
      updatedToast: 'Department updated.',
      archivedToast: 'Department archived.',
    },
    orgBuilder: {
      title: 'Organization Builder',
      subtitle: 'Manage branches, departments, subdepartments, units, teams, and reporting hierarchy.',
      tabHierarchy: 'Visual Hierarchy',
      tabUnits: 'Org Units & Departments',
      tabBranches: 'Company Branches',
      addBranch: 'Add Branch',
      addUnit: 'Add Org Unit',
      branchNameEn: 'Branch Name (English)',
      branchNameAr: 'Branch Name (Arabic)',
      branchCode: 'Branch Code',
      city: 'City',
      isHq: 'Headquarters Branch',
      unitType: 'Unit Type',
      parentUnit: 'Parent Department / Unit',
      branch: 'Assigned Branch',
      description: 'Unit Description',
      approvedHeadcount: 'Approved Headcount',
      currentHeadcount: 'Current Headcount',
      rootLevel: 'Root (Top-Level Unit)',
      noBranchesTitle: 'No branches configured yet',
      noBranchesDesc: 'Add your headquarters and regional offices or plant sites.',
      noHierarchyTitle: 'No organizational hierarchy built yet',
      noHierarchyDesc: 'Create departments, subdepartments, and teams to visualize reporting lines.',
      reportingTree: 'Organizational Hierarchy Tree',
      branchCreated: 'Branch created in Firestore.',
      branchUpdated: 'Branch updated.',
      managerEmployee: 'Link Manager from Employee Directory (Optional)',
      selfParentError: 'A unit cannot be assigned as its own parent.',
    },
    positions: {
      title: 'Positions & AI Job Descriptions',
      subtitle: 'Build positions manually or with Gemini AI, configure role-specific KPIs, and match talent.',
      tabCatalog: 'Positions Catalog',
      tabAiBuilder: 'AI JD & KPI Builder',
      tabLibrary: 'Industry Job Library',
      tabMatching: 'AI Position Matching',
      addManual: 'New Position',
      generateWithAi: 'Generate JD with Gemini AI',
      titleEn: 'Job Title (English)',
      titleAr: 'Job Title (Arabic)',
      code: 'Job Code',
      department: 'Department',
      jobFamily: 'Job Family',
      jobLevel: 'Seniority Level',
      reportsTo: 'Reports To Position',
      approvedPositions: 'Approved Positions',
      occupiedPositions: 'Occupied Positions',
      vacancies: 'Vacancies',
      jobPurpose: 'Job Purpose',
      responsibilities: 'Main Responsibilities (one per line)',
      dailyDuties: 'Daily Duties (one per line)',
      qualifications: 'Required Qualifications (one per line)',
      experienceYears: 'Required Experience (Years)',
      techCompetencies: 'Technical Competencies (comma or line separated)',
      behavCompetencies: 'Behavioral Competencies (comma or line separated)',
      certifications: 'Professional Certifications',
      skills: 'Required Skills',
      kpisTitle: 'Position Performance KPIs',
      generateKpisBtn: 'Generate Role-Specific KPIs with AI',
      kpiWeightTotal: 'Total KPI Weight',
      kpiWeightWarning: 'KPI weights must total exactly 100% before approval.',
      evalWeights: 'Evaluation Category Weights (must equal 100%)',
      additionalInstructions: 'Optional Additional Instructions for AI',
      regenerate: 'Regenerate with AI',
      approvePosition: 'Approve Position',
      useTemplate: 'Load into Editor',
      emptyTitle: 'No positions created yet',
      emptyDesc: 'Create a position manually, generate one with Gemini AI, or start from the Industry Job Library.',
      aiBuilderDesc: 'Generate a complete bilingual job description with Gemini, then customize and approve.',
      kpiName: 'KPI Name',
      kpiTarget: 'Target (e.g. 95)',
      kpiUnit: 'Unit (e.g. %)',
      kpiWeight: 'Weight %',
      kpiDesc: 'Description',
      kpiMethod: 'Measurement Method',
      kpiEvidence: 'Suggested Evidence',
      freqMonthly: 'Monthly',
      freqQuarterly: 'Quarterly',
      freqSemiAnnual: 'Semi-Annual',
      freqAnnual: 'Annual',
      evalKpisPct: 'KPIs %',
      evalCompsPct: 'Competencies %',
      evalBehaviorPct: 'Behavior %',
      requireKpiApproval: 'Add at least one KPI whose weights sum to 100% before approving this position.',
      normalizeWeights: 'Normalize to 100%',
      templateLoadedToast: 'Template loaded into editor. Customize department & KPIs before saving.',
      enterTitleToast: 'Please enter a Job Title first.',
      jdGeneratedToast: 'AI Job Description generated. Review, edit, and generate KPIs below.',
      kpisGeneratedToast: 'Role-specific KPIs generated (weights normalized to 100%).',
      selectDeptToast: 'Select a department first (create one in Organization Builder if none exist).',
      titleCodeRequiredToast: 'Job Title and Job Code are required.',
      evalWeightsWarning: 'Evaluation weights (KPIs + Competencies + Behavior) must equal 100%.',
      updatedToast: 'Position updated.',
      createdToast: 'Position created.',
      selectMatchInputsToast: 'Select both an employee and a target position.',
      matchCompleteToast: 'Match analysis complete. Pending manager review.',
      matchApprovedToast: 'Position assignment approved and employee updated.',
      matchRejectedToast: 'Position match declined.',
      kpisLabel: 'KPIs',
      roleKpisSuffix: 'role-specific KPIs',
    },
    employees: {
      title: 'Employee Management',
      subtitle: 'Manage employee profiles, assignments, skills, certifications, and protected documents.',
      addBtn: 'Add Employee',
      editTitle: 'Edit Employee',
      profileTitle: 'Employee Intelligence Profile',
      employeeNumber: 'Employee Number',
      fullNameEn: 'Full Name (English)',
      fullNameAr: 'Full Name (Arabic)',
      email: 'Work Email (Protected PII)',
      phone: 'Phone Number (Protected PII)',
      nationalIdRef: 'National ID / Passport Reference',
      hireDate: 'Employment Date',
      directManager: 'Direct Manager',
      employmentHistory: 'Employment History',
      trainingHistory: 'Training History',
      education: 'Education',
      languages: 'Languages',
      previousEvaluations: 'Previous Evaluations Summary',
      documentsTitle: 'Employee Documents & CV',
      uploadDocument: 'Upload Document',
      sortBy: 'Sort by',
      sortName: 'Name',
      sortDept: 'Department',
      sortPosition: 'Position',
      sortManager: 'Manager',
      sortHireDate: 'Hire Date',
      sortStatus: 'Status',
      emptyTitle: 'No employees registered yet',
      emptyDesc: 'Register employees manually or process CVs in bulk via AI CV Management.',
      protectedPiiNotice: 'Personal contact details and CV files are stored in isolated PII documents.',
      selectDeptError: 'Please select a department.',
      updatedToast: 'Employee profile updated.',
      createdToast: 'Employee registered.',
      docUploadedToast: 'Document uploaded securely.',
      docUploadFailedToast: 'Upload failed. Ensure Firebase Storage is initialized.',
      docSizeError: 'Document must be 8 MB or smaller.',
      docTypeError: 'Unsupported document format. Allowed: PDF, DOCX, DOC, TXT, PNG, JPG, WebP.',
      loadingPii: 'Loading protected details...',
      downloadDocument: 'Download',
      deleteDocument: 'Remove',
      docDeletedToast: 'Document removed.',
      docDeletedMetadataOnlyToast: 'Document unlinked from profile (raw object purge restricted by Storage rules to original uploader).',
      downloadFailedToast: 'Unable to download protected file.',
      downloadCv: 'Download CV',
    },
    cvProcessing: {
      title: 'AI CV Processing & Bulk Intake',
      subtitle: 'Upload PDF, DOCX, DOC, or TXT CVs in Arabic or English, extract structured profiles, and approve before creating records.',
      dropTitle: 'Upload one or multiple CVs for Gemini AI extraction',
      dropHint: 'Supported formats: PDF, DOCX, DOC, TXT (max 8 MB per file). Extracted profiles require human approval.',
      selectFiles: 'Select CV Files',
      processQueue: 'Process Selected CVs with Gemini',
      processingStatus: 'Processing Queue',
      reviewQueueTitle: 'Extracted CV Review Queue',
      duplicateWarning: 'Possible duplicate match detected with existing employee:',
      approveCreate: 'Approve & Create Employee',
      approveLink: 'Approve & Update Existing',
      rejectBtn: 'Reject',
      targetDept: 'Assign Department',
      targetBranch: 'Assign Branch',
      targetPosition: 'Assign Position (Optional)',
      achievements: 'Achievements',
      relevantQuals: 'Relevant Qualifications',
      emptyTitle: 'No CVs queued for review',
      emptyDesc: 'Upload candidate or employee CVs above to extract structured qualifications and skills.',
      clearQueue: 'Clear Queue',
      linkExistingLabel: 'Link Existing Employee (Optional)',
      createNewOption: 'Create New Record',
      linkedPrefix: 'Linked',
      unsupportedFile: 'Unsupported file type. Use PDF, DOCX, DOC, or TXT.',
      fileTooLarge: 'File exceeds the 8 MB size limit.',
      extractedToast: 'CV(s) extracted and queued for manager review.',
      selectDeptToast: 'Select a department before approving.',
      nameRequiredToast: 'Full Name is required.',
      approvedLinkToast: 'CV approved and linked to existing employee profile.',
      approvedCreateToast: 'CV approved and new employee profile created.',
      rejectedToast: 'CV submission rejected.',
      selectDeptPlaceholder: 'Select department',
      downloadCv: 'Download CV',
      storageNotDeployedNotice: 'CV parsed cleanly, but encrypted storage upload failed. Ensure Firebase Storage rules are deployed.',
      storageDisabledNotice: 'Cloud Document Storage is currently in Storage-Independent mode (STORAGE_ENABLED=false). Metadata records are fully operational, but file uploads/downloads are disabled until infrastructure activation.',
    },
    matching: {
      title: 'AI Employee-to-Position Matching',
      subtitle: 'Merit-based suitability analysis comparing qualifications, experience, certifications, and skills.',
      selectEmployee: 'Select Employee',
      selectPosition: 'Select Target Position',
      runMatchBtn: 'Run AI Match Analysis',
      runningMatch: 'Analyzing Suitability...',
      matchScore: 'Match Score',
      matchingQuals: 'Matching Qualifications',
      relevantExp: 'Relevant Experience',
      matchingSkills: 'Matching Skills',
      missingComps: 'Missing Competencies',
      trainingReq: 'Additional Training Requirements',
      explanation: 'Match Explanation',
      approveAssignment: 'Approve Position Assignment',
      rejectMatch: 'Decline Match',
      meritDisclaimer: 'Merit-only analysis: protected personal characteristics are strictly excluded, and positions never change without manager approval.',
      emptyTitle: 'No match analyses recorded yet',
      emptyDesc: 'Select an employee and an approved position above to evaluate job fit.',
    },
    settings: {
      title: 'Company Settings',
      subtitle: 'Tenant identity, Firebase data isolation metadata, role governance, and audit logs.',
      tabProfile: 'Organization Profile',
      tabAccess: 'Roles & Members',
      tabAudit: 'Audit Trail',
      profileTitle: 'Tenant Profile & Branding',
      profileDesc: 'Update company metadata stored in your isolated Firestore tenant document.',
      isolationTitle: 'Multi-Tenant Isolation Boundary',
      isolationDesc: 'All queries and security rules strictly enforce membership inside this tenant ID.',
      membersTitle: 'Tenant Member Roster',
      membersDesc: 'Active users registered inside this company tenant.',
      roleMatrixTitle: '6-Tier Role-Based Access Hierarchy',
      roleMatrixDesc: 'Authoritative roles enforced by Cloud Firestore security rules.',
      auditTitle: 'Immutable Governance Audit Log',
      auditDesc: 'Chronological record of organization, position, employee, CV, and assignment changes.',
      saveSuccess: 'Company profile updated successfully.',
      memberColName: 'Member',
      memberColRole: 'Assigned Role',
      memberColTitle: 'Job Title',
      memberColStatus: 'Status',
      auditColAction: 'Action',
      auditColSummary: 'Summary',
      auditColActor: 'Actor',
      auditColTimestamp: 'Timestamp',
      auditColRole: 'Role',
      tierLabel: 'Tier',
      logoSizeError: 'Logo must be under 2 MB.',
      logoUploadedToast: 'Logo uploaded. Click Save Changes to persist.',
    },
    notifications: {
      title: 'Smart Notification Center',
      subtitle: 'Prioritized, deduplicated alerts with deep links across your authorized company modules.',
      unreadFilter: 'Unread Only',
      markRead: 'Mark as Read',
      markAllRead: 'Mark All Read',
      allReadToast: 'All visible notifications marked as read.',
      emptyTitle: 'No notifications match the current filters',
      emptyDesc: 'Workflow triggers, evaluation deadlines, approvals, and governance alerts will appear here.',
      categoryFilterLabel: 'Category',
      priorityFilterLabel: 'Priority',
      openRecord: 'Open Module',
      preferencesBtn: 'Preferences',
      preferencesTitle: 'Notification Preferences & Delivery Rules',
      preferencesDesc: 'Control in-app categories, minimum priority thresholds, and role policies.',
      rolePolicyLabel: 'Role Default Policy (HR / Owner)',
      userPreferenceLabel: 'My Personal Notification Preferences',
      inAppChannelLabel: 'Enable In-App Notifications',
      externalChannelLabel: 'External Relay Preference',
      externalNoticeTitle: 'In-App Active · External Email/SMS Relay Not Configured',
      externalNoticeBody: 'External email/SMS delivery uses a provider-independent adapter and requires connecting an external mail/SMS provider. No fake deliveries are simulated.',
      minPriorityLabel: 'Minimum Priority Level',
      savePreferencesBtn: 'Save Preferences',
      preferencesSavedToast: 'Notification preferences saved.',
      priorities: {
        low: 'Low',
        medium: 'Medium',
        high: 'High',
        urgent: 'Urgent',
      },
      categories: {
        evaluations: 'Evaluations',
        objectives_kpis: 'Objectives & KPIs',
        tasks: 'Tasks',
        learning_development: 'Learning & Development',
        talent_succession: 'Talent & Succession',
        hr_approvals: 'HR Approvals',
        system_announcements: 'System Announcements',
      },
      channels: {
        none: 'In-App Only',
        email_when_configured: 'Email (when provider configured)',
        sms_when_configured: 'SMS (when provider configured)',
      },
    },
    foundation: {
      stageTag: 'Module Foundation · Planned for Next Development Stage',
      capabilitiesTitle: 'Planned Capabilities & Architecture',
      permissionsTitle: 'Role-Based Access Scope',
      readinessTitle: 'Clean Foundation Readiness',
      readinessBody:
        'This module route, navigation permission boundary, and bilingual interface shell are wired into the multi-tenant foundation. The performance evaluation engine is scheduled for the next development phase.',
      goToDashboard: 'Return to Workforce Dashboard',
      goToDepartments: 'Open Organization Builder',
    },
    evaluations: {
      title: 'Performance Management & Evaluations',
      subtitle: 'Configurable evaluation frameworks, position-specific KPI templates, cycles, self-assessment, and manager reviews.',
      tabDashboard: 'Evaluation Dashboard',
      tabMyEvaluations: 'My Evaluations',
      tabTeamReviews: 'Team Reviews',
      tabCycles: 'Evaluation Cycles',
      tabTemplates: 'Evaluation Templates',
      tabFrameworks: 'Frameworks & Scoring',
      liveMode: 'LIVE Tenant Data',
      demoMode: 'DEMO Preview Data',
      demoBannerTitle: 'Viewing Fictional Evaluation Demonstration Data',
      demoBannerDesc: 'Switch back to LIVE mode once evaluation cycles are open to inspect actual tenant evaluation completion, overdue reviews, and scores.',
      kpiTotalIncluded: 'Total Included',
      kpiAssigned: 'Assigned',
      kpiNotStarted: 'Not Started',
      kpiInProgress: 'In Progress',
      kpiAwaitingManager: 'Awaiting Manager',
      kpiCompleted: 'Completed',
      kpiOverdue: 'Overdue',
      kpiAvgScore: 'Average Score',
      insufficientAvg: 'Insufficient scored data',
      gradeDistribution: 'Performance Grade Distribution',
      statusBreakdown: 'Completion Funnel by Stage',
      filterCycle: 'Cycle',
      filterBranch: 'Branch',
      filterDept: 'Department',
      filterPosition: 'Position',
      filterManager: 'Manager',
      allCycles: 'All Cycles',
      allBranches: 'All Branches',
      allDepts: 'All Departments',
      allPositions: 'All Positions',
      allManagers: 'All Managers',
      createFramework: 'Create Framework',
      editFramework: 'Edit Framework',
      frameworkNameEn: 'Framework Name (English)',
      frameworkNameAr: 'Framework Name (Arabic)',
      categoriesTitle: 'Evaluation Categories & Weights (Must Total 100%)',
      totalWeightLabel: 'Total Weight',
      weightsMustEqual100: 'Category weights must total exactly 100% before saving.',
      addCategory: 'Add Category',
      scaleMin: 'Scale Min',
      scaleMax: 'Scale Max',
      gradesTitle: 'Performance Grade Bands',
      frequencyLabel: 'Default Frequency',
      workflowLabel: 'Approval Workflow',
      wfManagerOnly: 'Manager Final Approval',
      wfManagerThenHr: 'Manager Review -> HR Approval',
      wfHrCalibration: 'Manager Review -> HR Calibration',
      freqQuarterly: 'Quarterly',
      freqMidYear: 'Mid-Year',
      freqAnnual: 'Annual',
      applicabilityTitle: 'Framework Applicability (Leave empty for company-wide)',
      createTemplate: 'New Position Template',
      editTemplate: 'Edit Evaluation Template',
      selectPositionSource: 'Select Position (Inherits KPIs & Competencies)',
      templateTitleEn: 'Template Title (English)',
      templateTitleAr: 'Template Title (Arabic)',
      inheritFromPosition: 'Load Position KPIs & Competencies',
      previewForm: 'Preview Form',
      publishApprove: 'Approve & Publish',
      criteriaTitle: 'Template Criteria & Required Evidence',
      addCriterion: 'Add Criterion',
      requiredEvidenceLabel: 'Evidence Required',
      sourcePositionKpi: 'Position KPI',
      sourceCompetency: 'Competency',
      sourceFramework: 'Framework',
      sourceCustom: 'Objective / Custom',
      createCycle: 'Create Evaluation Cycle',
      cycleNameEn: 'Cycle Name (English)',
      cycleNameAr: 'Cycle Name (Arabic)',
      periodLabel: 'Period Code (e.g. Q4 2026)',
      startDate: 'Start Date',
      endDate: 'End Date',
      selfDeadline: 'Self-Assessment Deadline',
      managerDeadline: 'Manager Review Deadline',
      openCycle: 'Open Cycle',
      closeCycle: 'Close Cycle',
      assignEmployees: 'Assign Employees',
      assignModalTitle: 'Assign Position-Specific Evaluations',
      assignModalDesc: 'Select an approved template and target employees. Duplicate active assignments in the same cycle or period are blocked.',
      selectTemplate: 'Approved Evaluation Template',
      selectEmployees: 'Target Employees',
      overrideEvaluator: 'Evaluator Assignment (Defaults to Direct Manager)',
      defaultDirectManager: 'Use Employee Direct Manager',
      confirmAssign: 'Assign Selected Evaluations',
      openWorkspace: 'Open Evaluation',
      selfAssessmentTab: 'Self-Assessment',
      managerReviewTab: 'Manager Review',
      evidenceTab: 'Supporting Evidence',
      historyTab: 'Audit & History',
      achievementLabel: 'Achievements & Key Outcomes',
      completionPercent: 'Completion %',
      employeeComment: 'Employee Reflection',
      overallEmployeeComments: 'Overall Self-Assessment Summary',
      saveDraft: 'Save Draft',
      submitSelfBtn: 'Submit Self-Assessment',
      lockedSelfNotice: 'Self-assessment is locked after submission unless formally returned for revision.',
      managerScoreLabel: 'Score',
      managerCommentLabel: 'Evaluator Assessment Note',
      evidenceNoteLabel: 'Evidence Verification Note',
      strengthsLabel: 'Observed Strengths (comma or line separated)',
      weaknessesLabel: 'Areas Needing Improvement',
      trainingRecsLabel: 'Initial Training Recommendations',
      overallManagerComments: 'Overall Manager Evaluation Narrative',
      submitManagerBtn: 'Calculate Score & Submit Review',
      returnRevisionBtn: 'Return for Revision',
      returnReasonPrompt: 'Document the required revisions for the employee:',
      approveEvalBtn: 'Approve Final Evaluation',
      missingDataTitle: 'Score Calculation Blocked — Incomplete Data',
      missingDataDesc: 'TalentPulse never treats missing criteria scores or missing required evidence as zero. Complete all required items below before submitting:',
      uploadEvidenceTitle: 'Upload Supporting Evidence',
      evidenceCriterion: 'Linked Criterion',
      evidenceTitle: 'Evidence Title',
      evidenceNotes: 'Notes (Optional)',
      chooseFile: 'Choose Protected File (Max 8 MB)',
      uploadEvidenceBtn: 'Upload Evidence',
      snapshotNotice: 'Evaluation Snapshot Preserved: Criteria, KPIs, and weights shown here were frozen at assignment and remain intact even if position definitions change later.',
      statuses: {
        not_started: 'Not Started',
        in_progress: 'In Progress',
        awaiting_manager: 'Awaiting Manager',
        returned_for_revision: 'Returned for Revision',
        manager_submitted: 'Manager Submitted',
        approved: 'Approved',
        closed: 'Closed',
      },
      emptyEvaluations: 'No evaluations assigned yet',
      emptyEvaluationsDesc: 'Configure an evaluation framework, publish a position-specific template, open a cycle, and assign employees.',
      noLinkedEmployeeNotice: 'Your user account is not yet linked to an employee profile. Ask HR to set your Linked User ID on your employee record.',
    },
    continuousPerf: {
      title: 'Continuous Performance, Objectives & KPIs',
      subtitle: 'Cascading goals, milestone execution, real-time KPI tracking, structured manager check-ins, and unified timeline.',
      liveMode: 'Live Workspace Data',
      demoMode: 'Interactive Preview (DEMO)',
      demoToggle: 'Preview Demo Data',
      demoBanner: 'Showing isolated DEMO preview metrics — switch back to Live Workspace Data at any time without modifying company records.',
      exportExcel: 'Export Continuous Performance',
      tabs: {
        dashboard: 'Performance Analytics',
        objectives: 'Objectives & Goals',
        tasks: 'Tasks & Milestones',
        kpis: 'KPI Measurement',
        checkIns: 'Manager Check-ins',
        timeline: 'Performance Timeline',
      },
      metrics: {
        objectiveCompletion: 'Objective Completion Rate',
        taskCompletion: 'Task Completion Rate',
        overdueTasks: 'Overdue Tasks',
        blockedTasks: 'Blocked Tasks',
        kpiAchievement: 'KPI Achievement Avg',
        checkInCompletion: 'Check-in Completion',
        totalObjectives: 'Active Objectives',
        completedTasks: 'Completed Tasks',
      },
      filters: {
        allDepartments: 'All Departments',
        allBranches: 'All Branches',
        allPositions: 'All Positions',
        allManagers: 'All Managers',
        allEmployees: 'All Employees',
        allStatuses: 'All Statuses',
        allTypes: 'All Types',
        allCategories: 'All Categories',
        searchPlaceholder: 'Search titles, deliverables, KPIs...',
        fromDate: 'From Date',
        toDate: 'To Date',
        milestonesOnly: 'Milestones Only',
        overdueOnly: 'Overdue Only',
      },
      analytics: {
        deptProgress: 'Department Progress',
        branchComparison: 'Branch Comparison',
        employeeTrends: 'Employee Progress Summary',
        department: 'Department',
        branch: 'Branch',
        employee: 'Employee',
        objectivesCount: 'Objectives',
        avgProgress: 'Avg Progress',
        kpiAvg: 'KPI Avg',
        tasksOverdue: 'Overdue Tasks',
        checkInsDone: 'Check-ins',
        noData: 'No continuous performance records match the current filters.',
      },
      objectives: {
        assignBtn: 'Assign Objective',
        editTitle: 'Update Objective',
        createTitle: 'Assign New Objective',
        titleLabel: 'Objective Title',
        descLabel: 'Description & Context',
        typeLabel: 'Objective Type',
        scopeLabel: 'Cascade Scope',
        parentObjective: 'Parent Cascading Objective',
        noParent: 'Top-Level Objective (No Parent)',
        department: 'Related Department',
        position: 'Related Position',
        employee: 'Assigned Employee',
        manager: 'Responsible Manager',
        startDate: 'Start Date',
        dueDate: 'Due Date',
        targetValue: 'Target Value',
        measurementUnit: 'Measurement Unit',
        weight: 'Weight (%)',
        priority: 'Priority',
        linkedKpi: 'Linked Position KPI',
        noLinkedKpi: 'Not linked to a position KPI',
        successCriteria: 'Success Criteria',
        status: 'Status',
        progress: 'Progress (%)',
        evidenceNotes: 'Supporting Evidence Notes',
        updateProgressBtn: 'Update Progress',
        cascadingBadge: 'Cascaded Goal',
        childObjectives: 'Aligned Sub-Objectives',
        empty: 'No objectives assigned yet',
        emptyDesc: 'Assign strategic, departmental, or individual objectives to align execution with role KPIs.',
        types: {
          strategic: 'Strategic',
          department: 'Department',
          individual: 'Individual',
          operational: 'Operational Target',
          development: 'Development',
        },
        scopes: {
          company: 'Company-wide',
          department: 'Department',
          employee: 'Individual Employee',
        },
        statuses: {
          draft: 'Draft',
          active: 'Active',
          at_risk: 'At Risk',
          completed: 'Completed',
          cancelled: 'Cancelled',
        },
      },
      tasks: {
        createBtn: 'Add Task / Milestone',
        createTitle: 'Create Task or Milestone',
        objectiveLabel: 'Parent Objective',
        employeeLabel: 'Assigned Employee',
        titleLabel: 'Task Title',
        descLabel: 'Task Description',
        priorityLabel: 'Priority',
        startDate: 'Start Date',
        dueDate: 'Due Date',
        deliverable: 'Expected Deliverable',
        isMilestone: 'Key Milestone',
        requiresApproval: 'Requires Manager Completion Approval',
        updateProgressBtn: 'Update Progress',
        progressPercent: 'Completion (%)',
        statusLabel: 'Task Status',
        employeeComment: 'Employee Progress Comment',
        managerComment: 'Manager Review Comment',
        evidenceSummary: 'Evidence Summary / Reference',
        attachFile: 'Attach Protected Evidence (PDF/Image/DOCX, Max 8 MB)',
        downloadAttachment: 'Download Protected Evidence',
        approveCompletion: 'Approve Completion',
        requestRevision: 'Request Corrections',
        historyTitle: 'Progress & Revision History',
        noHistory: 'No progress updates logged yet.',
        overdueBadge: 'Overdue',
        approachingBadge: 'Due Soon',
        milestoneBadge: 'Milestone',
        empty: 'No tasks or milestones created yet.',
        statuses: {
          not_started: 'Not Started',
          in_progress: 'In Progress',
          blocked: 'Blocked',
          completed: 'Completed',
          cancelled: 'Cancelled',
        },
        approvalStatuses: {
          not_required: 'Auto-Accepted',
          pending_review: 'Pending Manager Review',
          approved: 'Manager Approved',
          revision_requested: 'Revision Requested',
        },
        priorities: {
          low: 'Low',
          medium: 'Medium',
          high: 'High',
          critical: 'Critical',
        },
      },
      kpis: {
        createBtn: 'Add KPI Target',
        syncFromPositionBtn: 'Import Position KPIs',
        createTitle: 'Assign KPI Measurement Target',
        employeeLabel: 'Employee',
        objectiveLabel: 'Linked Objective (Optional)',
        kpiName: 'KPI Name',
        periodLabel: 'Measurement Period',
        metricType: 'Metric Type',
        direction: 'Performance Direction',
        targetValue: 'Target Value',
        unit: 'Unit',
        weight: 'Weight (%)',
        actualValue: 'Actual Measured Value',
        achievement: 'Achievement (%)',
        recordBtn: 'Record Measurement',
        recordTitle: 'Submit KPI Measurement',
        qualitativeNote: 'Qualitative Assessment Notes',
        evidenceSummary: 'Verification Notes / Source',
        approveBtn: 'Approve KPI',
        markInvalidBtn: 'Mark Invalid',
        excludedNotice: 'Pending or invalid KPI measurements are strictly excluded from calculated score averages.',
        zeroTargetBlocked: 'Target must be greater than zero when higher values are better.',
        empty: 'No KPI measurement targets defined yet.',
        metricTypes: {
          numeric: 'Numeric',
          percentage: 'Percentage (%)',
          currency: 'Currency',
          quantity: 'Quantity / Count',
          time: 'Time / SLA',
          quality_compliance: 'Quality / Compliance',
          qualitative: 'Qualitative',
        },
        directions: {
          higher_is_better: 'Higher is Better',
          lower_is_better: 'Lower is Better',
        },
        statuses: {
          pending_measurement: 'Pending Measurement',
          submitted: 'Submitted',
          approved: 'Approved',
          invalid: 'Invalid / Excluded',
        },
      },
      checkIns: {
        createBtn: 'Record Manager Check-in',
        createTitle: 'Continuous Performance Check-in',
        employeeLabel: 'Employee',
        cadenceLabel: 'Cadence',
        sessionDate: 'Session Date',
        linkedObjectives: 'Reviewed Objectives',
        progressSummary: 'Progress Summary',
        challenges: 'Challenges & Risks',
        managerFeedback: 'Manager Feedback & Coaching',
        obstacles: 'Identified Obstacles',
        correctiveActions: 'Corrective Actions',
        developmentNeeds: 'Development Needs',
        followUpDate: 'Next Follow-up Date',
        acknowledgeBtn: 'Acknowledge Check-in',
        acknowledgeNote: 'Employee Acknowledgment Note (Optional)',
        acknowledgedBadge: 'Acknowledged by Employee',
        empty: 'No continuous manager check-ins recorded yet.',
        cadences: {
          weekly: 'Weekly',
          monthly: 'Monthly',
          quarterly: 'Quarterly',
          ad_hoc: 'Ad Hoc',
        },
        statuses: {
          scheduled: 'Scheduled',
          completed: 'Completed — Awaiting Ack',
          acknowledged: 'Acknowledged',
        },
      },
      timeline: {
        empty: 'No timeline activity found for the selected filters.',
        visibilityMgmt: 'Management Only',
        visibilityAll: 'Shared with Employee',
        categories: {
          objective: 'Objective',
          task: 'Task',
          kpi: 'KPI',
          checkin: 'Check-in',
          feedback: 'Feedback',
          milestone: 'Milestone',
          evaluation: 'Evaluation',
          development: 'Development Plan',
          training: 'Training',
          talent: 'Talent Review',
          succession: 'Succession Planning',
        },
      },
      evalIntegration: {
        cutoffDateLabel: 'Continuous Evidence Cutoff Date (Optional)',
        cutoffHelp: 'Restricts retrieved objectives, KPIs, and check-ins to items up to this date.',
        panelTitle: 'Continuous Objectives & KPI Evidence',
        panelDesc: 'Retrieve verified objectives, milestones, KPI measurements, and check-ins from Phase 3.2 within the cycle cutoff without double-counting.',
        loadEvidenceBtn: 'Retrieve Continuous Evidence',
        attachSelectedBtn: 'Attach Selected Evidence',
        targetCriterionLabel: 'Attach to Criterion',
        alreadyLinked: 'Already Linked',
        immutableNotice: 'Historical submitted/approved evaluations are read-only; continuous evidence cannot alter frozen snapshots.',
        noCandidates: 'No continuous performance items found within the evaluation period cutoff.',
        summaryStats: 'Continuous Snapshot Summary',
      },
    },
    learningDev: {
      title: 'AI Learning & Development Intelligence',
      subtitle: 'Evidence-bound skills-gap analysis, Individual Development Plans (IDPs), curated training catalogue, certificate verification, and before/after effectiveness.',
      liveMode: 'Live Organization Data',
      demoMode: 'Demo Preview Data',
      demoBanner: 'Previewing isolated demonstration L&D records (not stored in live tenant collections). Switch back to Live Data anytime.',
      exportExcel: 'Export L&D Workbook',
      fairnessBanner: 'Governance & Fairness Guardrail: AI recommendations exclude protected personal characteristics, classify missing records as Insufficient Evidence rather than deficits, require human review, and never issue automated promotion, pay, or dismissal decisions.',
      tabs: {
        overview: 'Learning Analytics',
        skillsGap: 'AI Skills-Gap Analysis',
        idps: 'Development Plans (IDPs)',
        catalog: 'Training Catalogue & AI Match',
        enrollments: 'Enrollments & Certificates',
        effectiveness: 'Training Effectiveness',
        advisor: 'AI Development Advisor',
      },
      filters: {
        allDepartments: 'All Departments',
        allBranches: 'All Branches',
        allJobFamilies: 'All Job Families',
        allPositions: 'All Positions',
        fromDate: 'From Date',
        toDate: 'To Date',
        reset: 'Reset Filters',
      },
      metrics: {
        participationRate: 'Participation Rate',
        completionRate: 'Completion Rate',
        confirmedGaps: 'Confirmed Skill Gaps',
        insufficientEvidence: 'Insufficient Evidence Items',
        avgIdpProgress: 'Average IDP Progress',
        certificationCoverage: 'Verified Certificate Rate',
        trainingInvestment: 'Tracked Training Cost',
        postTrainingKpiDelta: 'Avg Post-Training KPI Shift',
        deptNeedsTitle: 'Department Training Needs & IDP Progress',
        topGapsTitle: 'Most Frequent Confirmed Skill Gaps',
        effectivenessTrendTitle: 'Before vs. After Completion Trend',
      },
      skillsGap: {
        runTitle: 'Run AI Skills-Gap Analysis',
        selectEmployee: 'Select Employee',
        runBtn: 'Analyze Skills Gap with Gemini',
        running: 'Analyzing Evidence...',
        saveBtn: 'Save Analysis to Tenant',
        reviewBtn: 'Record Manager Review',
        reviewerNotes: 'Manager Review Notes',
        demonstratedSkills: 'Demonstrated Skills',
        improvementSkills: 'Skills Requiring Improvement',
        missingCompetencies: 'Missing Competencies',
        strengths: 'Documented Strengths',
        developmentPriorities: 'Development Priorities',
        evidenceCitations: 'Supporting Evidence',
        insufficientBanner: 'Missing records are explicitly separated as Insufficient Evidence and never classified as confirmed skill deficits.',
        empty: 'No skills-gap analyses recorded yet. Run an AI analysis above.',
        statuses: {
          confirmed_gap: 'Confirmed Gap',
          insufficient_evidence: 'Insufficient Evidence',
          meeting_requirements: 'Meeting Requirements',
        },
        categories: {
          technical: 'Technical',
          behavioral: 'Behavioral',
          kpi: 'KPI Performance',
          certification: 'Certification',
          leadership: 'Leadership',
        },
      },
      idp: {
        generateAiBtn: 'Generate AI IDP Proposal',
        generating: 'Drafting IDP...',
        createManualBtn: 'Create Custom IDP',
        selectEmployee: 'Employee',
        linkedGapLabel: 'Linked Skills-Gap Analysis (Optional)',
        targetDateLabel: 'Target Completion Date',
        planTitle: 'Development Plan Title',
        desiredLevel: 'Desired Competency Level',
        objectives: 'Development Objectives',
        skillGaps: 'Targeted Skill Gaps',
        activities: 'Recommended Development Activities',
        successCriteria: 'Success Criteria',
        reviewDates: 'Scheduled Review Dates',
        approveBtn: 'Approve & Activate IDP',
        requestChangesBtn: 'Request Revisions',
        markCompleteBtn: 'Mark Plan Completed',
        managerComments: 'Manager Review Comments',
        acknowledgeBtn: 'Acknowledge Plan',
        acknowledgeNote: 'Employee Acknowledgment Note (Optional)',
        acknowledgedBadge: 'Acknowledged by Employee',
        updateProgressBtn: 'Save Activity Progress',
        employeeNotes: 'Employee Reflections',
        evidenceNotes: 'Supporting Evidence Notes',
        verifiedCourseBadge: 'Verified Catalogue Course',
        internalCustomBadge: 'Internal / Custom Activity',
        humanReviewNotice: 'AI-generated IDP drafts always start as Pending Approval and require manager sign-off before activation.',
        empty: 'No Individual Development Plans created yet.',
        statuses: {
          draft: 'Draft',
          pending_approval: 'Pending Manager Approval',
          approved: 'Approved & Active',
          changes_requested: 'Changes Requested',
          completed: 'Completed',
        },
        activityStatuses: {
          planned: 'Planned',
          in_progress: 'In Progress',
          completed: 'Completed',
        },
      },
      catalog: {
        addCourseBtn: 'Add Catalogue Course',
        editCourseTitle: 'Training Catalogue Course',
        recommendAiBtn: 'AI Training Recommendations',
        recommending: 'Matching Training...',
        focusTopicLabel: 'Focus Area or Skill (Optional)',
        titleEn: 'Course Title (English)',
        titleAr: 'Course Title (Arabic)',
        provider: 'Training Provider / Internal Team',
        category: 'Category',
        deliveryMethod: 'Delivery Method',
        description: 'Description',
        skillsAddressed: 'Skills Addressed (comma-separated)',
        learningObjectives: 'Learning Objectives (comma-separated)',
        durationHours: 'Duration (Hours)',
        durationLabel: 'Duration Display Label',
        costAmount: 'Cost (Optional)',
        verifiedUrl: 'Verified Internal/Provider URL (Optional)',
        jobFamilies: 'Target Job Families (comma-separated)',
        prerequisites: 'Prerequisites (comma-separated)',
        certAvailable: 'Completion Certificate Available',
        activeLabel: 'Active',
        inactiveLabel: 'Inactive',
        assignBtn: 'Assign to Employee',
        unverifiedTopicWarning: 'General topic proposal (not linked to a verified catalogue course — HR must verify provider before external enrollment).',
        empty: 'No training courses in the company catalogue yet.',
        methods: {
          online_course: 'Online Course',
          certification: 'Professional Certification',
          technical_training: 'Technical Training',
          soft_skills: 'Soft Skills',
          leadership: 'Leadership Development',
          compliance: 'Compliance & Regulatory',
          on_the_job: 'On-the-Job Learning',
          mentoring: 'Mentoring',
          coaching: 'Coaching',
          knowledge_sharing: 'Internal Knowledge Sharing',
          workshop: 'Workshop',
        },
      },
      enrollments: {
        assignBtn: 'Assign Training',
        assignTitle: 'Assign Training Activity',
        selectEmployee: 'Select Employee',
        selectCourse: 'Select Catalogue Course (Optional)',
        customTitle: 'Activity / Course Title',
        dueDate: 'Target Due Date',
        linkIdp: 'Link to IDP (Optional)',
        acceptBtn: 'Accept Assignment',
        updateProgressBtn: 'Update Progress & Feedback',
        feedbackLabel: 'Employee Training Feedback',
        ratingLabel: 'Effectiveness Rating (1–5)',
        uploadCertBtn: 'Upload Certificate',
        downloadCertBtn: 'Download Protected Certificate',
        verifyBtn: 'Verify Completion',
        rejectCertBtn: 'Reject Certificate',
        verifierComment: 'Verifier Comment',
        protectedCertNotice: 'Certificates are stored privately and streamed via authenticated tenant proxy routes with zero public URLs.',
        empty: 'No training enrollments recorded yet.',
        statuses: {
          assigned: 'Assigned',
          accepted: 'Accepted',
          in_progress: 'In Progress',
          completed: 'Completed',
          cancelled: 'Cancelled',
        },
        verificationStatuses: {
          not_submitted: 'Not Submitted',
          pending_verification: 'Pending Verification',
          verified: 'Verified',
          rejected: 'Rejected',
        },
      },
      effectiveness: {
        title: 'Before vs. After Training Effectiveness',
        subtitle: 'Compares documented KPI achievement, task completion, and evaluation scores prior to training vs. after completion.',
        causationCallout: 'Important: Observed before-and-after shifts indicate temporal correlation, not standalone proof of causation. Always review operational context and baseline adequacy.',
        preKpi: 'Pre-Training KPI Avg',
        postKpi: 'Post-Training KPI Avg',
        kpiDelta: 'KPI Delta',
        preTasks: 'Pre Tasks %',
        postTasks: 'Post Tasks %',
        preEval: 'Pre Eval Score',
        postEval: 'Post Eval Score',
        idpProgress: 'Linked IDP Progress',
        certVerified: 'Verified Certificate',
        adequacy: {
          sufficient_comparison: 'Sufficient Baseline & Post Data',
          partial_evidence: 'Partial Comparison Evidence',
          insufficient_baseline: 'Insufficient Baseline / Post Data',
        },
        empty: 'Complete at least one training enrollment to evaluate before/after performance indicators.',
      },
      advisor: {
        title: 'AI Development Advisor',
        subtitle: 'Ask targeted questions grounded in your authorized tenant workforce, skills-gap, IDP, and training records.',
        scopeEmployeeNotice: 'Confidentiality Scope: You can ask about your own skills, IDP, and the active training catalogue. Access to other employees’ data is blocked.',
        scopeLeaderNotice: 'Authorized Leadership Scope: Grounded in tenant departments, skills gaps, IDPs, training completions, and KPI trends.',
        placeholder: 'Ask about skill priorities, department gaps, leadership readiness, or training impact...',
        sendBtn: 'Ask Advisor',
        thinking: 'Consulting Records...',
        starterPromptsTitle: 'Suggested Questions',
        starterLeader: [
          'What are the most urgent confirmed skill gaps across our departments?',
          'Which employees need leadership or mentoring support based on current IDPs?',
          'How do completed trainings correlate with post-training KPI changes so far?',
          'What training plan fits a newly promoted supervisor using our active catalogue?',
        ],
        starterEmployee: [
          'Which skills should I prioritize first based on my current role and gaps?',
          'Why is my current assigned training recommended for my development plan?',
          'Which courses in our active training catalogue match my role requirements?',
        ],
      },
    },
    talentIntel: {
      title: 'Talent & Retention Intelligence',
      subtitle: 'Configurable Nine-Box matrix, advisory succession pipelines, ethical retention analytics, capability heatmaps, and server-side AI talent advisory.',
      liveMode: 'Live Organization Data',
      demoMode: 'Interactive Demo Mode',
      demoBanner: 'Demo Mode Active — Displaying isolated sample talent, succession, and retention cohorts. No live records are altered.',
      governanceBanner: 'Governance Standard: Performance relies exclusively on approved historical evaluations (drafts excluded); Potential is computed separately from documented signals. All outputs are decision-support tools requiring human & HR review.',
      employeePersonalTitle: 'My HR-Approved Talent & Development Summary',
      employeePersonalDesc: 'Displays your HR-approved Nine-Box development guidance and readiness progress. Peer comparisons, succession pipelines, and organizational retention records are restricted.',
      employeePersonalEmpty: 'No HR-approved talent review snapshot has been published for your profile yet.',
      tabs: {
        dashboard: 'Talent Dashboard',
        nineBox: 'Nine-Box Matrix',
        succession: 'Succession Planning',
        retention: 'Retention Intelligence',
        capabilities: 'Capability Map',
        advisor: 'AI Talent Advisor',
        reports: 'Management Reports',
      },
      filters: {
        allBranches: 'All Branches',
        allDepartments: 'All Departments',
        allPositions: 'All Positions',
        allJobFamilies: 'All Job Families',
        allJobLevels: 'All Job Levels',
        allPeriods: 'All Periods',
        allStatuses: 'All Statuses',
        reset: 'Reset Filters',
      },
      dashboard: {
        assessedEmployees: 'Assessed Employees',
        highPerformance: 'High Performance',
        highPotential: 'High Potential',
        readyPromotion: 'Promotion Consideration',
        needsDevelopment: 'Needs Development',
        criticalNoSuccessor: 'Critical Roles Uncovered',
        skillsCoverage: 'Skills Coverage',
        avgIdpProgress: 'Avg IDP Progress',
        deptDistributionTitle: 'Talent Distribution Across Departments',
        capabilityGapsSummary: 'Priority Capability Gaps',
        noData: 'No talent assessments recorded for the active filters.',
      },
      nineBox: {
        title: 'Configurable Nine-Box Talent Matrix',
        subtitle: 'Performance (approved evaluations only) plotted independently against documented Potential signals, with evidence inspection and mandatory HR approval.',
        computeBtn: 'Compute / Refresh Period Snapshots',
        computing: 'Computing Snapshots...',
        periodLabel: 'Snapshot Period',
        configureBtn: 'Matrix Thresholds & Categories',
        configTitle: 'Configure Nine-Box Matrix Thresholds & Categories',
        highThreshold: 'High Band Minimum (%)',
        medThreshold: 'Medium Band Minimum (%)',
        minSignals: 'Minimum Potential Signals Required (1–7)',
        perfAxisHigh: 'High Performance',
        perfAxisMed: 'Medium Performance',
        perfAxisDev: 'Developing Performance',
        potAxisHigh: 'High Potential',
        potAxisMed: 'Medium Potential',
        potAxisDev: 'Developing Potential',
        insufficientTitle: 'Insufficient Evidence Cohort',
        insufficientDesc: 'Employees lacking approved historical evaluations or minimum documented potential signals are explicitly flagged here instead of guessed.',
        overrideBtn: 'Evidence-Based Adjustment',
        overrideReasonLabel: 'Documented Evidence Reason (Required)',
        hrApproveBtn: 'HR Approve Snapshot',
        hrRejectBtn: 'Return for Review',
        hrNotesLabel: 'HR Review Notes',
        evidenceTitle: 'Assessment Evidence & Governance Review',
        perfEvidenceLabel: 'Performance Axis (Approved Evaluations Only)',
        potSignalsLabel: 'Potential Axis (7 Independent Signals)',
        draftsExcludedNote: 'Draft evaluations are strictly excluded from Performance scores.',
        manualOverrideTag: 'Manager Adjusted',
        approvalStatuses: {
          draft: 'Draft',
          pending_hr_approval: 'Pending HR Approval',
          hr_approved: 'HR Approved',
          rejected: 'Returned for Review',
        },
        readinessStatuses: {
          ready_for_consideration: 'Ready for Consideration',
          developing_readiness: 'Developing Readiness',
          not_ready: 'Focused on Current Role',
          insufficient_evidence: 'Insufficient Evidence',
        },
        signals: {
          learningAgility: 'Learning Agility',
          competencyGrowth: 'Competency Growth',
          responsibilityComplexity: 'Responsibility Complexity',
          leadershipEvidence: 'Leadership & Mentoring Evidence',
          objectiveConsistency: 'Objective & Task Delivery Consistency',
          idpProgress: 'IDP Progress',
          additionalResponsibilities: 'Additional Responsibilities / Milestones',
        },
      },
      succession: {
        title: 'Advisory Succession Planning',
        subtitle: 'Manage critical roles, multi-candidate internal pipelines, readiness horizons, competency gaps, and linked Individual Development Plans.',
        advisoryBanner: 'Advisory Decision-Support Only: Succession plans support executive workforce continuity planning and never automatically appoint or promote employees.',
        createBtn: 'Add Critical Position Plan',
        editBtn: 'Edit Succession Plan',
        positionLabel: 'Critical Position',
        criticalityLabel: 'Criticality Level',
        importanceLabel: 'Importance Score (1–100)',
        incumbentLabel: 'Current Incumbent',
        vacancyImpactLabel: 'Business Continuity / Vacancy Impact',
        addCandidateBtn: 'Add Internal Candidate',
        candidateLabel: 'Candidate Employee',
        readinessLabel: 'Readiness Horizon',
        missingCompetenciesLabel: 'Missing Competencies (comma-separated)',
        missingQualificationsLabel: 'Missing Qualifications / Certifications',
        linkedIdpLabel: 'Link Phase 3.3 Development Plans (IDPs)',
        activitiesLabel: 'Targeted Development Activities',
        progressLabel: 'Readiness Progress (%)',
        notesLabel: 'Review Notes',
        empty: 'No critical position succession plans created yet.',
        criticalities: {
          mission_critical: 'Mission Critical',
          high: 'High Criticality',
          medium: 'Medium Criticality',
        },
        coverageStatuses: {
          covered_ready_now: 'Covered (Ready Now)',
          pipeline_in_progress: 'Pipeline in Progress',
          no_identified_successor: 'No Identified Successor',
        },
        readinessLevels: {
          ready_now: 'Ready Now',
          ready_1_2_years: 'Ready Within 1–2 Years',
          ready_3_5_years: 'Ready Within 3–5 Years',
          development_required: 'Development Required',
          no_identified_successor: 'No Identified Successor',
        },
      },
      retention: {
        title: 'Organizational Retention Intelligence',
        subtitle: 'Historical turnover, stability trends, tenure composition, internal mobility, training participation, and aggregated team-level indicators.',
        ethicsBanner: 'Privacy & Ethical Safeguard: Displays historical facts and aggregated department trends only (minimum group size: 3). TalentPulse never predicts individual resignations or assigns personal flight-risk scores.',
        addRecordBtn: 'Record Historical Period',
        recordTitle: 'Log Aggregated Department Retention Period',
        activeHeadcount: 'Active Headcount',
        historicalExits: 'Recorded Historical Exits',
        turnoverRate: 'Historical Turnover Rate',
        stabilityRate: 'Workforce Stability Rate',
        internalTransfers: 'Internal Mobility Transfers',
        trainingParticipation: 'Training / IDP Participation',
        avgEngagement: 'Avg Engagement Survey',
        tenureTitle: 'Workforce Tenure Distribution',
        deptTableTitle: 'Department Retention & Stability Trends',
        criticalExposureTitle: 'Critical Position Retention Exposure',
        themesTitle: 'Documented Concern Themes',
        indicatorsTitle: 'Aggregated Indicators & Suggested Management Interventions',
        suppressedTag: 'Suppressed (<3)',
        historicalFactTag: 'Historical Fact',
        statisticalTrendTag: 'Statistical Trend',
        periodField: 'Period Label (e.g. 2026 Q3)',
        deptField: 'Department',
        headcountStartField: 'Headcount at Start',
        headcountEndField: 'Headcount at End',
        voluntaryExitsField: 'Voluntary Exits',
        involuntaryExitsField: 'Involuntary Exits',
        retirementsField: 'Retirements',
        transfersInField: 'Internal Transfers In',
        transfersOutField: 'Internal Transfers Out',
        engagementField: 'Aggregated Survey Score (Optional, 0–100)',
        themesField: 'Documented Exit/Engagement Themes (comma-separated)',
        notesField: 'Context Notes',
        trends: {
          improving: 'Improving',
          stable: 'Stable',
          declining: 'Declining',
          insufficient_data: 'Insufficient Data',
        },
      },
      capabilities: {
        title: 'Workforce Capability Map',
        subtitle: 'Compare position competency, certification, and experience requirements against documented workforce capabilities.',
        competencyCoverage: 'Overall Competency Coverage',
        certificationCoverage: 'Certification Coverage',
        positionsAnalyzed: 'Positions Analyzed',
        heatmapTitle: 'Department × Competency Coverage Heatmap',
        deptCoverageTitle: 'Department Capability Coverage',
        shortagesTitle: 'Critical Skill Shortages & Recommended Training',
        positionGapsTitle: 'Position Qualification & Experience Gaps',
        requiredExpLabel: 'Required Experience',
        recommendedTrainingLabel: 'Linked Training Courses',
        noShortages: 'No critical competency shortages detected for the active scope.',
      },
      advisor: {
        title: 'AI Talent Advisor',
        subtitle: 'Server-side Gemini decision-support grounded strictly in your company records within your authorized role scope.',
        fairnessNotice: 'Advisory Only: Distinguishes historical facts, statistical trends, and recommendations. Never fabricates data, never predicts individual resignations, and never makes final employment decisions.',
        scopeDepartmentLabel: 'Department Scope',
        periodUsedLabel: 'Period Context',
        dataSourcesLabel: 'Data Sources Evaluated',
        placeholder: 'Ask about high-potential employees, succession gaps, department turnover trends, capability shortages, or development priorities...',
        sendBtn: 'Consult AI Advisor',
        thinking: 'Analyzing Authorized Records...',
        starterTitle: 'Executive & Manager Inquiry Prompts',
        starterQuestions: [
          'Who are the top high-potential employees in this department based on documented evidence?',
          'Which critical positions currently lack ready-now successors?',
          'Which departments show elevated historical turnover trends?',
          'What skills shortages pose the highest operational risk?',
          'How ready are our current succession candidates?',
          'What leadership development actions should management prioritize?',
          'Which workforce capabilities require urgent training investment?',
        ],
      },
      reports: {
        title: 'Bilingual Management Reports & Exports',
        subtitle: 'Generate role-authorized interactive views, print-ready PDF sheets, and multi-sheet Excel workbooks.',
        exportWorkbookBtn: 'Download Excel Workbook',
        printPdfBtn: 'Print / Save as PDF',
        generatedLabel: 'Generated',
        selectReportLabel: 'Select Management Report',
        types: {
          talent_distribution: '1. Talent Distribution Report',
          nine_box_talent: '2. Nine-Box Talent Report',
          succession_planning: '3. Succession Planning Report',
          critical_position_coverage: '4. Critical Position Coverage Report',
          workforce_retention: '5. Workforce Retention Report',
          skills_competency_coverage: '6. Skills & Competency Coverage Report',
          org_development_priorities: '7. Organizational Development Priorities Report',
        },
      },
    },
    copilot: {
      title: 'AI HR Copilot',
      subtitle: 'Role-scoped conversational workforce assistant grounded strictly in live authorized tenant records.',
      governanceNotice: 'Governance Rule: Separates verified facts, analysis, and recommendations. Never accesses unauthorized peers or tenants, and never auto-approves evaluations, IDPs, classifications, or promotions.',
      scopeDepartmentLabel: 'Department Scope',
      allDepartmentsOption: 'All Authorized Departments',
      clearChat: 'Reset Conversation',
      placeholder: 'Ask about overdue evaluations, pending approvals, department performance, training gaps, or request a weekly briefing...',
      sendBtn: 'Ask Copilot',
      thinking: 'Querying authorized records...',
      starterTitle: 'Executive & Manager Prompts',
      starterEmployeeTitle: 'Personal Workspace Prompts',
      starterLeadershipQuestions: [
        'Which evaluations are currently overdue in my scope?',
        'What approvals are awaiting manager or HR action right now?',
        'Which departments have the largest competency and training gaps?',
        'How is objective and task execution progressing this period?',
        'Which critical positions currently lack identified successors?',
        'Draft a weekly HR & operations management briefing based on live metrics.',
      ],
      starterEmployeeQuestions: [
        'What evaluations or self-assessments do I currently need to complete?',
        'Summarize my active objectives, tasks, and progress.',
        'What skills gaps or development activities are assigned in my IDP?',
        'Which training courses or deadlines do I have upcoming?',
      ],
      factsTitle: 'Verified Facts',
      analysisTitle: 'Operational Analysis',
      recommendationsTitle: 'Recommendations',
      periodLabel: 'Period',
      sourcesLabel: 'Data Sources',
      scopeLabel: 'Scope',
      relatedModulesLabel: 'Related Modules',
      suggestedActionsTitle: 'Suggested Follow-Up Actions (Human Confirmation Required)',
      suggestedActionsHint: 'Review target record and recipient below before confirming dispatch.',
      reviewAndConfirmBtn: 'Review & Confirm Action',
      actionExecutedLabel: 'Confirmed & Recorded',
      confirmModalTitle: 'Confirm Workflow Action',
      confirmModalDesc: 'Verify the exact target record and recipient. Execution creates an idempotent follow-up notice and logs an immutable audit entry.',
      targetRecordLabel: 'Target Record',
      recipientLabel: 'Recipient',
      optionalNoteLabel: 'Optional Manager Note',
      confirmExecuteBtn: 'Confirm & Execute',
      executingBtn: 'Executing...',
      actionSuccessToast: 'Confirmed action executed and logged.',
      openDraftBriefingBtn: 'Open Draft in Management Briefings',
      liveModeNotice: 'Always queries live Firestore tenant records via server-side RBAC.',
    },
    inbox: {
      title: 'Approval & Task Inbox',
      subtitle: 'Unified, role-scoped action queue computed directly from evaluations, objectives, tasks, IDPs, certificates, and talent reviews.',
      totalPending: 'Total Action Items',
      overdueItems: 'Overdue Items',
      highPriorityItems: 'High / Urgent',
      allTypesFilter: 'All Workflow Types',
      allPrioritiesFilter: 'All Priorities',
      commentPlaceholder: 'Optional review comment or reason...',
      openOriginalBtn: 'Open Original Record',
      approveBtn: 'Approve',
      acknowledgeBtn: 'Acknowledge',
      markReviewedBtn: 'Mark Reviewed',
      returnBtn: 'Return',
      rejectBtn: 'Reject',
      emptyTitle: 'Inbox is clear',
      emptyDesc: 'There are currently no pending approvals, reviews, or acknowledgments within your authorized role scope.',
      fullReviewHint: 'Requires full criterion scoring or assessment in module',
      demoReadonlyHint: 'Switch to LIVE mode to persist approvals and audit logs.',
      approvedToast: 'Item approved and audit log recorded.',
      returnedToast: 'Item returned for revision.',
      rejectedToast: 'Item rejected and recorded.',
      acknowledgedToast: 'Acknowledgment saved.',
      reviewedToast: 'Succession plan marked as reviewed.',
      types: {
        evaluation_self_review: 'Self-Assessment',
        evaluation_manager_review: 'Manager Evaluation',
        evaluation_hr_approval: 'HR Evaluation Approval',
        idp_approval: 'IDP Approval',
        certificate_verification: 'Certificate Verification',
        task_completion_approval: 'Task Completion',
        kpi_review: 'KPI Verification',
        nine_box_approval: 'Nine-Box HR Approval',
        succession_review: 'Succession Review',
        employee_acknowledgment: 'Employee Acknowledgment',
      },
    },
    briefings: {
      title: 'Management Briefings & Automation',
      subtitle: 'Factual daily, weekly, monthly, and quarterly briefings paired with configurable reminder rules and workflow logs.',
      tabBriefings: 'Management Briefings',
      tabReminders: 'Automated Reminders & Logs',
      cadenceLabel: 'Briefing Cadence',
      cadences: {
        daily: 'Daily Operational Briefing',
        weekly: 'Weekly HR & Performance Summary',
        monthly: 'Monthly Performance Summary',
        quarterly: 'Quarterly Talent & Development Briefing',
      },
      periodLabelField: 'Period Label',
      startDateField: 'Period Start',
      endDateField: 'Period End',
      departmentScopeField: 'Department Scope',
      computeMetricsBtn: 'Refresh Live Metrics',
      draftAiNarrativeBtn: 'Draft AI Executive Narrative',
      draftingAi: 'Drafting Narrative...',
      briefingTitleField: 'Briefing Title',
      narrativeField: 'Executive Narrative (Editable Before Approval)',
      saveDraftBtn: 'Save Draft',
      approveLockBtn: 'Approve & Lock Snapshot',
      lockedImmutableBadge: 'Approved · Immutable Snapshot',
      printPdfBtn: 'Print / Save PDF',
      exportExcelBtn: 'Export Excel',
      historyTitle: 'Saved & Approved Briefings Archive',
      historyEmpty: 'No briefings saved yet for this organization.',
      attentionAreasTitle: 'Key Attention Areas',
      noAttentionAreas: 'No urgent operational bottlenecks detected in the selected window.',
      draftSavedToast: 'Briefing draft saved.',
      approvedLockedToast: 'Briefing approved and locked as an immutable historical record.',
      aiDraftedToast: 'AI executive narrative drafted strictly from computed metrics.',
      metrics: {
        completedEvals: 'Completed Evaluations',
        overdueEvals: 'Overdue Evaluations',
        pendingInbox: 'Pending Approvals',
        objectiveProgress: 'Avg Objective Progress',
        trainingCompletion: 'Training Completion',
        competencyCoverage: 'Competency Coverage',
        turnoverRate: 'Org Turnover Rate',
        criticalGaps: 'Critical Roles Without Successor',
      },
      reminders: {
        title: 'Automated Reminder Rules & Workflow Engine',
        subtitle: 'Configure company-wide defaults or department overrides across all 9 governance reminder categories.',
        schedulerHonestNoticeTitle: 'On-Demand Execution & External Scheduler Requirement',
        schedulerHonestNoticeBody: 'Running workflows executes idempotently on demand on the server. Unattended periodic scheduling requires configuring Google Cloud Scheduler or Cloud Tasks to invoke the authenticated workflow endpoint.',
        scopeLabel: 'Configuration Scope',
        companyDefaultScope: 'Company-Wide Default',
        departmentOverrideScope: 'Department Override',
        masterToggleLabel: 'Enable Automated Reminders for This Scope',
        leadDaysLabel: 'Lead Days',
        priorityLabel: 'Priority',
        saveConfigBtn: 'Save Reminder Rules',
        savedToast: 'Reminder configuration saved.',
        runNowBtn: 'Run Workflow & Reminder Cycle Now',
        runningBtn: 'Executing Workflow Cycle...',
        runCompleteToast: 'Idempotent workflow cycle completed.',
        workflowLogTitle: 'Recent Workflow Engine Events',
        workflowLogEmpty: 'No workflow events triggered yet.',
        categories: {
          upcoming_evaluation_deadlines: 'Upcoming Evaluation Deadlines',
          overdue_self_assessments: 'Overdue Self-Assessments',
          manager_review_deadlines: 'Manager Review Deadlines',
          incomplete_objectives: 'Incomplete Objectives Past Target',
          delayed_tasks: 'Delayed Objective Tasks',
          overdue_idp_activities: 'Overdue IDP Development Activities',
          training_completion_deadlines: 'Training Completion Deadlines',
          upcoming_certificate_expiry: 'Upcoming Certificate Expiry',
          scheduled_succession_reviews: 'Scheduled Succession Reviews',
        },
      },
    },
    strategicWorkforce: {
      title: 'Strategic Workforce Analytics, Forecasting & Planning',
      subtitle: 'Executive workforce intelligence, 1Y/3Y/5Y planning horizons, scenario simulations, future skills, and advisory reports.',
      modeLive: 'LIVE Organization',
      modeDemo: 'DEMO Sandbox',
      demoBannerTitle: 'Isolated Enterprise DEMO Mode Active',
      demoBannerDesc: 'Viewing fictional strategic planning dataset; zero live tenant data, billing counters, or AI quotas are impacted.',
      demoProfiles: {
        demo_hospital_group: 'Hospital Group (Al-Shifa Healthcare)',
        demo_manufacturing_co: 'Manufacturing (Gulf Precision)',
        demo_university: 'University (Horizon National)',
      },
      tabs: {
        executiveAnalytics: 'Executive Analytics',
        forecasting: 'Forecasting (1Y / 3Y / 5Y)',
        costIntelligence: 'Cost Intelligence',
        scenarios: 'Scenario Planning',
        futureSkills: 'Future Skills',
        advisor: 'AI Strategic Advisor',
        reports: 'Management Reports',
      },
      filters: {
        branch: 'Branch',
        department: 'Department',
        jobFamily: 'Job Family',
        position: 'Position',
        jobLevel: 'Job Level',
        period: 'Reporting Period',
        all: 'All',
        reset: 'Reset Filters',
      },
      kpis: {
        currentHeadcount: 'Current Headcount',
        activeVsTarget: 'Active vs Approved Target',
        vacancyRate: 'Open Vacancies & Rate',
        competencyCoverage: 'Competency Coverage',
        successionCoverage: 'Succession Coverage',
        trainingParticipation: 'Training Participation',
        idpProgress: 'IDP Progress',
        monthlyPayroll: 'Monthly Aggregated Payroll',
      },
      analytics: {
        deptHeadcountTitle: 'Headcount & Vacancy Distribution by Department',
        posHeadcountTitle: 'Headcount Coverage by Position',
        hiringTrendTitle: 'Historical Hiring & Departure Trend',
        tenureTitle: 'Workforce Tenure Distribution',
        perfTitle: 'Approved Performance Distribution',
        dataQualityTitle: 'Data Quality & Scope Advisories',
        costPreviewTitle: 'Authorized Workforce Cost Summary',
        costRestrictedNotice: 'Financial & compensation figures are restricted to Company Owners, HR Managers, and Super Admins.',
      },
      forecasting: {
        title: 'Multi-Horizon Workforce Forecasting',
        horizon1Y: '1-Year Operational',
        horizon3Y: '3-Year Mid-Term',
        horizon5Y: '5-Year Strategic',
        assumptionsTitle: 'Explicit Management Assumptions',
        growthRate: 'Annual Headcount Growth (%)',
        attritionRate: 'Expected Annual Attrition (%)',
        useHistoricalAttrition: 'Use Historical Turnover When Available',
        internalPromotionFill: 'Internal Succession Fill Target (%)',
        leadTimeDays: 'Recruitment Lead Time (Days)',
        newDeptsCount: 'Planned New Departments / Branches',
        newDeptHeadcount: 'Target Headcount per New Unit',
        automationEff: 'Workflow Automation Efficiency (%)',
        avgEmpCost: 'Assumed Annual Employment Cost',
        recCostPerHire: 'Assumed Recruitment Cost / Hire',
        trnBudgetPerEmp: 'Annual Training Budget / Employee',
        saveModelBtn: 'Save Forecast Model',
        lockSnapshotBtn: 'Lock Immutable Plan Snapshot',
        confidenceLabel: 'Forecast Confidence',
        insufficientWarningTitle: 'Historical Data Sufficiency Advisory',
        limitationsDisclaimer: 'Projections reflect baseline records plus explicit management assumptions — never guaranteed outcomes.',
        yearlyTableTitle: 'Year-by-Year Workforce Projection',
        deptProjectionTitle: 'Department Staffing & Critical Role Projections',
        snapshotsHistoryTitle: 'Immutable Strategic Plan Snapshots',
      },
      cost: {
        title: 'Workforce Cost Intelligence (Aggregated Only)',
        privacyBanner: 'Strict Privacy & RBAC: Displays aggregated department, branch, and position-band totals only. Individual employee salaries are never calculated or exposed.',
        accessDeniedTitle: 'Financial Intelligence Access Restricted',
        accessDeniedDesc: 'Aggregated payroll, overhead, and budget variance intelligence is restricted to Super Admins, Company Owners, and HR Managers.',
        totalPayrollAnnual: 'Annualized Payroll Total',
        monthlyCost: 'Monthly Payroll + Overhead',
        recruitmentBudget: 'Recruitment Budget',
        trainingBudget: 'Training Budget',
        overtimeSupplied: 'Overtime (Supplied Only)',
        totalBudget: 'Total Workforce Budget',
        budgetVariance: 'Budget Variance',
        deptAllocTitle: 'Department & Cost Center Allocations',
        branchCostTitle: 'Branch Cost Distribution',
        salaryBandsTitle: 'Position Salary Band Benchmarks',
        editPlanTitle: 'Update Aggregated Workforce Cost Plan',
        savePlanBtn: 'Save Cost Plan',
        notSupplied: 'Not supplied',
      },
      scenarios: {
        title: 'Non-Mutating Organizational Scenario Simulator',
        isolationBanner: 'Simulation Sandbox Guarantee: Creating, comparing, or approving scenarios NEVER alters LIVE employee, department, evaluation, or succession records.',
        builderTitle: 'Configure Scenario Simulation',
        comparisonTitle: 'Side-by-Side Scenario Comparison',
        versionsTitle: 'Immutable Scenario Version History',
        archetypeLabel: 'Scenario Archetype',
        scenarioName: 'Scenario Name (EN)',
        scenarioNameAr: 'Scenario Name (AR)',
        deltaPct: 'Headcount Delta (%)',
        newRoles: 'New Roles Added',
        restructuringPct: 'Restructuring Reduction (%)',
        automationPct: 'Automation Role Impact (%)',
        reskillingMult: 'Training Budget Multiplier',
        outsourcingPct: 'Outsourcing Share (%)',
        freezeToggle: 'Recruitment Freeze Active',
        requiredSkills: 'Future Skills Required (comma-separated)',
        saveScenarioBtn: 'Save New Scenario Version',
        approveBtn: 'Approve Scenario',
        archetypes: {
          company_expansion: 'Company Expansion',
          new_department: 'New Department',
          new_hospital_branch: 'New Hospital Branch',
          factory_production_expansion: 'Factory Production Expansion',
          recruitment_freeze: 'Recruitment Freeze',
          restructuring: 'Organizational Restructuring',
          automation: 'Workflow Automation',
          increased_training: 'Increased Training Investment',
          outsourcing: 'Selective Outsourcing',
        },
      },
      futureSkills: {
        title: 'Future Skills Intelligence & Learning Alignment',
        subtitle: 'Forecasts competency shortages across growth plans, scenarios, and succession pipelines, linked directly to Phase 3.3 Training Catalog & IDPs.',
        totalSkills: 'Tracked Strategic Skills',
        criticalGaps: 'Critical Shortage Skills',
        catalogCoverage: 'Training Catalog Coverage',
        activeIdps: 'Active IDPs Aligned',
        openTrainingModule: 'Open L&D & IDP Module',
      },
      advisor: {
        title: 'AI Strategic Workforce Advisor',
        subtitle: 'Executive decision-support grounded in authorized records & explicit assumptions.',
        demoNotice: 'AI Strategic Advisor calls live server-side Gemini in LIVE company mode. Switch to LIVE company workspace to query live tenant records.',
        placeholder: 'Ask a strategic question (e.g., How many external hires are needed over 3 years if we launch a new department while reducing turnover to 6%?)',
        askBtn: 'Consult Strategic Advisor',
        askingBtn: 'Analyzing Grounded Data...',
        secFacts: 'Historical Facts',
        secAssumptions: 'Assumptions Used',
        secProjections: 'Planning Projections',
        secLimitations: 'Confidence & Data Limitations',
        secRecommendations: 'Advisory Recommendations',
      },
      reports: {
        title: 'Executive Strategic Workforce Reports',
        subtitle: 'Generate, inspect, print (PDF), and export (Excel) all 8 governance-compliant management reports.',
        printBtn: 'Print / Save PDF',
        excelBtn: 'Export Excel Workbook',
        types: {
          annual_workforce_planning: '1. Annual Workforce Planning Report',
          three_year_strategy: '2. Three-Year Workforce Strategy',
          five_year_outlook: '3. Five-Year Workforce Outlook',
          workforce_cost_report: '4. Workforce Cost Report (RBAC-Gated)',
          department_staffing_report: '5. Department Staffing Report',
          skills_gap_forecast: '6. Skills Gap Forecast Report',
          scenario_comparison_report: '7. Scenario Comparison Report',
          executive_workforce_briefing: '8. Executive Workforce Briefing',
        },
      },
    },
  },
  ar: {
    brand: {
      name: 'نبض المواهب',
      nameAr: 'TalentPulse',
      subtitle: 'ذكاء القوى العاملة بالذكاء الاصطناعي',
      tagline: 'منصة مؤسسية لتقييم الأداء الوظيفي وتطوير الكفاءات',
    },
    common: {
      language: 'اللغة',
      english: 'English',
      arabic: 'العربية',
      loading: 'جاري التحميل...',
      save: 'حفظ التغييرات',
      saving: 'جاري الحفظ...',
      cancel: 'إلغاء',
      create: 'إنشاء',
      edit: 'تعديل',
      view: 'عرض',
      archive: 'أرشفة',
      approve: 'اعتماد',
      reject: 'رفض',
      search: 'بحث...',
      filterAll: 'الكل',
      active: 'نشط',
      archived: 'مؤرشف',
      status: 'الحالة',
      actions: 'الإجراءات',
      back: 'رجوع',
      continue: 'متابعة',
      signOut: 'تسجيل الخروج',
      retry: 'إعادة المحاولة',
      refresh: 'تحديث',
      close: 'إغلاق',
      noResults: 'لا توجد نتائج مطابقة.',
      demoTag: 'تجريبي',
      liveTag: 'مباشر',
      exportExcel: 'تصدير Excel',
      draft: 'مسودة',
      approved: 'معتمد',
      pending: 'بانتظار المراجعة',
      rejected: 'مرفوض',
    },
    industries: {
      healthcare: 'الرعاية الصحية والخدمات الطبية',
      education: 'التعليم والمؤسسات الأكاديمية',
      manufacturing: 'التصنيع والعمليات الصناعية',
      construction: 'الإنشاءات والهندسة',
      finance: 'المالية والمصارف والتأمين',
      hospitality: 'الضيافة والسياحة',
      trade: 'التجارة والتجزئة والتوزيع',
      technology: 'التقنية والخدمات الرقمية',
    },
    sizes: {
      '50-100': '50–100 موظف',
      '101-250': '101–250 موظف',
      '251-500': '251–500 موظف',
      '501-1000': '501–1,000 موظف',
      '1000+': 'أكثر من 1,000 موظف',
    },
    roles: {
      super_admin: {
        label: 'مدير النظام العام',
        scope: 'حوكمة المنصة الشاملة، إدارة الشركات المستأجرة، والرقابة الأمنية',
      },
      company_owner: {
        label: 'مالك الشركة',
        scope: 'إدارة كاملة للشركة، الفوترة، الإدارات، والتحليلات التنفيذية',
      },
      hr_manager: {
        label: 'مدير الموارد البشرية',
        scope: 'دليل الموظفين، دورات التقييم، مؤشرات الأداء، التدريب، والسياسات',
      },
      dept_manager: {
        label: 'مدير الإدارة',
        scope: 'هيكلة الإدارة، مؤشرات الفريق، مراجعة المشرفين، والمقارنات',
      },
      supervisor: {
        label: 'مشرف مباشر',
        scope: 'تقييم المرؤوسين المباشرين، متابعة مؤشرات الفريق، والتوجيه',
      },
      employee: {
        label: 'موظف',
        scope: 'المؤشرات الشخصية، التقييم الذاتي، السيرة الذاتية، وخطط التطوير',
      },
    },
    unitTypes: {
      department: 'إدارة',
      subdepartment: 'قسم فرعي',
      org_unit: 'وحدة تنظيمية',
      team: 'فريق عمل',
    },
    jobLevels: {
      entry: 'مبتدئ',
      specialist: 'أخصائي',
      senior: 'أول / خبير',
      lead: 'قائد فريق / مشرف',
      manager: 'مدير',
      director: 'مدير إدارة عليا',
      executive: 'تنفيذي',
    },
    employeeStatuses: {
      active: 'نشط',
      on_leave: 'في إجازة',
      suspended: 'موقوف',
      resigned: 'مستقيل',
      terminated: 'منتهي الخدمة',
      retired: 'متقاعد',
    },
    navGroups: {
      intelligence: 'الذكاء التنفيذي',
      organization: 'الهيكلة والمواهب',
      performance: 'الأداء والنمو',
      administration: 'الحوكمة والفوترة',
    },
    nav: {
      'executive-dashboard': 'لوحة تخطيط القوى العاملة',
      'ai-copilot': 'مساعد الموارد البشرية الذكي',
      'organization-builder': 'بناء الهيكل التنظيمي',
      departments: 'الإدارات والأقسام',
      'positions-jds': 'المسميات والأوصاف الوظيفية',
      employees: 'الموظفون',
      'cv-management': 'إدارة السير الذاتية',
      'performance-evaluations': 'تقييمات الأداء',
      'kpis-objectives': 'مؤشرات الأداء والأهداف',
      'approval-inbox': 'صندوق الاعتمادات والمهام',
      'employee-comparisons': 'مقارنة الموظفين',
      'development-training': 'التطوير والتدريب',
      'talent-intelligence': 'ذكاء المواهب والاحتفاظ',
      'management-briefings': 'الموجزات الإدارية والأتمتة',
      'analytics-reports': 'التحليلات والتقارير',
      notifications: 'الإشعارات',
      'company-settings': 'إعدادات الشركة',
      'subscription-billing': 'الاشتراك والفوترة',
      'integration-center': 'مركز التكاملات وواجهة API',
    },
    auth: {
      loginTitle: 'تسجيل الدخول إلى نبض المواهب',
      loginSubtitle: 'ادخل إلى مساحة عمل شركتك المعزولة بصلاحيات مؤسسية دقيقة.',
      registerTitle: 'إنشاء حساب مؤسسي جديد',
      registerSubtitle: 'ابدأ تأسيس مساحة ذكاء القوى العاملة لشركتك.',
      forgotTitle: 'استعادة كلمة المرور',
      forgotSubtitle: 'أدخل بريدك الإلكتروني الوظيفي لاستلام رابط إعادة تعيين كلمة المرور.',
      googleContinue: 'المتابعة باستخدام Google',
      orEmail: 'أو المتابعة بالبريد الإلكتروني الوظيفي',
      fullName: 'الاسم الكامل',
      workEmail: 'البريد الإلكتروني الوظيفي',
      password: 'كلمة المرور',
      confirmPassword: 'تأكيد كلمة المرور',
      signInBtn: 'تسجيل الدخول',
      createAccountBtn: 'إنشاء الحساب',
      sendResetBtn: 'إرسال رابط الاستعادة',
      forgotPasswordLink: 'نسيت كلمة المرور؟',
      noAccountPrompt: 'مستخدم جديد في نبض المواهب؟',
      registerLink: 'إنشاء حساب',
      haveAccountPrompt: 'لديك حساب بالفعل؟',
      loginLink: 'تسجيل الدخول',
      backToLogin: 'العودة لتسجيل الدخول',
      resetSentTitle: 'تم إرسال رابط إعادة التعيين',
      resetSentBody: 'تحقق من بريدك الوارد لإتمام تغيير كلمة المرور.',
      verifyTitle: 'تأكيد البريد الإلكتروني',
      verifySubtitle: 'تشترط قواعد الأمان تأكيد البريد الإلكتروني قبل إنشاء أو فتح بيانات الشركة.',
      verifyResend: 'إعادة إرسال رسالة التأكيد',
      verifyCheck: 'تم التأكيد — متابعة',
      verifySentToast: 'تم إرسال رسالة التأكيد. يرجى مراجعة بريدك الوارد.',
      emailProviderNoticeTitle: 'تسجيل الدخول بالبريد وكلمة المرور غير مفعل بعد',
      emailProviderNoticeBody:
        'استخدم "المتابعة باستخدام Google" للدخول الفوري، أو فعّل مزود Email/Password في وحدة تحكم Firebase.',
      passwordMismatch: 'كلمتا المرور غير متطابقتين.',
      passwordMinLength: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
      heroHeadline: 'ذكاء القوى العاملة المصمم للمؤسسات متعددة الإدارات',
      heroBody:
        'وحّد الهيكلة التنظيمية، وتقييمات الأداء ثنائية اللغة، ومؤشرات الأداء، وخطط التطوير المدعومة بالذكاء الاصطناعي داخل بيئات عمل معزولة لكل شركة.',
      heroPillar1: 'عزل صارم لبيانات الشركات مع هيكل صلاحيات من 6 مستويات',
      heroPillar2: 'دعم كامل للغتين العربية والإنجليزية مع تخطيط RTL أصيل',
      heroPillar3: 'تكامل خادمي آمن مع Gemini جاهز لمراحل التوسع القادمة',
      supportedSectors: 'الرعاية الصحية · التعليم · التصنيع · الإنشاءات · المالية · الضيافة · التجارة · التقنية',
      membershipSuspendedTitle: 'الوصول إلى مساحة العمل مقيد',
      membershipSuspendedBody: 'عضويتك في هذه الشركة أو مساحة العمل معلقة أو غير نشطة حالياً. يرجى التواصل مع مالك الشركة أو مدير النظام.',
    },
    onboarding: {
      title: 'إعداد مساحة عمل الشركة',
      subtitle: 'أنشئ بيئة شركتك المعزولة، وحدد القطاع الاقتصادي والهوية البصرية.',
      stepBadge: 'تأسيس الشركة · تهيئة البيئة المعزولة',
      companyName: 'اسم الشركة (بالإنجليزية)',
      companyNamePlaceholder: 'مثال: Al Noor Medical Group',
      companyNameAr: 'اسم الشركة (بالعربية — اختياري)',
      companyNameArPlaceholder: 'مثال: مجموعة النور الطبية',
      website: 'الموقع الإلكتروني',
      websitePlaceholder: 'https://company.com',
      emailDomain: 'نطاق البريد الإلكتروني الرسمي',
      emailDomainPlaceholder: 'company.com',
      country: 'الدولة',
      countryPlaceholder: 'مثال: المملكة العربية السعودية، الإمارات، مصر',
      industry: 'القطاع الاقتصادي',
      industryPlaceholder: 'اختر القطاع',
      size: 'حجم الشركة',
      sizePlaceholder: 'اختر عدد الموظفين',
      logoLabel: 'شعار الشركة',
      logoHint: 'صيغ PNG أو JPG أو WebP بحد أقصى 2 ميجابايت عبر Firebase Storage.',
      uploadLogo: 'رفع الشعار',
      removeLogo: 'إزالة',
      submitBtn: 'تأسيس مساحة عمل الشركة',
      submittingBtn: 'جاري تأسيس البيئة المعزولة...',
      storageFallbackNote: 'تعذر رفع الشعار حالياً. يمكنك المتابعة بدون شعار وإضافته لاحقاً من إعدادات الشركة.',
      successToast: 'تم إنشاء مساحة عمل الشركة بنجاح.',
      cancelToWorkspace: 'العودة إلى مساحة العمل',
    },
    topbar: {
      notifications: 'الإشعارات',
      markAllRead: 'تحديد كمقروء',
      noNotifications: 'لا توجد إشعارات في هذه الشركة حالياً.',
      switchCompany: 'تبديل الشركة',
      newCompany: 'تسجيل شركة جديدة',
      myRole: 'الصلاحية الحالية',
      tenantId: 'معرف الشركة المعزول',
      viewAllNotifications: 'فتح مركز الإشعارات',
    },
    dashboard: {
      title: 'لوحة تخطيط القوى العاملة والتنفيذية',
      subtitle: 'بيانات الموظفين والفروع والشواغر الوظيفية وإحصائيات المواءمة الذكية.',
      modeLive: 'البيئة المباشرة',
      modeDemo: 'معاينة تجريبية',
      demoBannerTitle: 'بيانات تجريبية · عرض استرشادي للمنصة',
      demoBannerDesc:
        'الأرقام والإدارات المعروضة أدناه هي بيانات تجريبية (DEMO) لأغراض العرض فقط. انتقل إلى البيئة المباشرة لعرض سجلات شركتك الفعلية في Firestore.',
      switchToLive: 'العودة للبيئة المباشرة',
      previewDemo: 'معاينة البيانات التجريبية',
      emptyStateTitle: 'بيئة شركتك المباشرة مهيأة وجاهزة للبدء',
      emptyStateBody:
        'ابدأ بإنشاء الفروع والإدارات من بناء الهيكل التنظيمي، وتوليد الوظائف بالذكاء الاصطناعي، أو تسجيل الموظفين.',
      emptyActionDept: 'فتح بناء الهيكل التنظيمي',
      emptyActionPreviewDemo: 'معاينة البيانات التجريبية',
      kpiWorkforce: 'إجمالي القوى العاملة',
      kpiEvaluationCycle: 'تغطية الوظائف',
      kpiDepartments: 'الوحدات التنظيمية النشطة',
      kpiPendingReviews: 'مواءمات بانتظار الاعتماد',
      kpiUnitEmployees: 'سجلات نشطة',
      kpiUnitCompletion: 'الوظائف المشغولة',
      kpiUnitActiveUnits: 'وحدات تنظيمية',
      kpiUnitActionRequired: 'بانتظار قرار المدير',
      deptOverviewTitle: 'السعة والأعداد حسب الإدارة',
      deptOverviewDesc: 'الأعداد المعتمدة مقارنة بالموظفين النشطين فعلياً في كل إدارة.',
      deptColName: 'الإدارة',
      deptColCode: 'الرمز',
      deptColTarget: 'المعتمد',
      deptColManager: 'مدير الإدارة',
      deptColScore: 'المشغول / التطابق',
      deptColStatus: 'الحالة',
      rbacCardTitle: 'حوكمة الصلاحيات وهيكل الأدوار',
      rbacCardDesc: 'صلاحيات من 6 مستويات مطبقة على مستوى عزل بيانات الشركة في Firestore.',
      currentAccess: 'صلاحية الجلسة الحالية',
      aiBriefTitle: 'الموجز التنفيذي الذكي للقوى العاملة',
      aiBriefDesc: 'تحليل خادمي عبر Gemini مخصص لقطاع شركتك وحجمها الفعلي.',
      aiBriefGenerate: 'توليد موجز ذكي',
      aiBriefGenerating: 'جاري التحليل...',
      aiBriefNotConfigured: 'مفتاح Gemini API الخادمي غير مهيأ في إعدادات البيئة.',
      aiBriefPriorityKpis: 'أولويات مؤشرات الأداء المقترحة',
      aiBriefGovernance: 'إيقاع التقييم والحوكمة المقترح',
      aiBriefNextStep: 'الخطوة التأسيسية التالية',
      aiBriefEmpty: 'أنشئ موجزاً استراتيجياً فعلياً عبر الخادم بناءً على قطاع شركتك وحجمها وإداراتها.',
      wpTotalEmployees: 'إجمالي الموظفين',
      wpActiveEmployees: 'الموظفون النشطون',
      wpBranches: 'الفروع',
      wpApprovedPositions: 'الوظائف المعتمدة',
      wpOccupiedPositions: 'الوظائف المشغولة',
      wpVacantPositions: 'الشواغر الوظيفية',
      wpHeadcountByDept: 'توزيع الموظفين حسب الإدارة',
      wpHeadcountByBranch: 'توزيع الموظفين حسب الفرع',
      wpPositionDistribution: 'توزيع الوظائف والشواغر',
      wpMatchingStats: 'إحصائيات المواءمة الذكية للوظائف',
      wpAvgMatchScore: 'متوسط نسبة التطابق',
      wpPendingMatches: 'بانتظار المراجعة',
      wpApprovedMatches: 'تعيينات معتمدة',
      wpUsersSuffix: 'مستخدمين',
      wpUnitsSuffix: 'وحدات',
      wpFilledSuffix: 'مكتمل',
      wpActiveSuffix: 'نشط',
      wpTotalSuffix: 'إجمالي',
      wpTemplatesSuffix: 'نماذج وظيفية',
      wpPendingSuffix: 'قيد المراجعة',
    },
    departments: {
      title: 'الإدارات والأقسام',
      subtitle: 'إدارة الوحدات التنظيمية المعزولة للشركة والعدد المستهدف لكل إدارة.',
      addBtn: 'إضافة إدارة',
      editTitle: 'تعديل الإدارة',
      createTitle: 'إنشاء إدارة جديدة',
      dialogDesc: 'تُحفظ الإدارات بشكل معزول تماماً داخل معرف شركتك النشطة.',
      nameEn: 'اسم الإدارة (بالإنجليزية)',
      nameAr: 'اسم الإدارة (بالعربية)',
      code: 'رمز الإدارة',
      codeHint: 'أحرف إنجليزية كبيرة أو أرقام أو شرطات فقط (مثال: OPS-01).',
      headcountTarget: 'العدد المعتمد للموظفين',
      managerName: 'اسم مدير الإدارة',
      emptyTitle: 'لا توجد إدارات مسجلة بعد',
      emptyDesc: 'أنشئ أول إدارة لربط المسميات الوظيفية والموظفين ومؤشرات الأداء بها.',
      readOnlyNotice: 'صلاحيتك الحالية تتيح العرض فقط دون تعديل هيكل الإدارات.',
      createdToast: 'تم إنشاء الإدارة في Firestore.',
      updatedToast: 'تم تحديث بيانات الإدارة.',
      archivedToast: 'تمت أرشفة الإدارة.',
    },
    orgBuilder: {
      title: 'بناء الهيكل التنظيمي',
      subtitle: 'إدارة الفروع والإدارات والأقسام الفرعية والوحدات والفرق والتسلسل الهرمي.',
      tabHierarchy: 'الهيكل المرئي',
      tabUnits: 'الوحدات والإدارات',
      tabBranches: 'فروع الشركة',
      addBranch: 'إضافة فرع',
      addUnit: 'إضافة وحدة تنظيمية',
      branchNameEn: 'اسم الفرع (بالإنجليزية)',
      branchNameAr: 'اسم الفرع (بالعربية)',
      branchCode: 'رمز الفرع',
      city: 'المدينة',
      isHq: 'المقر الرئيسي',
      unitType: 'نوع الوحدة',
      parentUnit: 'الإدارة / الوحدة الأعلى',
      branch: 'الفرع التابع له',
      description: 'وصف الوحدة',
      approvedHeadcount: 'العدد المعتمد',
      currentHeadcount: 'العدد الحالي',
      rootLevel: 'المستوى الرئيسي (بدون وحدة أعلى)',
      noBranchesTitle: 'لا توجد فروع مسجلة بعد',
      noBranchesDesc: 'أضف المقر الرئيسي والفروع الإقليمية أو مواقع العمل.',
      noHierarchyTitle: 'لم يتم بناء الهيكل التنظيمي بعد',
      noHierarchyDesc: 'أنشئ الإدارات والأقسام والفرق لعرض شجرة العلاقات التنظيمية.',
      reportingTree: 'شجرة التسلسل التنظيمي',
      branchCreated: 'تم إنشاء الفرع في Firestore.',
      branchUpdated: 'تم تحديث بيانات الفرع.',
      managerEmployee: 'ربط ملف المدير من سجل الموظفين (اختياري)',
      selfParentError: 'لا يمكن تعيين الوحدة التنظيمية كوحدة أعلى لنفسها.',
    },
    positions: {
      title: 'المسميات والأوصاف الوظيفية بالذكاء الاصطناعي',
      subtitle: 'إنشاء الوظائف يدوياً أو عبر Gemini، وتوليد مؤشرات الأداء الموزونة، ومواءمة الكفاءات.',
      tabCatalog: 'دليل الوظائف',
      tabAiBuilder: 'منشئ الأوصاف والمؤشرات الذكي',
      tabLibrary: 'مكتبة الوظائف القطاعية',
      tabMatching: 'مواءمة الموظفين للوظائف',
      addManual: 'وظيفة جديدة',
      generateWithAi: 'توليد الوصف الوظيفي عبر Gemini',
      titleEn: 'المسمى الوظيفي (بالإنجليزية)',
      titleAr: 'المسمى الوظيفي (بالعربية)',
      code: 'رمز الوظيفة',
      department: 'الإدارة',
      jobFamily: 'العائلة الوظيفية',
      jobLevel: 'المستوى الوظيفي',
      reportsTo: 'يرفع تقاريره إلى',
      approvedPositions: 'الشواغر المعتمدة',
      occupiedPositions: 'المشغول حالياً',
      vacancies: 'الشواغر المتاحة',
      jobPurpose: 'الغرض الوظيفي',
      responsibilities: 'المسؤوليات الرئيسية (سطر لكل بند)',
      dailyDuties: 'المهام اليومية (سطر لكل بند)',
      qualifications: 'المؤهلات المطلوبة (سطر لكل بند)',
      experienceYears: 'سنوات الخبرة المطلوبة',
      techCompetencies: 'الجدارات الفنية',
      behavCompetencies: 'الجدارات السلوكية',
      certifications: 'الشهادات المهنية',
      skills: 'المهارات المطلوبة',
      kpisTitle: 'مؤشرات الأداء الوظيفية (KPIs)',
      generateKpisBtn: 'توليد مؤشرات أداء مخصصة بالذكاء الاصطناعي',
      kpiWeightTotal: 'مجموع أوزان المؤشرات',
      kpiWeightWarning: 'يجب أن يساوي مجموع أوزان مؤشرات الأداء 100% تماماً قبل الاعتماد.',
      evalWeights: 'أوزان التقييم (يجب أن تساوي 100%)',
      additionalInstructions: 'تعليمات إضافية للذكاء الاصطناعي (اختياري)',
      regenerate: 'إعادة التوليد',
      approvePosition: 'اعتماد الوظيفة',
      useTemplate: 'تحميل في المحرر',
      emptyTitle: 'لا توجد وظائف مسجلة بعد',
      emptyDesc: 'أنشئ وظيفة يدوياً أو عبر Gemini AI أو ابدأ من مكتبة الوظائف القطاعية.',
      aiBuilderDesc: 'ولّد وصفاً وظيفياً ثنائي اللغة عبر Gemini ثم راجعه وعدّله قبل الاعتماد.',
      kpiName: 'اسم مؤشر الأداء',
      kpiTarget: 'المستهدف (مثال: 95)',
      kpiUnit: 'وحدة القياس (مثال: %)',
      kpiWeight: 'الوزن %',
      kpiDesc: 'الوصف',
      kpiMethod: 'طريقة القياس',
      kpiEvidence: 'دليل الإثبات المقترح',
      freqMonthly: 'شهري',
      freqQuarterly: 'ربع سنوي',
      freqSemiAnnual: 'نصف سنوي',
      freqAnnual: 'سنوي',
      evalKpisPct: 'مؤشرات الأداء %',
      evalCompsPct: 'الجدارات %',
      evalBehaviorPct: 'السلوك %',
      requireKpiApproval: 'يجب إضافة مؤشر أداء واحد على الأقل بمجموع أوزان يساوي 100% قبل اعتماد الوظيفة.',
      normalizeWeights: 'ضبط الأوزان إلى 100%',
      templateLoadedToast: 'تم تحميل النموذج في المحرر. خصص الإدارة والمؤشرات قبل الحفظ.',
      enterTitleToast: 'يرجى إدخال المسمى الوظيفي أولاً.',
      jdGeneratedToast: 'تم توليد الوصف الوظيفي. راجعه وعدّله وولّد مؤشرات الأداء أدناه.',
      kpisGeneratedToast: 'تم توليد مؤشرات أداء مخصصة للوظيفة (بمجموع أوزان 100%).',
      selectDeptToast: 'اختر الإدارة أولاً (أو أنشئ إدارة من بناء الهيكل التنظيمي).',
      titleCodeRequiredToast: 'المسمى الوظيفي ورمز الوظيفة مطلوبان.',
      evalWeightsWarning: 'يجب أن يساوي مجموع أوزان التقييم (المؤشرات + الجدارات + السلوك) 100%.',
      updatedToast: 'تم تحديث بيانات الوظيفة.',
      createdToast: 'تم إنشاء الوظيفة.',
      selectMatchInputsToast: 'اختر الموظف والوظيفة المستهدفة معاً.',
      matchCompleteToast: 'اكتمل تحليل التطابق وبانتظار اعتماد المدير.',
      matchApprovedToast: 'تم اعتماد التعيين على الوظيفة وتحديث ملف الموظف.',
      matchRejectedToast: 'تم رفض توصية المواءمة.',
      kpisLabel: 'مؤشرات',
      roleKpisSuffix: 'مؤشرات أداء مخصصة',
    },
    employees: {
      title: 'إدارة الموظفين',
      subtitle: 'سجل الموظفين، الملفات المهنية، المهارات، الشهادات، والوثائق المحمية.',
      addBtn: 'إضافة موظف',
      editTitle: 'تعديل بيانات الموظف',
      profileTitle: 'ملف ذكاء الموظف',
      employeeNumber: 'الرقم الوظيفي',
      fullNameEn: 'الاسم الكامل (بالإنجليزية)',
      fullNameAr: 'الاسم الكامل (بالعربية)',
      email: 'البريد الوظيفي (بيانات محمية)',
      phone: 'رقم الهاتف (بيانات محمية)',
      nationalIdRef: 'مرجع الهوية الوطنية / الإقامة',
      hireDate: 'تاريخ التعيين',
      directManager: 'المدير المباشر',
      employmentHistory: 'السجل الوظيفي',
      trainingHistory: 'السجل التدريبي',
      education: 'المؤهلات العلمية',
      languages: 'اللغات',
      previousEvaluations: 'ملخص التقييمات السابقة',
      documentsTitle: 'وثائق الموظف والسيرة الذاتية',
      uploadDocument: 'رفع وثيقة',
      sortBy: 'ترتيب حسب',
      sortName: 'الاسم',
      sortDept: 'الإدارة',
      sortPosition: 'الوظيفة',
      sortManager: 'المدير المباشر',
      sortHireDate: 'تاريخ التعيين',
      sortStatus: 'الحالة',
      emptyTitle: 'لا يوجد موظفون مسجلون بعد',
      emptyDesc: 'أضف الموظفين يدوياً أو قم بمعالجة السير الذاتية جماعياً عبر إدارة السير الذاتية.',
      protectedPiiNotice: 'تُحفظ بيانات التواصل والوثائق الشخصية في مستندات معزولة ومحمية.',
      selectDeptError: 'يرجى اختيار الإدارة.',
      updatedToast: 'تم تحديث ملف الموظف.',
      createdToast: 'تم تسجيل الموظف بنجاح.',
      docUploadedToast: 'تم رفع الوثيقة وحفظها بأمان.',
      docUploadFailedToast: 'تعذر الرفع. تأكد من تهيئة Firebase Storage.',
      docSizeError: 'يجب ألا يتجاوز حجم الوثيقة 8 ميجابايت.',
      docTypeError: 'صيغة غير مدعومة. الصيغ المسموحة: PDF, DOCX, DOC, TXT, PNG, JPG, WebP.',
      loadingPii: 'جاري تحميل البيانات المحمية...',
      downloadDocument: 'تنزيل',
      deleteDocument: 'حذف',
      docDeletedToast: 'تم حذف الوثيقة.',
      docDeletedMetadataOnlyToast: 'تم فصل الوثيقة عن الملف (حذف الملف الأصلي مقيد بقواعد التخزين بالرافع الأصلي).',
      downloadFailedToast: 'تعذر تنزيل الملف المحمي.',
      downloadCv: 'تنزيل السيرة الذاتية',
    },
    cvProcessing: {
      title: 'معالجة السير الذاتية بالذكاء الاصطناعي',
      subtitle: 'ارفع ملفات PDF أو DOCX أو DOC أو TXT بالعربية أو الإنجليزية لاستخراج البيانات ومراجعتها قبل الاعتماد.',
      dropTitle: 'رفع سيرة ذاتية واحدة أو عدة سير ذاتية للاستخراج عبر Gemini',
      dropHint: 'الصيغ المدعومة: PDF, DOCX, DOC, TXT (بحد أقصى 8 ميجابايت للملف). يتطلب الإنشاء اعتماداً بشرياً.',
      selectFiles: 'اختيار ملفات السير الذاتية',
      processQueue: 'تحليل الملفات المحددة عبر Gemini',
      processingStatus: 'حالة المعالجة',
      reviewQueueTitle: 'قائمة مراجعة السير المستخرجة',
      duplicateWarning: 'تنبيه تطابق محتمل مع موظف مسجل مسبقاً:',
      approveCreate: 'اعتماد وإنشاء موظف',
      approveLink: 'اعتماد وتحديث السجل الحالي',
      rejectBtn: 'رفض',
      targetDept: 'تعيين الإدارة',
      targetBranch: 'تعيين الفرع',
      targetPosition: 'تعيين الوظيفة (اختياري)',
      achievements: 'الإنجازات',
      relevantQuals: 'المؤهلات ذات الصلة',
      emptyTitle: 'لا توجد سير ذاتية بانتظار المراجعة',
      emptyDesc: 'ارفع السير الذاتية أعلاه لاستخراج المؤهلات والمهارات والخبرات بدقة.',
      clearQueue: 'مسح القائمة',
      linkExistingLabel: 'ربط بموظف حالي (اختياري)',
      createNewOption: 'إنشاء سجل جديد',
      linkedPrefix: 'مرتبط بـ',
      unsupportedFile: 'صيغة ملف غير مدعومة. استخدم PDF أو DOCX أو DOC أو TXT.',
      fileTooLarge: 'حجم الملف يتجاوز الحد الأقصى 8 ميجابايت.',
      extractedToast: 'تم استخراج السير الذاتية وإضافتها لقائمة المراجعة.',
      selectDeptToast: 'اختر الإدارة قبل الاعتماد.',
      nameRequiredToast: 'الاسم الكامل مطلوب.',
      approvedLinkToast: 'تم اعتماد السيرة الذاتية وتحديث ملف الموظف الحالي.',
      approvedCreateToast: 'تم اعتماد السيرة الذاتية وإنشاء ملف موظف جديد.',
      rejectedToast: 'تم رفض السيرة الذاتية.',
      selectDeptPlaceholder: 'اختر الإدارة',
      downloadCv: 'تنزيل السيرة الذاتية',
      storageNotDeployedNotice: 'تم استخراج البيانات بنجاح، لكن تعذر رفع الملف إلى التخزين السحابي. تأكد من نشر قواعد Firebase Storage.',
      storageDisabledNotice: 'تخزين المستندات السحابي يعمل حالياً في وضع الاستقلال التخزيني (STORAGE_ENABLED=false). السجلات والبيانات الوصفية تعمل بكفاءة، بينما تم تعطيل رفع وتنزيل الملفات الفعلية حتى يتم تفعيل البنية التحتية.',
    },
    matching: {
      title: 'مواءمة الموظفين للوظائف بالذكاء الاصطناعي',
      subtitle: 'تحليل موضوعي للجدارة يقارن المؤهلات والخبرات والشهادات والمهارات بمتطلبات الوظائف.',
      selectEmployee: 'اختر الموظف',
      selectPosition: 'اختر الوظيفة المستهدفة',
      runMatchBtn: 'تحليل التطابق بالذكاء الاصطناعي',
      runningMatch: 'جاري تحليل الملاءمة...',
      matchScore: 'نسبة التطابق',
      matchingQuals: 'المؤهلات المتطابقة',
      relevantExp: 'الخبرات ذات الصلة',
      matchingSkills: 'المهارات المتطابقة',
      missingComps: 'الجدارات الناقصة',
      trainingReq: 'الاحتياجات التدريبية الإضافية',
      explanation: 'تفسير نتيجة المواءمة',
      approveAssignment: 'اعتماد التعيين على الوظيفة',
      rejectMatch: 'رفض التوصية',
      meritDisclaimer: 'تحليل قائم على الجدارة فقط: يتم استبعاد أي خصائص شخصية محمية، ولا يتغير مسمى الموظف تلقائياً دون اعتماد المدير.',
      emptyTitle: 'لا توجد تحليلات مواءمة مسجلة بعد',
      emptyDesc: 'اختر موظفاً ووظيفة معتمدة أعلاه لتقييم نسبة التطابق والفجوات التدريبية.',
    },
    settings: {
      title: 'إعدادات الشركة',
      subtitle: 'هوية الشركة، ومعلومات العزل في Firebase، وحوكمة الأدوار وسجل التدقيق.',
      tabProfile: 'ملف الشركة',
      tabAccess: 'الأدوار والأعضاء',
      tabAudit: 'سجل التدقيق',
      profileTitle: 'بيانات الشركة والهوية',
      profileDesc: 'تحديث بيانات المؤسسة المحفوظة في مستند الشركة المعزول.',
      isolationTitle: 'حدود العزل متعدد المستأجرين',
      isolationDesc: 'تفرض قواعد الأمان والاستعلامات عزل جميع البيانات تحت معرف هذه الشركة.',
      membersTitle: 'أعضاء مساحة العمل',
      membersDesc: 'المستخدمون المسجلون وصلاحياتهم داخل هذه الشركة.',
      roleMatrixTitle: 'مصفوفة الصلاحيات المؤسسية (6 مستويات)',
      roleMatrixDesc: 'أدوار معتمدة ومطبقة على مستوى قواعد أمان Cloud Firestore.',
      auditTitle: 'سجل التدقيق غير القابل للتعديل',
      auditDesc: 'توثيق زمني لجميع التغييرات على الهيكلة والوظائف والموظفين والسير الذاتية.',
      saveSuccess: 'تم تحديث بيانات الشركة بنجاح.',
      memberColName: 'العضو',
      memberColRole: 'الدور الوظيفي',
      memberColTitle: 'المسمى',
      memberColStatus: 'الحالة',
      auditColAction: 'الإجراء',
      auditColSummary: 'الملخص',
      auditColActor: 'المنفذ',
      auditColTimestamp: 'التاريخ والوقت',
      auditColRole: 'الدور',
      tierLabel: 'الباقة',
      logoSizeError: 'يجب أن يكون حجم الشعار أقل من 2 ميجابايت.',
      logoUploadedToast: 'تم رفع الشعار. اضغط حفظ التغييرات للاعتماد.',
    },
    notifications: {
      title: 'مركز الإشعارات الذكي',
      subtitle: 'تنبيهات مصنفة حسب الأولوية ومنع التكرار مع روابط مباشرة للوحدات المصرح بها.',
      unreadFilter: 'غير المقروءة فقط',
      markRead: 'تحديد كمقروء',
      markAllRead: 'تحديد الكل كمقروء',
      allReadToast: 'تم تحديد جميع الإشعارات الظاهرة كمقروءة.',
      emptyTitle: 'لا توجد إشعارات مطابقة للتصفية الحالية',
      emptyDesc: 'ستظهر هنا إشعارات تدفقات العمل ومواعيد التقييم وطلبات الاعتماد والحوكمة.',
      categoryFilterLabel: 'التصنيف',
      priorityFilterLabel: 'الأولوية',
      openRecord: 'فتح الوحدة',
      preferencesBtn: 'التفضيلات',
      preferencesTitle: 'تفضيلات الإشعارات وقنوات التنبيه',
      preferencesDesc: 'تحكم في الفئات المفعلة والحد الأدنى للأولوية وسياسات الأدوار.',
      rolePolicyLabel: 'السياسة الافتراضية للدور (الموارد البشرية / المالك)',
      userPreferenceLabel: 'تفضيلاتي الشخصية للإشعارات',
      inAppChannelLabel: 'تفعيل الإشعارات داخل المنصة',
      externalChannelLabel: 'تفضيل القنوات الخارجية',
      externalNoticeTitle: 'الإشعارات داخل المنصة مفعلة · مزود البريد/SMS غير مهيأ',
      externalNoticeBody: 'يستخدم الإرسال الخارجي واجهة موصل مستقلة عن المزود ويتطلب ربط مزود بريد أو رسائل نصية خارجي. لا يتم محاكاة أي إرسال وهمي.',
      minPriorityLabel: 'الحد الأدنى للأولوية',
      savePreferencesBtn: 'حفظ التفضيلات',
      preferencesSavedToast: 'تم حفظ تفضيلات الإشعارات بنجاح.',
      priorities: {
        low: 'منخفضة',
        medium: 'متوسطة',
        high: 'عالية',
        urgent: 'عاجلة',
      },
      categories: {
        evaluations: 'التقييمات',
        objectives_kpis: 'الأهداف ومؤشرات الأداء',
        tasks: 'المهام',
        learning_development: 'التطوير والتدريب',
        talent_succession: 'المواهب والتعاقب',
        hr_approvals: 'اعتمادات الموارد البشرية',
        system_announcements: 'إعلانات النظام',
      },
      channels: {
        none: 'داخل المنصة فقط',
        email_when_configured: 'البريد الإلكتروني (عند ربط المزود)',
        sms_when_configured: 'الرسائل النصية (عند ربط المزود)',
      },
    },
    foundation: {
      stageTag: 'تأسيس الوحدة · مخططة للمرحلة التطويرية التالية',
      capabilitiesTitle: 'القدرات المخططة والبنية التنظيمية',
      permissionsTitle: 'نطاق الصلاحيات حسب الدور',
      readinessTitle: 'جاهزية البنية الأساسية',
      readinessBody:
        'مسار هذه الوحدة وحدود الصلاحيات والواجهة ثنائية اللغة مهيأة بالكامل ضمن الأساس المؤسسي. محرك تقييم الأداء مجدول للمرحلة التطويرية التالية.',
      goToDashboard: 'العودة للوحة تخطيط القوى العاملة',
      goToDepartments: 'فتح بناء الهيكل التنظيمي',
    },
    evaluations: {
      title: 'إدارة الأداء والتقييم الوظيفي',
      subtitle: 'إطار تقييم قابل للتخصيص، قوالب مرتبطة بمؤشرات الوظائف، دورات تقييم، وتقييم ذاتي ومراجعة المدير.',
      tabDashboard: 'لوحة التقييمات',
      tabMyEvaluations: 'تقييماتي',
      tabTeamReviews: 'مراجعات الفريق',
      tabCycles: 'دورات التقييم',
      tabTemplates: 'قوالب التقييم',
      tabFrameworks: 'الأطر ونظام الدرجات',
      liveMode: 'بيانات الشركة المباشرة',
      demoMode: 'معاينة بيانات تجريبية',
      demoBannerTitle: 'أنت تستعرض بيانات تقييم تجريبية افتراضية',
      demoBannerDesc: 'انتقل إلى الوضع المباشر عند فتح دورات التقييم لعرض نسب الإنجاز والتقييمات المتأخرة والدرجات الفعلية.',
      kpiTotalIncluded: 'إجمالي المشمولين',
      kpiAssigned: 'المعيّنة',
      kpiNotStarted: 'لم تبدأ',
      kpiInProgress: 'قيد التنفيذ',
      kpiAwaitingManager: 'بانتظار المدير',
      kpiCompleted: 'المكتملة',
      kpiOverdue: 'المتأخرة',
      kpiAvgScore: 'متوسط الدرجات',
      insufficientAvg: 'بيانات غير كافية للمتوسط',
      gradeDistribution: 'توزيع تقديرات الأداء',
      statusBreakdown: 'مراحل إنجاز التقييمات',
      filterCycle: 'الدورة',
      filterBranch: 'الفرع',
      filterDept: 'الإدارة',
      filterPosition: 'الوظيفة',
      filterManager: 'المدير',
      allCycles: 'جميع الدورات',
      allBranches: 'جميع الفروع',
      allDepts: 'جميع الإدارات',
      allPositions: 'جميع الوظائف',
      allManagers: 'جميع المديرين',
      createFramework: 'إنشاء إطار تقييم',
      editFramework: 'تعديل إطار التقييم',
      frameworkNameEn: 'اسم الإطار (بالإنجليزية)',
      frameworkNameAr: 'اسم الإطار (بالعربية)',
      categoriesTitle: 'فئات التقييم والأوزان (يجب أن تساوي 100%)',
      totalWeightLabel: 'مجموع الأوزان',
      weightsMustEqual100: 'يجب أن يساوي مجموع أوزان فئات التقييم 100% بالضبط قبل الحفظ.',
      addCategory: 'إضافة فئة',
      scaleMin: 'أدنى درجة',
      scaleMax: 'أعلى درجة',
      gradesTitle: 'نطاقات تقديرات الأداء',
      frequencyLabel: 'دورية التقييم الافتراضية',
      workflowLabel: 'مسار الاعتماد',
      wfManagerOnly: 'اعتماد المدير المباشر',
      wfManagerThenHr: 'تقييم المدير <- اعتماد الموارد البشرية',
      wfHrCalibration: 'تقييم المدير <- المعايرة والاعتماد من الموارد البشرية',
      freqQuarterly: 'ربع سنوي',
      freqMidYear: 'نصف سنوي',
      freqAnnual: 'سنوي',
      applicabilityTitle: 'نطاق التطبيق (اتركه فارغاً للتطبيق على كامل الشركة)',
      createTemplate: 'قالب تقييم لوظيفة',
      editTemplate: 'تعديل قالب التقييم',
      selectPositionSource: 'اختر الوظيفة (لجلب مؤشرات الأداء والجدارات تلقائياً)',
      templateTitleEn: 'عنوان القالب (بالإنجليزية)',
      templateTitleAr: 'عنوان القالب (بالعربية)',
      inheritFromPosition: 'استيراد مؤشرات وجدارات الوظيفة',
      previewForm: 'معاينة النموذج',
      publishApprove: 'اعتماد ونشر',
      criteriaTitle: 'معايير القالب ومتطلبات الإثبات',
      addCriterion: 'إضافة معيار',
      requiredEvidenceLabel: 'يتطلب إثباتاً',
      sourcePositionKpi: 'مؤشر أداء الوظيفة',
      sourceCompetency: 'جدارة وظيفية',
      sourceFramework: 'معيار الإطار',
      sourceCustom: 'هدف / مخصص',
      createCycle: 'إنشاء دورة تقييم',
      cycleNameEn: 'اسم الدورة (بالإنجليزية)',
      cycleNameAr: 'اسم الدورة (بالعربية)',
      periodLabel: 'رمز الفترة (مثال: Q4 2026)',
      startDate: 'تاريخ البدء',
      endDate: 'تاريخ الانتهاء',
      selfDeadline: 'موعد التقييم الذاتي',
      managerDeadline: 'موعد تقييم المدير',
      openCycle: 'فتح الدورة',
      closeCycle: 'إغلاق الدورة',
      assignEmployees: 'تعيين الموظفين',
      assignModalTitle: 'تعيين التقييمات المرتبطة بالوظيفة',
      assignModalDesc: 'اختر قالباً معتمداً والموظفين المستهدفين. يمنع النظام تكرار التقييم النشط لنفس الموظف في نفس الدورة أو الفترة.',
      selectTemplate: 'قالب التقييم المعتمد',
      selectEmployees: 'الموظفون المستهدفون',
      overrideEvaluator: 'تعيين المقيّم (الافتراضي: المدير المباشر)',
      defaultDirectManager: 'استخدام المدير المباشر للموظف',
      confirmAssign: 'تعيين التقييمات المحددة',
      openWorkspace: 'فتح التقييم',
      selfAssessmentTab: 'التقييم الذاتي',
      managerReviewTab: 'تقييم المدير',
      evidenceTab: 'الأدلة والمرفقات',
      historyTab: 'السجل والتاريخ',
      achievementLabel: 'الإنجازات والنتائج المحققة',
      completionPercent: 'نسبة الإنجاز %',
      employeeComment: 'ملاحظات الموظف',
      overallEmployeeComments: 'الملخص العام للتقييم الذاتي',
      saveDraft: 'حفظ كمسودة',
      submitSelfBtn: 'إرسال التقييم الذاتي',
      lockedSelfNotice: 'يُقفل التقييم الذاتي للقراءة فقط بعد الإرسال ما لم يُعد رسمياً للمراجعة.',
      managerScoreLabel: 'الدرجة',
      managerCommentLabel: 'ملاحظات المقيّم',
      evidenceNoteLabel: 'ملاحظات التحقق من الدليل',
      strengthsLabel: 'نقاط القوة الملاحظة',
      weaknessesLabel: 'جوانب تحتاج إلى تحسين',
      trainingRecsLabel: 'التوصيات التدريبية الأولية',
      overallManagerComments: 'التقييم العام للمدير',
      submitManagerBtn: 'حساب الدرجة وإرسال التقييم',
      returnRevisionBtn: 'إعادة للمراجعة',
      returnReasonPrompt: 'وثّق سبب الإعادة والتعديلات المطلوبة من الموظف:',
      approveEvalBtn: 'اعتماد التقييم نهائياً',
      missingDataTitle: 'تعذر حساب الدرجة — بيانات مطلوبة غير مكتملة',
      missingDataDesc: 'لا يتم احتساب الدرجات المفقودة كصفر مطلقاً. يجب استكمال كافة الدرجات والأدلة الإلزامية التالية قبل الإرسال:',
      uploadEvidenceTitle: 'رفع دليل إثبات داعم',
      evidenceCriterion: 'المعيار المرتبط',
      evidenceTitle: 'عنوان الدليل',
      evidenceNotes: 'ملاحظات (اختياري)',
      chooseFile: 'اختر ملفاً محمياً (بحد أقصى 8 ميجابايت)',
      uploadEvidenceBtn: 'رفع الدليل',
      snapshotNotice: 'لقطة تقييم تاريخية محمية: تم تثبيت المعايير والمؤشرات والأوزان عند التعيين ولن تتأثر بتعديلات الوظائف لاحقاً.',
      statuses: {
        not_started: 'لم يبدأ',
        in_progress: 'قيد التنفيذ',
        awaiting_manager: 'بانتظار المدير',
        returned_for_revision: 'معاد للمراجعة',
        manager_submitted: 'مرفوع من المدير',
        approved: 'معتمد',
        closed: 'مغلق',
      },
      emptyEvaluations: 'لا توجد تقييمات معيّنة بعد',
      emptyEvaluationsDesc: 'أنشئ إطار التقييم، اعتمد قالباً مرتبطاً بالوظيفة، افتح دورة تقييم، وعيّن الموظفين.',
      noLinkedEmployeeNotice: 'حسابك غير مرتبط بسجل موظف بعد. اطلب من الموارد البشرية ربط معرف المستخدم بملفك الوظيفي.',
    },
    continuousPerf: {
      title: 'الأداء المستمر والأهداف ومؤشرات الأداء',
      subtitle: 'تسلسل الأهداف، إدارة المهام والمعالم، محرك قياس المؤشرات، جلسات المتابعة الدورية، والخط الزمني الموحد.',
      liveMode: 'بيانات المنشأة الفعلية',
      demoMode: 'معاينة تجريبية (DEMO)',
      demoToggle: 'معاينة بيانات تجريبية',
      demoBanner: 'يتم عرض بيانات معاينة تجريبية (DEMO) معزولة — يمكنك العودة لبيانات المنشأة الفعلية في أي وقت دون التأثير على السجلات.',
      exportExcel: 'تصدير بيانات الأداء المستمر',
      tabs: {
        dashboard: 'تحليلات الأداء',
        objectives: 'الأهداف والغايات',
        tasks: 'المهام والمعالم',
        kpis: 'قياس المؤشرات (KPI)',
        checkIns: 'جلسات المتابعة',
        timeline: 'الخط الزمني للأداء',
      },
      metrics: {
        objectiveCompletion: 'نسبة إنجاز الأهداف',
        taskCompletion: 'نسبة إنجاز المهام',
        overdueTasks: 'المهام المتأخرة',
        blockedTasks: 'المهام المتعثرة',
        kpiAchievement: 'متوسط تحقيق المؤشرات',
        checkInCompletion: 'اكتمال جلسات المتابعة',
        totalObjectives: 'الأهداف النشطة',
        completedTasks: 'المهام المكتملة',
      },
      filters: {
        allDepartments: 'جميع الأقسام',
        allBranches: 'جميع الفروع',
        allPositions: 'جميع الوظائف',
        allManagers: 'جميع المديرين',
        allEmployees: 'جميع الموظفين',
        allStatuses: 'جميع الحالات',
        allTypes: 'جميع الأنواع',
        allCategories: 'جميع الفئات',
        searchPlaceholder: 'ابحث في العناوين والمخرجات والمؤشرات...',
        fromDate: 'من تاريخ',
        toDate: 'إلى تاريخ',
        milestonesOnly: 'المعالم الرئيسية فقط',
        overdueOnly: 'المتأخرة فقط',
      },
      analytics: {
        deptProgress: 'تقدم الأقسام',
        branchComparison: 'مقارنة الفروع',
        employeeTrends: 'ملخص تقدم الموظفين',
        department: 'القسم',
        branch: 'الفرع',
        employee: 'الموظف',
        objectivesCount: 'الأهداف',
        avgProgress: 'متوسط التقدم',
        kpiAvg: 'متوسط المؤشرات',
        tasksOverdue: 'المهام المتأخرة',
        checkInsDone: 'الجلسات',
        noData: 'لا توجد سجلات أداء مستمر مطابقة لمعايير التصفية الحالية.',
      },
      objectives: {
        assignBtn: 'تعيين هدف',
        editTitle: 'تحديث الهدف',
        createTitle: 'تعيين هدف جديد',
        titleLabel: 'عنوان الهدف',
        descLabel: 'الوصف والسياق',
        typeLabel: 'نوع الهدف',
        scopeLabel: 'نطاق التسلسل',
        parentObjective: 'الهدف الأعلى (تسلسل الأهداف)',
        noParent: 'هدف رئيسي (بدون هدف أعلى)',
        department: 'القسم المرتبط',
        position: 'الوظيفة المرتبطة',
        employee: 'الموظف المكلف',
        manager: 'المدير المسؤول',
        startDate: 'تاريخ البدء',
        dueDate: 'تاريخ الاستحقاق',
        targetValue: 'القيمة المستهدفة',
        measurementUnit: 'وحدة القياس',
        weight: 'الوزن (%)',
        priority: 'الأولوية',
        linkedKpi: 'مؤشر الأداء الوظيفي المرتبط',
        noLinkedKpi: 'غير مرتبط بمؤشر وظيفي',
        successCriteria: 'معايير النجاح',
        status: 'الحالة',
        progress: 'نسبة التقدم (%)',
        evidenceNotes: 'ملاحظات الإثبات الداعمة',
        updateProgressBtn: 'تحديث التقدم',
        cascadingBadge: 'هدف متسلسل',
        childObjectives: 'الأهداف الفرعية المرتبطة',
        empty: 'لا توجد أهداف معيّنة بعد',
        emptyDesc: 'عيّن أهدافاً استراتيجية أو إدارية أو فردية لربط التنفيذ بمؤشرات الأداء الوظيفية.',
        types: {
          strategic: 'استراتيجي',
          department: 'قسم / إدارة',
          individual: 'فردي',
          operational: 'هدف تشغيلي',
          development: 'تطويري',
        },
        scopes: {
          company: 'على مستوى الشركة',
          department: 'على مستوى القسم',
          employee: 'فردي للموظف',
        },
        statuses: {
          draft: 'مسودة',
          active: 'نشط',
          at_risk: 'معرض للخطر',
          completed: 'مكتمل',
          cancelled: 'ملغى',
        },
      },
      tasks: {
        createBtn: 'إضافة مهمة / معلم',
        createTitle: 'إنشاء مهمة أو معلم رئيسي',
        objectiveLabel: 'الهدف المرتبط',
        employeeLabel: 'الموظف المكلف',
        titleLabel: 'عنوان المهمة',
        descLabel: 'وصف المهمة',
        priorityLabel: 'الأولوية',
        startDate: 'تاريخ البدء',
        dueDate: 'تاريخ الاستحقاق',
        deliverable: 'المخرج المتوقع',
        isMilestone: 'معلم رئيسي (Milestone)',
        requiresApproval: 'يتطلب اعتماد المدير عند الاكتمال',
        updateProgressBtn: 'تحديث التقدم',
        progressPercent: 'نسبة الإنجاز (%)',
        statusLabel: 'حالة المهمة',
        employeeComment: 'ملاحظة الموظف حول التقدم',
        managerComment: 'ملاحظة ومراجعة المدير',
        evidenceSummary: 'ملخص الدليل / المرجع',
        attachFile: 'إرفاق دليل محمي (PDF/صورة/DOCX، بحد أقصى 8 ميجابايت)',
        downloadAttachment: 'تنزيل المرفق المحمي',
        approveCompletion: 'اعتماد الإنجاز',
        requestRevision: 'طلب تعديلات',
        historyTitle: 'سجل التقدم والمراجعات',
        noHistory: 'لا توجد تحديثات مسجلة بعد.',
        overdueBadge: 'متأخرة',
        approachingBadge: 'تقترب من الموعد',
        milestoneBadge: 'معلم رئيسي',
        empty: 'لا توجد مهام أو معالم منشأة بعد.',
        statuses: {
          not_started: 'لم تبدأ',
          in_progress: 'قيد التنفيذ',
          blocked: 'متعثرة',
          completed: 'مكتملة',
          cancelled: 'ملغاة',
        },
        approvalStatuses: {
          not_required: 'اعتماد تلقائي',
          pending_review: 'بانتظار مراجعة المدير',
          approved: 'معتمد من المدير',
          revision_requested: 'مطلوب تعديلات',
        },
        priorities: {
          low: 'منخفضة',
          medium: 'متوسطة',
          high: 'عالية',
          critical: 'حرجة',
        },
      },
      kpis: {
        createBtn: 'إضافة مؤشر قياس',
        syncFromPositionBtn: 'استيراد مؤشرات الوظيفة',
        createTitle: 'تعيين هدف قياس مؤشر الأداء',
        employeeLabel: 'الموظف',
        objectiveLabel: 'الهدف المرتبط (اختياري)',
        kpiName: 'اسم المؤشر',
        periodLabel: 'فترة القياس',
        metricType: 'نوع المؤشر',
        direction: 'اتجاه التقييم',
        targetValue: 'القيمة المستهدفة',
        unit: 'الوحدة',
        weight: 'الوزن (%)',
        actualValue: 'القيمة الفعلية المحققة',
        achievement: 'نسبة التحقيق (%)',
        recordBtn: 'تسجيل القياس',
        recordTitle: 'إرسال نتيجة قياس المؤشر',
        qualitativeNote: 'ملاحظات التقييم النوعي',
        evidenceSummary: 'ملاحظات التحقق والمصدر',
        approveBtn: 'اعتماد المؤشر',
        markInvalidBtn: 'تعيين كغير صالح',
        excludedNotice: 'المؤشرات المعلقة أو غير الصالحة تُستبعد تماماً من متوسطات الدرجات ولا تُحتسب كصفر.',
        zeroTargetBlocked: 'يجب أن تكون القيمة المستهدفة أكبر من الصفر عندما يكون الأعلى أفضل.',
        empty: 'لا توجد مؤشرات أداء محددة للقياس بعد.',
        metricTypes: {
          numeric: 'رقمي',
          percentage: 'نسبة مئوية (%)',
          currency: 'مالي / عملة',
          quantity: 'كمية / عدد',
          time: 'زمني / مدة استجابة',
          quality_compliance: 'جودة وامتثال',
          qualitative: 'تقييم نوعي',
        },
        directions: {
          higher_is_better: 'الأعلى أفضل',
          lower_is_better: 'الأقل أفضل',
        },
        statuses: {
          pending_measurement: 'بانتظار القياس',
          submitted: 'تم الإرسال',
          approved: 'معتمد',
          invalid: 'غير صالح / مستبعد',
        },
      },
      checkIns: {
        createBtn: 'تسجيل جلسة متابعة',
        createTitle: 'جلسة المتابعة المستمرة للأداء',
        employeeLabel: 'الموظف',
        cadenceLabel: 'الدورية',
        sessionDate: 'تاريخ الجلسة',
        linkedObjectives: 'الأهداف التي تمت مراجعتها',
        progressSummary: 'ملخص التقدم',
        challenges: 'التحديات والمخاطر',
        managerFeedback: 'توجيهات وملاحظات المدير',
        obstacles: 'العوائق المحددة',
        correctiveActions: 'الإجراءات التصحيحية',
        developmentNeeds: 'الاحتياجات التطويرية',
        followUpDate: 'موعد المتابعة القادم',
        acknowledgeBtn: 'تأكيد الاطلاع على الجلسة',
        acknowledgeNote: 'ملاحظة الموظف عند التأكيد (اختياري)',
        acknowledgedBadge: 'تم تأكيد الاطلاع من الموظف',
        empty: 'لا توجد جلسات متابعة مسجلة بعد.',
        cadences: {
          weekly: 'أسبوعية',
          monthly: 'شهرية',
          quarterly: 'ربع سنوية',
          ad_hoc: 'استثنائية',
        },
        statuses: {
          scheduled: 'مجدولة',
          completed: 'مكتملة — بانتظار التأكيد',
          acknowledged: 'تم تأكيد الاطلاع',
        },
      },
      timeline: {
        empty: 'لا توجد أنشطة في الخط الزمني مطابقة لعوامل التصفية.',
        visibilityMgmt: 'للإدارة فقط',
        visibilityAll: 'مشترك مع الموظف',
        categories: {
          objective: 'هدف',
          task: 'مهمة',
          kpi: 'مؤشر أداء',
          checkin: 'متابعة',
          feedback: 'ملاحظة',
          milestone: 'معلم رئيسي',
          evaluation: 'تقييم',
          development: 'خطة تطوير',
          training: 'تدريب',
          talent: 'مراجعة المواهب',
          succession: 'التعاقب الوظيفي',
        },
      },
      evalIntegration: {
        cutoffDateLabel: 'تاريخ قطع أدلة الأداء المستمر (اختياري)',
        cutoffHelp: 'يقصر استرجاع الأهداف والمؤشرات وجلسات المتابعة على ما قبل هذا التاريخ.',
        panelTitle: 'أدلة الأهداف ومؤشرات الأداء المستمر',
        panelDesc: 'استرجاع الأهداف والمعالم وقياسات المؤشرات وجلسات المتابعة المعتمدة ضمن تاريخ القطع دون تكرار الاحتساب.',
        loadEvidenceBtn: 'استرجاع أدلة الأداء المستمر',
        attachSelectedBtn: 'إرفاق الأدلة المحددة',
        targetCriterionLabel: 'ربط بالمعيار',
        alreadyLinked: 'مرتبط مسبقاً',
        immutableNotice: 'التقييمات المرسلة أو المعتمدة تاريخياً محمية للقراءة فقط ولا تتأثر بتغييرات لاحقة.',
        noCandidates: 'لا توجد عناصر أداء مستمر ضمن تاريخ قطع هذه الدورة.',
        summaryStats: 'ملخص الأداء المستمر للدورة',
      },
    },
    learningDev: {
      title: 'ذكاء التعلم والتطوير بالذكاء الاصطناعي',
      subtitle: 'تحليل فجوات المهارات المبني على الأدلة، وخطط التطوير الفردية، ودليل التدريب المعتمد، وتوثيق الشهادات، وقياس الأثر قبل وبعد التدريب.',
      liveMode: 'بيانات الشركة الحية',
      demoMode: 'بيانات تجريبية معزولة',
      demoBanner: 'أنت تستعرض حالياً بيانات تجريبية معزولة للتعلم والتطوير (لا تُحفظ في قاعدة البيانات الحية). يمكنك العودة للبيانات الحية في أي وقت.',
      exportExcel: 'تصدير سجل التعلم (Excel)',
      fairnessBanner: 'ضوابط الحوكمة والعدالة: تستبعد توصيات الذكاء الاصطناعي أي سمات شخصية محمية، وتُصنّف البيانات المفقودة كـ "أدلة غير كافية" لا كقصور، وتخضع جميع المخرجات لاعتماد بشري دون أي قرارات ترقية أو تعويض أو فصل تلقائية.',
      tabs: {
        overview: 'تحليلات التعلم',
        skillsGap: 'تحليل فجوات المهارات',
        idps: 'خطط التطوير الفردية',
        catalog: 'دليل التدريب والتوصيات',
        enrollments: 'التسجيل والشهادات',
        effectiveness: 'قياس أثر التدريب',
        advisor: 'مستشار التطوير الذكي',
      },
      filters: {
        allDepartments: 'جميع الإدارات',
        allBranches: 'جميع الفروع',
        allJobFamilies: 'جميع العائلات الوظيفية',
        allPositions: 'جميع الوظائف',
        fromDate: 'من تاريخ',
        toDate: 'إلى تاريخ',
        reset: 'إعادة ضبط التصفية',
      },
      metrics: {
        participationRate: 'معدل المشاركة التدريبية',
        completionRate: 'معدل إتمام التدريب',
        confirmedGaps: 'فجوات مهارية مؤكدة',
        insufficientEvidence: 'بنود بأدلة غير كافية',
        avgIdpProgress: 'متوسط تقدم خطط التطوير',
        certificationCoverage: 'نسبة الشهادات الموثقة',
        trainingInvestment: 'التكلفة التدريبية المسجلة',
        postTrainingKpiDelta: 'متوسط تغيّر المؤشرات بعد التدريب',
        deptNeedsTitle: 'احتياجات الإدارات وتقدم خطط التطوير',
        topGapsTitle: 'أبرز الفجوات المهارية المؤكدة',
        effectivenessTrendTitle: 'اتجاه الأداء قبل التدريب وبعده',
      },
      skillsGap: {
        runTitle: 'تشغيل تحليل فجوات المهارات بالذكاء الاصطناعي',
        selectEmployee: 'اختر الموظف',
        runBtn: 'تحليل الفجوات عبر Gemini',
        running: 'جاري تحليل الأدلة...',
        saveBtn: 'حفظ التحليل في سجل الشركة',
        reviewBtn: 'تسجيل مراجعة المدير',
        reviewerNotes: 'ملاحظات مراجعة المدير',
        demonstratedSkills: 'المهارات المُثبتة بالأدلة',
        improvementSkills: 'مهارات تتطلب التطوير',
        missingCompetencies: 'الجدارات الناقصة',
        strengths: 'نقاط القوة الموثقة',
        developmentPriorities: 'أولويات التطوير',
        evidenceCitations: 'الأدلة الداعمة',
        insufficientBanner: 'يتم عزل المهارات غير المقاسة تحت بند "أدلة غير كافية" ولا تُحتسب أبداً كفجوة مهارية مؤكدة.',
        empty: 'لا توجد تحليلات فجوات مهارية مسجلة بعد. قم بتشغيل التحليل أعلاه.',
        statuses: {
          confirmed_gap: 'فجوة مؤكدة',
          insufficient_evidence: 'أدلة غير كافية',
          meeting_requirements: 'يستوفي المتطلبات',
        },
        categories: {
          technical: 'فني / تقني',
          behavioral: 'سلوكي',
          kpi: 'مؤشرات الأداء',
          certification: 'شهادات مهنية',
          leadership: 'قيادي',
        },
      },
      idp: {
        generateAiBtn: 'توليد مقترح خطة تطوير ذكية',
        generating: 'جاري صياغة الخطة...',
        createManualBtn: 'إنشاء خطة تطوير يدوياً',
        selectEmployee: 'الموظف',
        linkedGapLabel: 'ربط بتحليل فجوات المهارات (اختياري)',
        targetDateLabel: 'تاريخ الإنجاز المستهدف',
        planTitle: 'عنوان خطة التطوير',
        desiredLevel: 'مستوى الجدارة المستهدف',
        objectives: 'أهداف التطوير',
        skillGaps: 'الفجوات المستهدفة',
        activities: 'الأنشطة التدريبية والتطويرية الموصى بها',
        successCriteria: 'معايير النجاح',
        reviewDates: 'تواريخ المراجعة المجدولة',
        approveBtn: 'اعتماد وتفعيل الخطة',
        requestChangesBtn: 'طلب تعديلات',
        markCompleteBtn: 'تعيين كمكتملة',
        managerComments: 'ملاحظات اعتماد المدير',
        acknowledgeBtn: 'تأكيد الاطلاع على الخطة',
        acknowledgeNote: 'ملاحظة الموظف عند التأكيد (اختياري)',
        acknowledgedBadge: 'تم تأكيد الاطلاع من الموظف',
        updateProgressBtn: 'حفظ تقدم الأنشطة',
        employeeNotes: 'تأملات وملاحظات الموظف',
        evidenceNotes: 'ملاحظات وأدلة الإنجاز',
        verifiedCourseBadge: 'دورة معتمدة من الدليل',
        internalCustomBadge: 'نشاط داخلي / مخصص',
        humanReviewNotice: 'تبدأ خطط التطوير المولّدة بالذكاء الاصطناعي كـ "بانتظار الاعتماد" وتتطلب موافقة المدير قبل التفعيل.',
        empty: 'لا توجد خطط تطوير فردية مسجلة بعد.',
        statuses: {
          draft: 'مسودة',
          pending_approval: 'بانتظار اعتماد المدير',
          approved: 'معتمدة ونشطة',
          changes_requested: 'مطلوب تعديلات',
          completed: 'مكتملة',
        },
        activityStatuses: {
          planned: 'مخطط لها',
          in_progress: 'قيد التنفيذ',
          completed: 'مكتملة',
        },
      },
      catalog: {
        addCourseBtn: 'إضافة برنامج للدليل',
        editCourseTitle: 'بيانات البرنامج التدريبي',
        recommendAiBtn: 'توصيات التدريب الذكية',
        recommending: 'جاري مطابقة البرامج...',
        focusTopicLabel: 'المجال أو المهارة المستهدفة (اختياري)',
        titleEn: 'عنوان البرنامج (بالإنجليزية)',
        titleAr: 'عنوان البرنامج (بالعربية)',
        provider: 'الجهة المقدمة / الفريق الداخلي',
        category: 'التصنيف',
        deliveryMethod: 'أسلوب التقديم',
        description: 'الوصف',
        skillsAddressed: 'المهارات المستهدفة (مفصولة بفاصلة)',
        learningObjectives: 'أهداف التعلم (مفصولة بفاصلة)',
        durationHours: 'المدة (بالساعات)',
        durationLabel: 'وصف المدة',
        costAmount: 'التكلفة (اختياري)',
        verifiedUrl: 'رابط موثق للدورة (اختياري)',
        jobFamilies: 'العائلات الوظيفية المستهدفة (مفصولة بفاصلة)',
        prerequisites: 'المتطلبات السابقة (مفصولة بفاصلة)',
        certAvailable: 'تتوفر شهادة إتمام',
        activeLabel: 'نشط',
        inactiveLabel: 'غير نشط',
        assignBtn: 'تعيين لموظف',
        unverifiedTopicWarning: 'مقترح لموضوع عام غير مرتبط بدورة معتمدة في الدليل — يتطلب اعتماد الجهة والتكلفة من الموارد البشرية.',
        empty: 'لا توجد برامج تدريبية في دليل الشركة بعد.',
        methods: {
          online_course: 'دورة إلكترونية',
          certification: 'شهادة مهنية',
          technical_training: 'تدريب فني متخصص',
          soft_skills: 'مهارات شخصية وتواصل',
          leadership: 'تطوير قيادي',
          compliance: 'امتثال وأنظمة',
          on_the_job: 'تعلم على رأس العمل',
          mentoring: 'توجيه وإرشاد (Mentoring)',
          coaching: 'مرافقة مهنية (Coaching)',
          knowledge_sharing: 'تبادل معرفي داخلي',
          workshop: 'ورشة عمل',
        },
      },
      enrollments: {
        assignBtn: 'تعيين تدريب',
        assignTitle: 'تعيين نشاط تدريبي لموظف',
        selectEmployee: 'اختر الموظف',
        selectCourse: 'اختر دورة من الدليل (اختياري)',
        customTitle: 'اسم الدورة أو النشاط',
        dueDate: 'تاريخ الاستحقاق المستهدف',
        linkIdp: 'ربط بخطة تطوير (اختياري)',
        acceptBtn: 'قبول التدريب',
        updateProgressBtn: 'تحديث التقدم والتقييم',
        feedbackLabel: 'ملاحظات الموظف حول التدريب',
        ratingLabel: 'تقييم الفائدة (1–5)',
        uploadCertBtn: 'رفع شهادة الإتمام',
        downloadCertBtn: 'تنزيل الشهادة المحمية',
        verifyBtn: 'اعتماد الإتمام والشهادة',
        rejectCertBtn: 'رفض الشهادة',
        verifierComment: 'ملاحظات المعتمد',
        protectedCertNotice: 'تُحفظ الشهادات في مسار خاص وتُنزّل عبر خادم الصلاحيات المحمي دون أي روابط عامة.',
        empty: 'لا توجد تسجيلات تدريبية مسجلة بعد.',
        statuses: {
          assigned: 'معيّن',
          accepted: 'مقبول',
          in_progress: 'قيد التنفيذ',
          completed: 'مكتمل',
          cancelled: 'ملغى',
        },
        verificationStatuses: {
          not_submitted: 'لم تُرفع شهادة',
          pending_verification: 'بانتظار التحقق',
          verified: 'موثّقة ومعتمدة',
          rejected: 'مرفوضة',
        },
      },
      effectiveness: {
        title: 'قياس أثر التدريب (قبل وبعد)',
        subtitle: 'مقارنة موثقة لمؤشرات الأداء وإنجاز المهام ونتائج التقييم قبل التدريب مقارنة بفترة ما بعد الإتمام.',
        causationCallout: 'تنبيه منهجي: تُظهر التغيرات المسجلة ارتباطاً زمنياً بعد التدريب ولا تُعد وحدها دليلاً قاطعاً على السببية دون مراجعة السياق التشغيلي.',
        preKpi: 'متوسط المؤشرات قبل التدريب',
        postKpi: 'متوسط المؤشرات بعد التدريب',
        kpiDelta: 'التغيّر في المؤشرات',
        preTasks: 'إنجاز المهام قبل %',
        postTasks: 'إنجاز المهام بعد %',
        preEval: 'التقييم قبل',
        postEval: 'التقييم بعد',
        idpProgress: 'تقدم خطة التطوير المرتبطة',
        certVerified: 'شهادة موثقة',
        adequacy: {
          sufficient_comparison: 'بيانات مقارنة كافية',
          partial_evidence: 'بيانات مقارنة جزئية',
          insufficient_baseline: 'بيانات أساس/لاحقة غير كافية',
        },
        empty: 'أكمل نشاطاً تدريبياً واحداً على الأقل لعرض مقارنة الأداء قبل التدريب وبعده.',
      },
      advisor: {
        title: 'مستشار التطوير الذكي',
        subtitle: 'اطرح أسئلة تطويرية مبنية بدقة على بيانات الشركة والفجوات وخطط التطوير وسجل التدريب المصرح لك بالوصول إليه.',
        scopeEmployeeNotice: 'نطاق الخصوصية: يمكنك الاستفسار عن مهاراتك وخطتك التدريبية ودليل الدورات فقط؛ يُمنع الوصول لبيانات الزملاء.',
        scopeLeaderNotice: 'نطاق القيادة المصرح به: مستند إلى الإدارات وفجوات المهارات وخطط التطوير وإتمام التدريب واتجاهات المؤشرات.',
        placeholder: 'اسأل عن أولويات المهارات أو فجوات إدارة معينة أو جاهزية القادة الجدد أو أثر التدريب...',
        sendBtn: 'استشارة المستشار',
        thinking: 'جاري تحليل السجلات...',
        starterPromptsTitle: 'أسئلة مقترحة',
        starterLeader: [
          'ما أبرز فجوات المهارات المؤكدة عبر إدارات الشركة؟',
          'من الموظفون الذين يحتاجون إلى خطط مرافقة مهنية أو تدريب قيادي؟',
          'كيف يرتبط إتمام التدريب بتغيّرات مؤشرات الأداء المسجلة حتى الآن؟',
          'ما خطة التدريب المناسبة لمشرف أو مدير تمت ترقيته حديثاً من دليل الشركة؟',
        ],
        starterEmployee: [
          'ما المهارات التي يجب أن أركز عليها أولاً بناءً على متطلبات وظيفتي؟',
          'لماذا تم ترشيح التدريب الحالي ضمن خطة التطوير الخاصة بي؟',
          'ما الدورات المناسبة لي في دليل التدريب النشط بالشركة؟',
        ],
      },
    },
    talentIntel: {
      title: 'ذكاء المواهب والاحتفاظ بالكفاءات',
      subtitle: 'مصفوفة المواهب القابلة للتخصيص (Nine-Box)، وتخطيط التعاقب الاستشاري، ومؤشرات الاحتفاظ الأخلاقية، وخريطة القدرات، ومستشار المواهب الذكي.',
      liveMode: 'بيانات الشركة الحية',
      demoMode: 'وضع العرض التجريبي',
      demoBanner: 'وضع العرض التجريبي مفعل — يعرض عينات معزولة للمواهب والتعاقب والاحتفاظ دون التأثير على البيانات الحية.',
      governanceBanner: 'معيار الحوكمة: يعتمد الأداء حصراً على التقييمات المعتمدة تاريخياً (تُستبعد المسودات)، وتُحسب الإمكانات بشكل مستقل من الأدلة الموثقة. جميع المخرجات استشارية وتتطلب مراجعة واعتماد الموارد البشرية.',
      employeePersonalTitle: 'ملخص الموهبة والتطوير المعتمد من الموارد البشرية',
      employeePersonalDesc: 'يعرض إرشادات التطوير المعتمدة الخاصة بك في مصفوفة المواهب. تُحجب مقارنات الزملاء وخطط التعاقب وسجلات الاحتفاظ المؤسسية لحماية الخصوصية.',
      employeePersonalEmpty: 'لم يتم نشر مراجعة مواهب معتمدة من الموارد البشرية لملفك الشخصي بعد.',
      tabs: {
        dashboard: 'لوحة ذكاء المواهب',
        nineBox: 'مصفوفة المواهب (9-Box)',
        succession: 'التعاقب الوظيفي',
        retention: 'ذكاء الاحتفاظ',
        capabilities: 'خريطة القدرات',
        advisor: 'مستشار المواهب الذكي',
        reports: 'التقارير الإدارية',
      },
      filters: {
        allBranches: 'جميع الفروع',
        allDepartments: 'جميع الإدارات',
        allPositions: 'جميع الوظائف',
        allJobFamilies: 'جميع العائلات الوظيفية',
        allJobLevels: 'جميع المستويات الوظيفية',
        allPeriods: 'جميع الفترات',
        allStatuses: 'جميع الحالات',
        reset: 'إعادة ضبط التصفية',
      },
      dashboard: {
        assessedEmployees: 'الموظفون المقيّمون',
        highPerformance: 'أداء مرتفع',
        highPotential: 'إمكانات مرتفعة',
        readyPromotion: 'جاهز للنظر في الترقية',
        needsDevelopment: 'يحتاج إلى تطوير',
        criticalNoSuccessor: 'وظائف حرجة بلا بديل',
        skillsCoverage: 'تغطية المهارات',
        avgIdpProgress: 'متوسط تقدم خطط التطوير',
        deptDistributionTitle: 'توزيع المواهب عبر الإدارات',
        capabilityGapsSummary: 'فجوات القدرات ذات الأولوية',
        noData: 'لا توجد تقييمات مواهب مطابقة لعوامل التصفية المحددة.',
      },
      nineBox: {
        title: 'مصفوفة المواهب القابلة للتخصيص (9-Box)',
        subtitle: 'تصنيف مستقل للأداء (من التقييمات المعتمدة فقط) مقابل الإمكانات الموثقة، مع فحص الأدلة واعتماد الموارد البشرية الإلزامي.',
        computeBtn: 'احتساب / تحديث لقطات الفترة',
        computing: 'جاري الاحتساب...',
        periodLabel: 'فترة اللقطة',
        configureBtn: 'إعداد عتبات وفئات المصفوفة',
        configTitle: 'تخصيص عتبات وتسميات مصفوفة المواهب التساعية',
        highThreshold: 'الحد الأدنى للفئة المرتفعة (%)',
        medThreshold: 'الحد الأدنى للفئة المتوسطة (%)',
        minSignals: 'الحد الأدنى لمؤشرات الإمكانات المطلوبة (1–7)',
        perfAxisHigh: 'أداء مرتفع',
        perfAxisMed: 'أداء متوسط',
        perfAxisDev: 'أداء قيد التطوير',
        potAxisHigh: 'إمكانات مرتفعة',
        potAxisMed: 'إمكانات متوسطة',
        potAxisDev: 'إمكانات قيد التطوير',
        insufficientTitle: 'حالات عدم كفاية الأدلة',
        insufficientDesc: 'يُفرز الموظفون الذين تنقصهم تقييمات معتمدة أو مؤشرات إمكانات كافية هنا بوضوح دون افتراضات.',
        overrideBtn: 'تعديل مبني على الأدلة',
        overrideReasonLabel: 'سبب التعديل الموثق (إلزامي)',
        hrApproveBtn: 'اعتماد الموارد البشرية',
        hrRejectBtn: 'إعادة للمراجعة',
        hrNotesLabel: 'ملاحظات الموارد البشرية',
        evidenceTitle: 'مراجعة الأدلة والحوكمة',
        perfEvidenceLabel: 'محور الأداء (التقييمات المعتمدة فقط)',
        potSignalsLabel: 'محور الإمكانات (7 مؤشرات مستقلة)',
        draftsExcludedNote: 'يتم استبعاد تقييمات المسودة كلياً من درجة الأداء.',
        manualOverrideTag: 'تعديل مدير موثق',
        approvalStatuses: {
          draft: 'مسودة',
          pending_hr_approval: 'بانتظار اعتماد الموارد البشرية',
          hr_approved: 'معتمد من الموارد البشرية',
          rejected: 'أُعيد للمراجعة',
        },
        readinessStatuses: {
          ready_for_consideration: 'جاهز للنظر في الترقية',
          developing_readiness: 'جاهزية قيد النمو',
          not_ready: 'التركيز على الدور الحالي',
          insufficient_evidence: 'أدلة غير كافية',
        },
        signals: {
          learningAgility: 'سرعة التعلم',
          competencyGrowth: 'نمو الكفاءات',
          responsibilityComplexity: 'تعقيد المسؤوليات',
          leadershipEvidence: 'مؤشرات القيادة والإرشاد',
          objectiveConsistency: 'انتظام تسليم الأهداف والمهام',
          idpProgress: 'تقدم خطة التطوير الفردية',
          additionalResponsibilities: 'المسؤوليات الإضافية والمعالم',
        },
      },
      succession: {
        title: 'تخطيط التعاقب الوظيفي الاستشاري',
        subtitle: 'إدارة الوظائف الحرجة، وترشيح بدائل داخليين متعددين، ومستويات الجاهزية، والفجوات، والربط المباشر بخطط التطوير الفردية.',
        advisoryBanner: 'أداة دعم قرار استشارية فقط: تدعم خطط التعاقب استمرارية الأعمال ولا تُصدر ترقيات أو تعيينات تلقائية مطلقاً.',
        createBtn: 'إضافة خطة وظيفة حرجة',
        editBtn: 'تعديل خطة التعاقب',
        positionLabel: 'الوظيفة الحرجة',
        criticalityLabel: 'درجة الأهمية والحرج',
        importanceLabel: 'درجة الأهمية (1–100)',
        incumbentLabel: 'شاغل الوظيفة الحالي',
        vacancyImpactLabel: 'أثر الشغور على استمرارية العمل',
        addCandidateBtn: 'إضافة مرشح داخلي',
        candidateLabel: 'الموظف المرشح',
        readinessLabel: 'مستوى الجاهزية',
        missingCompetenciesLabel: 'الكفاءات الناقصة (مفصولة بفاصلة)',
        missingQualificationsLabel: 'المؤهلات / الشهادات المطلوبة',
        linkedIdpLabel: 'ربط بخطط التطوير الفردية (المرحلة 3.3)',
        activitiesLabel: 'الأنشطة التطويرية المسندة',
        progressLabel: 'تقدم الجاهزية (%)',
        notesLabel: 'ملاحظات المراجعة',
        empty: 'لم تُسجّل خطط تعاقب للوظائف الحرجة بعد.',
        criticalities: {
          mission_critical: 'حرجة للغاية',
          high: 'أهمية عالية',
          medium: 'أهمية متوسطة',
        },
        coverageStatuses: {
          covered_ready_now: 'مغطاة (جاهز الآن)',
          pipeline_in_progress: 'مسار تجهيز جارٍ',
          no_identified_successor: 'لا يوجد بديل محدد',
        },
        readinessLevels: {
          ready_now: 'جاهز الآن',
          ready_1_2_years: 'جاهز خلال 1–2 سنة',
          ready_3_5_years: 'جاهز خلال 3–5 سنوات',
          development_required: 'يتطلب تطويراً',
          no_identified_successor: 'لا يوجد بديل محدد',
        },
      },
      retention: {
        title: 'ذكاء الاحتفاظ بالكفاءات',
        subtitle: 'تحليل الدوران التاريخي، ومعدل الاستقرار، وتوزيع سنوات الخدمة، والتنقل الداخلي، والمشاركة في التدريب على مستوى الإدارة والمؤسسة.',
        ethicsBanner: 'حماية الخصوصية والضوابط الأخلاقية: تعرض المؤشرات حقائق تاريخية واتجاهات إحصائية تجميعية فقط (الحد الأدنى للمجموعة 3 أفراد). لا يتنبأ النظام باستقالات فردية ولا يصنف أي موظف كخطر تسرب.',
        addRecordBtn: 'تسجيل فترة احتفاظ تاريخية',
        recordTitle: 'تسجيل بيانات الاحتفاظ التجميعية للإدارة',
        activeHeadcount: 'العدد الفعلي النشط',
        historicalExits: 'حالات الخروج التاريخية',
        turnoverRate: 'معدل الدوران التاريخي',
        stabilityRate: 'معدل الاستقرار الوظيفي',
        internalTransfers: 'التنقلات الداخلية',
        trainingParticipation: 'المشاركة في التدريب والتطوير',
        avgEngagement: 'متوسط استبيان الارتباط',
        tenureTitle: 'توزيع سنوات الخدمة (الأقدمية)',
        deptTableTitle: 'اتجاهات الاحتفاظ والاستقرار حسب الإدارة',
        criticalExposureTitle: 'انكشاف الاحتفاظ في الوظائف الحرجة',
        themesTitle: 'المواضيع الموثقة المتكررة',
        indicatorsTitle: 'المؤشرات التجميعية والتدخلات الإدارية المقترحة',
        suppressedTag: 'محجوب (<3)',
        historicalFactTag: 'حقيقة تاريخية',
        statisticalTrendTag: 'اتجاه إحصائي',
        periodField: 'الفترة (مثال: 2026 Q3)',
        deptField: 'الإدارة',
        headcountStartField: 'العدد بداية الفترة',
        headcountEndField: 'العدد نهاية الفترة',
        voluntaryExitsField: 'الاستقالات الطوعية',
        involuntaryExitsField: 'إنهاء الخدمة غير الطوعي',
        retirementsField: 'التقاعد',
        transfersInField: 'نقل داخلي وارد',
        transfersOutField: 'نقل داخلي صادر',
        engagementField: 'نتيجة استبيان الارتباط (اختياري 0–100)',
        themesField: 'محاور الملاحظات الموثقة (مفصولة بفاصلة)',
        notesField: 'ملاحظات السياق',
        trends: {
          improving: 'متحسن',
          stable: 'مستقر',
          declining: 'متراجع',
          insufficient_data: 'بيانات غير كافية',
        },
      },
      capabilities: {
        title: 'خريطة قدرات القوى العاملة',
        subtitle: 'مقارنة الكفاءات والشهادات والخبرات المطلوبة وظيفياً بالقدرات الموثقة المتاحة لدى الموظفين.',
        competencyCoverage: 'تغطية الكفاءات الإجمالية',
        certificationCoverage: 'تغطية الشهادات المهنية',
        positionsAnalyzed: 'الوظائف المحللة',
        heatmapTitle: 'خريطة الحرارة: تغطية الكفاءات حسب الإدارة',
        deptCoverageTitle: 'تغطية القدرات على مستوى الإدارات',
        shortagesTitle: 'النقص الحرج في المهارات والتدريب الموصى به',
        positionGapsTitle: 'فجوات المؤهلات والخبرة للوظائف',
        requiredExpLabel: 'الخبرة المطلوبة',
        recommendedTrainingLabel: 'الدورات التدريبية المرتبطة',
        noShortages: 'لا توجد فجوات حرجة مسجلة ضمن النطاق المحدد.',
      },
      advisor: {
        title: 'مستشار المواهب الذكي',
        subtitle: 'مستشار قرار عبر الخادم الآمن مبني بدقة على سجلات شركتك المصرح لك بالوصول إليها.',
        fairnessNotice: 'استشاري فقط: يميز بين الحقائق التاريخية والاتجاهات الإحصائية والتوصيات الإدارية. لا يختلق بيانات ولا يتنبأ باستقالات الأفراد ولا يتخذ قرارات توظيف.',
        scopeDepartmentLabel: 'نطاق الإدارة',
        periodUsedLabel: 'الفترة المعتمدة',
        dataSourcesLabel: 'مصادر البيانات المستخدمة',
        placeholder: 'اسأل عن أصحاب الإمكانات المرتفعة، أو فجوات التعاقب، أو اتجاهات الدوران، أو نقص المهارات، أو أولويات التطوير...',
        sendBtn: 'استشارة المستشار الذكي',
        thinking: 'جاري تحليل السجلات المصرح بها...',
        starterTitle: 'أسئلة استرشادية للإدارة والتنفيذيين',
        starterQuestions: [
          'من هم الموظفون ذوو الإمكانات المرتفعة في هذه الإدارة بناءً على الأدلة الموثقة؟',
          'ما الوظائف الحرجة التي تفتقر حالياً إلى بدلاء جاهزين؟',
          'ما الإدارات التي تُظهر ارتفاعاً في اتجاهات الدوران التاريخية؟',
          'ما فجوات المهارات التي تمثل أعلى مخاطر تشغيلية؟',
          'ما مدى جاهزية مرشحي التعاقب الوظيفي الحاليين؟',
          'ما إجراءات تطوير القيادة التي ينبغي أن تعطيها الإدارة الأولوية؟',
          'ما قدرات القوى العاملة التي تتطلب استثماراً تدريبياً عاجلاً؟',
        ],
      },
      reports: {
        title: 'التقارير الإدارية ثنائية اللغة والتصدير',
        subtitle: 'استعراض تفاعلي مصرح به حسب الصلاحية، وطباعة تقارير PDF منسقة، وتصدير ملف Excel متعدد الأوراق.',
        exportWorkbookBtn: 'تنزيل ملف Excel',
        printPdfBtn: 'طباعة / حفظ كـ PDF',
        generatedLabel: 'تاريخ التوليد',
        selectReportLabel: 'اختر التقرير الإداري',
        types: {
          talent_distribution: '1. تقرير توزيع المواهب',
          nine_box_talent: '2. تقرير مصفوفة المواهب (9-Box)',
          succession_planning: '3. تقرير تخطيط التعاقب الوظيفي',
          critical_position_coverage: '4. تقرير تغطية الوظائف الحرجة',
          workforce_retention: '5. تقرير الاحتفاظ بالقوى العاملة',
          skills_competency_coverage: '6. تقرير تغطية المهارات والكفاءات',
          org_development_priorities: '7. تقرير أولويات التطوير المؤسسي',
        },
      },
    },
    copilot: {
      title: 'مساعد الموارد البشرية الذكي',
      subtitle: 'مساعد محادثة ثنائي اللغة مقيد بصلاحيات دورك ومستند بدقة إلى سجلات شركتك الحية.',
      governanceNotice: 'ضوابط الحوكمة: يفصل بين الحقائق الموثقة والتحليل والتوصيات، ولا يصل لبيانات زملاء أو شركات أخرى، ولا يعتمد التقييمات أو خطط التطوير أو الترقيات تلقائياً.',
      scopeDepartmentLabel: 'نطاق الإدارة',
      allDepartmentsOption: 'جميع الإدارات المصرح بها',
      clearChat: 'بدء محادثة جديدة',
      placeholder: 'اسأل عن التقييمات المتأخرة، الاعتمادات المعلقة، أداء الإدارات، فجوات التدريب، أو اطلب مسودة موجز أسبوعي...',
      sendBtn: 'اسأل المساعد',
      thinking: 'جاري استعلام السجلات المصرح بها...',
      starterTitle: 'أسئلة مقترحة للإدارة والموارد البشرية',
      starterEmployeeTitle: 'أسئلة مقترحة لمساحتك الشخصية',
      starterLeadershipQuestions: [
        'ما التقييمات المتأخرة حالياً ضمن نطاق صلاحياتي؟',
        'ما الاعتمادات والمراجعات المعلقة الآن لدى المديرين أو الموارد البشرية؟',
        'ما الإدارات التي تعاني من أكبر فجوات في الكفاءات والتدريب؟',
        'كيف يسير تقدم الأهداف والمهام في الفترة الحالية؟',
        'ما الوظائف الحرجة التي تفتقر حالياً إلى بدلاء محددين؟',
        'أعدّ مسودة موجز أسبوعي لإدارة الموارد البشرية والعمليات استناداً إلى المؤشرات الحية.',
      ],
      starterEmployeeQuestions: [
        'ما التقييمات أو التقييم الذاتي المطلوب مني إكماله حالياً؟',
        'لخّص أهدافي ومهامي النشطة ونسبة التقدم.',
        'ما فجوات المهارات أو الأنشطة المدرجة في خطة التطوير الخاصة بي؟',
        'ما الدورات التدريبية أو المواعيد النهائية القادمة لدي؟',
      ],
      factsTitle: 'الحقائق الموثقة',
      analysisTitle: 'التحليل التشغيلي',
      recommendationsTitle: 'التوصيات العملية',
      periodLabel: 'الفترة',
      sourcesLabel: 'مصادر البيانات',
      scopeLabel: 'النطاق',
      relatedModulesLabel: 'الوحدات المرتبطة',
      suggestedActionsTitle: 'إجراءات متابعة مقترحة (تتطلب تأكيداً بشرياً)',
      suggestedActionsHint: 'راجع السجل المستهدف والمستلم قبل تأكيد الإرسال.',
      reviewAndConfirmBtn: 'مراجعة وتأكيد الإجراء',
      actionExecutedLabel: 'تم التأكيد والتسجيل',
      confirmModalTitle: 'تأكيد تنفيذ الإجراء',
      confirmModalDesc: 'تحقق من السجل المستهدف والمستلم بدقة. سيؤدي التأكيد إلى إرسال تنبيه متابعة وتسجيل أثر تدقيقي غير قابل للتعديل.',
      targetRecordLabel: 'السجل المستهدف',
      recipientLabel: 'المستلم',
      optionalNoteLabel: 'ملاحظة إدارية اختيارية',
      confirmExecuteBtn: 'تأكيد وتنفيذ',
      executingBtn: 'جاري التنفيذ...',
      actionSuccessToast: 'تم تنفيذ الإجراء المؤكد وتوثيقه في سجل التدقيق.',
      openDraftBriefingBtn: 'فتح المسودة في الموجزات الإدارية',
      liveModeNotice: 'يستعلم دائماً من سجلات الشركة الحية عبر الخادم ووفق صلاحيات الدور.',
    },
    inbox: {
      title: 'صندوق الاعتمادات والمهام',
      subtitle: 'قائمة إجراءات موحدة ومقيدة بالصلاحيات مستخرجة مباشرة من التقييمات والأهداف والمهام وخطط التطوير والشهادات ومراجعات المواهب.',
      totalPending: 'إجمالي المهام المعلقة',
      overdueItems: 'عناصر متأخرة',
      highPriorityItems: 'عالية / عاجلة',
      allTypesFilter: 'جميع أنواع الإجراءات',
      allPrioritiesFilter: 'جميع الأولويات',
      commentPlaceholder: 'تعليق مراجعة أو سبب الإرجاع (اختياري)...',
      openOriginalBtn: 'فتح السجل الأصلي',
      approveBtn: 'اعتماد',
      acknowledgeBtn: 'تأكيد الاطلاع',
      markReviewedBtn: 'توثيق المراجعة',
      returnBtn: 'إرجاع',
      rejectBtn: 'رفض',
      emptyTitle: 'صندوق الاعتمادات خالٍ من المعلقات',
      emptyDesc: 'لا توجد حالياً طلبات اعتماد أو مراجعة أو تأكيد اطلاع ضمن نطاق صلاحياتك.',
      fullReviewHint: 'يتطلب إكمال التقييم أو الدرجات داخل الوحدة المختصة',
      demoReadonlyHint: 'انتقل إلى الوضع المباشر لحفظ الاعتمادات وسجلات التدقيق.',
      approvedToast: 'تم اعتماد العنصر وتوثيق سجل التدقيق.',
      returnedToast: 'تم إرجاع العنصر للمراجعة والتعديل.',
      rejectedToast: 'تم رفض العنصر وتوثيق القرار.',
      acknowledgedToast: 'تم حفظ تأكيد الاطلاع بنجاح.',
      reviewedToast: 'تم توثيق مراجعة خطة التعاقب الوظيفي.',
      types: {
        evaluation_self_review: 'تقييم ذاتي',
        evaluation_manager_review: 'تقييم المدير',
        evaluation_hr_approval: 'اعتماد الموارد البشرية للتقييم',
        idp_approval: 'اعتماد خطة التطوير',
        certificate_verification: 'التحقق من الشهادة',
        task_completion_approval: 'اعتماد إنجاز مهمة',
        kpi_review: 'مراجعة مؤشر أداء',
        nine_box_approval: 'اعتماد تصنيف الموهبة (9-Box)',
        succession_review: 'مراجعة التعاقب الوظيفي',
        employee_acknowledgment: 'تأكيد اطلاع الموظف',
      },
    },
    briefings: {
      title: 'الموجزات الإدارية والأتمتة',
      subtitle: 'موجزات إدارية يومية وأسبوعية وشهرية وربع سنوية مبنية على المؤشرات الحية مع قواعد التذكير الآلية وسجل الأحداث.',
      tabBriefings: 'الموجزات الإدارية',
      tabReminders: 'التذكيرات الآلية وسجل الأحداث',
      cadenceLabel: 'دورية الموجز',
      cadences: {
        daily: 'موجز العمليات اليومي',
        weekly: 'ملخص الموارد البشرية والأداء الأسبوعي',
        monthly: 'ملخص الأداء الشهري',
        quarterly: 'الموجز الربع سنوي للمواهب والتطوير',
      },
      periodLabelField: 'تسمية الفترة',
      startDateField: 'تاريخ البداية',
      endDateField: 'تاريخ النهاية',
      departmentScopeField: 'نطاق الإدارة',
      computeMetricsBtn: 'تحديث المؤشرات الحية',
      draftAiNarrativeBtn: 'صياغة السرد التنفيذي بالذكاء الاصطناعي',
      draftingAi: 'جاري صياغة الموجز...',
      briefingTitleField: 'عنوان الموجز',
      narrativeField: 'السرد التنفيذي (قابل للتعديل قبل الاعتماد)',
      saveDraftBtn: 'حفظ كمسودة',
      approveLockBtn: 'اعتماد وتثبيت اللقطة التاريخية',
      lockedImmutableBadge: 'معتمد · سجل تاريخي غير قابل للتعديل',
      printPdfBtn: 'طباعة / حفظ كـ PDF',
      exportExcelBtn: 'تصدير Excel',
      historyTitle: 'أرشيف الموجزات المحفوظة والمعتمدة',
      historyEmpty: 'لا توجد موجزات محفوظة لهذه الشركة بعد.',
      attentionAreasTitle: 'أبرز مجالات الاهتمام والمتابعة',
      noAttentionAreas: 'لا توجد اختناقات تشغيلية عاجلة ضمن الفترة المحددة.',
      draftSavedToast: 'تم حفظ مسودة الموجز الإداري.',
      approvedLockedToast: 'تم اعتماد الموجز وتثبيته كسجل تاريخي غير قابل للتعديل.',
      aiDraftedToast: 'تمت صياغة السرد التنفيذي بالاعتماد التام على المؤشرات المحسوبة.',
      metrics: {
        completedEvals: 'التقييمات المكتملة',
        overdueEvals: 'التقييمات المتأخرة',
        pendingInbox: 'الاعتمادات المعلقة',
        objectiveProgress: 'متوسط إنجاز الأهداف',
        trainingCompletion: 'نسبة إتمام التدريب',
        competencyCoverage: 'تغطية الكفاءات',
        turnoverRate: 'معدل الدوران المؤسسي',
        criticalGaps: 'الوظائف الحرجة بدون خليفة',
      },
      reminders: {
        title: 'قواعد التذكير الآلي ومحرك تدفقات العمل',
        subtitle: 'اضبط الإعدادات الافتراضية على مستوى الشركة أو التخصيصات حسب الإدارة عبر فئات الحوكمة التسع.',
        schedulerHonestNoticeTitle: 'التنفيذ الفوري ومتطلبات الجدولة التلقائية الخارجية',
        schedulerHonestNoticeBody: 'يتم تنفيذ تدفقات العمل عبر الخادم عند الطلب مع منع التكرار. أما التشغيل الدوري التلقائي دون تدخل بشري فيتطلب ربط Cloud Scheduler أو Cloud Tasks بنقطة نهاية تدفقات العمل المؤمّنة.',
        scopeLabel: 'نطاق الإعدادات',
        companyDefaultScope: 'الافتراضي على مستوى الشركة',
        departmentOverrideScope: 'تخصيص لإدارة محددة',
        masterToggleLabel: 'تفعيل التذكيرات الآلية لهذا النطاق',
        leadDaysLabel: 'أيام التنبيه المسبق',
        priorityLabel: 'الأولوية',
        saveConfigBtn: 'حفظ قواعد التذكير',
        savedToast: 'تم حفظ إعدادات التذكير بنجاح.',
        runNowBtn: 'تشغيل دورة العمل والتذكيرات الآن',
        runningBtn: 'جاري تشغيل دورة العمل...',
        runCompleteToast: 'اكتملت دورة تشغيل تدفقات العمل ومنع التكرار بنجاح.',
        workflowLogTitle: 'سجل أحداث محرك تدفقات العمل',
        workflowLogEmpty: 'لم يتم تسجيل أحداث تدفق عمل بعد.',
        categories: {
          upcoming_evaluation_deadlines: 'مواعيد التقييمات القادمة',
          overdue_self_assessments: 'التقييمات الذاتية المتأخرة',
          manager_review_deadlines: 'مواعيد مراجعات المديرين',
          incomplete_objectives: 'الأهداف غير المكتملة المتجاوزة للموعد',
          delayed_tasks: 'المهام المتأخرة',
          overdue_idp_activities: 'أنشطة خطط التطوير المتأخرة',
          training_completion_deadlines: 'مواعيد إتمام التدريب',
          upcoming_certificate_expiry: 'قرب انتهاء صلاحية الشهادات',
          scheduled_succession_reviews: 'مراجعات التعاقب الوظيفي المجدولة',
        },
      },
    },
    strategicWorkforce: {
      title: 'تحليلات القوى العاملة المتقدمة والتنبؤ والتخطيط الاستراتيجي',
      subtitle: 'ذكاء القوى العاملة التنفيذي، وآفاق التخطيط (1 و3 و5 سنوات)، ومحاكاة السيناريوهات، والمهارات المستقبلية، والتقارير الإدارية.',
      modeLive: 'بيئة الشركة الفعلية',
      modeDemo: 'بيئة تجريبية معزولة (DEMO)',
      demoBannerTitle: 'وضع البيانات التجريبية المعزولة مفعل',
      demoBannerDesc: 'أنت تستعرض بيانات تخطيط استراتيجي افتراضية معزولة تماماً؛ لا تتأثر سجلات الشركة الفعلية أو حصص الفوترة والذكاء الاصطناعي.',
      demoProfiles: {
        demo_hospital_group: 'مجموعة مستشفيات (مجموعة الشفاء الصحية)',
        demo_manufacturing_co: 'شركة تصنيع (الخليج للصناعات الدقيقة)',
        demo_university: 'جامعة (جامعة الأفق الوطنية)',
      },
      tabs: {
        executiveAnalytics: 'التحليلات التنفيذية',
        forecasting: 'التنبؤ (سنة / 3 / 5 سنوات)',
        costIntelligence: 'ذكاء التكاليف',
        scenarios: 'تخطيط السيناريوهات',
        futureSkills: 'المهارات المستقبلية',
        advisor: 'المستشار الاستراتيجي الذكي',
        reports: 'التقارير الإدارية',
      },
      filters: {
        branch: 'الفرع',
        department: 'الإدارة',
        jobFamily: 'العائلة الوظيفية',
        position: 'الوظيفة',
        jobLevel: 'المستوى الوظيفي',
        period: 'فترة التقرير',
        all: 'الكل',
        reset: 'إعادة ضبط التصفية',
      },
      kpis: {
        currentHeadcount: 'إجمالي القوى العاملة',
        activeVsTarget: 'النشطون مقابل المستهدف المعتمد',
        vacancyRate: 'الشواغر المفتوحة والنسبة',
        competencyCoverage: 'تغطية المهارات والكفاءات',
        successionCoverage: 'تغطية التعاقب الوظيفي',
        trainingParticipation: 'نسبة المشاركة التدريبية',
        idpProgress: 'تقدم خطط التطوير',
        monthlyPayroll: 'الرواتب المجمعة الشهرية',
      },
      analytics: {
        deptHeadcountTitle: 'توزيع القوى العاملة والشواغر حسب الإدارة',
        posHeadcountTitle: 'تغطية الأعداد حسب المسمى الوظيفي',
        hiringTrendTitle: 'اتجاهات التوظيف والمغادرة التاريخية',
        tenureTitle: 'توزيع الأقدمية الوظيفية',
        perfTitle: 'توزيع الأداء المعتمد',
        dataQualityTitle: 'ملاحظات جودة البيانات ونطاق التحليل',
        costPreviewTitle: 'ملخص تكاليف القوى العاملة المصرح بها',
        costRestrictedNotice: 'البيانات المالية والتكاليف محصورة بمالكي الشركة ومديري الموارد البشرية ومديري النظام.',
      },
      forecasting: {
        title: 'نماذج التنبؤ بالقوى العاملة متعددة الآفاق',
        horizon1Y: 'تنبؤ تشغيلي (سنة)',
        horizon3Y: 'تخطيط متوسط (3 سنوات)',
        horizon5Y: 'تخطيط استراتيجي (5 سنوات)',
        assumptionsTitle: 'افتراضات الإدارة المعلنة والقابلة للتعديل',
        growthRate: 'معدل النمو السنوي (%)',
        attritionRate: 'معدل الدوران المتوقع سنوياً (%)',
        useHistoricalAttrition: 'استخدام معدل الدوران التاريخي عند توفره',
        internalPromotionFill: 'نسبة التغطية بالترقية الداخلية (%)',
        leadTimeDays: 'مدة استقطاب الكفاءات (أيام)',
        newDeptsCount: 'إدارات أو فروع جديدة مخططة',
        newDeptHeadcount: 'الكادر المستهدف لكل وحدة جديدة',
        automationEff: 'أثر كفاءة الأتمتة (%)',
        avgEmpCost: 'متوسط تكلفة التوظيف السنوية المفترضة',
        recCostPerHire: 'تكلفة التوظيف المفترضة لكل تعيين',
        trnBudgetPerEmp: 'ميزانية التدريب السنوية للموظف',
        saveModelBtn: 'حفظ نموذج التنبؤ',
        lockSnapshotBtn: 'توثيق لقطة تخطيطية غير قابلة للتعديل',
        confidenceLabel: 'مستوى موثوقية التنبؤ',
        insufficientWarningTitle: 'تنبيه كفاية البيانات التاريخية',
        limitationsDisclaimer: 'المخرجات تمثل نماذج تخطيطية مستندة إلى البيانات الحالية وافتراضات الإدارة، وليست نتائج مستقبلية مضمونة.',
        yearlyTableTitle: 'التوقعات السنوية التفصيلية للقوى العاملة',
        deptProjectionTitle: 'توقعات التوظيف والأدوار الحرجة حسب الإدارة',
        snapshotsHistoryTitle: 'سجل اللقطات التخطيطية الاستراتيجية المعتمدة',
      },
      cost: {
        title: 'ذكاء تكاليف القوى العاملة (بيانات مجمعة فقط)',
        privacyBanner: 'حوكمة خصوصية صارمة: يعرض إجماليات الإدارات والفروع ونطاقات الرواتب فقط. لا يتم عرض أو تقدير رواتب الموظفين الأفراد مطلقاً.',
        accessDeniedTitle: 'الوصول لبيانات التكاليف المالية مقيد',
        accessDeniedDesc: 'تقتصر صلاحية الاطلاع على الرواتب المجمعة والتكاليف الإدارية وانحراف الميزانية على مالكي الشركة ومديري الموارد البشرية.',
        totalPayrollAnnual: 'إجمالي الرواتب السنوية',
        monthlyCost: 'الرواتب + الأعباء الشهرية',
        recruitmentBudget: 'ميزانية التوظيف',
        trainingBudget: 'ميزانية التدريب',
        overtimeSupplied: 'العمل الإضافي (المزود فقط)',
        totalBudget: 'إجمالي ميزانية القوى العاملة',
        budgetVariance: 'انحراف الميزانية',
        deptAllocTitle: 'توزيع التكاليف ومراكز التكلفة حسب الإدارة',
        branchCostTitle: 'توزيع التكاليف حسب الفرع',
        salaryBandsTitle: 'نطاقات الرواتب المعيارية حسب المسمى',
        editPlanTitle: 'تحديث خطة التكاليف المجمعة للقوى العاملة',
        savePlanBtn: 'حفظ خطة التكاليف',
        notSupplied: 'غير مزود',
      },
      scenarios: {
        title: 'محاكي السيناريوهات التنظيمية غير المعدِّل للسجلات الحية',
        isolationBanner: 'ضمان العزل: إنشاء السيناريوهات أو مقارنتها أو اعتمادها لا يعدل إطلاقاً سجلات الموظفين أو الإدارات أو التقييمات الحية.',
        builderTitle: 'إعداد محاكاة السيناريو',
        comparisonTitle: 'مقارنة السيناريوهات جنباً إلى جنب',
        versionsTitle: 'سجل الإصدارات التاريخي غير القابل للتعديل',
        archetypeLabel: 'نموذج السيناريو',
        scenarioName: 'اسم السيناريو (EN)',
        scenarioNameAr: 'اسم السيناريو (AR)',
        deltaPct: 'تغير الأعداد المستهدف (%)',
        newRoles: 'أدوار وظيفية جديدة',
        restructuringPct: 'نسبة ترشيد إعادة الهيكلة (%)',
        automationPct: 'نسبة الوظائف المتأثرة بالأتمتة (%)',
        reskillingMult: 'مضاعف ميزانية إعادة التأهيل',
        outsourcingPct: 'نسبة الإسناد الخارجي (%)',
        freezeToggle: 'تفعيل تجميد التوظيف الخارجي',
        requiredSkills: 'المهارات المستقبلية المطلوبة (مفصولة بفاصلة)',
        saveScenarioBtn: 'حفظ إصدار جديد للسيناريو',
        approveBtn: 'اعتماد السيناريو',
        archetypes: {
          company_expansion: 'توسع الشركة',
          new_department: 'إطلاق إدارة جديدة',
          new_hospital_branch: 'افتتاح فرع مستشفى جديد',
          factory_production_expansion: 'توسيع خطوط الإنتاج الصناعية',
          recruitment_freeze: 'تجميد التوظيف',
          restructuring: 'إعادة الهيكلة التنظيمية',
          automation: 'أتمتة العمليات',
          increased_training: 'رفع الاستثمار التدريبي',
          outsourcing: 'الإسناد الخارجي الانتقائي',
        },
      },
      futureSkills: {
        title: 'ذكاء المهارات المستقبلية والربط بالتدريب',
        subtitle: 'يتوقع فجوات المهارات عبر خطط النمو والسيناريوهات والتعاقب الوظيفي، ويربطها مباشرة بكتالوج التدريب وخطط التطوير الفردية.',
        totalSkills: 'المهارات الاستراتيجية المتتبعة',
        criticalGaps: 'مهارات ذات عجز حرج',
        catalogCoverage: 'تغطية كتالوج التدريب',
        activeIdps: 'خطط تطوير نشطة مرتبطة',
        openTrainingModule: 'فتح وحدة التطوير والتدريب',
      },
      advisor: {
        title: 'المستشار الاستراتيجي الذكي للقوى العاملة',
        subtitle: 'دعم قرار تنفيذي مستند حصراً إلى السجلات المصرح بها والافتراضات المعلنة.',
        demoNotice: 'يستدعي المستشار الذكي نموذج Gemini على الخادم لبيانات الشركة الفعلية. انتقل إلى بيئة الشركة الفعلية لطرح الأسئلة على سجلاتك الحية.',
        placeholder: 'اطرح سؤالاً استراتيجياً (مثال: كم توظيفاً خارجياً نحتاج خلال 3 سنوات إذا أطلقنا إدارة جديدة مع خفض الدوران إلى 6%؟)',
        askBtn: 'استشارة المستشار الاستراتيجي',
        askingBtn: 'جاري تحليل البيانات الموثقة...',
        secFacts: 'الحقائق التاريخية والحالية',
        secAssumptions: 'الافتراضات المستخدمة',
        secProjections: 'التوقعات التخطيطية',
        secLimitations: 'الموثوقية ومحددات البيانات',
        secRecommendations: 'التوصيات الاستشارية',
      },
      reports: {
        title: 'التقارير الاستراتيجية التنفيذية للقوى العاملة',
        subtitle: 'إعداد ومعاينة وطباعة (PDF) وتصدير (Excel) لكافة التقارير الإدارية الثمانية وفق الصلاحيات.',
        printBtn: 'طباعة / حفظ PDF',
        excelBtn: 'تصدير ملف Excel',
        types: {
          annual_workforce_planning: '1. تقرير تخطيط القوى العاملة السنوي',
          three_year_strategy: '2. استراتيجية القوى العاملة لثلاث سنوات',
          five_year_outlook: '3. النظرة المستقبلية لخمس سنوات',
          workforce_cost_report: '4. تقرير تكاليف القوى العاملة (مقيد الصلاحية)',
          department_staffing_report: '5. تقرير التوظيف حسب الإدارات',
          skills_gap_forecast: '6. تقرير توقعات فجوات المهارات',
          scenario_comparison_report: '7. تقرير مقارنة السيناريوهات',
          executive_workforce_briefing: '8. الموجز التنفيذي للقوى العاملة',
        },
      },
    },
  },
};
