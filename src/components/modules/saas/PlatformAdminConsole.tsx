import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  FlaskConical,
  Globe,
  KeyRound,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Webhook,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  bootstrapPlatformOwner,
  createBillingInvoice,
  fetchPlatformMonitoring,
  fetchPlatformOverview,
  fetchScopedDiagnostics,
  grantSupportAccess,
  recordManualPayment,
  refundBillingInvoice,
  reviewSubscriptionRequest,
  revokeSupportAccessAsPlatform,
  runSubscriptionBackfillMigration,
  seedDefaultPlans,
  testSignedWebhook,
  updatePlatformSaasSettings,
  updateTenantSubscriptionAsPlatform,
  upsertPlatformAdminUser,
  upsertSubscriptionPlan,
  verifyPaymentRecord,
  type PlatformMonitoringResponse,
  type PlatformOverviewResponse,
} from '@/src/services/saasService';
import {
  PLATFORM_ADMIN_ROLES,
  type BillingInterval,
  type BillingInvoice,
  type PaymentMode,
  type PaymentProviderId,
  type PaymentRecord,
  type PlanFeatureEntitlements,
  type PlatformAdminRole,
  type PlatformSaasSettings,
  type SaasFeatureKey,
  type SubscriptionPlan,
  type SubscriptionStatus,
  type TenantSubscription,
} from '@/src/types/domain';
import {
  DEFAULT_PLATFORM_SAAS_SETTINGS,
  SAAS_CURRENT_PERIOD_KEY,
  SEEDED_SUBSCRIPTION_PLANS,
  buildIsolatedSaasDemoDataset,
  computePlatformExecutiveMetrics,
} from '@/src/utils/saasEngine';
import { exportSaasFinancialReportToExcel } from '@/src/utils/excelExport';
import { InvoicePrintDialog } from '@/src/components/modules/saas/InvoicePrintDialog';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Textarea } from '@/src/components/ui/textarea';

interface PlatformAdminConsoleProps {
  onExitConsole: () => void;
}

const FEATURE_KEYS: SaasFeatureKey[] = [
  'aiCopilot',
  'aiGeneration',
  'cvParsing',
  'talentIntelligence',
  'successionPlanning',
  'advancedReports',
  'excelExports',
  'apiAccess',
  'customIntegrations',
  'webhooksEnabled',
  'hrisErpLmsConnectors',
  'enterpriseSso',
];

const FEATURE_LABELS: Record<SaasFeatureKey, { en: string; ar: string }> = {
  aiCopilot: { en: 'AI HR Copilot', ar: 'مساعد الموارد البشرية الذكي' },
  aiGeneration: { en: 'AI Content & JD Generation', ar: 'التوليد الذكي للأوصاف والتقييمات' },
  cvParsing: { en: 'AI CV Parsing & Matching', ar: 'تحليل ومطابقة السير الذاتية' },
  talentIntelligence: { en: 'Talent & Retention Intelligence', ar: 'ذكاء المواهب والاحتفاظ' },
  successionPlanning: { en: 'Succession Planning', ar: 'تخطيط التعاقب الوظيفي' },
  advancedReports: { en: 'Briefings & Automation', ar: 'الموجزات التنفيذية والأتمتة' },
  excelExports: { en: 'Excel Exports', ar: 'تصدير ملفات Excel' },
  apiAccess: { en: 'API Access', ar: 'الوصول البرمجي API' },
  customIntegrations: { en: 'Custom Integrations', ar: 'تكاملات مخصصة' },
  webhooksEnabled: { en: 'Webhooks', ar: 'خطافات الويب Webhooks' },
  hrisErpLmsConnectors: { en: 'HRIS/ERP/LMS Connectors', ar: 'موصلات HRIS و ERP و LMS' },
  enterpriseSso: { en: 'Enterprise SSO', ar: 'الدخول الموحد المؤسسي SSO' },
};

const SUB_STATUS_OPTIONS: SubscriptionStatus[] = [
  'trial',
  'active',
  'past_due',
  'pending_activation',
  'suspended',
  'expired',
  'cancelled',
];

function formatMoneyMap(map: Record<string, number>): string {
  const entries = Object.entries(map);
  if (entries.length === 0) return '0.00 USD';
  return entries.map(([c, v]) => `${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c}`).join(' · ');
}

function statusBadgeVariant(status: SubscriptionStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'active') return 'default';
  if (status === 'suspended' || status === 'expired' || status === 'cancelled') return 'destructive';
  return 'secondary';
}

