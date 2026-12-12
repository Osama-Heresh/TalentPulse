import type {
  BillingInterval,
  BillingInvoice,
  BillingInvoiceLineItem,
  Company,
  EntitlementSnapshot,
  MeterMetricKey,
  PaymentMode,
  PaymentRecord,
  PlanFeatureEntitlements,
  PlatformExecutiveMetrics,
  PlatformSaasSettings,
  SaasFeatureKey,
  SubscriptionPlan,
  SubscriptionRequestRecord,
  SubscriptionStatus,
  SubscriptionTier,
  TenantSubscription,
  TenantUsageMeter,
} from '../types/domain';

export const SAAS_CURRENT_PERIOD_KEY = (d = new Date()): string => {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
};

export const DEFAULT_PLATFORM_SAAS_SETTINGS: PlatformSaasSettings = {
  id: 'config',
  publicRegistrationEnabled: true,
  defaultTrialDays: 21,
  defaultGracePeriodDays: 7,
  expirationPolicy: 'restrict_writes_allow_export',
  defaultCurrency: 'USD',
  supportedCurrencies: ['USD', 'JOD', 'SAR', 'AED', 'EUR'],
  taxEnabled: false,
  taxLabel: 'Tax',
  taxLabelAr: 'الضريبة',
  taxRatePercent: 0,
  invoicePrefix: 'TP-INV',
  nextInvoiceSequence: 1001,
  usageWarningThresholds: [70, 85, 100],
  platformLegalName: 'TalentPulse Workforce Intelligence Ltd.',
  platformLegalNameAr: 'شركة نبض المواهب لذكاء القوى العاملة',
  platformBillingEmail: 'billing@talentpulse.app',
  platformSupportEmail: 'support@talentpulse.app',
  platformSupportPhone: '+962 6 000 0000',
  bankTransferInstructions:
    'Transfer invoice total to our designated corporate account and submit your transfer reference inside the Customer Subscription Portal for Finance verification.',
  bankTransferInstructionsAr:
    'قم بتحويل إجمالي الفاتورة إلى حساب الشركة المعتمد وأدخل رقم مرجع الحوالة عبر بوابة اشتراك العميل ليتم التحقق من قبل الإدارة المالية.',
  activeManualPaymentEnabled: true,
  updatedBy: 'system',
  updatedAt: new Date().toISOString(),
};

export const SEEDED_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan_starter',
    code: 'STARTER',
    name: 'Starter',
    nameAr: 'الباقة الأساسية',
    description:
      'Essential organization builder, employee intelligence, performance reviews, and core HR analytics for growing teams.',
    descriptionAr:
      'بناء الهيكل التنظيمي، إدارة ملفات الموظفين، التقييمات الأساسية، والتحليلات للفرق الصاعدة.',
    monthlyPrice: 79,
    annualPrice: 790,
    currency: 'USD',
    maxActiveEmployees: 30,
    countInactiveEmployeesTowardLimit: false,
    monthlyAiRequestsLimit: 120,
    storageLimitMb: 1024,
    monthlyExportsLimit: 40,
    monthlyApiRequestsLimit: 0,
    maxWebhooksLimit: 0,
    maxActiveIntegrationsLimit: 2,
    trialEligible: true,
    defaultTrialDays: 21,
    allowedBillingIntervals: ['monthly', 'annual'],
    features: {
      aiCopilot: false,
      aiGeneration: true,
      cvParsing: true,
      talentIntelligence: false,
      successionPlanning: false,
      advancedReports: false,
      excelExports: true,
      apiAccess: false,
      webhooksEnabled: false,
      hrisErpLmsConnectors: false,
      enterpriseSso: false,
      customIntegrations: false,
    },
    availableForNewCustomers: true,
    isActive: true,
    isCustomEnterprise: false,
    sortOrder: 1,
    updatedBy: 'system',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'plan_business',
    code: 'BUSINESS',
    name: 'Business',
    nameAr: 'باقة الأعمال',
    description:
      'Full performance cycles, continuous KPIs & objectives, AI L&D gap analysis, and automated HR workflows.',
    descriptionAr:
      'دورات تقييم متكاملة، متابعة الأهداف ومؤشرات الأداء، تحليل الفجوات التدريبية بالذكاء الاصطناعي، والأتمتة.',
    monthlyPrice: 199,
    annualPrice: 1990,
    currency: 'USD',
    maxActiveEmployees: 100,
    countInactiveEmployeesTowardLimit: false,
    monthlyAiRequestsLimit: 500,
    storageLimitMb: 5120,
    monthlyExportsLimit: 200,
    monthlyApiRequestsLimit: 0,
    maxWebhooksLimit: 0,
    maxActiveIntegrationsLimit: 4,
    trialEligible: true,
    defaultTrialDays: 21,
    allowedBillingIntervals: ['monthly', 'annual'],
    features: {
      aiCopilot: true,
      aiGeneration: true,
      cvParsing: true,
      talentIntelligence: true,
      successionPlanning: false,
      advancedReports: true,
      excelExports: true,
      apiAccess: false,
      webhooksEnabled: false,
      hrisErpLmsConnectors: true,
      enterpriseSso: false,
      customIntegrations: false,
    },
    availableForNewCustomers: true,
    isActive: true,
    isCustomEnterprise: false,
    sortOrder: 2,
    updatedBy: 'system',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'plan_professional',
    code: 'PROFESSIONAL',
    name: 'Professional',
    nameAr: 'الباقة الاحترافية',
    description:
      'Complete enterprise HR intelligence with 9-Box talent calibration, succession planning, retention insights, and AI HR Copilot.',
    descriptionAr:
      'ذكاء الموارد البشرية الشامل مع مصفوفة المواهب، خطط التعاقب الوظيفي، مؤشرات الاستبقاء، والمساعد الذكي.',
    monthlyPrice: 449,
    annualPrice: 4490,
    currency: 'USD',
    maxActiveEmployees: 300,
    countInactiveEmployeesTowardLimit: false,
    monthlyAiRequestsLimit: 1800,
    storageLimitMb: 20480,
    monthlyExportsLimit: 1000,
    monthlyApiRequestsLimit: 25000,
    maxWebhooksLimit: 10,
    maxActiveIntegrationsLimit: 12,
    trialEligible: true,
    defaultTrialDays: 21,
    allowedBillingIntervals: ['monthly', 'annual'],
    features: {
      aiCopilot: true,
      aiGeneration: true,
      cvParsing: true,
      talentIntelligence: true,
      successionPlanning: true,
      advancedReports: true,
      excelExports: true,
      apiAccess: true,
      webhooksEnabled: true,
      hrisErpLmsConnectors: true,
      enterpriseSso: false,
      customIntegrations: false,
    },
    availableForNewCustomers: true,
    isActive: true,
    isCustomEnterprise: false,
    sortOrder: 3,
    updatedBy: 'system',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'plan_enterprise',
    code: 'ENTERPRISE',
    name: 'Enterprise',
    nameAr: 'باقة المؤسسات الكبرى',
    description:
      'Custom capacity contracts, tailored quotas, multi-entity executive reporting, and custom API integrations.',
    descriptionAr:
      'عقود مخصصة للسعة الوظيفية، حصص ذكاء اصطناعي وتخزين مخصصة، وتكاملات برمجية متقدمة.',
    monthlyPrice: 999,
    annualPrice: 9990,
    currency: 'USD',
    maxActiveEmployees: null,
    countInactiveEmployeesTowardLimit: false,
    monthlyAiRequestsLimit: 10000,
    storageLimitMb: 102400,
    monthlyExportsLimit: 5000,
    monthlyApiRequestsLimit: 250000,
    maxWebhooksLimit: 50,
    maxActiveIntegrationsLimit: 50,
    trialEligible: false,
    defaultTrialDays: 21,
    allowedBillingIntervals: ['monthly', 'annual'],
    features: {
      aiCopilot: true,
      aiGeneration: true,
      cvParsing: true,
      talentIntelligence: true,
      successionPlanning: true,
      advancedReports: true,
      excelExports: true,
      apiAccess: true,
      webhooksEnabled: true,
      hrisErpLmsConnectors: true,
      enterpriseSso: true,
      customIntegrations: true,
    },
    availableForNewCustomers: true,
    isActive: true,
    isCustomEnterprise: true,
    sortOrder: 4,
    updatedBy: 'system',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function getSeededPlanByIdOrCode(idOrCode?: string): SubscriptionPlan {
  const norm = String(idOrCode || '').trim().toLowerCase();
  const match = SEEDED_SUBSCRIPTION_PLANS.find(
    (p) => p.id.toLowerCase() === norm || p.code.toLowerCase() === norm,
  );
  return match || SEEDED_SUBSCRIPTION_PLANS[0];
}

