import React, { useEffect, useState } from 'react';
import { Building2, CreditCard, History, ImagePlus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  fetchTenantSaasSummary,
  revokeSupportAccessAsCustomer,
} from '@/src/services/saasService';
import {
  listCompanyMembers,
  updateCompanyProfile,
  uploadCompanyLogo,
} from '@/src/services/tenantService';
import { listAuditLogs } from '@/src/services/workforceService';
import {
  COMPANY_SIZES,
  INDUSTRIES,
  ROLES,
  VALIDATION_LIMITS,
  type AuditLog,
  type CompanyMember,
  type CompanySize,
  type Industry,
  type SupportAccessGrant,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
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

export function CompanySettingsModule({
  onOpenSubscription,
}: {
  onOpenSubscription?: () => void;
}) {
  const {
    activeCompany,
    firebaseUser,
    userProfile,
    effectiveRole,
    entitlement,
    refreshTenant,
  } = useAuth();
  const { locale, dir, t } = useLocale();
  const isAr = locale === 'ar';

  const canEditCompany = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Company Admin';

  const [name, setName] = useState(activeCompany?.name || '');
  const [nameAr, setNameAr] = useState(activeCompany?.nameAr || '');
  const [website, setWebsite] = useState(activeCompany?.website || '');
  const [emailDomain, setEmailDomain] = useState(activeCompany?.emailDomain || '');
  const [country, setCountry] = useState(activeCompany?.country || '');
  const [industry, setIndustry] = useState<Industry>(activeCompany?.industry || 'technology');
  const [size, setSize] = useState<CompanySize>(activeCompany?.size || '101-250');
  const [logoUrl, setLogoUrl] = useState(activeCompany?.logoUrl || '');
  const [saving, setSaving] = useState(false);

  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [supportGrants, setSupportGrants] = useState<SupportAccessGrant[]>([]);

  useEffect(() => {
    if (!activeCompany) return;
    setName(activeCompany.name);
    setNameAr(activeCompany.nameAr || '');
    setWebsite(activeCompany.website || '');
    setEmailDomain(activeCompany.emailDomain);
    setCountry(activeCompany.country);
    setIndustry(activeCompany.industry);
    setSize(activeCompany.size);
    setLogoUrl(activeCompany.logoUrl || '');

    setLoadingMembers(true);
    listCompanyMembers(activeCompany.id)
      .then(setMembers)
      .finally(() => setLoadingMembers(false));

    if (canEditCompany) {
      setLoadingAudit(true);
      listAuditLogs(activeCompany.id)
        .then(setAuditLogs)
        .catch(() => setAuditLogs([]))
        .finally(() => setLoadingAudit(false));

      fetchTenantSaasSummary(activeCompany.id)
        .then((s) => setSupportGrants(s.supportGrants.filter((g) => g.status === 'active')))
        .catch(() => setSupportGrants([]));
    }
  }, [activeCompany, canEditCompany]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeCompany) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t.settings.logoSizeError);
      return;
    }
    try {
      const uploadedUrl = await uploadCompanyLogo(activeCompany.id, file);
      setLogoUrl(uploadedUrl);
      toast.success(t.settings.logoUploadedToast);
    } catch {
      toast.error(t.onboarding.storageFallbackNote);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;
    setSaving(true);
    try {
      await updateCompanyProfile(
        activeCompany.id,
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
        { actorName, actorRole: effectiveRole },
      );
      toast.success(t.settings.saveSuccess);
      await refreshTenant();
      if (canEditCompany) {
        const freshLogs = await listAuditLogs(activeCompany.id).catch(() => auditLogs);
        setAuditLogs(freshLogs);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update company settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!activeCompany) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B46]">{t.settings.title}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t.settings.subtitle}</p>
      </div>

      <Tabs defaultValue="profile" dir={dir}>
        <TabsList>
          <TabsTrigger value="profile">{t.settings.tabProfile}</TabsTrigger>
          <TabsTrigger value="access">{t.settings.tabAccess}</TabsTrigger>
          {canEditCompany && <TabsTrigger value="audit">{t.settings.tabAudit}</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>{t.settings.isolationTitle}</CardTitle>
                <CardDescription>{t.settings.isolationDesc}</CardDescription>
              </div>
              {canEditCompany && onOpenSubscription && (
                <Button variant="outline" size="sm" onClick={onOpenSubscription}>
                  <CreditCard className="h-4 w-4 text-[#168B74]" />
                  {isAr ? 'بوابة الاشتراك والفوترة' : 'Subscription & Billing'}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">{t.topbar.tenantId}</span>
                  <span className="font-mono font-semibold text-[#102B46]">{activeCompany.id}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">{t.common.status}</span>
                  <span className="font-semibold text-[#168B74]">{activeCompany.status}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">{t.settings.tierLabel}</span>
                  <span className="font-semibold text-[#102B46] uppercase">
                    {entitlement
                      ? `${isAr ? entitlement.planNameAr : entitlement.planName} (${entitlement.subscriptionStatus})`
                      : activeCompany.subscriptionTier}
                  </span>
                </div>
              </div>

              {canEditCompany && supportGrants.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    {isAr
                      ? 'تصاريح دعم فني نشطة حالياً للمنصة'
                      : 'Active Audited Platform Support Access Grants'}
                  </div>
                  {supportGrants.map((grant) => (
                    <div
                      key={grant.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-white border border-amber-200 px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold text-[#102B46]">
                          {grant.supportAdminEmail} · <span className="font-mono">{grant.scope}</span>
                        </p>
                        <p className="text-slate-500">
                          {grant.purpose} · {isAr ? 'ينتهي:' : 'Expires:'}{' '}
                          {String(grant.expiresAt).slice(0, 16)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          void revokeSupportAccessAsCustomer(activeCompany.id, grant.id)
                            .then(() => {
                              setSupportGrants((prev) => prev.filter((x) => x.id !== grant.id));
                              toast.success(isAr ? 'تم سحب التصريح فوراً.' : 'Support access revoked.');
                            })
                            .catch((err) =>
                              toast.error(err instanceof Error ? err.message : 'Revoke failed.'),
                            );
                        }}
                      >
                        {isAr ? 'سحب الصلاحية فوراً' : 'Revoke Access'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.settings.profileTitle}</CardTitle>
              <CardDescription>{t.settings.profileDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-6">
                <div className="flex items-center gap-5 pb-5 border-b border-slate-200">
                  <div className="h-16 w-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={name}
                        className="h-full w-full object-contain p-1"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Building2 className="h-7 w-7 text-[#102B46]/50" />
                    )}
                  </div>
                  {canEditCompany && (
                    <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {t.onboarding.uploadLogo}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={handleLogoUpload}
                      />
                    </label>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="setName">{t.onboarding.companyName}</Label>
                    <Input
                      id="setName"
                      required
                      disabled={!canEditCompany}
                      maxLength={VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="setNameAr">{t.onboarding.companyNameAr}</Label>
                    <Input
                      id="setNameAr"
                      dir="rtl"
                      disabled={!canEditCompany}
                      maxLength={VALIDATION_LIMITS.MAX_COMPANY_NAME_LENGTH}
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="setDomain">{t.onboarding.emailDomain}</Label>
                    <Input
                      id="setDomain"
                      required
                      dir="ltr"
                      disabled={!canEditCompany}
                      maxLength={VALIDATION_LIMITS.MAX_EMAIL_DOMAIN_LENGTH}
                      value={emailDomain}
                      onChange={(e) => setEmailDomain(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="setWebsite">{t.onboarding.website}</Label>
                    <Input
                      id="setWebsite"
                      dir="ltr"
                      disabled={!canEditCompany}
                      maxLength={VALIDATION_LIMITS.MAX_WEBSITE_LENGTH}
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="setCountry">{t.onboarding.country}</Label>
                    <Input
                      id="setCountry"
                      required
                      disabled={!canEditCompany}
                      maxLength={VALIDATION_LIMITS.MAX_COUNTRY_LENGTH}
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.onboarding.industry}</Label>
                    <Select
                      value={industry}
                      disabled={!canEditCompany}
                      onValueChange={(v) => setIndustry(v as Industry)}
                    >
                      <SelectTrigger>
                        <SelectValue />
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
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>{t.onboarding.size}</Label>
                    <Select
                      value={size}
                      disabled={!canEditCompany}
                      onValueChange={(v) => setSize(v as CompanySize)}
                    >
                      <SelectTrigger>
                        <SelectValue />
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
                </div>

                {canEditCompany && (
                  <div className="flex justify-end">
                    <Button type="submit" variant="accent" disabled={saving}>
                      {saving ? t.common.saving : t.common.save}
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="access" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.settings.membersTitle}</CardTitle>
              <CardDescription>{t.settings.membersDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingMembers ? (
                <p className="text-sm text-slate-500">{t.common.loading}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 text-start font-medium">{t.settings.memberColName}</th>
                        <th className="py-2.5 text-start font-medium">{t.settings.memberColRole}</th>
                        <th className="py-2.5 text-start font-medium">{t.settings.memberColTitle}</th>
                        <th className="py-2.5 text-end font-medium">{t.settings.memberColStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {members.map((m) => (
                        <tr key={m.userId}>
                          <td className="py-3 font-medium text-[#102B46]">{m.displayName}</td>
                          <td className="py-3 text-slate-700">{t.roles[m.role].label}</td>
                          <td className="py-3 text-slate-500">{m.jobTitle || '—'}</td>
                          <td className="py-3 text-end text-xs font-medium text-[#168B74]">
                            {m.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#168B74]" />
                {t.settings.roleMatrixTitle}
              </CardTitle>
              <CardDescription>{t.settings.roleMatrixDesc}</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100">
              {ROLES.map((r) => (
                <div key={r} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#102B46]">{t.roles[r].label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{t.roles[r].scope}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{r}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {canEditCompany && (
          <TabsContent value="audit" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#168B74]" />
                  {t.settings.auditTitle}
                </CardTitle>
                <CardDescription>{t.settings.auditDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingAudit ? (
                  <p className="text-sm text-slate-500">{t.common.loading}</p>
                ) : auditLogs.length === 0 ? (
                  <p className="text-sm text-slate-500">{t.common.noResults}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2.5 text-start font-medium">{t.settings.auditColAction}</th>
                          <th className="py-2.5 text-start font-medium">{t.settings.auditColSummary}</th>
                          <th className="py-2.5 text-start font-medium">{t.settings.auditColActor}</th>
                          <th className="py-2.5 text-start font-medium">{t.settings.auditColRole}</th>
                          <th className="py-2.5 text-end font-medium">{t.settings.auditColTimestamp}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {auditLogs.map((log) => {
                          const ts = log.createdAt as { toDate?: () => Date } | undefined;
                          const dateStr = ts?.toDate ? ts.toDate().toLocaleString() : '—';
                          const roleLabel = log.actorRole
                            ? t.roles[log.actorRole]?.label || log.actorRole
                            : '—';
                          const metaEntries = log.metadata ? Object.entries(log.metadata).slice(0, 4) : [];
                          return (
                            <tr key={log.id}>
                              <td className="py-3 font-mono text-xs text-[#102B46]">{log.action}</td>
                              <td className="py-3 text-slate-700 text-xs">
                                <p>{log.summary}</p>
                                {metaEntries.length > 0 && (
                                  <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                                    {metaEntries.map(([k, v]) => `${k}=${String(v)}`).join(' · ')}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 text-slate-600 text-xs">{log.actorName}</td>
                              <td className="py-3 text-slate-500 text-xs">{roleLabel}</td>
                              <td className="py-3 text-end text-xs text-slate-500 tabular-nums">
                                {dateStr}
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
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