export function PlatformAdminConsole({ onExitConsole }: PlatformAdminConsoleProps) {
  const { firebaseUser, userProfile, platformSession, refreshPlatformSession } = useAuth();
  const { locale, toggleLocale, dir } = useLocale();
  const isAr = locale === 'ar';

  const [overview, setOverview] = useState<PlatformOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [monitoringData, setMonitoringData] = useState<PlatformMonitoringResponse | null>(null);
  const [monitoringLoading, setMonitoringLoading] = useState(false);
  const [dataMode, setDataMode] = useState<'live' | 'demo'>('live');
  const [activeTab, setActiveTab] = useState('overview');

  // Bootstrap Owner state
  const [bootstrapName, setBootstrapName] = useState(
    userProfile?.displayName || firebaseUser?.displayName || 'Platform Owner',
  );
  const [bootstrapping, setBootstrapping] = useState(false);

  // Executive & Tenant Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlanId, setFilterPlanId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCountry, setFilterCountry] = useState<string>('all');
  const [filterIndustry, setFilterIndustry] = useState<string>('all');
  const [filterInterval, setFilterInterval] = useState<string>('all');

  // Backfill state
  const [backfillResult, setBackfillResult] = useState<{
    scannedCount: number;
    backfilledCount: number;
    skippedExistingCount: number;
  } | null>(null);
  const [runningBackfill, setRunningBackfill] = useState(false);

  // Edit Subscription / Enterprise Custom Contract Dialog
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [subPlanId, setSubPlanId] = useState('plan_starter');
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>('active');
  const [subInterval, setSubInterval] = useState<BillingInterval>('monthly');
  const [subCurrency, setSubCurrency] = useState('USD');
  const [subExtendDays, setSubExtendDays] = useState<string>('');
  const [subPaymentMode, setSubPaymentMode] = useState<TenantSubscription['paymentMode']>('manual');
  const [subAutoRenew, setSubAutoRenew] = useState(true);
  const [subCustomPrice, setSubCustomPrice] = useState('');
  const [subCustomEmployees, setSubCustomEmployees] = useState('');
  const [subCustomAiLimit, setSubCustomAiLimit] = useState('');
  const [subCustomStorageMb, setSubCustomStorageMb] = useState('');
  const [subContractNotes, setSubContractNotes] = useState('');
  const [subFeatureOverrides, setSubFeatureOverrides] = useState<Partial<PlanFeatureEntitlements>>({});
  const [subSaving, setSubSaving] = useState(false);

  // Plan Editor Dialog
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [planForm, setPlanForm] = useState<{
    id: string;
    code: string;
    name: string;
    nameAr: string;
    description: string;
    descriptionAr: string;
    monthlyPrice: number;
    annualPrice: number;
    currency: string;
    maxActiveEmployees: string;
    countInactiveEmployeesTowardLimit: boolean;
    monthlyAiRequestsLimit: number;
    storageLimitMb: number;
    monthlyExportsLimit: number;
    trialEligible: boolean;
    defaultTrialDays: number;
    allowMonthly: boolean;
    allowAnnual: boolean;
    features: PlanFeatureEntitlements;
    availableForNewCustomers: boolean;
    isActive: boolean;
    isCustomEnterprise: boolean;
    sortOrder: number;
  }>({
    id: 'plan_custom',
    code: 'CUSTOM',
    name: '',
    nameAr: '',
    description: '',
    descriptionAr: '',
    monthlyPrice: 199,
    annualPrice: 1990,
    currency: 'USD',
    maxActiveEmployees: '100',
    countInactiveEmployeesTowardLimit: false,
    monthlyAiRequestsLimit: 500,
    storageLimitMb: 5120,
    monthlyExportsLimit: 200,
    trialEligible: true,
    defaultTrialDays: 21,
    allowMonthly: true,
    allowAnnual: true,
    features: { ...SEEDED_SUBSCRIPTION_PLANS[1].features },
    availableForNewCustomers: true,
    isActive: true,
    isCustomEnterprise: false,
    sortOrder: 5,
  });
  const [savingPlan, setSavingPlan] = useState(false);

  // Invoice Print & Creation / Payment / Refund Dialogs
  const [printInvoice, setPrintInvoice] = useState<BillingInvoice | null>(null);
  const [issueInvoiceOpen, setIssueInvoiceOpen] = useState(false);
  const [invCompanyId, setInvCompanyId] = useState('');
  const [invPlanId, setInvPlanId] = useState('plan_business');
  const [invInterval, setInvInterval] = useState<BillingInterval>('monthly');
  const [invCurrency, setInvCurrency] = useState('USD');
  const [invUnitAmount, setInvUnitAmount] = useState('199');
  const [invDiscount, setInvDiscount] = useState('0');
  const [invTaxEnabled, setInvTaxEnabled] = useState(false);
  const [invTaxRate, setInvTaxRate] = useState('0');
  const [invDueDate, setInvDueDate] = useState('');
  const [invProvider, setInvProvider] = useState<PaymentProviderId>('manual');
  const [invPaymentMode, setInvPaymentMode] = useState<PaymentMode>('manual');
  const [invNotes, setInvNotes] = useState('');
  const [creatingInv, setCreatingInv] = useState(false);

  const [manualPayInvoice, setManualPayInvoice] = useState<BillingInvoice | null>(null);
  const [payReference, setPayReference] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentRecord['paymentMethod']>('bank_transfer');
  const [payAmount, setPayAmount] = useState('');
  const [payVerifyNow, setPayVerifyNow] = useState(true);
  const [payNotes, setPayNotes] = useState('');
  const [recordingPay, setRecordingPay] = useState(false);

  const [refundInvoiceTarget, setRefundInvoiceTarget] = useState<BillingInvoice | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);

  // Signed Webhook Tester
  const [webhookProvider, setWebhookProvider] = useState<PaymentProviderId>('stripe');
  const [webhookEventType, setWebhookEventType] = useState('payment.succeeded');
  const [webhookSignature, setWebhookSignature] = useState('');
  const [webhookPayloadJson, setWebhookPayloadJson] = useState('{"event":"test_ping"}');
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookTestResult, setWebhookTestResult] = useState<string>('');

  // Support Access & Scoped Diagnostics
  const [supportCompanyId, setSupportCompanyId] = useState('');
  const [supportScope, setSupportScope] = useState<'read_only_diagnostics' | 'billing_support'>(
    'read_only_diagnostics',
  );
  const [supportDurationHours, setSupportDurationHours] = useState('4');
  const [supportPurpose, setSupportPurpose] = useState('');
  const [grantingSupport, setGrantingSupport] = useState(false);
  const [diagnosticsDrawerData, setDiagnosticsDrawerData] = useState<{
    companyName: string;
    payload: Awaited<ReturnType<typeof fetchScopedDiagnostics>>;
  } | null>(null);

  // Platform Staff Upsert
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffDisplayName, setStaffDisplayName] = useState('');
  const [staffRole, setStaffRole] = useState<PlatformAdminRole>('support_admin');
  const [staffActive, setStaffActive] = useState(true);
  const [savingStaff, setSavingStaff] = useState(false);
  const [auditSearch, setAuditSearch] = useState('');

  // Platform SaaS Settings Form
  const [settingsForm, setSettingsForm] = useState<PlatformSaasSettings>(DEFAULT_PLATFORM_SAAS_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!platformSession.isPlatformStaff) return;
    setLoading(true);
    try {
      const data = await fetchPlatformOverview();
      setOverview(data);
      setSettingsForm(data.settings);
      if (data.companies.length > 0 && !invCompanyId) {
        setInvCompanyId(data.companies[0].id);
        setSupportCompanyId(data.companies[0].id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load Platform Overview.');
    } finally {
      setLoading(false);
    }
  }, [platformSession.isPlatformStaff, invCompanyId]);

  const loadMonitoring = useCallback(async () => {
    if (!platformSession.isPlatformStaff || dataMode === 'demo') return;
    setMonitoringLoading(true);
    try {
      const data = await fetchPlatformMonitoring();
      setMonitoringData(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load operational monitoring.');
    } finally {
      setMonitoringLoading(false);
    }
  }, [platformSession.isPlatformStaff, dataMode]);

  useEffect(() => {
    if (platformSession.isPlatformStaff) {
      void loadOverview();
    }
  }, [platformSession.isPlatformStaff, loadOverview]);

  useEffect(() => {
    if (platformSession.isPlatformStaff && activeTab === 'monitoring' && dataMode === 'live') {
      void loadMonitoring();
    }
  }, [platformSession.isPlatformStaff, activeTab, dataMode, loadMonitoring]);

  const handleBootstrapOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBootstrapping(true);
    try {
      await bootstrapPlatformOwner(bootstrapName.trim() || undefined);
      await refreshPlatformSession();
      toast.success(
        isAr ? 'تم تهيئة مالك المنصة بنجاح.' : 'Platform Owner role initialized successfully.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bootstrap failed.');
    } finally {
      setBootstrapping(false);
    }
  };

  // Active Dataset Switch: LIVE Firestore vs strictly isolated DEMO dataset
  const demoDataset = useMemo(() => buildIsolatedSaasDemoDataset(), []);
  const activeDataset = useMemo(() => {
    const plans = overview?.plans?.length ? overview.plans : SEEDED_SUBSCRIPTION_PLANS;
    if (dataMode === 'demo') {
      const demoMetrics = computePlatformExecutiveMetrics({
        companies: [
          // Pass demo companies without isDemo marker ONLY inside isolated demo KPI calculator,
          // because computePlatformExecutiveMetrics intentionally excludes isDemo from LIVE metrics.
          ...demoDataset.companies.map((c) => ({ ...c, isDemo: false })),
        ],
        subscriptions: demoDataset.subscriptions,
        plans,
        usageMeters: demoDataset.usageMeters.map((m) => ({ ...m, isDemo: false })),
        invoices: demoDataset.invoices.map((i) => ({ ...i, isDemo: false })),
        payments: demoDataset.payments.map((p) => ({ ...p, isDemo: false })),
        requests: demoDataset.requests,
      });
      return {
        companies: demoDataset.companies,
        subscriptions: demoDataset.subscriptions,
        plans,
        usageMeters: demoDataset.usageMeters,
        invoices: demoDataset.invoices,
        payments: demoDataset.payments,
        requests: demoDataset.requests,
        metrics: demoMetrics,
      };
    }

    return {
      companies: overview?.companies || [],
      subscriptions: overview?.subscriptions || [],
      plans,
      usageMeters: overview?.usageMeters || [],
      invoices: overview?.invoices || [],
      payments: overview?.payments || [],
      requests: overview?.requests || [],
      metrics:
        overview?.metrics ||
        computePlatformExecutiveMetrics({
          companies: [],
          subscriptions: [],
          plans,
          usageMeters: [],
          invoices: [],
          payments: [],
          requests: [],
        }),
    };
  }, [dataMode, demoDataset, overview]);

  const isDemoView = dataMode === 'demo';
  const callerRole = platformSession.platformAdmin?.role;
  const canEditSubscriptions =
    !isDemoView && (callerRole === 'platform_owner' || callerRole === 'platform_admin');
  const canManageBilling =
    !isDemoView &&
    (callerRole === 'platform_owner' ||
      callerRole === 'platform_admin' ||
      callerRole === 'billing_admin');
  const canManageSupport =
    !isDemoView &&
    (callerRole === 'platform_owner' ||
      callerRole === 'platform_admin' ||
      callerRole === 'support_admin');
  const canManagePlatformSettings =
    !isDemoView && (callerRole === 'platform_owner' || callerRole === 'platform_admin');

  const currentPeriodKey = SAAS_CURRENT_PERIOD_KEY();
  const subByCompany = useMemo(
    () => new Map(activeDataset.subscriptions.map((s) => [s.companyId, s])),
    [activeDataset.subscriptions],
  );
  const meterByCompany = useMemo(
    () =>
      new Map(
        activeDataset.usageMeters
          .filter((m) => m.periodKey === currentPeriodKey)
          .map((m) => [m.companyId, m]),
      ),
    [activeDataset.usageMeters, currentPeriodKey],
  );

  const uniqueCountries = useMemo(
    () => Array.from(new Set(activeDataset.companies.map((c) => c.country).filter(Boolean))),
    [activeDataset.companies],
  );
  const uniqueIndustries = useMemo(
    () => Array.from(new Set(activeDataset.companies.map((c) => c.industry).filter(Boolean))),
    [activeDataset.companies],
  );

  const filteredCompanies = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeDataset.companies.filter((c) => {
      const sub = subByCompany.get(c.id);
      if (filterPlanId !== 'all' && sub?.planId !== filterPlanId) return false;
      if (filterStatus !== 'all' && (sub?.status || 'trial') !== filterStatus) return false;
      if (filterCountry !== 'all' && c.country !== filterCountry) return false;
      if (filterIndustry !== 'all' && c.industry !== filterIndustry) return false;
      if (filterInterval !== 'all' && (sub?.billingInterval || 'monthly') !== filterInterval) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.nameAr || ''} ${c.id} ${c.country} ${c.industry} ${sub?.billingContactEmail || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeDataset.companies,
    subByCompany,
    filterPlanId,
    filterStatus,
    filterCountry,
    filterIndustry,
    filterInterval,
    searchTerm,
  ]);

  const openEditSubscription = (companyId: string) => {
    const sub = subByCompany.get(companyId);
    setEditingCompanyId(companyId);
    setSubPlanId(sub?.planId || 'plan_starter');
    setSubStatus(sub?.status || 'trial');
    setSubInterval(sub?.billingInterval || 'monthly');
    setSubCurrency(sub?.currency || 'USD');
    setSubExtendDays('');
    setSubPaymentMode(sub?.paymentMode || 'manual');
    setSubAutoRenew(sub?.autoRenew ?? true);
    setSubCustomPrice(
      sub?.customAgreementPrice !== undefined && sub?.customAgreementPrice !== null
        ? String(sub.customAgreementPrice)
        : '',
    );
    setSubCustomEmployees(
      sub?.customMaxActiveEmployees !== undefined && sub?.customMaxActiveEmployees !== null
        ? String(sub.customMaxActiveEmployees)
        : '',
    );
    setSubCustomAiLimit(
      sub?.customMonthlyAiRequestsLimit !== undefined && sub?.customMonthlyAiRequestsLimit !== null
        ? String(sub.customMonthlyAiRequestsLimit)
        : '',
    );
    setSubCustomStorageMb(
      sub?.customStorageLimitMb !== undefined && sub?.customStorageLimitMb !== null
        ? String(sub.customStorageLimitMb)
        : '',
    );
    setSubContractNotes(sub?.customContractNotes || '');
    setSubFeatureOverrides(sub?.customFeatureOverrides || {});
  };

  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompanyId || !canEditSubscriptions) return;
    setSubSaving(true);
    try {
      await updateTenantSubscriptionAsPlatform({
        companyId: editingCompanyId,
        planId: subPlanId,
        status: subStatus,
        billingInterval: subInterval,
        currency: subCurrency,
        extendDays: subExtendDays.trim() ? Number(subExtendDays) : undefined,
        paymentMode: subPaymentMode,
        autoRenew: subAutoRenew,
        customAgreementPrice: subCustomPrice.trim() ? Number(subCustomPrice) : null,
        customMaxActiveEmployees: subCustomEmployees.trim() ? Number(subCustomEmployees) : null,
        customMonthlyAiRequestsLimit: subCustomAiLimit.trim() ? Number(subCustomAiLimit) : null,
        customStorageLimitMb: subCustomStorageMb.trim() ? Number(subCustomStorageMb) : null,
        customContractNotes: subContractNotes.trim(),
        customFeatureOverrides: subFeatureOverrides,
      });
      toast.success(isAr ? 'تم تحديث اشتراك الشركة.' : 'Tenant subscription updated.');
      setEditingCompanyId(null);
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Subscription update failed.');
    } finally {
      setSubSaving(false);
    }
  };

  const handleReviewRequest = async (
    companyId: string,
    requestId: string,
    decision: 'approved' | 'rejected',
  ) => {
    if (!canManageBilling) return;
    try {
      await reviewSubscriptionRequest({ companyId, requestId, decision });
      toast.success(
        decision === 'approved'
          ? isAr
            ? 'تمت الموافقة على الطلب.'
            : 'Request approved.'
          : isAr
            ? 'تم رفض الطلب.'
            : 'Request rejected.',
      );
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to process request.');
    }
  };

  const handleRunBackfill = async () => {
    if (!canEditSubscriptions) return;
    setRunningBackfill(true);
    try {
      const res = await runSubscriptionBackfillMigration();
      setBackfillResult(res);
      toast.success(
        isAr
          ? `تم فحص ${res.scannedCount} شركة وترحيل ${res.backfilledCount}.`
          : `Scanned ${res.scannedCount} tenants, backfilled ${res.backfilledCount}.`,
      );
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Backfill migration failed.');
    } finally {
      setRunningBackfill(false);
    }
  };

  const openEditPlan = (plan?: SubscriptionPlan) => {
    if (plan) {
      setPlanForm({
        id: plan.id,
        code: plan.code,
        name: plan.name,
        nameAr: plan.nameAr,
        description: plan.description,
        descriptionAr: plan.descriptionAr,
        monthlyPrice: plan.monthlyPrice,
        annualPrice: plan.annualPrice,
        currency: plan.currency,
        maxActiveEmployees: plan.maxActiveEmployees === null ? '' : String(plan.maxActiveEmployees),
        countInactiveEmployeesTowardLimit: plan.countInactiveEmployeesTowardLimit,
        monthlyAiRequestsLimit: plan.monthlyAiRequestsLimit,
        storageLimitMb: plan.storageLimitMb,
        monthlyExportsLimit: plan.monthlyExportsLimit,
        trialEligible: plan.trialEligible,
        defaultTrialDays: plan.defaultTrialDays,
        allowMonthly: plan.allowedBillingIntervals.includes('monthly'),
        allowAnnual: plan.allowedBillingIntervals.includes('annual'),
        features: { ...plan.features },
        availableForNewCustomers: plan.availableForNewCustomers,
        isActive: plan.isActive,
        isCustomEnterprise: plan.isCustomEnterprise,
        sortOrder: plan.sortOrder,
      });
    } else {
      setPlanForm({
        id: `plan_custom_${Date.now().toString(36)}`,
        code: 'CUSTOM',
        name: '',
        nameAr: '',
        description: '',
        descriptionAr: '',
        monthlyPrice: 299,
        annualPrice: 2990,
        currency: 'USD',
        maxActiveEmployees: '150',
        countInactiveEmployeesTowardLimit: false,
        monthlyAiRequestsLimit: 750,
        storageLimitMb: 5120,
        monthlyExportsLimit: 300,
        trialEligible: true,
        defaultTrialDays: 21,
        allowMonthly: true,
        allowAnnual: true,
        features: { ...SEEDED_SUBSCRIPTION_PLANS[1].features },
        availableForNewCustomers: true,
        isActive: true,
        isCustomEnterprise: false,
        sortOrder: (overview?.plans?.length || 4) + 1,
      });
    }
    setPlanDialogOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePlatformSettings) return;
    setSavingPlan(true);
    try {
      const allowedBillingIntervals: BillingInterval[] = [];
      if (planForm.allowMonthly) allowedBillingIntervals.push('monthly');
      if (planForm.allowAnnual) allowedBillingIntervals.push('annual');
      if (allowedBillingIntervals.length === 0) allowedBillingIntervals.push('monthly');

      await upsertSubscriptionPlan({
        id: planForm.id.trim(),
        code: planForm.code.trim().toUpperCase(),
        name: planForm.name.trim(),
        nameAr: planForm.nameAr.trim() || planForm.name.trim(),
        description: planForm.description.trim(),
        descriptionAr: planForm.descriptionAr.trim() || planForm.description.trim(),
        monthlyPrice: Number(planForm.monthlyPrice || 0),
        annualPrice: Number(planForm.annualPrice || 0),
        currency: planForm.currency.trim().toUpperCase() || 'USD',
        maxActiveEmployees: planForm.maxActiveEmployees.trim()
          ? Number(planForm.maxActiveEmployees)
          : null,
        countInactiveEmployeesTowardLimit: planForm.countInactiveEmployeesTowardLimit,
        monthlyAiRequestsLimit: Number(planForm.monthlyAiRequestsLimit || 0),
        storageLimitMb: Number(planForm.storageLimitMb || 0),
        monthlyExportsLimit: Number(planForm.monthlyExportsLimit || 0),
        trialEligible: planForm.trialEligible,
        defaultTrialDays: Number(planForm.defaultTrialDays || 21),
        allowedBillingIntervals,
        features: planForm.features,
        availableForNewCustomers: planForm.availableForNewCustomers,
        isActive: planForm.isActive,
        isCustomEnterprise: planForm.isCustomEnterprise,
        sortOrder: Number(planForm.sortOrder || 1),
      });
      toast.success(isAr ? 'تم حفظ الباقة بنجاح.' : 'Subscription plan saved.');
      setPlanDialogOpen(false);
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSeedPlans = async () => {
    if (!canManagePlatformSettings) return;
    try {
      const res = await seedDefaultPlans();
      toast.success(
        isAr
          ? `تمت مزامنة ${res.seededCount} باقات افتراضية.`
          : `Seeded ${res.seededCount} default plans.`,
      );
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to seed plans.');
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBilling || !invCompanyId) return;
    setCreatingInv(true);
    try {
      const plan = activeDataset.plans.find((p) => p.id === invPlanId);
      const amountNum = Number(invUnitAmount || 0);
      await createBillingInvoice({
        companyId: invCompanyId,
        subscriptionPlanId: invPlanId,
        billingInterval: invInterval,
        dueDate: invDueDate || undefined,
        currency: invCurrency.trim().toUpperCase() || 'USD',
        discountAmount: Number(invDiscount || 0),
        taxEnabled: invTaxEnabled,
        taxRatePercent: invTaxEnabled ? Number(invTaxRate || 0) : 0,
        taxLabel: settingsForm.taxLabel,
        paymentMode: invPaymentMode,
        paymentProvider: invProvider,
        notes: invNotes.trim() || undefined,
        lineItems: [
          {
            description: `TalentPulse ${plan?.name || invPlanId} (${invInterval}) Subscription`,
            descriptionAr: `اشتراك نبض المواهب — ${plan?.nameAr || invPlanId} (${invInterval === 'annual' ? 'سنوي' : 'شهري'})`,
            quantity: 1,
            unitPrice: amountNum,
            amount: amountNum,
          },
        ],
      });
      toast.success(isAr ? 'تم إصدار الفاتورة بنجاح.' : 'Invoice issued successfully.');
      setIssueInvoiceOpen(false);
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create invoice.');
    } finally {
      setCreatingInv(false);
    }
  };

  const handleRecordManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPayInvoice || !canManageBilling) return;
    setRecordingPay(true);
    try {
      await recordManualPayment({
        companyId: manualPayInvoice.companyId,
        invoiceId: manualPayInvoice.id,
        referenceNumber: payReference.trim(),
        amount: payAmount.trim() ? Number(payAmount) : manualPayInvoice.totalAmount,
        paymentMethod: payMethod,
        verifyImmediately: payVerifyNow,
        notes: payNotes.trim() || undefined,
      });
      toast.success(isAr ? 'تم تسجيل السداد اليدوي.' : 'Manual payment recorded.');
      setManualPayInvoice(null);
      setPayReference('');
      setPayNotes('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setRecordingPay(false);
    }
  };

  const handleVerifyPayment = async (
    companyId: string,
    paymentId: string,
    decision: 'verified' | 'failed',
  ) => {
    if (!canManageBilling) return;
    try {
      await verifyPaymentRecord({ companyId, paymentId, decision });
      toast.success(
        decision === 'verified'
          ? isAr
            ? 'تم اعتماد الدفعة وتفعيل الاشتراك.'
            : 'Payment verified and subscription updated.'
          : isAr
            ? 'تم رفض/فشل الدفعة.'
            : 'Payment marked as failed.',
      );
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment verification failed.');
    }
  };

  const handleRefundInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundInvoiceTarget || !canManageBilling) return;
    setRefunding(true);
    try {
      await refundBillingInvoice({
        companyId: refundInvoiceTarget.companyId,
        invoiceId: refundInvoiceTarget.id,
        refundAmount: refundAmount.trim() ? Number(refundAmount) : undefined,
        reason: refundReason.trim() || undefined,
      });
      toast.success(isAr ? 'تم إصدار إشعار دائن / استرداد.' : 'Credit note issued successfully.');
      setRefundInvoiceTarget(null);
      setRefundAmount('');
      setRefundReason('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Refund failed.');
    } finally {
      setRefunding(false);
    }
  };

  const handleTestWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBilling) return;
    setTestingWebhook(true);
    setWebhookTestResult('');
    try {
      let parsedPayload: Record<string, unknown> = {};
      try {
        parsedPayload = JSON.parse(webhookPayloadJson || '{}');
      } catch {
        throw new Error('Invalid JSON payload.');
      }
      const res = await testSignedWebhook({
        provider: webhookProvider,
        eventType: webhookEventType.trim() || 'payment.test',
        signature: webhookSignature.trim(),
        payload: parsedPayload,
      });
      setWebhookTestResult(
        `eventId=${res.eventId} · secretConfigured=${res.secretConfigured} · signatureVerified=${res.signatureVerified} · deduplicated=${res.deduplicated}`,
      );
      toast.success(isAr ? 'تم اختبار التوقيع الأمني للويب هوك.' : 'Webhook verification tested.');
      await loadOverview();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Webhook test failed.';
      setWebhookTestResult(msg);
      toast.error(msg);
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleGrantSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSupport || !supportCompanyId || !supportPurpose.trim()) return;
    setGrantingSupport(true);
    try {
      await grantSupportAccess({
        companyId: supportCompanyId,
        supportAdminUid: firebaseUser?.uid,
        supportAdminEmail: firebaseUser?.email || undefined,
        scope: supportScope,
        purpose: supportPurpose.trim(),
        durationHours: Number(supportDurationHours || 4),
      });
      toast.success(isAr ? 'تم منح صلاحية الدعم المقيدة.' : 'Scoped support access granted.');
      setSupportPurpose('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Support grant failed.');
    } finally {
      setGrantingSupport(false);
    }
  };

  const handleInspectDiagnostics = async (companyId: string, companyName: string) => {
    if (!canManageSupport) return;
    try {
      const payload = await fetchScopedDiagnostics(companyId);
      setDiagnosticsDrawerData({ companyName, payload });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Diagnostics access denied.');
    }
  };

  const handleRevokeSupport = async (companyId: string, grantId: string) => {
    if (!canManageSupport) return;
    try {
      await revokeSupportAccessAsPlatform(companyId, grantId);
      toast.success(isAr ? 'تم سحب صلاحية الدعم.' : 'Support access revoked.');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke support access.');
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePlatformSettings) return;
    setSavingStaff(true);
    try {
      await upsertPlatformAdminUser({
        uid: staffUid.trim(),
        email: staffEmail.trim(),
        displayName: staffDisplayName.trim(),
        role: staffRole,
        active: staffActive,
      });
      toast.success(isAr ? 'تم تحديث عضو فريق المنصة.' : 'Platform staff role saved.');
      setStaffUid('');
      setStaffEmail('');
      setStaffDisplayName('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save platform staff.');
    } finally {
      setSavingStaff(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePlatformSettings) return;
    setSavingSettings(true);
    try {
      const res = await updatePlatformSaasSettings(settingsForm);
      setSettingsForm(res.settings);
      toast.success(isAr ? 'تم حفظ إعدادات المنصة.' : 'Platform SaaS settings saved.');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // =========================================================
  // Gate 1: Caller is NOT yet verified as Platform Staff
  // =========================================================
  if (!platformSession.isPlatformStaff) {
    return (
      <div dir={dir} className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="h-10 w-10 rounded-lg bg-[#102B46] text-white flex items-center justify-center font-bold text-sm">
                TP
              </div>
              <Button variant="outline" size="sm" onClick={toggleLocale}>
                <Globe className="h-4 w-4 text-[#168B74]" />
                {locale === 'en' ? 'العربية' : 'English'}
              </Button>
            </div>
            <CardTitle className="flex items-center gap-2 text-[#102B46]">
              {platformSession.canBootstrapOwner ? (
                <KeyRound className="h-5 w-5 text-[#168B74]" />
              ) : (
                <Lock className="h-5 w-5 text-rose-600" />
              )}
              {platformSession.canBootstrapOwner
                ? isAr
                  ? 'تهيئة مالك منصة نبض المواهب (مرة واحدة)'
                  : 'Initialize Platform Owner Console (One-Time)'
                : isAr
                  ? 'صلاحية مقيدة — لوحة إدارة مالك المنصة'
                  : 'Restricted — Platform Owner Console'}
            </CardTitle>
            <CardDescription>
              {platformSession.canBootstrapOwner
                ? isAr
                  ? 'حسابك مؤهل لإعداد دور مالك المنصة الأول بشكل ذري ومغلق بعد التفعيل. لا يمكن لأي مدير شركة عادي الوصول لهذه اللوحة.'
                  : 'Your verified super-admin account is eligible for atomic one-time initialization of Platform Owner access. Regular company admins cannot access this console.'
                : isAr
                  ? 'هذه الوحدة محجوزة لفريق إدارة المنصة الموثق في /platformAdmins فقط.'
                  : 'This administration console is strictly restricted to verified Platform Staff listed in /platformAdmins.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {platformSession.canBootstrapOwner ? (
              <form onSubmit={handleBootstrapOwner} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>{isAr ? 'الاسم المعروض لمالك المنصة' : 'Platform Owner Display Name'}</Label>
                  <Input
                    required
                    value={bootstrapName}
                    onChange={(e) => setBootstrapName(e.target.value)}
                  />
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                  {isAr ? 'البريد الموثق:' : 'Authenticated Email:'}{' '}
                  <span className="font-mono font-semibold text-[#102B46]">
                    {firebaseUser?.email}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={onExitConsole}>
                    <ArrowLeft className="h-4 w-4" />
                    {isAr ? 'العودة لمساحة العمل' : 'Back to Workspace'}
                  </Button>
                  <Button type="submit" variant="accent" disabled={bootstrapping}>
                    <ShieldCheck className="h-4 w-4" />
                    {bootstrapping
                      ? isAr
                        ? 'جاري التهيئة...'
                        : 'Initializing...'
                      : isAr
                        ? 'تفعيل مالك المنصة'
                        : 'Claim Platform Owner'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end">
                <Button variant="outline" onClick={onExitConsole}>
                  <ArrowLeft className="h-4 w-4" />
                  {isAr ? 'العودة لمساحة العمل' : 'Return to Company Workspace'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const m = activeDataset.metrics;

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Administration Header */}
      <header className="sticky top-0 z-30 bg-[#102B46] text-white border-b border-white/10 px-4 sm:px-6 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-[#168B74] text-white flex items-center justify-center font-bold text-xs shrink-0">
              TP
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold truncate">
                  {isAr ? 'لوحة إدارة مالك المنصة — TalentPulse SaaS' : 'Platform Owner Administration Console'}
                </h1>
                <Badge variant="outline" className="border-emerald-400/40 bg-emerald-500/15 text-emerald-200 font-mono text-[11px]">
                  {callerRole}
                </Badge>
              </div>
              <p className="text-xs text-slate-300 truncate">
                {platformSession.platformAdmin?.displayName} ({platformSession.platformAdmin?.email})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* LIVE vs ISOLATED DEMO MODE Switch */}
            <div className="inline-flex rounded-lg border border-white/20 bg-white/10 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDataMode('live')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  dataMode === 'live'
                    ? 'bg-[#168B74] text-white'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {isAr ? 'البيانات الحية LIVE' : 'LIVE DATA'}
              </button>
              <button
                type="button"
                onClick={() => setDataMode('demo')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  dataMode === 'demo'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {isAr ? 'معاينة تجريبية DEMO' : 'ISOLATED DEMO'}
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              onClick={toggleLocale}
            >
              <Globe className="h-4 w-4" />
              {locale === 'en' ? 'العربية' : 'English'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              onClick={() => {
                void loadOverview();
                if (activeTab === 'monitoring' && dataMode === 'live') {
                  void loadMonitoring();
                }
              }}
              disabled={loading || monitoringLoading}
            >
              <RefreshCw className={`h-4 w-4 ${loading || monitoringLoading ? 'animate-spin' : ''}`} />
              {isAr ? 'تحديث' : 'Refresh'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              onClick={() =>
                void exportSaasFinancialReportToExcel({
                  mode: dataMode,
                  metrics: m,
                  companies: activeDataset.companies,
                  subscriptions: activeDataset.subscriptions,
                  invoices: activeDataset.invoices,
                  payments: activeDataset.payments,
                })
              }
            >
              <Download className="h-4 w-4" />
              {isAr ? 'تصدير مالي Excel' : 'Export Financial Excel'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={onExitConsole}
            >
              <ArrowLeft className="h-4 w-4" />
              {isAr ? 'العودة لمساحة الشركة' : 'Workspace'}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
        {isDemoView && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2.5">
              <FlaskConical className="h-4 w-4 text-amber-700 shrink-0" />
              <span>
                {isAr
                  ? 'وضع المعاينة التجريبية المعزول (DEMO MODE): جميع الأرقام والفواتير أدناه افتراضية (isDemo: true) ولا تدخل مطلقاً في إحصائيات المنصة الحية. تم تعطيل التعديلات الحية في هذا الوضع.'
                  : 'ISOLATED DEMO MODE: Records shown below are strictly synthetic (isDemo: true) and excluded from LIVE KPIs and ARR/MRR calculations. Mutating controls are disabled in DEMO view.'}
              </span>
            </div>
            <Button size="sm" variant="outline" onClick={() => setDataMode('live')}>
              {isAr ? 'العودة إلى LIVE' : 'Switch to LIVE'}
            </Button>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} dir={dir}>
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="overview">{isAr ? 'الملخص التنفيذي' : 'Executive Overview'}</TabsTrigger>
            <TabsTrigger value="tenants">
              {isAr ? 'الشركات والاشتراكات' : 'Tenants & Subscriptions'}
              {m.pendingRequestsCount > 0 && (
                <span className="ms-1.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold tabular-nums">
                  {m.pendingRequestsCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="plans">{isAr ? 'الباقات والصلاحيات' : 'Plans & Entitlements'}</TabsTrigger>
            <TabsTrigger value="billing">
              {isAr ? 'الفواتير والمدفوعات والويب هوك' : 'Billing, Payments & Webhooks'}
            </TabsTrigger>
            <TabsTrigger value="staff">{isAr ? 'فريق المنصة وسجل التدقيق' : 'Staff & Audit Trail'}</TabsTrigger>
            <TabsTrigger value="monitoring">{isAr ? 'المراقبة التشغيلية' : 'Operational Health'}</TabsTrigger>
            <TabsTrigger value="settings">{isAr ? 'إعدادات المنصة' : 'Platform Settings'}</TabsTrigger>
          </TabsList>

          {/* ========================================================= */}
          {/* TAB 1: EXECUTIVE OVERVIEW                                 */}
          {/* ========================================================= */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'إجمالي الشركات' : 'Total Companies'}</p>
                  <p className="text-2xl font-bold text-[#102B46] mt-1">{m.totalCompanies}</p>
                  <p className="text-[11px] text-[#168B74] mt-0.5">
                    {isAr ? 'نشط مدفوع:' : 'Active Paid:'} {m.activeSubscriptions}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'فترة تجريبية' : 'Active Trials'}</p>
                  <p className="text-2xl font-bold text-[#102B46] mt-1">{m.trialCompanies}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isAr ? 'قرب التجديد (<=14ي):' : 'Renewing <=14d:'} {m.approachingRenewalCount}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'متأخر / بانتظار تفعيل' : 'Past Due / Pending'}</p>
                  <p className="text-2xl font-bold text-amber-700 mt-1">
                    {m.pastDueCompanies + m.pendingActivationCompanies}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {m.pastDueCompanies} {isAr ? 'سماح' : 'grace'} · {m.pendingActivationCompanies}{' '}
                    {isAr ? 'تفعيل' : 'pending'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'معلق / منتهي / ملغي' : 'Suspended / Expired'}</p>
                  <p className="text-2xl font-bold text-rose-700 mt-1">
                    {m.suspendedCompanies + m.expiredCompanies + m.cancelledCompanies}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {m.suspendedCompanies}/{m.expiredCompanies}/{m.cancelledCompanies}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'الموظفون النشطون (عبر الشركات)' : 'Active Employees'}</p>
                  <p className="text-2xl font-bold text-[#102B46] mt-1">
                    {m.totalActiveEmployeesCrossTenant}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isAr ? 'الإجمالي:' : 'Total:'} {m.totalEmployeesCrossTenant}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-[11px] text-slate-500">{isAr ? 'متأخرات وفشل السداد' : 'Overdue / Failed / Req'}</p>
                  <p className="text-2xl font-bold text-[#102B46] mt-1">
                    {m.overdueInvoicesCount} / {m.failedPaymentsCount}
                  </p>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    {isAr ? 'طلبات معلقة:' : 'Pending requests:'} {m.pendingRequestsCount}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Multi-Currency Revenue Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <Card className="border-emerald-200 bg-emerald-50/40">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-semibold text-emerald-800">
                    {isAr ? 'الإيراد الشهري الموحد (موثق + يدوي)' : 'Combined Active MRR (Live + Manual)'}
                  </CardDescription>
                  <CardTitle className="text-lg text-[#102B46]">
                    {formatMoneyMap(m.verifiedLiveAndManualMrrByCurrency)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-[11px] text-slate-600">
                  {isAr
                    ? 'يستبعد الفترات التجريبية والحسابات المعلقة والملغاة.'
                    : 'Excludes trials, unpaid pending activations, cancelled, and expired.'}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-semibold">
                    {isAr ? 'MRR عبر بوابة دفع موثقة' : 'Verified Live Gateway MRR'}
                  </CardDescription>
                  <CardTitle className="text-lg text-[#102B46]">
                    {formatMoneyMap(m.verifiedLiveMrrByCurrency)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-[11px] text-slate-500">
                  {isAr ? 'MRR اليدوي المؤكد:' : 'Confirmed Manual MRR:'}{' '}
                  <span className="font-semibold text-[#102B46]">
                    {formatMoneyMap(m.manualMrrByCurrency)}
                  </span>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-semibold">
                    {isAr ? 'الإيراد السنوي التقديري (MRR × 12)' : 'Estimated ARR (MRR × 12)'}
                  </CardDescription>
                  <CardTitle className="text-lg text-[#102B46]">
                    {formatMoneyMap(m.estimatedArrByCurrency)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-[11px] text-slate-500">
                  {isAr
                    ? 'مؤشر سنوي تقديري محسوب من MRR الفعلي المؤكد فقط.'
                    : 'Explicitly estimated annualized run-rate (MRR × 12).'}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-semibold">
                    {isAr ? 'مستحقات مفتوحة واستهلاك الذكاء' : 'Receivables & AI Volume'}
                  </CardDescription>
                  <CardTitle className="text-lg text-[#102B46]">
                    {formatMoneyMap(m.outstandingInvoiceAmountByCurrency)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-[11px] text-slate-500">
                  {isAr ? 'طلبات AI هذا الشهر:' : 'AI reqs/mo:'}{' '}
                  <span className="font-semibold text-[#102B46]">{m.crossTenantAiRequestsThisMonth}</span> ·{' '}
                  {m.crossTenantStorageUsedMb} MB
                </CardContent>
              </Card>
            </div>

            {/* Plan Distribution & 6-Month Registration Trend */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{isAr ? 'توزيع الشركات على الباقات' : 'Plan Distribution'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 tabular-nums">
                  {m.planDistribution.map((item) => {
                    const pct = m.totalCompanies > 0 ? Math.round((item.count / m.totalCompanies) * 100) : 0;
                    return (
                      <div key={item.planId} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-[#102B46]">
                            {item.planName} ({item.planCode})
                          </span>
                          <span className="text-slate-600">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-[#168B74] rounded-full"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isAr ? 'اتجاه التسجيل والتفعيل (آخر 6 أشهر)' : '6-Month Registration vs Activation Trend'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 text-start font-medium">{isAr ? 'الشهر' : 'Month'}</th>
                          <th className="py-2 text-end font-medium">{isAr ? 'التسجيلات' : 'Registrations'}</th>
                          <th className="py-2 text-end font-medium">{isAr ? 'التفعيلات المدفوعة' : 'Paid Activations'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {m.monthlyRegistrationTrend.map((row) => (
                          <tr key={row.month}>
                            <td className="py-2.5 font-mono font-semibold text-[#102B46]">{row.month}</td>
                            <td className="py-2.5 text-end text-slate-700">{row.registrations}</td>
                            <td className="py-2.5 text-end font-semibold text-[#168B74]">{row.activations}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 2: TENANTS, SUBSCRIPTIONS, REQUESTS & SUPPORT ACCESS  */}
          {/* ========================================================= */}
          <TabsContent value="tenants" className="space-y-6">
            {/* Multi-Filter Toolbar */}
            <Card>
              <CardContent className="p-4 grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
                <div className="lg:col-span-2 relative">
                  <Search className="h-4 w-4 text-slate-400 absolute start-3 top-2.5" />
                  <Input
                    className="ps-9"
                    placeholder={isAr ? 'بحث باسم الشركة أو المعرف أو البريد...' : 'Search company, ID, or email...'}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={filterPlanId} onValueChange={setFilterPlanId}>
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? 'الباقة' : 'Plan'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? 'كل الباقات' : 'All Plans'}</SelectItem>
                    {activeDataset.plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {isAr ? p.nameAr : p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? 'الحالة' : 'Status'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</SelectItem>
                    {SUB_STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterCountry} onValueChange={setFilterCountry}>
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? 'الدولة' : 'Country'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? 'كل الدول' : 'All Countries'}</SelectItem>
                    {uniqueCountries.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterIndustry} onValueChange={setFilterIndustry}>
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? 'القطاع' : 'Industry'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? 'كل القطاعات' : 'All Industries'}</SelectItem>
                    {uniqueIndustries.map((ind) => (
                      <SelectItem key={ind} value={ind}>
                        {ind}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterInterval} onValueChange={setFilterInterval}>
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? 'الدورة' : 'Interval'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? 'كل الدورات' : 'All Intervals'}</SelectItem>
                    <SelectItem value="monthly">{isAr ? 'شهري' : 'Monthly'}</SelectItem>
                    <SelectItem value="annual">{isAr ? 'سنوي' : 'Annual'}</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Tenant Subscriptions Table */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle>{isAr ? 'دليل الشركات المستأجرة والاشتراكات' : 'Tenant Directory & Subscriptions'}</CardTitle>
                  <CardDescription>
                    {filteredCompanies.length} {isAr ? 'شركة مطابقة' : 'matching tenant workspaces'}
                  </CardDescription>
                </div>
                {canEditSubscriptions && (
                  <Button variant="outline" size="sm" onClick={handleRunBackfill} disabled={runningBackfill}>
                    <Database className="h-4 w-4 text-[#168B74]" />
                    {runningBackfill
                      ? isAr
                        ? 'جاري الترحيل...'
                        : 'Migrating...'
                      : isAr
                        ? 'ترحيل الشركات القديمة (Backfill)'
                        : 'Run Legacy Backfill'}
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {backfillResult && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 tabular-nums">
                    Backfill complete: scanned={backfillResult.scannedCount}, backfilled={backfillResult.backfilledCount}, skipped={backfillResult.skippedExistingCount}.
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 text-start font-medium">{isAr ? 'الشركة' : 'Company'}</th>
                        <th className="py-2.5 text-start font-medium">{isAr ? 'الباقة والحالة' : 'Plan & Status'}</th>
                        <th className="py-2.5 text-start font-medium">{isAr ? 'السعر والدفع' : 'Price / Mode'}</th>
                        <th className="py-2.5 text-end font-medium">{isAr ? 'الموظفون (نشط/غير)' : 'Employees (Act/Inact)'}</th>
                        <th className="py-2.5 text-end font-medium">{isAr ? 'الذكاء / التخزين' : 'AI / Storage'}</th>
                        <th className="py-2.5 text-end font-medium">{isAr ? 'نهاية الفترة' : 'Period End'}</th>
                        <th className="py-2.5 text-end font-medium">{isAr ? 'إجراء' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {filteredCompanies.map((comp) => {
                        const sub = subByCompany.get(comp.id);
                        const meter = meterByCompany.get(comp.id);
                        return (
                          <tr key={comp.id}>
                            <td className="py-3">
                              <p className="font-semibold text-[#102B46]">
                                {isAr && comp.nameAr ? comp.nameAr : comp.name}
                              </p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                {comp.id} · {comp.country} · {comp.industry}
                              </p>
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[#102B46]">
                                  {sub?.planName || comp.subscriptionTier}
                                </span>
                                <Badge variant={statusBadgeVariant(sub?.status || 'trial')}>
                                  {sub?.status || 'trial'}
                                </Badge>
                              </div>
                            </td>
                            <td className="py-3 text-slate-700">
                              {sub
                                ? `${sub.customAgreementPrice ?? sub.unitPrice} ${sub.currency}/${sub.billingInterval} (${sub.paymentMode})`
                                : '—'}
                            </td>
                            <td className="py-3 text-end">
                              <span className="font-semibold text-[#102B46]">
                                {meter?.activeEmployeesCount ?? 0}
                              </span>{' '}
                              <span className="text-slate-400">/ {meter?.inactiveEmployeesCount ?? 0}</span>
                            </td>
                            <td className="py-3 text-end text-slate-600">
                              {meter?.aiRequestsCount ?? 0} AI ·{' '}
                              {((meter?.storageUsedBytes ?? 0) / (1024 * 1024)).toFixed(1)} MB
                            </td>
                            <td className="py-3 text-end text-slate-600">
                              {String(sub?.currentPeriodEnd || '—').slice(0, 10)}
                            </td>
                            <td className="py-3 text-end">
                              <div className="inline-flex gap-1.5">
                                {canEditSubscriptions && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openEditSubscription(comp.id)}
                                  >
                                    {isAr ? 'إدارة / عقد' : 'Manage'}
                                  </Button>
                                )}
                                {canManageSupport && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => void handleInspectDiagnostics(comp.id, comp.name)}
                                  >
                                    {isAr ? 'تشخيص' : 'Diagnostics'}
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Pending Customer Subscription Requests */}
            <Card>
              <CardHeader>
                <CardTitle>{isAr ? 'طلبات العملاء المعلقة (ترقية / تجديد / إشعار تحويل)' : 'Customer Subscription Requests Queue'}</CardTitle>
              </CardHeader>
              <CardContent>
                {activeDataset.requests.length === 0 ? (
                  <p className="text-xs text-slate-500">{isAr ? 'لا توجد طلبات.' : 'No subscription requests.'}</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeDataset.requests.map((req) => (
                      <div key={req.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#102B46]">{req.companyName}</span>
                            <Badge variant="outline">{req.requestType}</Badge>
                            <Badge variant={req.status === 'approved' ? 'default' : req.status === 'rejected' ? 'destructive' : 'secondary'}>
                              {req.status}
                            </Badge>
                          </div>
                          <p className="text-slate-600 mt-1">
                            {isAr ? 'مقدم الطلب:' : 'By:'} {req.requestedByName}
                            {req.targetPlanId ? ` → ${req.targetPlanId}` : ''}
                            {req.targetBillingInterval ? ` (${req.targetBillingInterval})` : ''}
                            {req.paymentReference ? ` · Ref: ${req.paymentReference}` : ''}
                          </p>
                          {req.reason && <p className="text-slate-500 mt-0.5">{req.reason}</p>}
                        </div>
                        {req.status === 'pending' && canManageBilling && (
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-rose-700 border-rose-200 hover:bg-rose-50"
                              onClick={() => void handleReviewRequest(req.companyId, req.id, 'rejected')}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {isAr ? 'رفض' : 'Reject'}
                            </Button>
                            <Button
                              size="sm"
                              variant="accent"
                              onClick={() => void handleReviewRequest(req.companyId, req.id, 'approved')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {isAr ? 'موافقة' : 'Approve'}
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audited Support Access Grants */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#168B74]" />
                  {isAr ? 'تصاريح الدعم الفني المؤقتة والموثقة بالتدقيق' : 'Audited Time-Bound Support Access'}
                </CardTitle>
                <CardDescription>
                  {isAr
                    ? 'صلاحيات تشخيص مؤقتة لا تعرض الملفات السرية للموظفين وتُسجل بالكامل في سجل الشركة.'
                    : 'Time-limited read-only diagnostics or billing support grants logged to tenant audit trails; excludes private employee files/CVs.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {canManageSupport && (
                  <form onSubmit={handleGrantSupport} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end border border-slate-200 rounded-lg p-3 bg-slate-50">
                    <div className="space-y-1">
                      <Label className="text-xs">{isAr ? 'الشركة' : 'Company'}</Label>
                      <Select value={supportCompanyId} onValueChange={setSupportCompanyId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select tenant" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeDataset.companies.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{isAr ? 'النطاق' : 'Scope'}</Label>
                      <Select
                        value={supportScope}
                        onValueChange={(v) => setSupportScope(v as 'read_only_diagnostics' | 'billing_support')}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="read_only_diagnostics">read_only_diagnostics</SelectItem>
                          <SelectItem value="billing_support">billing_support</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{isAr ? 'المدة (ساعات 1-72)' : 'Hours (1–72)'}</Label>
                      <Input
                        type="number"
                        min={1}
                        max={72}
                        value={supportDurationHours}
                        onChange={(e) => setSupportDurationHours(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{isAr ? 'الغرض الإلزامي' : 'Mandatory Purpose'}</Label>
                      <Input
                        required
                        placeholder={isAr ? 'تحقيق تذكرة #1042' : 'Ticket #1042 quota review'}
                        value={supportPurpose}
                        onChange={(e) => setSupportPurpose(e.target.value)}
                      />
                    </div>
                    <Button type="submit" variant="accent" size="sm" disabled={grantingSupport}>
                      {grantingSupport ? '...' : isAr ? 'منح تصريح مؤقت' : 'Grant Scoped Access'}
                    </Button>
                  </form>
                )}

                <div className="divide-y divide-slate-100 text-xs">
                  {(overview?.supportGrants || []).map((g) => (
                    <div key={g.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#102B46]">{g.companyName}</span>{' '}
                        <Badge variant={g.status === 'active' ? 'default' : 'outline'}>{g.status}</Badge>{' '}
                        <span className="font-mono text-slate-500">{g.scope}</span>
                        <p className="text-slate-600 mt-0.5">
                          {g.supportAdminEmail} · {g.purpose} · {isAr ? 'ينتهي:' : 'Expires:'}{' '}
                          {String(g.expiresAt).slice(0, 16)}
                        </p>
                      </div>
                      {g.status === 'active' && canManageSupport && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleRevokeSupport(g.companyId, g.id)}
                        >
                          {isAr ? 'سحب فوراً' : 'Revoke'}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 3: PLANS & FEATURE ENTITLEMENTS                       */}
          {/* ========================================================= */}
          <TabsContent value="plans" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#102B46]">
                  {isAr ? 'كتالوج الباقات وضبط الحصص والميزات' : 'Subscription Plans & Feature Entitlements'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isAr
                    ? 'عدّل الأسعار وحدود الموظفين النشطين وطلبات الذكاء والتخزين، أو أنشئ باقات مخصصة.'
                    : 'Configure pricing, active employee limits, AI request caps, storage limits, and per-feature flags.'}
                </p>
              </div>
              {canManagePlatformSettings && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleSeedPlans}>
                    <Sparkles className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'مزامنة الباقات الافتراضية' : 'Seed Default Plans'}
                  </Button>
                  <Button variant="accent" size="sm" onClick={() => openEditPlan()}>
                    <Plus className="h-4 w-4" />
                    {isAr ? 'إنشاء باقة جديدة' : 'New Plan'}
                  </Button>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
              {activeDataset.plans.map((p) => (
                <Card key={p.id} className={!p.isActive ? 'opacity-65' : ''}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {p.code}
                      </Badge>
                      {p.isCustomEnterprise && <Badge variant="secondary">Enterprise</Badge>}
                    </div>
                    <CardTitle className="text-base text-[#102B46]">
                      {isAr ? p.nameAr : p.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {isAr ? p.descriptionAr : p.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs tabular-nums">
                    <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">{isAr ? 'شهري' : 'Monthly'}</span>
                        <span className="font-bold text-[#102B46]">
                          {p.monthlyPrice} {p.currency}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{isAr ? 'سنوي' : 'Annual'}</span>
                        <span className="font-bold text-[#102B46]">
                          {p.annualPrice} {p.currency}
                        </span>
                      </div>
                    </div>
                    <ul className="space-y-1 text-slate-600">
                      <li>
                        {isAr ? 'الموظفون النشطون:' : 'Max Active Employees:'}{' '}
                        <strong className="text-[#102B46]">
                          {p.maxActiveEmployees === null ? (isAr ? 'مخصص' : 'Custom') : p.maxActiveEmployees}
                        </strong>
                      </li>
                      <li>
                        {isAr ? 'طلبات الذكاء شهرياً:' : 'Monthly AI Requests:'}{' '}
                        <strong className="text-[#102B46]">{p.monthlyAiRequestsLimit}</strong>
                      </li>
                      <li>
                        {isAr ? 'التخزين:' : 'Storage Limit:'}{' '}
                        <strong className="text-[#102B46]">{p.storageLimitMb} MB</strong>
                      </li>
                      <li>
                        {isAr ? 'التصدير شهرياً:' : 'Monthly Exports:'}{' '}
                        <strong className="text-[#102B46]">{p.monthlyExportsLimit}</strong>
                      </li>
                    </ul>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {FEATURE_KEYS.filter((fk) => p.features[fk]).map((fk) => (
                        <span
                          key={fk}
                          className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-medium"
                        >
                          {isAr ? FEATURE_LABELS[fk].ar : FEATURE_LABELS[fk].en}
                        </span>
                      ))}
                    </div>
                    {canManagePlatformSettings && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => openEditPlan(p)}
                      >
                        {isAr ? 'تعديل الباقة' : 'Edit Plan'}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 4: BILLING, MANUAL PAYMENTS, ADAPTERS & WEBHOOKS      */}
          {/* ========================================================= */}
          <TabsContent value="billing" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#102B46]">
                  {isAr ? 'الفواتير وإشعارات الدائن والمدفوعات اليدوية' : 'Invoices, Credit Notes & Manual Payments'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isAr
                    ? 'إصدار فواتير بضريبة افتراضية 0% قابلة للتعديل، توثيق الحوالات، واسترداد الفواتير.'
                    : 'Issue invoices (0% default configurable tax), verify manual bank transfers, and issue credit notes.'}
                </p>
              </div>
              {canManageBilling && (
                <Button variant="accent" size="sm" onClick={() => setIssueInvoiceOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {isAr ? 'إصدار فاتورة جديدة' : 'Issue Invoice'}
                </Button>
              )}
            </div>

            {/* Invoices Ledger */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{isAr ? 'سجل الفواتير وإشعارات الدائن' : 'Invoices & Credit Notes'}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 text-start font-medium">#</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الشركة' : 'Company'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الباقة' : 'Plan'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الاستحقاق' : 'Due Date'}</th>
                        <th className="py-2 text-end font-medium">{isAr ? 'الإجمالي' : 'Total'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الحالة والوضع' : 'Status / Mode'}</th>
                        <th className="py-2 text-end font-medium">{isAr ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {activeDataset.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2.5 font-mono font-semibold text-[#102B46]">
                            {inv.invoiceNumber}
                            {inv.documentType === 'credit_note' && (
                              <span className="ms-1.5 text-[10px] text-rose-700 font-bold">CN</span>
                            )}
                          </td>
                          <td className="py-2.5 text-slate-700">{inv.companyName}</td>
                          <td className="py-2.5 text-slate-600">{inv.planName}</td>
                          <td className="py-2.5 text-slate-600">{inv.dueDate}</td>
                          <td className="py-2.5 text-end font-semibold text-[#102B46]">
                            {inv.totalAmount.toFixed(2)} {inv.currency}
                          </td>
                          <td className="py-2.5">
                            <Badge variant={inv.status === 'paid' ? 'default' : inv.status === 'overdue' ? 'destructive' : 'secondary'}>
                              {inv.status}
                            </Badge>{' '}
                            <span className="text-[11px] text-slate-500">({inv.paymentMode})</span>
                          </td>
                          <td className="py-2.5 text-end">
                            <div className="inline-flex flex-wrap gap-1 justify-end">
                              <Button size="sm" variant="outline" onClick={() => setPrintInvoice(inv)}>
                                <Printer className="h-3.5 w-3.5" />
                                PDF
                              </Button>
                              {canManageBilling &&
                                inv.documentType === 'invoice' &&
                                (inv.status === 'issued' || inv.status === 'overdue') && (
                                  <Button
                                    size="sm"
                                    variant="accent"
                                    onClick={() => {
                                      setManualPayInvoice(inv);
                                      setPayAmount(String(inv.totalAmount));
                                    }}
                                  >
                                    {isAr ? 'تسجيل دفع' : 'Record Pay'}
                                  </Button>
                                )}
                              {canManageBilling &&
                                inv.documentType === 'invoice' &&
                                inv.status === 'paid' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setRefundInvoiceTarget(inv);
                                      setRefundAmount(String(inv.totalAmount));
                                    }}
                                  >
                                    {isAr ? 'استرداد' : 'Refund'}
                                  </Button>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Payments Verification Queue */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {isAr ? 'سجل المدفوعات والتحقق من الحوالات' : 'Payments Ledger & Transfer Verification'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 text-start font-medium">{isAr ? 'الشركة' : 'Company'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الفاتورة' : 'Invoice'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'المرجع والطريقة' : 'Reference & Method'}</th>
                        <th className="py-2 text-end font-medium">{isAr ? 'المبلغ' : 'Amount'}</th>
                        <th className="py-2 text-start font-medium">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-2 text-end font-medium">{isAr ? 'التحقق' : 'Verify'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {activeDataset.payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-2.5 font-semibold text-[#102B46]">{pay.companyName}</td>
                          <td className="py-2.5 font-mono text-slate-700">{pay.invoiceNumber}</td>
                          <td className="py-2.5 text-slate-600">
                            <span className="font-mono">{pay.referenceNumber}</span> · {pay.paymentMethod}
                          </td>
                          <td className="py-2.5 text-end font-semibold text-[#102B46]">
                            {pay.amount.toFixed(2)} {pay.currency}
                          </td>
                          <td className="py-2.5">
                            <Badge variant={pay.status === 'verified' ? 'default' : pay.status === 'failed' ? 'destructive' : 'secondary'}>
                              {pay.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 text-end">
                            {canManageBilling && pay.status === 'pending_verification' && (
                              <div className="inline-flex gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleVerifyPayment(pay.companyId, pay.id, 'failed')}
                                >
                                  {isAr ? 'فشل' : 'Fail'}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="accent"
                                  onClick={() => void handleVerifyPayment(pay.companyId, pay.id, 'verified')}
                                >
                                  {isAr ? 'اعتماد' : 'Verify'}
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Gateway Adapter Readiness & Signed Webhook Verification */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'جاهزية بوابات الدفع المزود-المستقلة' : 'Payment Provider Adapters Readiness'}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {isAr
                      ? 'تُقرأ مفاتيح البوابات من الخادم فقط. أي بوابة غير مهيأة تعود بأمان للوضع اليدوي.'
                      : 'Gateway keys are server-side environment variables only. Unconfigured adapters honestly report Manual mode.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {(overview?.providerStatuses || []).map((ps) => (
                    <div
                      key={ps.provider}
                      className="rounded-lg border border-slate-200 p-3 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-[#102B46]">
                          {isAr ? ps.displayNameAr : ps.displayName}{' '}
                          <span className="font-mono text-[11px] text-slate-400">({ps.provider})</span>
                        </p>
                        <p className="text-slate-500 mt-0.5">{ps.regionalCompatibility}</p>
                        <p className="text-[11px] text-slate-500 mt-1">{ps.notes}</p>
                      </div>
                      <Badge variant={ps.configured ? 'default' : 'secondary'}>
                        {ps.configured ? 'Configured' : ps.mode}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Webhook className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'اختبار التحقق من توقيع Webhook (HMAC-SHA256)' : 'Signed Webhook Verification & Logs'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {canManageBilling && (
                    <form onSubmit={handleTestWebhook} className="space-y-3 text-xs border border-slate-200 rounded-lg p-3 bg-slate-50">
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-xs">Provider</Label>
                          <Select
                            value={webhookProvider}
                            onValueChange={(v) => setWebhookProvider(v as PaymentProviderId)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="stripe">stripe</SelectItem>
                              <SelectItem value="paytabs">paytabs</SelectItem>
                              <SelectItem value="hyperpay">hyperpay</SelectItem>
                              <SelectItem value="tap">tap</SelectItem>
                              <SelectItem value="regional_gateway">regional_gateway</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Event Type</Label>
                          <Input
                            value={webhookEventType}
                            onChange={(e) => setWebhookEventType(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">HMAC-SHA256 Hex Digest Signature</Label>
                        <Input
                          dir="ltr"
                          required
                          placeholder="sha256 hex signature"
                          value={webhookSignature}
                          onChange={(e) => setWebhookSignature(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">JSON Payload</Label>
                        <Textarea
                          dir="ltr"
                          rows={2}
                          value={webhookPayloadJson}
                          onChange={(e) => setWebhookPayloadJson(e.target.value)}
                        />
                      </div>
                      <Button type="submit" size="sm" variant="outline" disabled={testingWebhook}>
                        {testingWebhook ? '...' : isAr ? 'تحقق من التوقيع' : 'Verify Webhook Signature'}
                      </Button>
                      {webhookTestResult && (
                        <p className="font-mono text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-200">
                          {webhookTestResult}
                        </p>
                      )}
                    </form>
                  )}

                  <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {(overview?.webhookLogs || []).slice(0, 8).map((wl) => (
                      <div key={wl.id} className="rounded border border-slate-100 p-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-[#102B46]">{wl.provider}</span> ·{' '}
                          <span>{wl.eventType}</span>
                          <p className="text-[11px] text-slate-400 font-mono">{wl.id}</p>
                        </div>
                        <Badge variant={wl.signatureVerified ? 'default' : 'destructive'}>
                          {wl.processingStatus}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 5: PLATFORM STAFF & AUDIT TRAIL                       */}
          {/* ========================================================= */}
          <TabsContent value="staff" className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{isAr ? 'أدوار إدارة المنصة' : 'Platform Admin Staff'}</CardTitle>
                  <CardDescription className="text-xs">
                    {isAr
                      ? 'صلاحيات منفصلة عن شركات العملاء: مالك المنصة، مدير، فوترة، دعم فني، محلل.'
                      : 'Strictly separated platform RBAC stored in /platformAdmins.'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-xs">
                    {(overview?.platformAdmins || []).map((adm) => (
                      <div key={adm.uid} className="rounded-lg border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#102B46] truncate">{adm.displayName}</p>
                          <p className="text-[11px] text-slate-500 truncate">{adm.email}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">{adm.uid}</p>
                        </div>
                        <div className="text-end shrink-0">
                          <Badge variant={adm.active ? 'default' : 'secondary'}>{adm.role}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>

                  {canManagePlatformSettings && (
                    <form onSubmit={handleSaveStaff} className="space-y-3 pt-3 border-t border-slate-200 text-xs">
                      <p className="font-semibold text-[#102B46]">
                        {isAr ? 'إضافة / تعديل عضو منصة' : 'Assign / Update Platform Admin'}
                      </p>
                      <Input
                        required
                        placeholder="Firebase UID"
                        value={staffUid}
                        onChange={(e) => setStaffUid(e.target.value)}
                      />
                      <Input
                        required
                        type="email"
                        placeholder="Email"
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                      />
                      <Input
                        required
                        placeholder={isAr ? 'الاسم المعروض' : 'Display Name'}
                        value={staffDisplayName}
                        onChange={(e) => setStaffDisplayName(e.target.value)}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={staffRole}
                          onValueChange={(v) => setStaffRole(v as PlatformAdminRole)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PLATFORM_ADMIN_ROLES.map((r) => (
                              <SelectItem key={r} value={r}>
                                {r}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={staffActive ? 'active' : 'inactive'}
                          onValueChange={(v) => setStaffActive(v === 'active')}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Disabled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button type="submit" size="sm" variant="accent" className="w-full" disabled={savingStaff}>
                        {savingStaff ? '...' : isAr ? 'حفظ عضو المنصة' : 'Save Platform Staff'}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">{isAr ? 'سجل تدقيق المنصة غير القابل للتعديل' : 'Immutable Platform Audit Trail'}</CardTitle>
                  </div>
                  <Input
                    className="max-w-xs"
                    placeholder={isAr ? 'تصفية الأحداث...' : 'Filter audit logs...'}
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                  />
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 text-start font-medium">{isAr ? 'الإجراء' : 'Action'}</th>
                          <th className="py-2 text-start font-medium">{isAr ? 'الملخص' : 'Summary'}</th>
                          <th className="py-2 text-start font-medium">{isAr ? 'المنفذ' : 'Actor'}</th>
                          <th className="py-2 text-end font-medium">{isAr ? 'الهدف' : 'Target'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(overview?.auditLogs || [])
                          .filter((log) => {
                            if (!auditSearch.trim()) return true;
                            const q = auditSearch.toLowerCase();
                            return `${log.action} ${log.summary} ${log.actorName} ${log.targetCompanyId || ''}`
                              .toLowerCase()
                              .includes(q);
                          })
                          .map((log) => (
                            <tr key={log.id}>
                              <td className="py-2.5 font-mono text-[#102B46]">{log.action}</td>
                              <td className="py-2.5 text-slate-700">{log.summary}</td>
                              <td className="py-2.5 text-slate-600">
                                {log.actorName} <span className="text-[10px] text-slate-400">({log.actorPlatformRole})</span>
                              </td>
                              <td className="py-2.5 text-end font-mono text-slate-500">
                                {log.targetCompanyId || log.entityId}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 6: PLATFORM SAAS SETTINGS                             */}
          {/* ========================================================= */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#168B74]" />
                  {isAr ? 'إعدادات منصة SaaS والضرائب والتشغيل التجاري' : 'Platform SaaS Settings & Billing Policy'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {isAr
                    ? 'ضبط مدة التجربة الافتراضية، فترة السماح، سياسة التقييد دون حذف، الضريبة (0% افتراضياً)، وتعليمات التحويل البنكي.'
                    : 'Configure default trial duration, grace period, zero-deletion expiration policy, configurable tax rate (0% default), and bank transfer instructions.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'مدة التجربة الافتراضية (أيام)' : 'Default Trial Days'}</Label>
                      <Input
                        type="number"
                        min={1}
                        max={90}
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.defaultTrialDays}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, defaultTrialDays: Number(e.target.value || 21) }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'فترة السماح (أيام)' : 'Grace Period Days'}</Label>
                      <Input
                        type="number"
                        min={0}
                        max={60}
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.defaultGracePeriodDays}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, defaultGracePeriodDays: Number(e.target.value || 7) }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'العملة الافتراضية' : 'Default Currency'}</Label>
                      <Input
                        dir="ltr"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.defaultCurrency}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, defaultCurrency: e.target.value.toUpperCase() }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'بادئة رقم الفاتورة' : 'Invoice Prefix'}</Label>
                      <Input
                        dir="ltr"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.invoicePrefix}
                        onChange={(e) => setSettingsForm((s) => ({ ...s, invoicePrefix: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 pt-4">
                      <input
                        id="taxEnabledChk"
                        type="checkbox"
                        disabled={!canManagePlatformSettings}
                        checked={settingsForm.taxEnabled}
                        onChange={(e) => setSettingsForm((s) => ({ ...s, taxEnabled: e.target.checked }))}
                      />
                      <Label htmlFor="taxEnabledChk">
                        {isAr ? 'تفعيل الضريبة على الفواتير' : 'Enable Configurable Invoice Tax'}
                      </Label>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'نسبة الضريبة (%)' : 'Tax Rate (%)'}</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min={0}
                        max={50}
                        disabled={!canManagePlatformSettings || !settingsForm.taxEnabled}
                        value={settingsForm.taxRatePercent}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, taxRatePercent: Number(e.target.value || 0) }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'تسمية الضريبة (EN)' : 'Tax Label (EN)'}</Label>
                      <Input
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.taxLabel}
                        onChange={(e) => setSettingsForm((s) => ({ ...s, taxLabel: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'تسمية الضريبة (AR)' : 'Tax Label (AR)'}</Label>
                      <Input
                        dir="rtl"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.taxLabelAr}
                        onChange={(e) => setSettingsForm((s) => ({ ...s, taxLabelAr: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2">
                      <input
                        id="pubRegChk"
                        type="checkbox"
                        disabled={!canManagePlatformSettings}
                        checked={settingsForm.publicRegistrationEnabled}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, publicRegistrationEnabled: e.target.checked }))
                        }
                      />
                      <Label htmlFor="pubRegChk">
                        {isAr ? 'السماح بتسجيل شركات جديدة علنياً' : 'Public Company Registration Enabled'}
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="manualPayChk"
                        type="checkbox"
                        disabled={!canManagePlatformSettings}
                        checked={settingsForm.activeManualPaymentEnabled}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, activeManualPaymentEnabled: e.target.checked }))
                        }
                      />
                      <Label htmlFor="manualPayChk">
                        {isAr ? 'تفعيل الدفع اليدوي / الحوالات البنكية' : 'Manual Bank Transfer Mode Enabled'}
                      </Label>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'الاسم القانوني للمنصة (EN)' : 'Platform Legal Name (EN)'}</Label>
                      <Input
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.platformLegalName}
                        onChange={(e) => setSettingsForm((s) => ({ ...s, platformLegalName: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'الاسم القانوني للمنصة (AR)' : 'Platform Legal Name (AR)'}</Label>
                      <Input
                        dir="rtl"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.platformLegalNameAr}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, platformLegalNameAr: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'بريد الفوترة' : 'Platform Billing Email'}</Label>
                      <Input
                        dir="ltr"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.platformBillingEmail}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, platformBillingEmail: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'هاتف الدعم' : 'Platform Support Phone'}</Label>
                      <Input
                        dir="ltr"
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.platformSupportPhone}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, platformSupportPhone: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'تعليمات التحويل البنكي (EN)' : 'Bank Transfer Instructions (EN)'}</Label>
                      <Textarea
                        rows={2}
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.bankTransferInstructions}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, bankTransferInstructions: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isAr ? 'تعليمات التحويل البنكي (AR)' : 'Bank Transfer Instructions (AR)'}</Label>
                      <Textarea
                        dir="rtl"
                        rows={2}
                        disabled={!canManagePlatformSettings}
                        value={settingsForm.bankTransferInstructionsAr}
                        onChange={(e) =>
                          setSettingsForm((s) => ({ ...s, bankTransferInstructionsAr: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  {canManagePlatformSettings && (
                    <div className="flex justify-end">
                      <Button type="submit" variant="accent" disabled={savingSettings}>
                        {savingSettings ? '...' : isAr ? 'حفظ إعدادات المنصة' : 'Save Platform Settings'}
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 7: OPERATIONAL HEALTH & MONITORING                    */}
          {/* ========================================================= */}
          <TabsContent value="monitoring" className="space-y-6">
            {(() => {
              const demoMonitoring: PlatformMonitoringResponse = {
                status: 'healthy',
                bootedAt: new Date(Date.now() - 3600_000).toISOString(),
                uptimeSeconds: 3600,
                memoryRssMb: 184.2,
                heapUsedMb: 92.6,
                counters: {
                  authFailures: 2,
                  rateLimitBlocks: 1,
                  entitlementBlocks: 0,
                  aiRequests: 14,
                  aiTimeouts: 0,
                  aiUpstreamErrors: 0,
                  storageErrors: 0,
                  webhookRejections: 1,
                  apiV1Errors: 0,
                  unhandledErrors: 0,
                },
                latency: {
                  aiSampleCount: 14,
                  aiAverageMs: 1420,
                  aiP95Ms: 2650,
                },
                activeCaches: {
                  rateLimitBuckets: 6,
                  webhookDeduplicationKeys: 4,
                  webhookLogsBuffered: 4,
                },
                recentSanitizedIncidents: [
                  {
                    timestamp: new Date(Date.now() - 600_000).toISOString(),
                    category: 'webhookRejections',
                    code: 'INVALID_WEBHOOK_SIGNATURE',
                    endpoint: '/api/billing/webhook/manual',
                  },
                ],
              };
              const activeMon = isDemoView ? demoMonitoring : monitoringData;

              return (
                <>
                  <Card>
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base text-[#102B46]">
                          <Activity className="h-4 w-4 text-[#168B74]" />
                          {isAr ? 'مراقبة صحة التشغيل والأمن (Runtime Telemetry)' : 'Operational Health & Security Telemetry'}
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">
                          {isDemoView
                            ? isAr
                              ? 'معاينة تجريبية معزولة لمؤشرات الأداء والأحداث الأمنية المنقحة.'
                              : 'Isolated synthetic preview of sanitized runtime counters, latency metrics, and security events.'
                            : isAr
                              ? 'عدادات التشغيل الحية على الخادم بدون أي أسرار أو بيانات شخصية.'
                              : 'Live server runtime counters, AI latency metrics, and sanitized incident events without PII or secrets.'}
                        </CardDescription>
                      </div>
                      {!isDemoView && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void loadMonitoring()}
                          disabled={monitoringLoading}
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${monitoringLoading ? 'animate-spin' : ''}`} />
                          {isAr ? 'تحديث المؤشرات' : 'Refresh Telemetry'}
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent>
                      {!activeMon ? (
                        <div className="py-10 text-center text-xs text-slate-500">
                          {monitoringLoading
                            ? isAr
                              ? 'جاري تحميل مؤشرات التشغيل...'
                              : 'Loading runtime telemetry...'
                            : isAr
                              ? 'اضغط تحديث لتحميل مؤشرات التشغيل الحالية.'
                              : 'Click Refresh Telemetry to inspect live server health.'}
                        </div>
                      ) : (
                        <div className="space-y-6 tabular-nums">
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'حالة الخادم' : 'Runtime Status'}</p>
                              <p className="text-sm font-bold text-[#168B74] mt-1">
                                {activeMon.status === 'healthy'
                                  ? isAr
                                    ? 'سليم (Healthy)'
                                    : 'Healthy'
                                  : activeMon.status}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {isAr ? 'وقت التشغيل:' : 'Uptime:'} {activeMon.uptimeSeconds}s
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'الذاكرة (RSS / Heap)' : 'Memory (RSS / Heap)'}</p>
                              <p className="text-sm font-bold text-[#102B46] mt-1">
                                {activeMon.memoryRssMb} / {activeMon.heapUsedMb} MB
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {isAr ? 'حاويات الحدود:' : 'Rate buckets:'} {activeMon.activeCaches.rateLimitBuckets}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'طلبات الذكاء الاصطناعي' : 'AI Requests & Latency'}</p>
                              <p className="text-sm font-bold text-[#102B46] mt-1">
                                {activeMon.counters.aiRequests} · {activeMon.latency.aiAverageMs}ms
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                P95: {activeMon.latency.aiP95Ms}ms · {isAr ? 'مهلة/خطأ:' : 'Timeouts/Err:'}{' '}
                                {activeMon.counters.aiTimeouts}/{activeMon.counters.aiUpstreamErrors}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'رفض المصادقة والحدود' : 'Auth & Rate Blocks'}</p>
                              <p className="text-sm font-bold text-[#102B46] mt-1">
                                {activeMon.counters.authFailures} / {activeMon.counters.rateLimitBlocks}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {isAr ? 'حظر الاشتراكات:' : 'Entitlement blocks:'} {activeMon.counters.entitlementBlocks}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'رفض الويب هوك والتخزين' : 'Webhooks & Storage'}</p>
                              <p className="text-sm font-bold text-[#102B46] mt-1">
                                {activeMon.counters.webhookRejections} / {activeMon.counters.storageErrors}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {isAr ? 'مفاتيح التكرار:' : 'Dedup keys:'} {activeMon.activeCaches.webhookDeduplicationKeys}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-3">
                              <p className="text-[11px] text-slate-500">{isAr ? 'أخطاء API v1 / غير معالجة' : 'API v1 / Unhandled Err'}</p>
                              <p
                                className={`text-sm font-bold mt-1 ${
                                  activeMon.counters.unhandledErrors > 0 ? 'text-rose-700' : 'text-[#102B46]'
                                }`}
                              >
                                {activeMon.counters.apiV1Errors} / {activeMon.counters.unhandledErrors}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {isAr ? 'منذ التشغيل' : 'Since boot'}
                              </p>
                            </div>
                          </div>

                          <div className="border-t border-slate-200 pt-4">
                            <h4 className="text-xs font-semibold text-[#102B46] mb-3">
                              {isAr ? 'أحدث الأحداث المنقحة (آخر 25 حدثاً)' : 'Recent Sanitized Incidents (Last 25)'}
                            </h4>
                            {activeMon.recentSanitizedIncidents.length === 0 ? (
                              <p className="text-xs text-slate-500 py-4">
                                {isAr
                                  ? 'لم يتم تسجيل أي أحداث أمنية أو أخطاء تشغيلية منذ بدء التشغيل.'
                                  : 'No operational incidents or security rejections recorded in this runtime window.'}
                              </p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 text-slate-500">
                                      <th className="py-2 text-start font-medium">{isAr ? 'الوقت' : 'Timestamp'}</th>
                                      <th className="py-2 text-start font-medium">{isAr ? 'الفئة' : 'Category'}</th>
                                      <th className="py-2 text-start font-medium">{isAr ? 'الرمز' : 'Code'}</th>
                                      <th className="py-2 text-end font-medium">{isAr ? 'المسار' : 'Endpoint'}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {activeMon.recentSanitizedIncidents.map((inc, idx) => (
                                      <tr key={`${inc.timestamp}_${idx}`}>
                                        <td className="py-2 font-mono text-slate-600">
                                          {new Date(inc.timestamp).toLocaleString()}
                                        </td>
                                        <td className="py-2 text-slate-700">{inc.category}</td>
                                        <td className="py-2 font-mono text-[#102B46]">{inc.code}</td>
                                        <td className="py-2 text-end font-mono text-slate-500">{inc.endpoint}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              );
            })()}
          </TabsContent>
        </Tabs>
      </main>

      {/* ========================================================= */}
      {/* DIALOG 1: EDIT SUBSCRIPTION & ENTERPRISE CUSTOM CONTRACT  */}
      {/* ========================================================= */}
      <Dialog open={Boolean(editingCompanyId)} onOpenChange={(o) => !o && setEditingCompanyId(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'إدارة الاشتراك والعقد المخصص' : 'Manage Subscription & Custom Enterprise Contract'}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs">{editingCompanyId}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSubscription} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{isAr ? 'الباقة' : 'Plan'}</Label>
                <Select value={subPlanId} onValueChange={setSubPlanId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {activeDataset.plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {isAr ? p.nameAr : p.name} ({p.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الحالة' : 'Status'}</Label>
                <Select value={subStatus} onValueChange={(v) => setSubStatus(v as SubscriptionStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUB_STATUS_OPTIONS.map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الدورة الفوترية' : 'Billing Interval'}</Label>
                <Select value={subInterval} onValueChange={(v) => setSubInterval(v as BillingInterval)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">monthly</SelectItem>
                    <SelectItem value="annual">annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'وضع السداد' : 'Payment Mode'}</Label>
                <Select
                  value={subPaymentMode}
                  onValueChange={(v) => setSubPaymentMode(v as TenantSubscription['paymentMode'])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="trial">trial</SelectItem>
                    <SelectItem value="manual">manual</SelectItem>
                    <SelectItem value="test">test</SelectItem>
                    <SelectItem value="verified_live">verified_live</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'العملة' : 'Currency'}</Label>
                <Input dir="ltr" value={subCurrency} onChange={(e) => setSubCurrency(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'تمديد الفترة (+أيام)' : 'Extend End Date (+Days)'}</Label>
                <Input
                  type="number"
                  placeholder="e.g. 30"
                  value={subExtendDays}
                  onChange={(e) => setSubExtendDays(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 space-y-3 bg-slate-50">
              <p className="font-semibold text-[#102B46]">
                {isAr ? 'تجاوزات العقود المؤسسية المخصصة (اختياري)' : 'Enterprise Custom Contract Overrides (Optional)'}
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>{isAr ? 'سعر العقد المخصص' : 'Custom Agreement Price'}</Label>
                  <Input
                    type="number"
                    placeholder="Default plan price"
                    value={subCustomPrice}
                    onChange={(e) => setSubCustomPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{isAr ? 'الحد المخصص للموظفين النشطين' : 'Custom Max Active Employees'}</Label>
                  <Input
                    type="number"
                    placeholder="Default plan cap"
                    value={subCustomEmployees}
                    onChange={(e) => setSubCustomEmployees(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{isAr ? 'حد طلبات الذكاء المخصص' : 'Custom Monthly AI Quota'}</Label>
                  <Input
                    type="number"
                    placeholder="Default AI quota"
                    value={subCustomAiLimit}
                    onChange={(e) => setSubCustomAiLimit(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{isAr ? 'حد التخزين المخصص (MB)' : 'Custom Storage Limit (MB)'}</Label>
                  <Input
                    type="number"
                    placeholder="Default storage"
                    value={subCustomStorageMb}
                    onChange={(e) => setSubCustomStorageMb(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'ملاحظات العقد المخصص' : 'Custom Contract Notes'}</Label>
                <Textarea
                  rows={2}
                  value={subContractNotes}
                  onChange={(e) => setSubContractNotes(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {FEATURE_KEYS.map((fk) => (
                  <label key={fk} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(subFeatureOverrides[fk])}
                      onChange={(e) =>
                        setSubFeatureOverrides((prev) => ({ ...prev, [fk]: e.target.checked }))
                      }
                    />
                    <span>{isAr ? FEATURE_LABELS[fk].ar : FEATURE_LABELS[fk].en}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="subAutoRenewChk"
                type="checkbox"
                checked={subAutoRenew}
                onChange={(e) => setSubAutoRenew(e.target.checked)}
              />
              <Label htmlFor="subAutoRenewChk">{isAr ? 'التجديد التلقائي مفعل' : 'Auto-Renew Enabled'}</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingCompanyId(null)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={subSaving}>
                {subSaving ? '...' : isAr ? 'حفظ التغييرات' : 'Save Subscription'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG 2: CREATE / EDIT SUBSCRIPTION PLAN                 */}
      {/* ========================================================= */}
      <Dialog open={planDialogOpen} onOpenChange={setPlanDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'إعداد باقة اشتراك' : 'Configure Subscription Plan'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Plan ID</Label>
                <Input required dir="ltr" value={planForm.id} onChange={(e) => setPlanForm((f) => ({ ...f, id: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Code</Label>
                <Input required dir="ltr" value={planForm.code} onChange={(e) => setPlanForm((f) => ({ ...f, code: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Currency</Label>
                <Input required dir="ltr" value={planForm.currency} onChange={(e) => setPlanForm((f) => ({ ...f, currency: e.target.value }))} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{isAr ? 'اسم الباقة (EN)' : 'Plan Name (EN)'}</Label>
                <Input required value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'اسم الباقة (AR)' : 'Plan Name (AR)'}</Label>
                <Input dir="rtl" value={planForm.nameAr} onChange={(e) => setPlanForm((f) => ({ ...f, nameAr: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الوصف (EN)' : 'Description (EN)'}</Label>
                <Input value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الوصف (AR)' : 'Description (AR)'}</Label>
                <Input dir="rtl" value={planForm.descriptionAr} onChange={(e) => setPlanForm((f) => ({ ...f, descriptionAr: e.target.value }))} />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>{isAr ? 'السعر الشهري' : 'Monthly Price'}</Label>
                <Input type="number" min={0} value={planForm.monthlyPrice} onChange={(e) => setPlanForm((f) => ({ ...f, monthlyPrice: Number(e.target.value || 0) }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'السعر السنوي' : 'Annual Price'}</Label>
                <Input type="number" min={0} value={planForm.annualPrice} onChange={(e) => setPlanForm((f) => ({ ...f, annualPrice: Number(e.target.value || 0) }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'سقف الموظفين النشطين (فارغ=مخصص)' : 'Max Active Employees (Blank=Custom)'}</Label>
                <Input type="number" min={1} placeholder="Custom" value={planForm.maxActiveEmployees} onChange={(e) => setPlanForm((f) => ({ ...f, maxActiveEmployees: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'سقف AI شهرياً' : 'Monthly AI Requests'}</Label>
                <Input type="number" min={0} value={planForm.monthlyAiRequestsLimit} onChange={(e) => setPlanForm((f) => ({ ...f, monthlyAiRequestsLimit: Number(e.target.value || 0) }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'التخزين (MB)' : 'Storage Limit (MB)'}</Label>
                <Input type="number" min={0} value={planForm.storageLimitMb} onChange={(e) => setPlanForm((f) => ({ ...f, storageLimitMb: Number(e.target.value || 0) }))} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'سقف التصدير شهرياً' : 'Monthly Exports'}</Label>
                <Input type="number" min={0} value={planForm.monthlyExportsLimit} onChange={(e) => setPlanForm((f) => ({ ...f, monthlyExportsLimit: Number(e.target.value || 0) }))} />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
              {FEATURE_KEYS.map((fk) => (
                <label key={fk} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planForm.features[fk]}
                    onChange={(e) =>
                      setPlanForm((f) => ({
                        ...f,
                        features: { ...f.features, [fk]: e.target.checked },
                      }))
                    }
                  />
                  <span>{isAr ? FEATURE_LABELS[fk].ar : FEATURE_LABELS[fk].en}</span>
                </label>
              ))}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPlanDialogOpen(false)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={savingPlan}>
                {savingPlan ? '...' : isAr ? 'حفظ الباقة' : 'Save Plan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG 3: ISSUE BILLING INVOICE                           */}
      {/* ========================================================= */}
      <Dialog open={issueInvoiceOpen} onOpenChange={setIssueInvoiceOpen}>
        <DialogContent className="max-w-lg" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'إصدار فاتورة اشتراك' : 'Issue Billing Invoice'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateInvoice} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>{isAr ? 'الشركة' : 'Company'}</Label>
              <Select value={invCompanyId} onValueChange={setInvCompanyId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeDataset.companies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{isAr ? 'الباقة' : 'Plan'}</Label>
                <Select
                  value={invPlanId}
                  onValueChange={(v) => {
                    setInvPlanId(v);
                    const p = activeDataset.plans.find((x) => x.id === v);
                    if (p) setInvUnitAmount(String(invInterval === 'annual' ? p.annualPrice : p.monthlyPrice));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {activeDataset.plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {isAr ? p.nameAr : p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الدورة' : 'Interval'}</Label>
                <Select
                  value={invInterval}
                  onValueChange={(v) => {
                    const iv = v as BillingInterval;
                    setInvInterval(iv);
                    const p = activeDataset.plans.find((x) => x.id === invPlanId);
                    if (p) setInvUnitAmount(String(iv === 'annual' ? p.annualPrice : p.monthlyPrice));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">monthly</SelectItem>
                    <SelectItem value="annual">annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'المبلغ' : 'Amount'}</Label>
                <Input type="number" step="0.01" required value={invUnitAmount} onChange={(e) => setInvUnitAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'الخصم' : 'Discount'}</Label>
                <Input type="number" step="0.01" value={invDiscount} onChange={(e) => setInvDiscount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'العملة' : 'Currency'}</Label>
                <Input dir="ltr" value={invCurrency} onChange={(e) => setInvCurrency(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</Label>
                <Input type="date" value={invDueDate} onChange={(e) => setInvDueDate(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={invTaxEnabled}
                  onChange={(e) => setInvTaxEnabled(e.target.checked)}
                />
                <span>{isAr ? 'تطبيق ضريبة على هذه الفاتورة' : 'Apply Tax'}</span>
              </label>
              {invTaxEnabled && (
                <Input
                  type="number"
                  step="0.1"
                  placeholder="Tax %"
                  value={invTaxRate}
                  onChange={(e) => setInvTaxRate(e.target.value)}
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Payment Mode</Label>
                <Select value={invPaymentMode} onValueChange={(v) => setInvPaymentMode(v as PaymentMode)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">manual</SelectItem>
                    <SelectItem value="test">test</SelectItem>
                    <SelectItem value="verified_live">verified_live</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Provider</Label>
                <Select value={invProvider} onValueChange={(v) => setInvProvider(v as PaymentProviderId)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">manual</SelectItem>
                    <SelectItem value="paytabs">paytabs</SelectItem>
                    <SelectItem value="hyperpay">hyperpay</SelectItem>
                    <SelectItem value="tap">tap</SelectItem>
                    <SelectItem value="stripe">stripe</SelectItem>
                    <SelectItem value="regional_gateway">regional_gateway</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>{isAr ? 'ملاحظات' : 'Notes'}</Label>
              <Input value={invNotes} onChange={(e) => setInvNotes(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIssueInvoiceOpen(false)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={creatingInv}>
                {creatingInv ? '...' : isAr ? 'إصدار الفاتورة' : 'Issue Invoice'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG 4: RECORD MANUAL PAYMENT                           */}
      {/* ========================================================= */}
      <Dialog open={Boolean(manualPayInvoice)} onOpenChange={(o) => !o && setManualPayInvoice(null)}>
        <DialogContent className="max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'تسجيل سداد يدوي' : 'Record Manual Payment'}
            </DialogTitle>
            <DialogDescription>
              {manualPayInvoice?.invoiceNumber} · {manualPayInvoice?.companyName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordManualPayment} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>{isAr ? 'رقم المرجع البنكي' : 'Payment Reference #'}</Label>
              <Input required value={payReference} onChange={(e) => setPayReference(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{isAr ? 'المبلغ' : 'Amount'}</Label>
                <Input type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{isAr ? 'طريقة السداد' : 'Method'}</Label>
                <Select
                  value={payMethod}
                  onValueChange={(v) => setPayMethod(v as PaymentRecord['paymentMethod'])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">bank_transfer</SelectItem>
                    <SelectItem value="wire">wire</SelectItem>
                    <SelectItem value="check">check</SelectItem>
                    <SelectItem value="cash">cash</SelectItem>
                    <SelectItem value="manual_adjustment">manual_adjustment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={payVerifyNow}
                onChange={(e) => setPayVerifyNow(e.target.checked)}
              />
              <span>{isAr ? 'تأكيد الدفعة وتفعيل الاشتراك فوراً' : 'Verify & activate subscription immediately'}</span>
            </label>
            <div className="space-y-1">
              <Label>{isAr ? 'ملاحظات' : 'Notes'}</Label>
              <Input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setManualPayInvoice(null)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={recordingPay}>
                {recordingPay ? '...' : isAr ? 'حفظ السداد' : 'Save Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG 5: REFUND / CREDIT NOTE                            */}
      {/* ========================================================= */}
      <Dialog open={Boolean(refundInvoiceTarget)} onOpenChange={(o) => !o && setRefundInvoiceTarget(null)}>
        <DialogContent className="max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'إصدار إشعار دائن / استرداد' : 'Issue Credit Note / Refund'}
            </DialogTitle>
            <DialogDescription>
              {refundInvoiceTarget?.invoiceNumber} ({refundInvoiceTarget?.totalAmount} {refundInvoiceTarget?.currency})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRefundInvoice} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label>{isAr ? 'مبلغ الاسترداد' : 'Refund Amount'}</Label>
              <Input type="number" step="0.01" required value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{isAr ? 'سبب الاسترداد' : 'Reason'}</Label>
              <Textarea rows={2} required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRefundInvoiceTarget(null)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="destructive" disabled={refunding}>
                {refunding ? '...' : isAr ? 'إصدار إشعار دائن' : 'Issue Credit Note'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================= */}
      {/* DIALOG 6: SCOPED SUPPORT DIAGNOSTICS INSPECTOR            */}
      {/* ========================================================= */}
      <Dialog open={Boolean(diagnosticsDrawerData)} onOpenChange={(o) => !o && setDiagnosticsDrawerData(null)}>
        <DialogContent className="max-w-lg" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {isAr ? 'التشخيص المقيد بالصلاحية' : 'Scoped Support Diagnostics'}
            </DialogTitle>
            <DialogDescription>{diagnosticsDrawerData?.companyName}</DialogDescription>
          </DialogHeader>
          {diagnosticsDrawerData && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-900">
                <p className="font-semibold">Grant ID: {diagnosticsDrawerData.payload.grant.id}</p>
                <p>Scope: {diagnosticsDrawerData.payload.grant.scope}</p>
                <p>Expires: {diagnosticsDrawerData.payload.grant.expiresAt}</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 space-y-1 tabular-nums">
                <p>
                  Plan: <strong>{diagnosticsDrawerData.payload.subscription?.planCode || '—'}</strong> · Status:{' '}
                  <strong>{diagnosticsDrawerData.payload.subscription?.status || '—'}</strong>
                </p>
                <p>
                  Active Employees: <strong>{diagnosticsDrawerData.payload.usageMeter?.activeEmployeesCount ?? 0}</strong> ·
                  Inactive: <strong>{diagnosticsDrawerData.payload.usageMeter?.inactiveEmployeesCount ?? 0}</strong>
                </p>
                <p>
                  AI Requests (Mo): <strong>{diagnosticsDrawerData.payload.usageMeter?.aiRequestsCount ?? 0}</strong> ·
                  Exports (Mo): <strong>{diagnosticsDrawerData.payload.usageMeter?.exportsCount ?? 0}</strong>
                </p>
                <p>
                  Invoices: <strong>{diagnosticsDrawerData.payload.invoicesCount}</strong> · Pending Requests:{' '}
                  <strong>{diagnosticsDrawerData.payload.pendingRequestsCount}</strong>
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invoice / Credit Note Print Dialog */}
      <InvoicePrintDialog
        invoice={printInvoice}
        open={Boolean(printInvoice)}
        onOpenChange={(open) => !open && setPrintInvoice(null)}
        platformInfo={{
          legalName: settingsForm.platformLegalName,
          legalNameAr: settingsForm.platformLegalNameAr,
          billingEmail: settingsForm.platformBillingEmail,
          supportEmail: settingsForm.platformSupportEmail,
          supportPhone: settingsForm.platformSupportPhone,
        }}
      />
    </div>
  );
}