export function mapLegacyTierToPlanId(tier?: SubscriptionTier | string): string {
  const norm = String(tier || '').trim().toLowerCase();
  if (norm === 'enterprise') return 'plan_enterprise';
  if (norm === 'professional') return 'plan_professional';
  if (norm === 'business' || norm === 'growth') return 'plan_business';
  return 'plan_starter';
}

export function mapPlanCodeToCompanyTier(code?: string): SubscriptionTier {
  const norm = String(code || '').trim().toUpperCase();
  if (norm === 'ENTERPRISE') return 'enterprise';
  if (norm === 'PROFESSIONAL') return 'professional';
  if (norm === 'BUSINESS') return 'business';
  return 'starter';
}

export function addDaysIso(startIso: string, days: number): string {
  const d = new Date(startIso);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    now.setUTCDate(now.getUTCDate() + days);
    return now.toISOString();
  }
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function calculateDaysUntil(targetIso?: string, now = new Date()): number | null {
  if (!targetIso) return null;
  const target = new Date(targetIso);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function deriveEffectiveSubscriptionStatus(
  sub: Pick<
    TenantSubscription,
    'status' | 'trialEndDate' | 'currentPeriodEnd' | 'gracePeriodEndDate'
  >,
  now = new Date(),
): SubscriptionStatus {
  const raw = sub.status;
  if (raw === 'suspended' || raw === 'cancelled' || raw === 'expired' || raw === 'pending_activation') {
    return raw;
  }
  if (raw === 'trial') {
    const trialEnd = sub.trialEndDate || sub.currentPeriodEnd;
    if (trialEnd && new Date(trialEnd).getTime() < now.getTime()) {
      if (sub.gracePeriodEndDate && new Date(sub.gracePeriodEndDate).getTime() >= now.getTime()) {
        return 'past_due';
      }
      return 'expired';
    }
    return 'trial';
  }
  if (raw === 'past_due') {
    if (sub.gracePeriodEndDate && new Date(sub.gracePeriodEndDate).getTime() < now.getTime()) {
      return 'expired';
    }
    return 'past_due';
  }
  if (raw === 'active') {
    if (sub.currentPeriodEnd && new Date(sub.currentPeriodEnd).getTime() < now.getTime()) {
      if (sub.gracePeriodEndDate && new Date(sub.gracePeriodEndDate).getTime() >= now.getTime()) {
        return 'past_due';
      }
      return 'expired';
    }
    return 'active';
  }
  return raw;
}

export function resolveEffectiveEntitlements(params: {
  companyId: string;
  subscription: TenantSubscription | null | undefined;
  plan: SubscriptionPlan | null | undefined;
  usageMeter: TenantUsageMeter | null | undefined;
  activeEmployeesCount?: number;
  inactiveEmployeesCount?: number;
  settings?: PlatformSaasSettings;
  now?: Date;
}): EntitlementSnapshot {
  const now = params.now || new Date();
  const settings = params.settings || DEFAULT_PLATFORM_SAAS_SETTINGS;
  const fallbackPlan = getSeededPlanByIdOrCode(
    params.plan?.code || params.plan?.id || params.subscription?.planId || 'plan_starter',
  );
  const plan = params.plan || fallbackPlan;
  const sub = params.subscription;

  const effectiveStatus: SubscriptionStatus = sub
    ? deriveEffectiveSubscriptionStatus(sub, now)
    : 'trial';

  const features: PlanFeatureEntitlements = {
    ...fallbackPlan.features,
    ...plan.features,
    ...(sub?.customFeatureOverrides || {}),
  };

  const effectiveMaxActiveEmployees =
    sub?.customMaxActiveEmployees !== undefined
      ? sub.customMaxActiveEmployees
      : plan.maxActiveEmployees;
  const effectiveMonthlyAiRequestsLimit =
    sub?.customMonthlyAiRequestsLimit !== undefined && sub.customMonthlyAiRequestsLimit !== null
      ? sub.customMonthlyAiRequestsLimit
      : plan.monthlyAiRequestsLimit;
  const effectiveStorageLimitMb =
    sub?.customStorageLimitMb !== undefined && sub.customStorageLimitMb !== null
      ? sub.customStorageLimitMb
      : plan.storageLimitMb;
  const effectiveExportsLimit = plan.monthlyExportsLimit;
  const effectiveMonthlyApiRequestsLimit =
    sub?.customMonthlyApiRequestsLimit !== undefined && sub.customMonthlyApiRequestsLimit !== null
      ? sub.customMonthlyApiRequestsLimit
      : plan.monthlyApiRequestsLimit ?? fallbackPlan.monthlyApiRequestsLimit ?? 0;
  const effectiveMaxWebhooksLimit =
    plan.maxWebhooksLimit ?? fallbackPlan.maxWebhooksLimit ?? (features.webhooksEnabled ? 10 : 0);
  const effectiveMaxActiveIntegrationsLimit =
    plan.maxActiveIntegrationsLimit ?? fallbackPlan.maxActiveIntegrationsLimit ?? 2;

  const meter = params.usageMeter;
  const activeEmployeesCount =
    params.activeEmployeesCount ?? meter?.activeEmployeesCount ?? 0;
  const inactiveEmployeesCount =
    params.inactiveEmployeesCount ?? meter?.inactiveEmployeesCount ?? 0;
  const countedEmployees = plan.countInactiveEmployeesTowardLimit
    ? activeEmployeesCount + inactiveEmployeesCount
    : activeEmployeesCount;

  const aiRequestsCount = meter?.aiRequestsCount ?? 0;
  const cvParsingCount = meter?.cvParsingCount ?? 0;
  const aiEvalJobCount = meter?.aiEvalJobCount ?? 0;
  const aiDevelopmentCount = meter?.aiDevelopmentCount ?? 0;
  const aiCopilotCount = meter?.aiCopilotCount ?? 0;
  const storageUsedMb = Number((((meter?.storageUsedBytes ?? 0) / (1024 * 1024))).toFixed(2));
  const exportsCount = meter?.exportsCount ?? 0;
  const apiRequestsCount = meter?.apiRequestsCount ?? 0;
  const webhookDeliveriesCount = meter?.webhookDeliveriesCount ?? 0;
  const importJobsCount = meter?.importJobsCount ?? 0;

  const activeEmployeesPercent =
    effectiveMaxActiveEmployees && effectiveMaxActiveEmployees > 0
      ? Number(((countedEmployees / effectiveMaxActiveEmployees) * 100).toFixed(1))
      : null;
  const aiRequestsPercent =
    effectiveMonthlyAiRequestsLimit > 0
      ? Number(((aiRequestsCount / effectiveMonthlyAiRequestsLimit) * 100).toFixed(1))
      : 0;
  const storagePercent =
    effectiveStorageLimitMb > 0
      ? Number(((storageUsedMb / effectiveStorageLimitMb) * 100).toFixed(1))
      : 0;
  const exportsPercent =
    effectiveExportsLimit > 0
      ? Number(((exportsCount / effectiveExportsLimit) * 100).toFixed(1))
      : 0;
  const apiRequestsPercent =
    effectiveMonthlyApiRequestsLimit > 0
      ? Number(((apiRequestsCount / effectiveMonthlyApiRequestsLimit) * 100).toFixed(1))
      : 0;

  const thresholds = [...(settings.usageWarningThresholds || [70, 85, 100])].sort((a, b) => b - a);
  const activeWarnings: EntitlementSnapshot['usage']['activeWarnings'] = [];
  const evalThreshold = (
    metric: 'activeEmployees' | 'aiRequests' | 'storage' | 'exports' | 'apiRequests',
    pct: number | null,
  ) => {
    if (pct === null) return;
    const hit = thresholds.find((t) => pct >= t);
    if (hit !== undefined) {
      activeWarnings.push({ metric, thresholdPercent: hit, currentPercent: pct });
    }
  };
  evalThreshold('activeEmployees', activeEmployeesPercent);
  evalThreshold('aiRequests', aiRequestsPercent);
  evalThreshold('storage', storagePercent);
  evalThreshold('exports', exportsPercent);
  if (features.apiAccess && effectiveMonthlyApiRequestsLimit > 0) {
    evalThreshold('apiRequests', apiRequestsPercent);
  }

  let accessLevel: EntitlementSnapshot['accessLevel'] = 'full';
  let isWriteAllowed = true;
  let isAiAllowed = true;
  const isExportAllowed = true; // Never delete or trap customer records on expiration
  let restrictionReason: string | undefined;
  let restrictionReasonAr: string | undefined;

  if (effectiveStatus === 'past_due') {
    accessLevel = 'grace';
    isWriteAllowed = true;
    isAiAllowed = true;
    restrictionReason =
      'Subscription payment is past due. Your workspace is currently in its grace period; please complete renewal to avoid write restrictions.';
    restrictionReasonAr =
      'دفعة الاشتراك متأخرة عن موعد الاستحقاق. مساحة العمل حالياً ضمن فترة السماح؛ يرجى استكمال التجديد لتجنب تقييد التعديلات.';
  } else if (
    effectiveStatus === 'expired' ||
    effectiveStatus === 'suspended' ||
    effectiveStatus === 'cancelled' ||
    effectiveStatus === 'pending_activation'
  ) {
    accessLevel = 'restricted_read_export';
    isWriteAllowed = false;
    isAiAllowed = false;
    if (effectiveStatus === 'pending_activation') {
      restrictionReason =
        'Subscription is pending payment verification/activation. Read access, billing portal, and data exports remain available.';
      restrictionReasonAr =
        'الاشتراك بانتظار التحقق من الدفع والتفعيل. تبقى القراءة وبوابة الفوترة وتصدير البيانات متاحة.';
    } else if (effectiveStatus === 'suspended') {
      restrictionReason =
        'Workspace subscription is suspended. Mutating actions and AI processing are paused, while data export and billing portal remain accessible.';
      restrictionReasonAr =
        'تم تعليق اشتراك المؤسسة مؤقتاً. تم إيقاف التعديلات ومعالجة الذكاء الاصطناعي، بينما يظل تصدير البيانات وبوابة الفوترة متاحين.';
    } else if (effectiveStatus === 'cancelled') {
      restrictionReason =
        'Subscription is cancelled. Employee and organizational records are preserved for read-only viewing and export.';
      restrictionReasonAr =
        'تم إلغاء الاشتراك. يتم الاحتفاظ بكافة سجلات الموظفين والمؤسسة للقراءة والتصدير دون حذف.';
    } else {
      restrictionReason =
        'Subscription or trial period has expired. All company records remain intact for read-only access and Excel export; renew to resume editing and AI features.';
      restrictionReasonAr =
        'انتهت صلاحية الاشتراك أو الفترة التجريبية. تبقى جميع سجلات الشركة محفوظة للقراءة والتصدير، ويمكنك التجديد لاستئناف التعديلات والذكاء الاصطناعي.';
    }
  }

  const expiryTarget =
    effectiveStatus === 'trial'
      ? sub?.trialEndDate || sub?.currentPeriodEnd
      : effectiveStatus === 'past_due'
        ? sub?.gracePeriodEndDate || sub?.currentPeriodEnd
        : sub?.currentPeriodEnd;

  return {
    companyId: params.companyId,
    planId: plan.id,
    planCode: plan.code,
    planName: sub?.planName || plan.name,
    planNameAr: sub?.planNameAr || plan.nameAr,
    subscriptionStatus: effectiveStatus,
    accessLevel,
    isWriteAllowed,
    isAiAllowed,
    isExportAllowed,
    effectiveMaxActiveEmployees,
    effectiveMonthlyAiRequestsLimit,
    effectiveStorageLimitMb,
    effectiveExportsLimit,
    effectiveMonthlyApiRequestsLimit,
    effectiveMaxWebhooksLimit,
    effectiveMaxActiveIntegrationsLimit,
    features,
    usage: {
      periodKey: meter?.periodKey || SAAS_CURRENT_PERIOD_KEY(now),
      activeEmployeesCount,
      inactiveEmployeesCount,
      aiRequestsCount,
      cvParsingCount,
      aiEvalJobCount,
      aiDevelopmentCount,
      aiCopilotCount,
      storageUsedMb,
      exportsCount,
      apiRequestsCount,
      webhookDeliveriesCount,
      importJobsCount,
      activeEmployeesPercent,
      aiRequestsPercent,
      storagePercent,
      exportsPercent,
      apiRequestsPercent,
      activeWarnings,
    },
    restrictionReason,
    restrictionReasonAr,
    daysUntilExpiration: calculateDaysUntil(expiryTarget, now),
  };
}

export function canPerformTenantAction(params: {
  snapshot: EntitlementSnapshot;
  actionType: 'write' | 'ai' | 'upload' | 'employee_activate' | 'export' | 'api' | 'webhook' | 'integration_write' | 'sso_config';
  requiredFeature?: SaasFeatureKey;
  requestedAdditionalActiveEmployees?: number;
  requestedAiUnits?: number;
  requestedAdditionalBytes?: number;
  requestedExports?: number;
  requestedApiUnits?: number;
  currentActiveIntegrationsCount?: number;
  currentWebhooksCount?: number;
}): { allowed: true } | { allowed: false; code: string; message: string; messageAr: string } {
  const { snapshot } = params;

  if (params.actionType === 'export') {
    if (!snapshot.isExportAllowed) {
      return {
        allowed: false,
        code: 'EXPORT_BLOCKED',
        message: 'Data export is unavailable for this account.',
        messageAr: 'تصدير البيانات غير متاح لهذا الحساب.',
      };
    }
    if (
      snapshot.accessLevel !== 'restricted_read_export' &&
      !snapshot.features.excelExports
    ) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_IN_PLAN',
        message: 'Excel exports are not enabled on your current plan.',
        messageAr: 'ميزة تصدير ملفات Excel غير مشمولة في باقتك الحالية.',
      };
    }
    const nextExports = snapshot.usage.exportsCount + (params.requestedExports || 1);
    if (
      snapshot.accessLevel !== 'restricted_read_export' &&
      snapshot.effectiveExportsLimit > 0 &&
      nextExports > snapshot.effectiveExportsLimit
    ) {
      return {
        allowed: false,
        code: 'EXPORT_QUOTA_EXCEEDED',
        message: `Monthly export quota reached (${snapshot.usage.exportsCount}/${snapshot.effectiveExportsLimit}).`,
        messageAr: `تم بلوغ الحد الشهري لعمليات التصدير (${snapshot.usage.exportsCount}/${snapshot.effectiveExportsLimit}).`,
      };
    }
    return { allowed: true };
  }

  if (!snapshot.isWriteAllowed) {
    return {
      allowed: false,
      code: 'SUBSCRIPTION_RESTRICTED',
      message:
        snapshot.restrictionReason ||
        'Subscription is restricted. Renew or verify payment to resume this action.',
      messageAr:
        snapshot.restrictionReasonAr ||
        'الاشتراك مقيد حالياً. يرجى التجديد أو التحقق من الدفع لاستئناف هذا الإجراء.',
    };
  }

  if (params.requiredFeature && !snapshot.features[params.requiredFeature]) {
    return {
      allowed: false,
      code: 'FEATURE_NOT_IN_PLAN',
      message: `Your current plan (${snapshot.planName}) does not include ${params.requiredFeature}. Upgrade in Subscription & Billing to unlock it.`,
      messageAr: `باقتك الحالية (${snapshot.planNameAr || snapshot.planName}) لا تشمل هذه الميزة. قم بالترقية من بوابة الاشتراك والفوترة.`,
    };
  }

  if (params.actionType === 'ai') {
    if (!snapshot.isAiAllowed) {
      return {
        allowed: false,
        code: 'AI_RESTRICTED',
        message: 'AI processing is restricted until subscription is active.',
        messageAr: 'معالجة الذكاء الاصطناعي مقيدة حتى يتم تفعيل الاشتراك.',
      };
    }
    const nextAi = snapshot.usage.aiRequestsCount + (params.requestedAiUnits || 1);
    if (
      snapshot.effectiveMonthlyAiRequestsLimit > 0 &&
      nextAi > snapshot.effectiveMonthlyAiRequestsLimit
    ) {
      return {
        allowed: false,
        code: 'AI_QUOTA_EXCEEDED',
        message: `Monthly AI request limit reached (${snapshot.usage.aiRequestsCount}/${snapshot.effectiveMonthlyAiRequestsLimit}). Upgrade your plan or contact Platform Billing.`,
        messageAr: `تم استهلاك الحد الشهري لطلبات الذكاء الاصطناعي (${snapshot.usage.aiRequestsCount}/${snapshot.effectiveMonthlyAiRequestsLimit}).`,
      };
    }
  }

  if (params.actionType === 'upload') {
    const nextMb =
      snapshot.usage.storageUsedMb + (params.requestedAdditionalBytes || 0) / (1024 * 1024);
    if (snapshot.effectiveStorageLimitMb > 0 && nextMb > snapshot.effectiveStorageLimitMb) {
      return {
        allowed: false,
        code: 'STORAGE_QUOTA_EXCEEDED',
        message: `Storage limit exceeded (${snapshot.usage.storageUsedMb} MB / ${snapshot.effectiveStorageLimitMb} MB).`,
        messageAr: `تم تجاوز سعة التخزين المتاحة (${snapshot.usage.storageUsedMb} ميجابايت / ${snapshot.effectiveStorageLimitMb} ميجابايت).`,
      };
    }
  }

  if (params.actionType === 'employee_activate') {
    const limit = snapshot.effectiveMaxActiveEmployees;
    const requestedAdd = params.requestedAdditionalActiveEmployees ?? 1;
    if (limit !== null && snapshot.usage.activeEmployeesCount + requestedAdd > limit) {
      return {
        allowed: false,
        code: 'EMPLOYEE_CAPACITY_EXCEEDED',
        message: `Active employee limit reached (${snapshot.usage.activeEmployeesCount}/${limit}). Archive inactive employees or upgrade your plan.`,
        messageAr: `تم بلوغ الحد الأقصى للموظفين النشطين (${snapshot.usage.activeEmployeesCount}/${limit}). قم بأرشفة غير النشطين أو ترقية الباقة.`,
      };
    }
  }

  if (params.actionType === 'api') {
    if (!snapshot.features.apiAccess) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_IN_PLAN',
        message: `Public API access is not enabled on ${snapshot.planName}. Upgrade to Professional or Enterprise.`,
        messageAr: `الوصول إلى واجهة البرمجة العامة API غير مشمول في باقة ${snapshot.planNameAr || snapshot.planName}. يرجى الترقية إلى الباقة الاحترافية أو باقة المؤسسات.`,
      };
    }
    const nextApi = snapshot.usage.apiRequestsCount + (params.requestedApiUnits || 1);
    if (
      snapshot.effectiveMonthlyApiRequestsLimit > 0 &&
      nextApi > snapshot.effectiveMonthlyApiRequestsLimit
    ) {
      return {
        allowed: false,
        code: 'API_QUOTA_EXCEEDED',
        message: `Monthly API request limit reached (${snapshot.usage.apiRequestsCount}/${snapshot.effectiveMonthlyApiRequestsLimit}).`,
        messageAr: `تم بلوغ الحد الشهري لطلبات واجهة البرمجة API (${snapshot.usage.apiRequestsCount}/${snapshot.effectiveMonthlyApiRequestsLimit}).`,
      };
    }
  }

  if (params.actionType === 'webhook') {
    if (!snapshot.features.webhooksEnabled && !snapshot.features.apiAccess) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_IN_PLAN',
        message: `Outbound webhooks require Professional or Enterprise plans.`,
        messageAr: `تتطلب خطافات الويب (Webhooks) الباقة الاحترافية أو باقة المؤسسات.`,
      };
    }
    if (
      params.currentWebhooksCount !== undefined &&
      snapshot.effectiveMaxWebhooksLimit > 0 &&
      params.currentWebhooksCount >= snapshot.effectiveMaxWebhooksLimit
    ) {
      return {
        allowed: false,
        code: 'WEBHOOK_LIMIT_EXCEEDED',
        message: `Webhook endpoint limit reached (${params.currentWebhooksCount}/${snapshot.effectiveMaxWebhooksLimit}).`,
        messageAr: `تم بلوغ الحد الأقصى لنقاط نهاية Webhooks (${params.currentWebhooksCount}/${snapshot.effectiveMaxWebhooksLimit}).`,
      };
    }
  }

  if (params.actionType === 'integration_write') {
    if (
      params.currentActiveIntegrationsCount !== undefined &&
      snapshot.effectiveMaxActiveIntegrationsLimit > 0 &&
      params.currentActiveIntegrationsCount >= snapshot.effectiveMaxActiveIntegrationsLimit
    ) {
      return {
        allowed: false,
        code: 'INTEGRATION_LIMIT_EXCEEDED',
        message: `Active integration connector limit reached (${params.currentActiveIntegrationsCount}/${snapshot.effectiveMaxActiveIntegrationsLimit}).`,
        messageAr: `تم بلوغ الحد الأقصى للتكاملات النشطة (${params.currentActiveIntegrationsCount}/${snapshot.effectiveMaxActiveIntegrationsLimit}).`,
      };
    }
  }

  if (params.actionType === 'sso_config') {
    if (!snapshot.features.enterpriseSso && !snapshot.features.customIntegrations) {
      return {
        allowed: false,
        code: 'FEATURE_NOT_IN_PLAN',
        message: `Enterprise SSO (OIDC / SAML 2.0) requires an Enterprise plan or custom override.`,
        messageAr: `يتطلب الدخول المؤسسي الموحد SSO (OIDC / SAML 2.0) باقة المؤسسات الكبرى أو صلاحية مخصصة.`,
      };
    }
  }

  return { allowed: true };
}

