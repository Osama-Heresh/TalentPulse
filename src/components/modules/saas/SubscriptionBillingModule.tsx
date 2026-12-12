import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Lock,
  Printer,
  RefreshCw,
  Shield,
  ShieldOff,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  fetchTenantSaasSummary,
  revokeSupportAccessAsCustomer,
  submitTenantSubscriptionRequest,
  updateTenantBillingContact,
  type TenantSaasSummaryResponse,
} from '@/src/services/saasService';
import type {
  BillingInterval,
  BillingInvoice,
  SaasFeatureKey,
  SubscriptionRequestRecord,
} from '@/src/types/domain';
import { InvoicePrintDialog } from '@/src/components/modules/saas/InvoicePrintDialog';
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

const FEATURE_LABELS: Record<SaasFeatureKey, { en: string; ar: string }> = {
  aiCopilot: { en: 'AI HR Copilot & Management Briefings', ar: 'مساعد الموارد البشرية الذكي والموجزات' },
  aiGeneration: { en: 'AI Job Descriptions & KPI Drafting', ar: 'توليد الأوصاف الوظيفية ومؤشرات الأداء' },
  cvParsing: { en: 'AI CV Parsing & Employee Matching', ar: 'تحليل السير الذاتية ومطابقة الوظائف' },
  talentIntelligence: { en: '9-Box Talent Matrix & Retention Analytics', ar: 'مصفوفة المواهب ومؤشرات الاستبقاء' },
  successionPlanning: { en: 'Critical Position Succession Planning', ar: 'تخطيط التعاقب للوظائف الحرجة' },
  advancedReports: { en: 'Executive Analytics & Management Reports', ar: 'التحليلات المتقدمة والتقارير الإدارية' },
  excelExports: { en: 'Structured Excel Workbook Exports', ar: 'تصدير التقارير بصيغة Excel' },
  apiAccess: { en: 'API Access & Webhook Readiness', ar: 'الوصول البرمجي API والربط المؤسسي' },
  customIntegrations: { en: 'Custom Enterprise Integrations & SLA', ar: 'تكاملات المؤسسات الكبرى المخصصة' },
  webhooksEnabled: { en: 'Webhooks', ar: 'خطافات الويب Webhooks' },
  hrisErpLmsConnectors: { en: 'HRIS/ERP/LMS Connectors', ar: 'موصلات HRIS و ERP و LMS' },
  enterpriseSso: { en: 'Enterprise SSO', ar: 'الدخول الموحد المؤسسي SSO' },
};

