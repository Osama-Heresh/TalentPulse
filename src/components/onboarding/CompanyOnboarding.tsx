import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CreditCard,
  Globe,
  ImagePlus,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  fetchPublicSaasConfig,
  initializeOnboardingSubscription,
} from '@/src/services/saasService';
import {
  createCompanyWithOnboarding,
  updateCompanyProfile,
  uploadCompanyLogo,
} from '@/src/services/tenantService';
import { SEEDED_SUBSCRIPTION_PLANS } from '@/src/utils/saasEngine';
import {
  COMPANY_SIZES,
  INDUSTRIES,
  VALIDATION_LIMITS,
  type BillingInterval,
  type CompanySize,
  type Industry,
  type SubscriptionPlan,
} from '@/src/types/domain';
import { BrandMark } from '@/src/components/auth/AuthScreens';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
]);

export function CompanyOnboarding({
  canCancel,
  onCancel,
  onOpenPlatformConsole,
}: {
  canCancel?: boolean;
  onCancel?: () => void;
  onOpenPlatformConsole?: () => void;
}) {
  const { firebaseUser, userProfile, platformSession, refreshTenant, signOut } = useAuth();
  const { locale, toggleLocale, t } = useLocale();
  const isAr = locale === 'ar';

  const suggestedDomain = useMemo(() => {
    const email = firebaseUser?.email || '';
    const domain = email.split('@')[1]?.toLowerCase() || '';
    return domain && !PUBLIC_EMAIL_DOMAINS.has(domain) ? domain : '';
  }, [firebaseUser?.email]);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [website, setWebsite] = useState('');
  const [emailDomain, setEmailDomain] = useState(suggestedDomain);
  const [country, setCountry] = useState('');
  const [industry, setIndustry] = useState<Industry>('technology');
  const [size, setSize] = useState<CompanySize>('101-250');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Phase 4.0 SaaS plan selection during onboarding
  const [plans, setPlans] = useState<SubscriptionPlan[]>(SEEDED_SUBSCRIPTION_PLANS);
  const [defaultTrialDays, setDefaultTrialDays] = useState(21);
  const [selectedPlanId, setSelectedPlanId] = useState('plan_business');
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [startMode, setStartMode] = useState<'trial' | 'manual_invoice'>('trial');
  const [billingContactEmail, setBillingContactEmail] = useState(firebaseUser?.email || '');

  useEffect(() => {
    fetchPublicSaasConfig()
      .then((cfg) => {
        if (Array.isArray(cfg.plans) && cfg.plans.length > 0) {
          setPlans(cfg.plans);
          if (!cfg.plans.some((p) => p.id === selectedPlanId)) {
            setSelectedPlanId(cfg.plans[0].id);
          }
        }
        if (typeof cfg.defaultTrialDays === 'number') {
          setDefaultTrialDays(cfg.defaultTrialDays);
        }
      })
      .catch(() => undefined);
  }, []);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || plans[0] || SEEDED_SUBSCRIPTION_PLANS[0],
    [plans, selectedPlanId],
  );

  useEffect(() => {
    if (!selectedPlan.trialEligible && startMode === 'trial') {
      setStartMode('manual_invoice');
    }
  }, [selectedPlan.trialEligible, startMode]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo must be under 2 MB.');
      return;
    }
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    setSubmitting(true);
    try {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 36);
      const companyId = `comp_${slug || 'org'}_${Date.now().toString(36)}`;

      const effectiveStartMode = selectedPlan.trialEligible ? startMode : 'manual_invoice';

      const createdCompanyId = await createCompanyWithOnboarding(
        firebaseUser.uid,
        userProfile?.displayName || firebaseUser.displayName || 'Company Owner',
        {
          companyId,
          name,
          nameAr,
          website,
          emailDomain,
          country,
          industry,
          size,
        },
      );

      if (logoFile) {
        try {
          const logoUrl = await uploadCompanyLogo(createdCompanyId, logoFile);
          await updateCompanyProfile(
            createdCompanyId,
            firebaseUser.uid,
            {
              name,
              nameAr,
              website,
              emailDomain,
              country,
              industry,
              size,
              logoUrl,
            },
            {
              actorName:
                userProfile?.displayName || firebaseUser.displayName || 'Company Owner',
              actorRole: 'company_owner',
            },
          );
        } catch {
          toast.message(t.onboarding.storageFallbackNote);
        }
      }

      try {
        await initializeOnboardingSubscription(createdCompanyId, {
          planId: selectedPlan.id,
          billingInterval,
          startMode: effectiveStartMode,
          billingContactName:
            userProfile?.displayName || firebaseUser.displayName || 'Company Owner',
          billingContactEmail: billingContactEmail || firebaseUser.email || '',
        });
      } catch (subErr) {
        console.warn('Subscription initialization fallback:', subErr);
      }

      toast.success(t.onboarding.successToast);
      await refreshTenant();
      onCancel?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create company workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-3">
            {onOpenPlatformConsole &&
              (platformSession.isPlatformStaff || platformSession.canBootstrapOwner) && (
                <Button variant="outline" size="sm" onClick={onOpenPlatformConsole}>
                  <ShieldCheck className="h-4 w-4 text-[#168B74]" />
                  {isAr ? 'لوحة مالك المنصة' : 'Platform Console'}
                </Button>
              )}
            {canCancel && onCancel && (
              <Button variant="outline" size="sm" onClick={onCancel}>
                {t.onboarding.cancelToWorkspace}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={toggleLocale}>
              <Globe className="h-4 w-4" />
              {locale === 'en' ? t.common.arabic : t.common.english}
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" />
              {t.common.signOut}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-10 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <p className="text-xs font-medium text-[#168B74] mb-1.5">{t.onboarding.stepBadge}</p>
            <h1 className="text-2xl font-bold text-[#102B46] text-balance">{t.onboarding.title}</h1>
            <p className="text-sm text-slate-500 mt-1">{t.onboarding.subtitle}</p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
          >
            {/* Logo Uploader */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-200">
              <div className="h-20 w-20 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Company logo preview"
                    className="h-full w-full object-contain p-1.5"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Building2 className="h-8 w-8 text-[#102B46]/50" />
                )}
              </div>
              <div className="flex-1">
                <Label className="block mb-1">{t.onboarding.logoLabel}</Label>
                <p className="text-xs text-slate-500 mb-3">{t.onboarding.logoHint}</p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5" />
                    {t.onboarding.uploadLogo}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleFileChange}
                    />
                  </label>
                  {logoPreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview(null);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t.onboarding.removeLogo}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <Label htmlFor="companyName">{t.onboarding.companyName} *</Label>
                <Input
                  id="companyName"
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.onboarding.companyNamePlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="companyNameAr">{t.onboarding.companyNameAr}</Label>
                <Input
                  id="companyNameAr"
                  dir="rtl"
                  maxLength={VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH}
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder={t.onboarding.companyNameArPlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emailDomain">{t.onboarding.emailDomain} *</Label>
                <Input
                  id="emailDomain"
                  required
                  dir="ltr"
                  minLength={3}
                  maxLength={VALIDATION_LIMITS.MAX_EMAIL_DOMAIN_LENGTH}
                  value={emailDomain}
                  onChange={(e) => setEmailDomain(e.target.value)}
                  placeholder={t.onboarding.emailDomainPlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website">{t.onboarding.website}</Label>
                <Input
                  id="website"
                  type="url"
                  dir="ltr"
                  maxLength={VALIDATION_LIMITS.MAX_WEBSITE_LENGTH}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder={t.onboarding.websitePlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="country">{t.onboarding.country} *</Label>
                <Input
                  id="country"
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.MAX_COUNTRY_LENGTH}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder={t.onboarding.countryPlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t.onboarding.industry} *</Label>
                <Select value={industry} onValueChange={(v) => setIndustry(v as Industry)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.onboarding.industryPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {INDUSTRIES.map((ind) => (
                      <SelectItem key={ind} value={ind}>
                        {t.industries[ind]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>{t.onboarding.size} *</Label>
                <Select value={size} onValueChange={(v) => setSize(v as CompanySize)}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.onboarding.sizePlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPANY_SIZES.map((sz) => (
                      <SelectItem key={sz} value={sz}>
                        {t.sizes[sz]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="billingContactEmail">
                  {isAr ? 'البريد الإلكتروني للفوترة' : 'Billing Contact Email'}
                </Label>
                <Input
                  id="billingContactEmail"
                  type="email"
                  dir="ltr"
                  value={billingContactEmail}
                  onChange={(e) => setBillingContactEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Phase 4.0 Plan Selection & Activation Mode */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#102B46] flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-[#168B74]" />
                    {isAr
                      ? 'اختيار باقة الاشتراك ودورة الفوترة'
                      : 'Select Subscription Plan & Billing Interval'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isAr
                      ? `تتوفر فترة تجريبية مجانية (${defaultTrialDays} يوماً) للباقات المؤهلة أو التفعيل المباشر بفاتورة يدوية.`
                      : `Start with a ${defaultTrialDays}-day free trial on eligible plans or request direct manual invoice activation.`}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
                  <button
                    type="button"
                    onClick={() => setBillingInterval('monthly')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      billingInterval === 'monthly'
                        ? 'bg-[#102B46] text-white'
                        : 'text-slate-600 hover:text-[#102B46]'
                    }`}
                  >
                    {isAr ? 'شهري' : 'Monthly'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingInterval('annual')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      billingInterval === 'annual'
                        ? 'bg-[#102B46] text-white'
                        : 'text-slate-600 hover:text-[#102B46]'
                    }`}
                  >
                    {isAr ? 'سنوي' : 'Annual'}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {plans.map((plan) => {
                  const selected = plan.id === selectedPlan.id;
                  const price =
                    billingInterval === 'annual' ? plan.annualPrice : plan.monthlyPrice;
                  const storageLabel =
                    plan.storageLimitMb >= 1024
                      ? `${Math.round(plan.storageLimitMb / 1024)} GB`
                      : `${plan.storageLimitMb} MB`;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`text-start rounded-xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        selected
                          ? 'border-[#168B74] bg-emerald-50/40 ring-1 ring-[#168B74]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#102B46]">
                            {isAr ? plan.nameAr : plan.name}
                          </span>
                          {selected && <Check className="h-4 w-4 text-[#168B74] shrink-0" />}
                        </div>
                        <p className="text-lg font-bold text-[#102B46] tabular-nums">
                          {plan.isCustomEnterprise && price <= 0
                            ? isAr
                              ? 'تعاقد مخصص'
                              : 'Custom'
                            : `${price} ${plan.currency}`}
                          <span className="text-[11px] font-normal text-slate-500">
                            /{billingInterval === 'annual' ? (isAr ? 'سنة' : 'yr') : isAr ? 'شهر' : 'mo'}
                          </span>
                        </p>
                      </div>

                      <div className="space-y-1 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                        <p className="tabular-nums">
                          {plan.maxActiveEmployees === null
                            ? isAr
                              ? 'موظفون نشطون: مخصص'
                              : 'Active seats: Custom'
                            : isAr
                              ? `حتى ${plan.maxActiveEmployees} موظفاً نشطاً`
                              : `Up to ${plan.maxActiveEmployees} active seats`}
                        </p>
                        <p className="tabular-nums">
                          {isAr
                            ? `${plan.monthlyAiRequestsLimit} طلب AI/شهر`
                            : `${plan.monthlyAiRequestsLimit} AI reqs/mo`}
                        </p>
                        <p className="tabular-nums">
                          {isAr ? `تخزين: ${storageLabel}` : `Storage: ${storageLabel}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={!selectedPlan.trialEligible}
                  onClick={() => setStartMode('trial')}
                  className={`rounded-lg border p-3 text-start transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    startMode === 'trial' && selectedPlan.trialEligible
                      ? 'border-[#168B74] bg-emerald-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#102B46]">
                    <Sparkles className="h-3.5 w-3.5 text-[#168B74]" />
                    {isAr
                      ? `بدء الفترة التجريبية المجانية (${selectedPlan.defaultTrialDays || defaultTrialDays} يوماً)`
                      : `Start ${selectedPlan.defaultTrialDays || defaultTrialDays}-Day Free Trial`}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {selectedPlan.trialEligible
                      ? isAr
                        ? 'دخول فوري بدون دفع مسبق للباقة المختارة.'
                        : 'Immediate workspace access on the selected plan tier.'
                      : isAr
                        ? 'باقة المؤسسات الكبرى تتطلب تفعيل تعاقد وفاتورة مباشرة.'
                        : 'Enterprise plans require direct invoice activation.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStartMode('manual_invoice')}
                  className={`rounded-lg border p-3 text-start transition-colors cursor-pointer ${
                    startMode === 'manual_invoice' || !selectedPlan.trialEligible
                      ? 'border-[#168B74] bg-emerald-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#102B46]">
                    <CreditCard className="h-3.5 w-3.5 text-[#102B46]" />
                    {isAr
                      ? 'إصدار فاتورة تحويل بنكي (تفعيل يدوي)'
                      : 'Issue Bank Transfer Invoice (Pending Activation)'}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {isAr
                      ? 'تصدر لك فاتورة رسمية في بوابة الاشتراك لإرسال مرجع التحويل.'
                      : 'Generates an official bilingual invoice in your Billing Portal for bank settlement.'}
                  </p>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <Button type="submit" variant="accent" size="lg" disabled={submitting}>
                {submitting ? t.onboarding.submittingBtn : t.onboarding.submitBtn}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