export function calculateInvoiceTotals(params: {
  lineItems: BillingInvoiceLineItem[];
  discountAmount?: number;
  taxEnabled?: boolean;
  taxRatePercent?: number;
}): {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  const subtotal = Number(
    params.lineItems
      .reduce((acc, item) => acc + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0)
      .toFixed(2),
  );
  const discountAmount = Number(
    Math.min(Math.max(0, Number(params.discountAmount || 0)), subtotal).toFixed(2),
  );
  const taxableAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));
  const rate =
    params.taxEnabled && Number.isFinite(Number(params.taxRatePercent))
      ? Math.max(0, Number(params.taxRatePercent))
      : 0;
  const taxAmount = Number(((taxableAmount * rate) / 100).toFixed(2));
  const totalAmount = Number((taxableAmount + taxAmount).toFixed(2));
  return { subtotal, discountAmount, taxableAmount, taxAmount, totalAmount };
}

export function calculatePlanProration(params: {
  currentUnitPrice: number;
  newUnitPrice: number;
  totalPeriodDays: number;
  remainingDays: number;
}): {
  creditUnused: number;
  newPeriodCharge: number;
  netAdjustment: number;
} {
  const totalDays = Math.max(1, Math.round(params.totalPeriodDays));
  const remaining = Math.min(totalDays, Math.max(0, Math.round(params.remainingDays)));
  const ratio = remaining / totalDays;
  const creditUnused = Number((Math.max(0, params.currentUnitPrice) * ratio).toFixed(2));
  const newPeriodCharge = Number((Math.max(0, params.newUnitPrice) * ratio).toFixed(2));
  const netAdjustment = Number((newPeriodCharge - creditUnused).toFixed(2));
  return { creditUnused, newPeriodCharge, netAdjustment };
}