function MeterBar({
  label,
  used,
  limit,
  unit,
  percent,
  subtext,
}: {
  label: string;
  used: number;
  limit: number | null;
  unit?: string;
  percent: number | null;
  subtext?: string;
}) {
  const pct = percent === null ? 0 : Math.min(100, Math.max(0, percent));
  const barColor =
    pct >= 100
      ? 'bg-red-600'
      : pct >= 85
        ? 'bg-amber-600'
        : pct >= 70
          ? 'bg-amber-500'
          : 'bg-[#168B74]';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#102B46]">{label}</span>
        {percent !== null && (
          <span
            className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded ${
              pct >= 100
                ? 'bg-red-50 text-red-700'
                : pct >= 85
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {percent.toFixed(0)}%
          </span>
        )}
      </div>
      <div className="text-xl font-bold text-[#102B46] tabular-nums">
        {used}
        <span className="text-xs font-normal text-slate-500">
          {' '}
          / {limit === null ? '∞' : limit} {unit || ''}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${limit === null ? 15 : pct}%` }}
        />
      </div>
      {subtext && <p className="text-[11px] text-slate-500">{subtext}</p>}
    </div>
  );
}

export function SubscriptionBillingModule() {
  const { activeCompany, effectiveRole, refreshEntitlement } = useAuth();
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';

  const canRevokeSupport = ['super_admin', 'company_owner'].includes(effectiveRole);
  const [summary, setSummary] = useState<TenantSaasSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [planIntervalView, setPlanIntervalView] = useState<BillingInterval>('monthly');

  // Print invoice modal
  const [printingInvoice, setPrintingInvoice] = useState<BillingInvoice | null>(null);

  // Plan request modal
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqType, setReqType] = useState<SubscriptionRequestRecord['requestType']>('upgrade');
  const [reqTargetPlanId, setReqTargetPlanId] = useState('');
  const [reqInterval, setReqInterval] = useState<BillingInterval>('monthly');
  const [reqReason, setReqReason] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  // Manual payment notice modal
  const [payModalInvoice, setPayModalInvoice] = useState<BillingInvoice | null>(null);
  const [payRef, setPayRef] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payMethod, setPayMethod] = useState<'bank_transfer' | 'wire' | 'check' | 'cash'>('bank_transfer');
  const [payNotes, setPayNotes] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);

  // Billing contact form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactAddress, setContactAddress] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [autoRenew, setAutoRenew] = useState(false);
  const [savingContact, setSavingContact] = useState(false);

  const loadSummary = useCallback(async () => {
    if (!activeCompany?.id) return;
    setLoading(true);
    try {
      const data = await fetchTenantSaasSummary(activeCompany.id);
      setSummary(data);
      setPlanIntervalView(data.subscription?.billingInterval || 'monthly');
      setContactName(data.subscription?.billingContactName || '');
      setContactEmail(data.subscription?.billingContactEmail || '');
      setContactPhone(data.subscription?.billingContactPhone || '');
      setContactAddress(data.subscription?.billingAddress || '');
      setTaxNumber(data.subscription?.taxNumber || '');
      setAutoRenew(Boolean(data.subscription?.autoRenew));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load subscription portal.');
    } finally {
      setLoading(false);
    }
  }, [activeCompany?.id]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const sortedInvoices = useMemo(
    () =>
      [...(summary?.invoices || [])].sort((a, b) =>
        String(b.issueDate || '').localeCompare(String(a.issueDate || '')),
      ),
    [summary?.invoices],
  );

  const sortedRequests = useMemo(
    () => [...(summary?.requests || [])].reverse(),
    [summary?.requests],
  );

  const handleOpenPlanRequest = (
    type: SubscriptionRequestRecord['requestType'],
    targetPlanId?: string,
  ) => {
    setReqType(type);
    setReqTargetPlanId(targetPlanId || summary?.plan?.id || 'plan_business');
    setReqInterval(planIntervalView);
    setReqReason('');
    setReqModalOpen(true);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    setSubmittingReq(true);
    try {
      await submitTenantSubscriptionRequest(activeCompany.id, {
        requestType: reqType,
        targetPlanId: reqType === 'cancellation' ? undefined : reqTargetPlanId,
        targetBillingInterval: reqType === 'cancellation' ? undefined : reqInterval,
        reason: reqReason,
      });
      toast.success(
        isAr
          ? 'تم إرسال طلب الاشتراك بنجاح لإدارة الفوترة بالمنصة.'
          : 'Subscription request submitted for Platform Billing review.',
      );
      setReqModalOpen(false);
      await loadSummary();
      await refreshEntitlement();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleSubmitManualPaymentNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !payModalInvoice || !payRef.trim()) return;
    setSubmittingPay(true);
    try {
      await submitTenantSubscriptionRequest(activeCompany.id, {
        requestType: 'manual_payment_notice',
        invoiceId: payModalInvoice.id,
        paymentReference: payRef.trim(),
        amount: Number(payAmount) || payModalInvoice.totalAmount,
        paymentDate: payDate,
        paymentMethod: payMethod,
        reason: payNotes.trim() || `Manual payment confirmation for ${payModalInvoice.invoiceNumber}`,
      });
      toast.success(
        isAr
          ? 'تم تسجيل إشعار السداد بانتظار تحقق الإدارة المالية.'
          : 'Payment confirmation submitted and awaiting Finance verification.',
      );
      setPayModalInvoice(null);
      setPayRef('');
      setPayNotes('');
      await loadSummary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit payment confirmation.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleSaveBillingContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    setSavingContact(true);
    try {
      await updateTenantBillingContact(activeCompany.id, {
        billingContactName: contactName,
        billingContactEmail: contactEmail,
        billingContactPhone: contactPhone,
        billingAddress: contactAddress,
        taxNumber,
        autoRenew,
      });
      toast.success(
        isAr ? 'تم حفظ بيانات الفوترة والتجديد.' : 'Billing contact & renewal preferences saved.',
      );
      await loadSummary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save billing contact.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleRevokeGrant = async (grantId: string) => {
    if (!activeCompany) return;
    try {
      await revokeSupportAccessAsCustomer(activeCompany.id, grantId);
      toast.success(
        isAr
          ? 'تم سحب صلاحية دعم المنصة فوراً وتوثيقه.'
          : 'Support access grant immediately revoked and logged.',
      );
      await loadSummary();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke support access.');
    }
  };

  if (!activeCompany) return null;

  const ent = summary?.entitlement;
  const sub = summary?.subscription;
  const statusLabels: Record<string, { en: string; ar: string; tone: string }> = {
    trial: { en: 'Free Trial', ar: 'فترة تجريبية', tone: 'bg-sky-50 text-sky-800 border-sky-200' },
    active: { en: 'Active', ar: 'نشط', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
    past_due: { en: 'Past Due (Grace Period)', ar: 'متأخر السداد (فترة سماح)', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
    suspended: { en: 'Suspended', ar: 'معلق', tone: 'bg-red-50 text-red-800 border-red-200' },
    cancelled: { en: 'Cancelled', ar: 'ملغي', tone: 'bg-slate-100 text-slate-700 border-slate-300' },
    expired: { en: 'Expired (Read & Export)', ar: 'منتهي (قراءة وتصدير فقط)', tone: 'bg-red-50 text-red-800 border-red-200' },
    pending_activation: { en: 'Pending Activation', ar: 'بانتظار التفعيل', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  };
  const currentBadge =
    statusLabels[ent?.subscriptionStatus || 'trial'] || statusLabels.trial;

  return (
    <div className="space-y-6" dir={dir}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">
            {isAr ? 'بوابة الاشتراك والفوترة' : 'Subscription & Billing Portal'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAr
              ? 'إدارة الباقة الحالية، استهلاك المقاعد والذكاء الاصطناعي، الفواتير ثنائية اللغة، وطلبات الترقية.'
              : 'Manage your organization plan, active seat & AI consumption, bilingual invoices, and renewal settings.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadSummary()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {isAr ? 'تحديث' : 'Refresh'}
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => handleOpenPlanRequest('upgrade')}
            disabled={loading}
          >
            <ArrowUpRight className="h-4 w-4" />
            {isAr ? 'طلب ترقية / تجديد' : 'Upgrade / Renew Request'}
          </Button>
        </div>
      </div>

      {loading && !summary ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            {isAr ? 'جاري تحميل بيانات الاشتراك والفوترة...' : 'Loading subscription and billing details...'}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Restriction / Grace Banner */}
          {ent && ent.accessLevel !== 'full' && (
            <div
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                ent.accessLevel === 'grace'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-red-300 bg-red-50 text-red-950'
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold">
                    {isAr ? currentBadge.ar : currentBadge.en}
                  </p>
                  <p className="text-xs leading-relaxed">
                    {isAr ? ent.restrictionReasonAr : ent.restrictionReason}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="bg-white shrink-0"
                onClick={() => handleOpenPlanRequest('renewal')}
              >
                {isAr ? 'طلب تجديد / تفعيل' : 'Request Renewal'}
              </Button>
            </div>
          )}

          {/* Threshold Warnings */}
          {ent && ent.usage.activeWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center gap-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="font-semibold">
                {isAr ? 'تنبيهات استهلاك الباقة:' : 'Plan Usage Threshold Alerts:'}
              </span>
              {ent.usage.activeWarnings.map((w) => (
                <span
                  key={w.metric}
                  className="px-2 py-0.5 rounded bg-white border border-amber-200 font-medium tabular-nums"
                >
                  {w.metric}: {w.currentPercent.toFixed(0)}% ({w.thresholdPercent}%+)
                </span>
              ))}
            </div>
          )}

          <Tabs defaultValue="overview" dir={dir}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="overview">
                {isAr ? 'نظرة عامة والاستهلاك' : 'Plan & Usage'}
              </TabsTrigger>
              <TabsTrigger value="plans">
                {isAr ? 'الباقات والطلبات' : 'Plans & Requests'}
              </TabsTrigger>
              <TabsTrigger value="billing">
                {isAr ? 'الفواتير والمدفوعات' : 'Invoices & Payments'}
              </TabsTrigger>
              <TabsTrigger value="governance">
                {isAr ? 'جهات الفوترة ودعم المنصة' : 'Billing Contact & Support Access'}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: Overview & Meters */}
            <TabsContent value="overview" className="space-y-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-lg font-bold text-[#102B46]">
                          {isAr ? ent?.planNameAr || ent?.planName : ent?.planName}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold ${currentBadge.tone}`}
                        >
                          {isAr ? currentBadge.ar : currentBadge.en}
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          {ent?.planCode} · {sub?.billingInterval || 'monthly'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {isAr
                          ? 'سياسة المقاعد: يُحتسب الموظفون ذوو الحالة (نشط) فقط ضمن حد الباقة؛ بينما يُستثنى الموظفون المؤرشفون أو المنتهية خدمتهم.'
                          : 'Seat policy: Only Active employees count toward your plan seat limit; inactive/archived employees remain preserved without consuming active seats.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs tabular-nums shrink-0">
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                        <span className="text-slate-500 block">
                          {isAr ? 'السعر المتفق عليه' : 'Plan Price'}
                        </span>
                        <span className="text-sm font-bold text-[#102B46]">
                          {(sub?.customAgreementPrice ?? sub?.unitPrice ?? 0).toFixed(2)}{' '}
                          {sub?.currency || 'USD'}
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                        <span className="text-slate-500 block">
                          {isAr ? 'نهاية الفترة الحالية' : 'Period / Trial End'}
                        </span>
                        <span className="text-sm font-bold text-[#102B46]">
                          {String(sub?.currentPeriodEnd || '').slice(0, 10) || '—'}
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                        <span className="text-slate-500 block">
                          {isAr ? 'الأيام المتبقية' : 'Days Remaining'}
                        </span>
                        <span className="text-sm font-bold text-[#168B74]">
                          {ent?.daysUntilExpiration !== null && ent?.daysUntilExpiration !== undefined
                            ? `${Math.max(0, ent.daysUntilExpiration)}d`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {ent && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <MeterBar
                    label={isAr ? 'الموظفون النشطون (المقاعد)' : 'Active Employees (Seats)'}
                    used={ent.usage.activeEmployeesCount}
                    limit={ent.effectiveMaxActiveEmployees}
                    percent={ent.usage.activeEmployeesPercent}
                    subtext={
                      isAr
                        ? `المؤرشفون/غير النشطين: ${ent.usage.inactiveEmployeesCount} (غير محتسبين)`
                        : `Inactive / Archived: ${ent.usage.inactiveEmployeesCount} (not counted)`
                    }
                  />
                  <MeterBar
                    label={isAr ? 'طلبات الذكاء الاصطناعي (شهرياً)' : 'Monthly AI Requests'}
                    used={ent.usage.aiRequestsCount}
                    limit={ent.effectiveMonthlyAiRequestsLimit}
                    percent={ent.usage.aiRequestsPercent}
                    subtext={`CV: ${ent.usage.cvParsingCount} · Eval: ${ent.usage.aiEvalJobCount} · L&D: ${ent.usage.aiDevelopmentCount} · Copilot: ${ent.usage.aiCopilotCount}`}
                  />
                  <MeterBar
                    label={isAr ? 'مساحة التخزين الآمن' : 'Protected Storage Used'}
                    used={ent.usage.storageUsedMb}
                    limit={ent.effectiveStorageLimitMb}
                    unit="MB"
                    percent={ent.usage.storagePercent}
                    subtext={
                      isAr
                        ? 'السير الذاتية والوثائق والشهادات المحمية'
                        : 'Protected CVs, employee docs & certificates'
                    }
                  />
                  <MeterBar
                    label={isAr ? 'عمليات التصدير الشهرية' : 'Monthly Excel Exports'}
                    used={ent.usage.exportsCount}
                    limit={ent.effectiveExportsLimit}
                    percent={ent.usage.exportsPercent}
                    subtext={
                      isAr
                        ? 'تظل عمليات التصدير متاحة دائماً لحفظ بياناتكم'
                        : 'Data export always remains accessible even after expiration'
                    }
                  />
                </div>
              )}

              {/* Feature Entitlements */}
              {ent && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {isAr ? 'المزايا المشمولة في الباقة الحالية' : 'Included Plan Entitlements'}
                    </CardTitle>
                    <CardDescription>
                      {isAr
                        ? 'يتم التحقق من هذه الصلاحيات تلقائياً على الخادم عند تنفيذ أي إجراء.'
                        : 'Enforced authoritatively on the server across AI, storage, seats, and analytics routes.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(Object.keys(FEATURE_LABELS) as SaasFeatureKey[]).map((key) => {
                      const enabled = Boolean(ent.features[key]);
                      return (
                        <div
                          key={key}
                          className={`rounded-lg border p-3 flex items-center justify-between gap-2 text-xs ${
                            enabled
                              ? 'border-emerald-200 bg-emerald-50/40 text-[#102B46]'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <span className="font-medium">
                            {isAr ? FEATURE_LABELS[key].ar : FEATURE_LABELS[key].en}
                          </span>
                          {enabled ? (
                            <CheckCircle2 className="h-4 w-4 text-[#168B74] shrink-0" />
                          ) : (
                            <Lock className="h-4 w-4 text-slate-400 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* TAB 2: Plans & Requests */}
            <TabsContent value="plans" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#102B46]">
                    {isAr ? 'مقارنة باقات نبض المواهب' : 'Available Subscription Plans'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'أرسل طلب ترقية أو تخفيض أو تجديد ليتم مراجعته وإصدار الفاتورة من الإدارة المالية.'
                      : 'Submit an upgrade, downgrade, or renewal request for billing review and invoice issuance.'}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white">
                  <button
                    type="button"
                    onClick={() => setPlanIntervalView('monthly')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      planIntervalView === 'monthly'
                        ? 'bg-[#102B46] text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    {isAr ? 'شهري' : 'Monthly'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanIntervalView('annual')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      planIntervalView === 'annual'
                        ? 'bg-[#102B46] text-white'
                        : 'text-slate-600'
                    }`}
                  >
                    {isAr ? 'سنوي' : 'Annual'}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(summary?.plans || []).map((plan) => {
                  const isCurrent = plan.id === ent?.planId;
                  const price =
                    planIntervalView === 'annual' ? plan.annualPrice : plan.monthlyPrice;
                  const isUpgrade =
                    (summary?.plan?.sortOrder || 0) < plan.sortOrder;

                  return (
                    <Card
                      key={plan.id}
                      className={isCurrent ? 'border-[#168B74] ring-1 ring-[#168B74]' : ''}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-base">
                            {isAr ? plan.nameAr : plan.name}
                          </CardTitle>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded bg-[#168B74] text-white text-[10px] font-bold">
                              {isAr ? 'الحالية' : 'CURRENT'}
                            </span>
                          )}
                        </div>
                        <CardDescription className="text-xs min-h-[42px]">
                          {isAr ? plan.descriptionAr : plan.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-2xl font-bold text-[#102B46] tabular-nums">
                          {price} {plan.currency}
                          <span className="text-xs font-normal text-slate-500">
                            /{planIntervalView === 'annual' ? (isAr ? 'سنة' : 'yr') : isAr ? 'شهر' : 'mo'}
                          </span>
                        </p>
                        <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3 tabular-nums">
                          <p>
                            •{' '}
                            {plan.maxActiveEmployees === null
                              ? isAr
                                ? 'مقاعد نشطة: تعاقد مخصص'
                                : 'Active seats: Custom'
                              : isAr
                                ? `حتى ${plan.maxActiveEmployees} موظفاً نشطاً`
                                : `Up to ${plan.maxActiveEmployees} active employees`}
                          </p>
                          <p>
                            •{' '}
                            {isAr
                              ? `${plan.monthlyAiRequestsLimit} طلب AI شهرياً`
                              : `${plan.monthlyAiRequestsLimit} AI requests / month`}
                          </p>
                          <p>
                            •{' '}
                            {isAr
                              ? `تخزين ${(plan.storageLimitMb / 1024).toFixed(1)} جيجابايت`
                              : `${(plan.storageLimitMb / 1024).toFixed(1)} GB secure storage`}
                          </p>
                        </div>

                        <Button
                          variant={isCurrent ? 'outline' : 'accent'}
                          size="sm"
                          className="w-full"
                          onClick={() =>
                            handleOpenPlanRequest(
                              isCurrent
                                ? 'renewal'
                                : plan.isCustomEnterprise
                                  ? 'custom_enterprise'
                                  : isUpgrade
                                    ? 'upgrade'
                                    : 'downgrade',
                              plan.id,
                            )
                          }
                        >
                          {isCurrent
                            ? isAr
                              ? 'طلب تجديد الباقة'
                              : 'Request Renewal'
                            : plan.isCustomEnterprise
                              ? isAr
                                ? 'طلب عرض مؤسسي مخصص'
                                : 'Request Enterprise Quote'
                              : isUpgrade
                                ? isAr
                                  ? 'طلب ترقية'
                                  : 'Request Upgrade'
                                : isAr
                                  ? 'طلب تغيير الباقة'
                                  : 'Request Plan Change'}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Subscription Requests Ledger */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">
                      {isAr ? 'سجل طلبات الاشتراك والإلغاء' : 'Subscription Change & Renewal Requests'}
                    </CardTitle>
                    <CardDescription>
                      {isAr
                        ? 'إلغاء الاشتراك لا يحذف بيانات الموظفين؛ بل يحول الحساب للوضع المقيد للقراءة والتصدير بعد انتهاء الفترة.'
                        : 'Cancelling preserves all organizational and employee records in read-and-export mode.'}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => handleOpenPlanRequest('cancellation')}
                  >
                    <XCircle className="h-4 w-4" />
                    {isAr ? 'طلب إلغاء الاشتراك' : 'Request Cancellation'}
                  </Button>
                </CardHeader>
                <CardContent>
                  {sortedRequests.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isAr ? 'لا توجد طلبات اشتراك مسجلة حتى الآن.' : 'No subscription requests submitted yet.'}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 text-start font-medium">{isAr ? 'النوع' : 'Type'}</th>
                            <th className="py-2 text-start font-medium">{isAr ? 'الباقة المستهدفة' : 'Target Plan'}</th>
                            <th className="py-2 text-start font-medium">{isAr ? 'مقدم الطلب' : 'Requested By'}</th>
                            <th className="py-2 text-start font-medium">{isAr ? 'ملاحظات' : 'Details / Review Note'}</th>
                            <th className="py-2 text-end font-medium">{isAr ? 'الحالة' : 'Status'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sortedRequests.map((r) => (
                            <tr key={r.id}>
                              <td className="py-2.5 font-semibold text-[#102B46]">{r.requestType}</td>
                              <td className="py-2.5 text-slate-600">
                                {r.targetPlanId || '—'} {r.targetBillingInterval ? `(${r.targetBillingInterval})` : ''}
                              </td>
                              <td className="py-2.5 text-slate-600">{r.requestedByName}</td>
                              <td className="py-2.5 text-slate-500">
                                {r.reviewNote || r.reason || r.paymentReference || '—'}
                              </td>
                              <td className="py-2.5 text-end font-semibold uppercase text-[#168B74]">
                                {r.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: Invoices & Payments */}
            <TabsContent value="billing" className="space-y-6">
              {summary?.settings?.activeManualPaymentEnabled && (
                <Card className="border-emerald-200 bg-emerald-50/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2 text-[#102B46]">
                      <CreditCard className="h-4 w-4 text-[#168B74]" />
                      {isAr ? 'تعليمات السداد عبر الحوالة البنكية اليدوية' : 'Manual Bank Transfer & Invoice Settlement Instructions'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-slate-700">
                    <p>
                      {isAr
                        ? summary.settings.bankTransferInstructionsAr
                        : summary.settings.bankTransferInstructions}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isAr
                        ? `بريد الفوترة: ${summary.settings.platformBillingEmail} · هاتف الدعم: ${summary.settings.platformSupportPhone}`
                        : `Finance desk: ${summary.settings.platformBillingEmail} · Support: ${summary.settings.platformSupportPhone}`}
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'سجل الفواتير والإشعارات الدائنة' : 'Invoices & Credit Notes'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {sortedInvoices.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isAr ? 'لا توجد فواتير مصدرة بعد.' : 'No invoices issued yet for this organization.'}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 text-start font-medium">{isAr ? 'رقم المستند' : 'Document #'}</th>
                            <th className="py-2.5 text-start font-medium">{isAr ? 'الباقة' : 'Plan'}</th>
                            <th className="py-2.5 text-start font-medium">{isAr ? 'الإصدار / الاستحقاق' : 'Issue / Due'}</th>
                            <th className="py-2.5 text-end font-medium">{isAr ? 'المبلغ' : 'Total'}</th>
                            <th className="py-2.5 text-center font-medium">{isAr ? 'الحالة' : 'Status'}</th>
                            <th className="py-2.5 text-end font-medium">{isAr ? 'الإجراءات' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {sortedInvoices.map((inv) => {
                            const isOpenInvoice =
                              inv.documentType === 'invoice' &&
                              (inv.status === 'issued' || inv.status === 'overdue');
                            return (
                              <tr key={inv.id}>
                                <td className="py-3 font-mono font-semibold text-[#102B46]">
                                  {inv.invoiceNumber}
                                  {inv.documentType === 'credit_note' && (
                                    <span className="ms-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                      CN
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 text-slate-700">
                                  {isAr && inv.planNameAr ? inv.planNameAr : inv.planName}
                                </td>
                                <td className="py-3 text-slate-500">
                                  {inv.issueDate} / {inv.dueDate}
                                </td>
                                <td className="py-3 text-end font-semibold text-[#102B46]">
                                  {inv.totalAmount.toFixed(2)} {inv.currency}
                                </td>
                                <td className="py-3 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                                      inv.status === 'paid'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : inv.status === 'overdue'
                                          ? 'bg-red-50 text-red-700'
                                          : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {inv.status}
                                  </span>
                                </td>
                                <td className="py-3 text-end">
                                  <div className="inline-flex items-center gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setPrintingInvoice(inv)}
                                    >
                                      <Printer className="h-3.5 w-3.5" />
                                      {isAr ? 'عرض / PDF' : 'Print PDF'}
                                    </Button>
                                    {isOpenInvoice && (
                                      <Button
                                        variant="accent"
                                        size="sm"
                                        onClick={() => {
                                          setPayModalInvoice(inv);
                                          setPayAmount(String(inv.totalAmount));
                                          setPayRef('');
                                          setPayNotes('');
                                        }}
                                      >
                                        {isAr ? 'تأكيد حوالة' : 'Confirm Transfer'}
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
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isAr ? 'سجل المدفوعات والتحقق المالي' : 'Payment Records & Verification'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(summary?.payments || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isAr ? 'لا توجد دفعات مسجلة حتى الآن.' : 'No payment transactions recorded yet.'}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 text-start font-medium">{isAr ? 'الفاتورة' : 'Invoice'}</th>
                            <th className="py-2 text-start font-medium">{isAr ? 'المرجع' : 'Reference'}</th>
                            <th className="py-2 text-start font-medium">{isAr ? 'الوسيلة' : 'Method / Mode'}</th>
                            <th className="py-2 text-end font-medium">{isAr ? 'المبلغ' : 'Amount'}</th>
                            <th className="py-2 text-end font-medium">{isAr ? 'حالة التحقق' : 'Verification'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {summary?.payments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 font-mono font-semibold text-[#102B46]">{p.invoiceNumber}</td>
                              <td className="py-2.5 font-mono text-slate-700">{p.referenceNumber}</td>
                              <td className="py-2.5 text-slate-600">
                                {p.paymentMethod} ({p.paymentMode})
                              </td>
                              <td className="py-2.5 text-end font-semibold text-[#102B46]">
                                {p.amount.toFixed(2)} {p.currency}
                              </td>
                              <td className="py-2.5 text-end font-semibold uppercase text-[#168B74]">
                                {p.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: Governance, Contact & Support Access */}
            <TabsContent value="governance" className="space-y-6">
              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {isAr ? 'بيانات مسؤول الفوترة والتجديد' : 'Billing Contact & Renewal Preferences'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSaveBillingContact} className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label>{isAr ? 'اسم مسؤول الفوترة' : 'Billing Contact Name'}</Label>
                          <Input
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>{isAr ? 'بريد الفوترة' : 'Billing Email'}</Label>
                          <Input
                            type="email"
                            dir="ltr"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>{isAr ? 'رقم الهاتف' : 'Phone'}</Label>
                          <Input
                            dir="ltr"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>{isAr ? 'الرقم الضريبي (اختياري)' : 'Tax / VAT Number (Optional)'}</Label>
                          <Input
                            dir="ltr"
                            value={taxNumber}
                            onChange={(e) => setTaxNumber(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label>{isAr ? 'عنوان الفوترة' : 'Billing Address'}</Label>
                        <Input
                          value={contactAddress}
                          onChange={(e) => setContactAddress(e.target.value)}
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-medium text-[#102B46] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoRenew}
                          onChange={(e) => setAutoRenew(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        {isAr
                          ? 'طلب التجديد التلقائي عند الاستحقاق (وفق اتفاقية الدفع المعتمدة)'
                          : 'Enable auto-renewal preference at billing period end'}
                      </label>
                      <div className="flex justify-end">
                        <Button type="submit" variant="accent" size="sm" disabled={savingContact}>
                          {savingContact
                            ? isAr
                              ? 'جاري الحفظ...'
                              : 'Saving...'
                            : isAr
                              ? 'حفظ بيانات الفوترة'
                              : 'Save Billing Preferences'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#168B74]" />
                      {isAr ? 'مسؤولو الشركة المخولون' : 'Authorized Company Admins'}
                    </CardTitle>
                    <CardDescription>
                      {isAr
                        ? 'الأدوار المصرح لها بإدارة الاشتراك والفوترة داخل هذه الشركة.'
                        : 'Tenant members with administrative billing visibility.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="divide-y divide-slate-100">
                    {(summary?.companyAdmins || []).map((m) => (
                      <div key={m.userId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-[#102B46]">{m.displayName}</p>
                          <p className="text-slate-500">{m.jobTitle || m.userId}</p>
                        </div>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {m.role}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Audited Support Access Grants */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'صلاحيات دعم المنصة الخاضعة للتدقيق' : 'Audited Support Access Grants'}
                  </CardTitle>
                  <CardDescription>
                    {isAr
                      ? 'أي دخول فني مؤقت لدعم المنصة يكون مقيداً بمدة زمنية ومسجلاً بالكامل، ويمكن لمالك الشركة سحبه فوراً.'
                      : 'Time-boxed support diagnostics grants are fully audited and can be revoked immediately by the Company Owner.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(summary?.supportGrants || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isAr
                        ? 'لا توجد أذونات دعم نشطة أو سابقة لهذه الشركة.'
                        : 'No support access grants issued for this tenant.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {summary?.supportGrants.map((g) => (
                        <div
                          key={g.id}
                          className="rounded-lg border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#102B46]">{g.supportAdminEmail}</span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                                {g.scope}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  g.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {g.status}
                              </span>
                            </div>
                            <p className="text-slate-600">{g.purpose}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {isAr ? 'تنتهي في:' : 'Expires:'} {String(g.expiresAt).slice(0, 19).replace('T', ' ')} UTC
                            </p>
                          </div>

                          {canRevokeSupport && g.status === 'active' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600 border-red-200 hover:bg-red-50 shrink-0"
                              onClick={() => void handleRevokeGrant(g.id)}
                            >
                              <ShieldOff className="h-3.5 w-3.5" />
                              {isAr ? 'سحب الصلاحية فوراً' : 'Revoke Access Now'}
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Subscription History */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <History className="h-4 w-4 text-[#168B74]" />
                    {isAr ? 'سجل تغييرات الاشتراك' : 'Subscription Lifecycle History'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(summary?.history || []).length === 0 ? (
                    <p className="text-xs text-slate-500">—</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {[...(summary?.history || [])].reverse().map((h) => (
                        <div key={h.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                          <div>
                            <p className="font-medium text-[#102B46]">
                              {isAr && h.summaryAr ? h.summaryAr : h.summary}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {h.actorName} · {h.eventType} ({h.newStatus})
                            </p>
                          </div>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                            {String(h.effectiveAt || '').slice(0, 10)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Printable Invoice Dialog */}
      <InvoicePrintDialog
        invoice={printingInvoice}
        open={Boolean(printingInvoice)}
        onOpenChange={(open) => !open && setPrintingInvoice(null)}
        platformInfo={{
          legalName: summary?.settings?.platformLegalName,
          legalNameAr: summary?.settings?.platformLegalNameAr,
          billingEmail: summary?.settings?.platformBillingEmail,
          supportEmail: summary?.settings?.platformSupportEmail,
          supportPhone: summary?.settings?.platformSupportPhone,
        }}
      />

      {/* Plan Request Dialog */}
      <Dialog open={reqModalOpen} onOpenChange={setReqModalOpen}>
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {reqType === 'cancellation'
                ? isAr
                  ? 'طلب إلغاء الاشتراك'
                  : 'Request Subscription Cancellation'
                : isAr
                  ? 'إرسال طلب اشتراك / ترقية / تجديد'
                  : 'Submit Subscription Request'}
            </DialogTitle>
            <DialogDescription>
              {isAr
                ? 'سيتم إشعار فريق الفوترة بالمنصة ومراجعة الطلب دون أي خصم تلقائي غير مصرح.'
                : 'Your request is queued for Platform Billing review and official invoice issuance.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            <div className="space-y-1.5">
              <Label>{isAr ? 'نوع الطلب' : 'Request Type'}</Label>
              <Select
                value={reqType}
                onValueChange={(v) => setReqType(v as SubscriptionRequestRecord['requestType'])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upgrade">{isAr ? 'ترقية الباقة' : 'Upgrade Plan'}</SelectItem>
                  <SelectItem value="downgrade">{isAr ? 'تخفيض الباقة' : 'Downgrade Plan'}</SelectItem>
                  <SelectItem value="renewal">{isAr ? 'تجديد الاشتراك' : 'Renew Subscription'}</SelectItem>
                  <SelectItem value="custom_enterprise">
                    {isAr ? 'عرض مخصص للمؤسسات' : 'Custom Enterprise Agreement'}
                  </SelectItem>
                  <SelectItem value="cancellation">
                    {isAr ? 'إلغاء الاشتراك' : 'Cancel Subscription'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {reqType !== 'cancellation' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{isAr ? 'الباقة المطلوبة' : 'Target Plan'}</Label>
                  <Select value={reqTargetPlanId} onValueChange={setReqTargetPlanId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(summary?.plans || []).map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {isAr ? p.nameAr : p.name} ({p.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{isAr ? 'دورة الفوترة' : 'Billing Interval'}</Label>
                  <Select
                    value={reqInterval}
                    onValueChange={(v) => setReqInterval(v as BillingInterval)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">{isAr ? 'شهري' : 'Monthly'}</SelectItem>
                      <SelectItem value="annual">{isAr ? 'سنوي' : 'Annual'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>{isAr ? 'ملاحظات أو سبب الطلب' : 'Notes / Reason'}</Label>
              <Textarea
                rows={3}
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder={
                  isAr ? 'أدخل تفاصيل الطلب أو عدد المقاعد المتوقع...' : 'Optional details or expected headcount...'
                }
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReqModalOpen(false)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={submittingReq}>
                {submittingReq ? (isAr ? 'جاري الإرسال...' : 'Submitting...') : isAr ? 'إرسال الطلب' : 'Submit Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manual Payment Transfer Confirmation Dialog */}
      <Dialog open={Boolean(payModalInvoice)} onOpenChange={(o) => !o && setPayModalInvoice(null)}>
        <DialogContent dir={dir}>
          <DialogHeader>
            <DialogTitle>
              {isAr ? 'تأكيد سداد حوالة يدوية' : 'Submit Manual Transfer Confirmation'}
            </DialogTitle>
            <DialogDescription>
              {payModalInvoice
                ? `${payModalInvoice.invoiceNumber} — ${payModalInvoice.totalAmount.toFixed(2)} ${payModalInvoice.currency}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitManualPaymentNotice} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{isAr ? 'رقم مرجع الحوالة *' : 'Transfer Reference # *'}</Label>
                <Input
                  required
                  dir="ltr"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="WIRE-2026-00912"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{isAr ? 'المبلغ المحوّل' : 'Amount Paid'}</Label>
                <Input
                  type="number"
                  step="0.01"
                  required
                  dir="ltr"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{isAr ? 'تاريخ التحويل' : 'Payment Date'}</Label>
                <Input
                  type="date"
                  dir="ltr"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{isAr ? 'طريقة الدفع' : 'Payment Method'}</Label>
                <Select
                  value={payMethod}
                  onValueChange={(v) =>
                    setPayMethod(v as 'bank_transfer' | 'wire' | 'check' | 'cash')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">{isAr ? 'حوالة بنكية' : 'Bank Transfer'}</SelectItem>
                    <SelectItem value="wire">{isAr ? 'حوالة سويفت' : 'Wire Transfer'}</SelectItem>
                    <SelectItem value="check">{isAr ? 'شيك بنكي' : 'Corporate Check'}</SelectItem>
                    <SelectItem value="cash">{isAr ? 'إيداع نقدي' : 'Bank Cash Deposit'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{isAr ? 'ملاحظات إضافية' : 'Additional Notes'}</Label>
              <Textarea
                rows={2}
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayModalInvoice(null)}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="accent" disabled={submittingPay}>
                {submittingPay
                  ? isAr
                    ? 'جاري التسجيل...'
                    : 'Submitting...'
                  : isAr
                    ? 'إرسال للتحقق المالي'
                    : 'Submit for Verification'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