export function computeMonthlyNormalizedPrice(sub: TenantSubscription): number {
  const base =
    sub.customAgreementPrice !== undefined && sub.customAgreementPrice !== null
      ? Number(sub.customAgreementPrice)
      : Number(sub.unitPrice || 0);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (sub.billingInterval === 'annual') {
    return Number((base / 12).toFixed(2));
  }
  return Number(base.toFixed(2));
}

export function computePlatformExecutiveMetrics(params: {
  companies: Company[];
  subscriptions: TenantSubscription[];
  plans: SubscriptionPlan[];
  usageMeters: TenantUsageMeter[];
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
  requests: SubscriptionRequestRecord[];
  now?: Date;
}): PlatformExecutiveMetrics {
  const now = params.now || new Date();

  // Strictly exclude DEMO records from LIVE platform executive metrics
  const liveCompanies = params.companies.filter((c) => !c.isDemo);
  const liveCompanyIds = new Set(liveCompanies.map((c) => c.id));
  const liveSubs = params.subscriptions.filter((s) => liveCompanyIds.has(s.companyId));
  const subMap = new Map(liveSubs.map((s) => [s.companyId, s]));

  let activeSubscriptions = 0;
  let trialCompanies = 0;
  let pastDueCompanies = 0;
  let suspendedCompanies = 0;
  let cancelledCompanies = 0;
  let expiredCompanies = 0;
  let pendingActivationCompanies = 0;
  let approachingRenewalCount = 0;

  const verifiedLiveMrrByCurrency: Record<string, number> = {};
  const manualMrrByCurrency: Record<string, number> = {};
  const verifiedLiveAndManualMrrByCurrency: Record<string, number> = {};
  const estimatedArrByCurrency: Record<string, number> = {};
  const planCounts = new Map<string, { planId: string; planCode: string; planName: string; count: number }>();

  for (const plan of params.plans) {
    planCounts.set(plan.id, {
      planId: plan.id,
      planCode: plan.code,
      planName: plan.name,
      count: 0,
    });
  }

  for (const company of liveCompanies) {
    const sub = subMap.get(company.id);
    if (!sub) {
      trialCompanies += 1;
      continue;
    }
    const effStatus = deriveEffectiveSubscriptionStatus(sub, now);
    if (effStatus === 'active') activeSubscriptions += 1;
    else if (effStatus === 'trial') trialCompanies += 1;
    else if (effStatus === 'past_due') pastDueCompanies += 1;
    else if (effStatus === 'suspended') suspendedCompanies += 1;
    else if (effStatus === 'cancelled') cancelledCompanies += 1;
    else if (effStatus === 'expired') expiredCompanies += 1;
    else if (effStatus === 'pending_activation') pendingActivationCompanies += 1;

    const daysToEnd = calculateDaysUntil(sub.renewalDate || sub.currentPeriodEnd, now);
    if (
      daysToEnd !== null &&
      daysToEnd >= 0 &&
      daysToEnd <= 14 &&
      (effStatus === 'active' || effStatus === 'trial' || effStatus === 'past_due')
    ) {
      approachingRenewalCount += 1;
    }

    const bucket = planCounts.get(sub.planId) || {
      planId: sub.planId,
      planCode: sub.planCode,
      planName: sub.planName,
      count: 0,
    };
    bucket.count += 1;
    planCounts.set(sub.planId, bucket);

    // MRR strictly includes active paid subscriptions (excludes trials, unpaid pending_activation, cancelled, suspended, expired)
    if (effStatus === 'active') {
      const mrr = computeMonthlyNormalizedPrice(sub);
      const cur = (sub.currency || 'USD').toUpperCase();
      if (sub.paymentMode === 'verified_live') {
        verifiedLiveMrrByCurrency[cur] = Number(
          ((verifiedLiveMrrByCurrency[cur] || 0) + mrr).toFixed(2),
        );
      } else if (sub.paymentMode === 'manual') {
        manualMrrByCurrency[cur] = Number(((manualMrrByCurrency[cur] || 0) + mrr).toFixed(2));
      }
      if (sub.paymentMode === 'verified_live' || sub.paymentMode === 'manual') {
        verifiedLiveAndManualMrrByCurrency[cur] = Number(
          ((verifiedLiveAndManualMrrByCurrency[cur] || 0) + mrr).toFixed(2),
        );
      }
    }
  }

  for (const [cur, mrr] of Object.entries(verifiedLiveAndManualMrrByCurrency)) {
    estimatedArrByCurrency[cur] = Number((mrr * 12).toFixed(2));
  }

  const currentPeriodKey = SAAS_CURRENT_PERIOD_KEY(now);
  const liveMeters = params.usageMeters.filter(
    (m) => !m.isDemo && liveCompanyIds.has(m.companyId) && m.periodKey === currentPeriodKey,
  );

  let totalActiveEmployeesCrossTenant = 0;
  let totalEmployeesCrossTenant = 0;
  let crossTenantAiRequestsThisMonth = 0;
  let crossTenantStorageUsedBytes = 0;
  for (const m of liveMeters) {
    totalActiveEmployeesCrossTenant += Number(m.activeEmployeesCount || 0);
    totalEmployeesCrossTenant +=
      Number(m.activeEmployeesCount || 0) + Number(m.inactiveEmployeesCount || 0);
    crossTenantAiRequestsThisMonth += Number(m.aiRequestsCount || 0);
    crossTenantStorageUsedBytes += Number(m.storageUsedBytes || 0);
  }

  const liveInvoices = params.invoices.filter(
    (inv) => !inv.isDemo && liveCompanyIds.has(inv.companyId),
  );
  const outstandingInvoiceAmountByCurrency: Record<string, number> = {};
  let overdueInvoicesCount = 0;
  const todayIso = now.toISOString().slice(0, 10);

  for (const inv of liveInvoices) {
    if (inv.documentType === 'invoice' && (inv.status === 'issued' || inv.status === 'overdue')) {
      const cur = (inv.currency || 'USD').toUpperCase();
      outstandingInvoiceAmountByCurrency[cur] = Number(
        ((outstandingInvoiceAmountByCurrency[cur] || 0) + Number(inv.totalAmount || 0)).toFixed(2),
      );
      if (inv.status === 'overdue' || (inv.dueDate && inv.dueDate < todayIso)) {
        overdueInvoicesCount += 1;
      }
    }
  }

  const livePayments = params.payments.filter(
    (p) => !p.isDemo && liveCompanyIds.has(p.companyId),
  );
  const failedPaymentsCount = livePayments.filter((p) => p.status === 'failed').length;

  const pendingRequestsCount = params.requests.filter(
    (r) => liveCompanyIds.has(r.companyId) && r.status === 'pending',
  ).length;

  // Build 6-month registration vs activation trend
  const monthBuckets: Array<{ month: string; registrations: number; activations: number }> = [];
  for (let i = 5; i >= 0; i -= 1) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    monthBuckets.push({
      month: `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`,
      registrations: 0,
      activations: 0,
    });
  }
  const monthIndex = new Map(monthBuckets.map((b) => [b.month, b]));

  for (const c of liveCompanies) {
    const createdStr =
      typeof c.createdAt === 'string'
        ? c.createdAt
        : (c.createdAt as { toDate?: () => Date } | undefined)?.toDate?.().toISOString?.() || '';
    const mKey = createdStr.slice(0, 7);
    const bucket = monthIndex.get(mKey);
    if (bucket) bucket.registrations += 1;
  }
  for (const sub of liveSubs) {
    if (sub.status === 'active' || sub.status === 'past_due') {
      const mKey = String(sub.currentPeriodStart || '').slice(0, 7);
      const bucket = monthIndex.get(mKey);
      if (bucket) bucket.activations += 1;
    }
  }

  return {
    totalCompanies: liveCompanies.length,
    activeSubscriptions,
    trialCompanies,
    pastDueCompanies,
    suspendedCompanies,
    cancelledCompanies,
    expiredCompanies,
    pendingActivationCompanies,
    approachingRenewalCount,
    totalActiveEmployeesCrossTenant,
    totalEmployeesCrossTenant,
    verifiedLiveAndManualMrrByCurrency,
    verifiedLiveMrrByCurrency,
    manualMrrByCurrency,
    estimatedArrByCurrency,
    outstandingInvoiceAmountByCurrency,
    overdueInvoicesCount,
    failedPaymentsCount,
    pendingRequestsCount,
    planDistribution: Array.from(planCounts.values()),
    monthlyRegistrationTrend: monthBuckets,
    crossTenantAiRequestsThisMonth,
    crossTenantStorageUsedMb: Number((crossTenantStorageUsedBytes / (1024 * 1024)).toFixed(2)),
  };
}

export function getMetricLimitAndPercent(
  snapshot: EntitlementSnapshot,
  metric: MeterMetricKey | 'activeEmployees',
): { used: number; limit: number | null; percent: number | null } {
  if (metric === 'activeEmployees') {
    return {
      used: snapshot.usage.activeEmployeesCount,
      limit: snapshot.effectiveMaxActiveEmployees,
      percent: snapshot.usage.activeEmployeesPercent,
    };
  }
  if (metric === 'storageUsedBytes') {
    return {
      used: snapshot.usage.storageUsedMb,
      limit: snapshot.effectiveStorageLimitMb,
      percent: snapshot.usage.storagePercent,
    };
  }
  if (metric === 'exportsCount') {
    return {
      used: snapshot.usage.exportsCount,
      limit: snapshot.effectiveExportsLimit,
      percent: snapshot.usage.exportsPercent,
    };
  }
  return {
    used: snapshot.usage.aiRequestsCount,
    limit: snapshot.effectiveMonthlyAiRequestsLimit,
    percent: snapshot.usage.aiRequestsPercent,
  };
}

// =========================================================
// Isolated Demo Mode Dataset (isDemo: true — NEVER included in LIVE KPIs)
// =========================================================
export function buildIsolatedSaasDemoDataset(): {
  companies: Company[];
  subscriptions: TenantSubscription[];
  usageMeters: TenantUsageMeter[];
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
  requests: SubscriptionRequestRecord[];
} {
  const now = new Date();
  const periodKey = SAAS_CURRENT_PERIOD_KEY(now);
  const startIso = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const endIso = addDaysIso(startIso, 30);
  const prevMonthIso = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 12),
  ).toISOString();

  const companies: Company[] = [
    {
      id: 'demo_co_horizon',
      name: 'Horizon Logistics Group (Demo)',
      nameAr: 'مجموعة أفق للخدمات اللوجستية (تجريبي)',
      emailDomain: 'horizon-demo.example',
      country: 'Jordan',
      industry: 'trade',
      size: '251-500',
      subscriptionTier: 'professional',
      ownerId: 'demo_owner_1',
      status: 'active',
      onboardingCompleted: true,
      isDemo: true,
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
    {
      id: 'demo_co_noor',
      name: 'Noor FinTech Ventures (Demo)',
      nameAr: 'نور للتقنية المالية (تجريبي)',
      emailDomain: 'noor-demo.example',
      country: 'Saudi Arabia',
      industry: 'finance',
      size: '101-250',
      subscriptionTier: 'business',
      ownerId: 'demo_owner_2',
      status: 'active',
      onboardingCompleted: true,
      isDemo: true,
      createdAt: startIso,
      updatedAt: startIso,
    },
    {
      id: 'demo_co_atlas',
      name: 'Atlas Healthcare Network (Demo)',
      nameAr: 'شبكة أطلس للرعاية الصحية (تجريبي)',
      emailDomain: 'atlas-demo.example',
      country: 'UAE',
      industry: 'healthcare',
      size: '501-1000',
      subscriptionTier: 'enterprise',
      ownerId: 'demo_owner_3',
      status: 'active',
      onboardingCompleted: true,
      isDemo: true,
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
  ];

  const subscriptions: TenantSubscription[] = [
    {
      companyId: 'demo_co_horizon',
      planId: 'plan_professional',
      planCode: 'PROFESSIONAL',
      planName: 'Professional',
      planNameAr: 'الباقة الاحترافية',
      status: 'active',
      billingInterval: 'monthly',
      currency: 'USD',
      unitPrice: 449,
      currentPeriodStart: startIso,
      currentPeriodEnd: endIso,
      renewalDate: endIso,
      cancelAtPeriodEnd: false,
      billingContactName: 'Tariq Haddad',
      billingContactEmail: 'finance@horizon-demo.example',
      autoRenew: true,
      paymentMode: 'manual',
      updatedBy: 'demo_system',
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
    {
      companyId: 'demo_co_noor',
      planId: 'plan_business',
      planCode: 'BUSINESS',
      planName: 'Business',
      planNameAr: 'باقة الأعمال',
      status: 'past_due',
      billingInterval: 'monthly',
      currency: 'USD',
      unitPrice: 199,
      currentPeriodStart: prevMonthIso,
      currentPeriodEnd: addDaysIso(now.toISOString(), -2),
      gracePeriodEndDate: addDaysIso(now.toISOString(), 5),
      renewalDate: addDaysIso(now.toISOString(), 5),
      cancelAtPeriodEnd: false,
      billingContactName: 'Lama Al-Otaibi',
      billingContactEmail: 'accounts@noor-demo.example',
      autoRenew: true,
      paymentMode: 'manual',
      updatedBy: 'demo_system',
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
    {
      companyId: 'demo_co_atlas',
      planId: 'plan_enterprise',
      planCode: 'ENTERPRISE',
      planName: 'Enterprise',
      planNameAr: 'باقة المؤسسات الكبرى',
      status: 'active',
      billingInterval: 'annual',
      currency: 'USD',
      unitPrice: 9990,
      customAgreementPrice: 11400,
      customMaxActiveEmployees: 1200,
      customContractNotes: 'Demo enterprise annual SLA contract',
      currentPeriodStart: prevMonthIso,
      currentPeriodEnd: addDaysIso(prevMonthIso, 365),
      renewalDate: addDaysIso(prevMonthIso, 365),
      cancelAtPeriodEnd: false,
      billingContactName: 'Rami Mansour',
      billingContactEmail: 'procurement@atlas-demo.example',
      autoRenew: true,
      paymentMode: 'manual',
      updatedBy: 'demo_system',
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
  ];

  const usageMeters: TenantUsageMeter[] = [
    {
      id: `demo_co_horizon_${periodKey}`,
      companyId: 'demo_co_horizon',
      periodKey,
      activeEmployeesCount: 214,
      inactiveEmployeesCount: 18,
      aiRequestsCount: 642,
      cvParsingCount: 180,
      aiEvalJobCount: 210,
      aiDevelopmentCount: 140,
      aiCopilotCount: 112,
      storageUsedBytes: 420 * 1024 * 1024,
      exportsCount: 44,
      warnedThresholds: [70],
      isDemo: true,
      updatedAt: now.toISOString(),
    },
    {
      id: `demo_co_noor_${periodKey}`,
      companyId: 'demo_co_noor',
      periodKey,
      activeEmployeesCount: 88,
      inactiveEmployeesCount: 6,
      aiRequestsCount: 430,
      cvParsingCount: 90,
      aiEvalJobCount: 120,
      aiDevelopmentCount: 110,
      aiCopilotCount: 110,
      storageUsedBytes: 910 * 1024 * 1024,
      exportsCount: 28,
      warnedThresholds: [85],
      isDemo: true,
      updatedAt: now.toISOString(),
    },
    {
      id: `demo_co_atlas_${periodKey}`,
      companyId: 'demo_co_atlas',
      periodKey,
      activeEmployeesCount: 740,
      inactiveEmployeesCount: 42,
      aiRequestsCount: 2150,
      cvParsingCount: 540,
      aiEvalJobCount: 680,
      aiDevelopmentCount: 500,
      aiCopilotCount: 430,
      storageUsedBytes: 3400 * 1024 * 1024,
      exportsCount: 195,
      warnedThresholds: [],
      isDemo: true,
      updatedAt: now.toISOString(),
    },
  ];

  const invoices: BillingInvoice[] = [
    {
      id: 'demo_inv_1001',
      invoiceNumber: 'TP-DEMO-1001',
      documentType: 'invoice',
      companyId: 'demo_co_horizon',
      companyName: 'Horizon Logistics Group (Demo)',
      companyNameAr: 'مجموعة أفق للخدمات اللوجستية (تجريبي)',
      billingEmail: 'finance@horizon-demo.example',
      subscriptionPlanId: 'plan_professional',
      planName: 'Professional',
      planNameAr: 'الباقة الاحترافية',
      billingInterval: 'monthly',
      periodStart: startIso.slice(0, 10),
      periodEnd: endIso.slice(0, 10),
      issueDate: startIso.slice(0, 10),
      dueDate: addDaysIso(startIso, 7).slice(0, 10),
      lineItems: [
        {
          description: 'TalentPulse Professional Monthly Subscription',
          descriptionAr: 'اشتراك نبض المواهب الشهري — الباقة الاحترافية',
          quantity: 1,
          unitPrice: 449,
          amount: 449,
        },
      ],
      subtotal: 449,
      discountAmount: 0,
      taxRatePercent: 0,
      taxLabel: 'Tax',
      taxAmount: 0,
      totalAmount: 449,
      currency: 'USD',
      status: 'paid',
      paymentMode: 'manual',
      paymentProvider: 'manual',
      paymentReference: 'WIRE-DEMO-88412',
      isDemo: true,
      createdBy: 'demo_system',
      createdAt: startIso,
      updatedAt: startIso,
    },
    {
      id: 'demo_inv_1002',
      invoiceNumber: 'TP-DEMO-1002',
      documentType: 'invoice',
      companyId: 'demo_co_noor',
      companyName: 'Noor FinTech Ventures (Demo)',
      companyNameAr: 'نور للتقنية المالية (تجريبي)',
      billingEmail: 'accounts@noor-demo.example',
      subscriptionPlanId: 'plan_business',
      planName: 'Business',
      planNameAr: 'باقة الأعمال',
      billingInterval: 'monthly',
      periodStart: prevMonthIso.slice(0, 10),
      periodEnd: startIso.slice(0, 10),
      issueDate: prevMonthIso.slice(0, 10),
      dueDate: addDaysIso(now.toISOString(), -2).slice(0, 10),
      lineItems: [
        {
          description: 'TalentPulse Business Monthly Renewal',
          descriptionAr: 'تجديد نبض المواهب الشهري — باقة الأعمال',
          quantity: 1,
          unitPrice: 199,
          amount: 199,
        },
      ],
      subtotal: 199,
      discountAmount: 0,
      taxRatePercent: 0,
      taxLabel: 'Tax',
      taxAmount: 0,
      totalAmount: 199,
      currency: 'USD',
      status: 'overdue',
      paymentMode: 'manual',
      paymentProvider: 'manual',
      isDemo: true,
      createdBy: 'demo_system',
      createdAt: prevMonthIso,
      updatedAt: startIso,
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 'demo_pay_1001',
      companyId: 'demo_co_horizon',
      companyName: 'Horizon Logistics Group (Demo)',
      invoiceId: 'demo_inv_1001',
      invoiceNumber: 'TP-DEMO-1001',
      amount: 449,
      currency: 'USD',
      paymentDate: startIso.slice(0, 10),
      paymentMethod: 'bank_transfer',
      paymentMode: 'manual',
      provider: 'manual',
      referenceNumber: 'WIRE-DEMO-88412',
      status: 'verified',
      verifiedBy: 'demo_system',
      verifiedByName: 'Demo Finance Admin',
      verifiedAt: startIso,
      isDemo: true,
      createdBy: 'demo_system',
      createdAt: startIso,
      updatedAt: startIso,
    },
  ];

  const requests: SubscriptionRequestRecord[] = [
    {
      id: 'demo_req_1001',
      companyId: 'demo_co_noor',
      companyName: 'Noor FinTech Ventures (Demo)',
      requestedByUid: 'demo_owner_2',
      requestedByName: 'Lama Al-Otaibi',
      requestType: 'upgrade',
      currentPlanId: 'plan_business',
      targetPlanId: 'plan_professional',
      targetBillingInterval: 'annual',
      reason: 'Expanding engineering & operations teams across Riyadh.',
      status: 'pending',
      createdAt: startIso,
      updatedAt: startIso,
    },
  ];

  return { companies, subscriptions, usageMeters, invoices, payments, requests };
}
