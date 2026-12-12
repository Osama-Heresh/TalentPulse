import React, { useState, useEffect } from 'react';
import {
  Network,
  Key,
  Webhook,
  ShieldCheck,
  FileSpreadsheet,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  Download,
  Lock,
  ExternalLink,
  Cpu,
  Layers,
  FileText,
} from 'lucide-react';
import type { Company, Locale, Role } from '@/src/types/domain';
import {
  INTEGRATION_CONNECTOR_CATALOG,
  API_SCOPE_CATALOG,
  WEBHOOK_EVENT_CATALOG,
  IMPORT_ENTITY_TEMPLATES,
} from '@/src/utils/integrationEngine';
import {
  fetchCompanyIntegrationStatus,
  upsertIntegrationConnector,
  runIntegrationSyncJob,
  createTenantApiKey,
  revokeTenantApiKey,
  createTenantWebhookEndpoint,
  deleteTenantWebhookEndpoint,
  configureTenantSso,
  executeBatchDataImport,
} from '@/src/services/integrationService';

interface IntegrationCenterModuleProps {
  company: Company;
  userRole: Role;
  locale: Locale;
  onRefresh: () => void;
}

export const IntegrationCenterModule: React.FC<IntegrationCenterModuleProps> = ({
  company,
  userRole,
  locale,
  onRefresh,
}) => {
  const isAr = locale === 'ar';
  const isAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(userRole);

  const [activeTab, setActiveTab] = useState<
    'connectors' | 'apikeys' | 'webhooks' | 'sso' | 'import' | 'audit'
  >('connectors');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [statusData, setStatusData] = useState<any>(null);

  // API Key creation modal state
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['company:read', 'employees:read']);
  const [keyExpiresDays, setKeyExpiresDays] = useState(90);
  const [newPlainTextKey, setNewPlainTextKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Webhook creation modal state
  const [showWhModal, setShowWhModal] = useState(false);
  const [whUrl, setWhUrl] = useState('');
  const [whEvents, setWhEvents] = useState<string[]>(['employee.created', 'evaluation.completed']);

  // SSO state
  const [ssoProtocol, setSsoProtocol] = useState<'oidc' | 'saml2'>('oidc');
  const [ssoIdpName, setSsoIdpName] = useState('');
  const [ssoIssuer, setSsoIssuer] = useState('');
  const [ssoClientId, setSsoClientId] = useState('');
  const [ssoAuthEndpoint, setSsoAuthEndpoint] = useState('');
  const [ssoJwksUri, setSsoJwksUri] = useState('');
  const [ssoVerifiedDomain, setSsoVerifiedDomain] = useState('');
  const [ssoEnforce, setSsoEnforce] = useState(false);

  // Batch import state
  const [importEntity, setImportEntity] = useState<string>('employees');
  const [importRowsText, setImportRowsText] = useState<string>('');
  const [importResult, setImportResult] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCompanyIntegrationStatus(company.id);
      setStatusData(data);
      if (data?.ssoConfig) {
        setSsoProtocol(data.ssoConfig.protocol || 'oidc');
        setSsoIdpName(data.ssoConfig.idpDisplayName || '');
        setSsoIssuer(data.ssoConfig.issuerUrl || '');
        setSsoClientId(data.ssoConfig.clientId || '');
        setSsoAuthEndpoint(data.ssoConfig.authorizationEndpoint || '');
        setSsoJwksUri(data.ssoConfig.jwksUri || '');
        setSsoVerifiedDomain((data.ssoConfig.verifiedDomains || []).join(', '));
        setSsoEnforce(Boolean(data.ssoConfig.enforceSsoLogin));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load integration center status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [company.id]);

  const handleRunSync = async (providerKey: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await runIntegrationSyncJob({ companyId: company.id, providerKey });
      setSuccessMsg(
        isAr
          ? `تم تنفيذ المزامنة بنجاح لـ ${providerKey}: تم إنشاء ${res.syncJob.recordsCreated} وتحديث ${res.syncJob.recordsUpdated}`
          : `Sync executed successfully for ${providerKey}: created ${res.syncJob.recordsCreated}, updated ${res.syncJob.recordsUpdated}`
      );
      loadData();
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Sync execution failed.');
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await createTenantApiKey({
        companyId: company.id,
        name: keyName,
        scopes: selectedScopes,
        expiresDays: keyExpiresDays,
      });
      setNewPlainTextKey(res.rawPlainTextKey);
      setKeyName('');
      loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to create API key.');
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm(isAr ? 'هل أنت متأكد من إبطال مفتاح API هذا؟' : 'Are you sure you want to revoke this API key?')) return;
    try {
      await revokeTenantApiKey(company.id, keyId);
      loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to revoke API key.');
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createTenantWebhookEndpoint({
        companyId: company.id,
        endpointUrl: whUrl,
        subscribedEvents: whEvents,
      });
      setShowWhModal(false);
      setWhUrl('');
      loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to create webhook endpoint.');
    }
  };

  const handleDeleteWebhook = async (whId: string) => {
    try {
      await deleteTenantWebhookEndpoint(company.id, whId);
      loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete webhook.');
    }
  };

  const handleSaveSso = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    try {
      await configureTenantSso(company.id, {
        protocol: ssoProtocol,
        idpDisplayName: ssoIdpName,
        issuerUrl: ssoIssuer,
        clientId: ssoClientId,
        authorizationEndpoint: ssoAuthEndpoint,
        jwksUri: ssoJwksUri,
        verifiedDomains: ssoVerifiedDomain ? ssoVerifiedDomain.split(',').map((d) => d.trim()) : [],
        enforceSsoLogin: ssoEnforce,
      });
      setSuccessMsg(
        isAr
          ? 'تم حفظ إعدادات الدخول الموحد SSO بنجاح وتفعيل التحقق الأمني.'
          : 'Enterprise SSO configuration and secure assertions verified successfully.'
      );
      loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to save SSO configuration.');
    }
  };

  const handleRunImport = async (dryRun: boolean) => {
    setError(null);
    setImportResult(null);
    try {
      let parsedRows: any[] = [];
      try {
        parsedRows = JSON.parse(importRowsText);
      } catch {
        // Fallback simple CSV line parser or mock sample
        parsedRows = importRowsText
          .split('\n')
          .filter((l) => l.trim().length > 0)
          .map((line) => {
            const parts = line.split(',').map((p) => p.trim());
            return {
              employeeNumber: parts[0] || `EMP-${Math.floor(Math.random() * 9000 + 1000)}`,
              fullName: parts[1] || 'Imported Employee',
              email: parts[2] || 'employee@company.com',
              departmentCode: parts[3] || 'TECH',
            };
          });
      }

      const res = await executeBatchDataImport({
        companyId: company.id,
        entityType: importEntity,
        rows: parsedRows,
        dryRun,
      });
      setImportResult(res.importJob);
      loadData();
      onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Batch import execution failed.');
    }
  };

  if (!isAdmin) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <Lock className="w-12 h-12 mx-auto text-amber-500 mb-3" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {isAr ? 'صلاحيات إدارية مطلوبة' : 'Administrator Access Required'}
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          {isAr
            ? 'تتطلب إدارة التكاملات وواجهات برمجة التطبيقات صلاحيات مدير النظام أو موارد بشرية أولية.'
            : 'Integration Center management requires Company Owner, Super Admin, or HR Manager privileges.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-blue-600/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full w-fit text-xs font-semibold tracking-wide uppercase mb-3 backdrop-blur-md">
              <Network className="w-3.5 h-3.5 text-indigo-300" />
              <span>{isAr ? 'المرحلة 4.1 — التكاملات والربط المفتوح' : 'Phase 4.1 — Enterprise Interoperability'}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {isAr ? 'مركز التكاملات وواجهة البرمجة (Integration Center)' : 'Integration Center & Enterprise API'}
            </h1>
            <p className="text-indigo-200 text-sm mt-1 max-w-2xl">
              {isAr
                ? 'ربط ثنائي الاتجاه مع أنظمة HRIS، ERP، LMS، ودخول موحد SSO مع مفاتيح API محمية ومحرك استيراد ذكي.'
                : 'Bidirectional HRIS/ERP/LMS sync, SAML/OIDC enterprise SSO, scoped API keys, and schema-validated batch imports.'}
            </p>
          </div>
          {statusData?.metrics && (
            <div className="grid grid-cols-3 gap-3 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 text-center">
              <div>
                <p className="text-2xl font-bold text-white">{statusData.metrics.activeConnectorsCount || 0}</p>
                <p className="text-xs text-indigo-200">{isAr ? 'موصلات نشطة' : 'Active Connectors'}</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{statusData.metrics.apiRequestsCount || 0}</p>
                <p className="text-xs text-indigo-200">{isAr ? 'طلبات API' : 'API Calls'}</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{statusData.metrics.webhookDeliveriesCount || 0}</p>
                <p className="text-xs text-indigo-200">{isAr ? 'خطافات Webhooks' : 'Webhooks'}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'connectors', label: isAr ? 'الموصلات والجسور' : 'Connectors & Bridges', icon: Network },
          { id: 'apikeys', label: isAr ? 'واجهة برمجة التطبيقات API' : 'Public API Keys', icon: Key },
          { id: 'webhooks', label: isAr ? 'خطافات الويب Webhooks' : 'Webhook Subscriptions', icon: Webhook },
          { id: 'sso', label: isAr ? 'الدخول الموحد SSO' : 'Enterprise SSO', icon: ShieldCheck },
          { id: 'import', label: isAr ? 'الاستيراد والتبادل' : 'Data Import & Exchange', icon: FileSpreadsheet },
          { id: 'audit', label: isAr ? 'سجل المزامنة والتدقيق' : 'Sync Logs & Audit', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && !statusData ? (
        <div className="py-20 text-center text-slate-500">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-3" />
          <p>{isAr ? 'جاري تحميل بيانات التكامل...' : 'Loading integration catalog & status...'}</p>
        </div>
      ) : (
        <>
          {/* TAB 1: CONNECTORS */}
          {activeTab === 'connectors' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {INTEGRATION_CONNECTOR_CATALOG.map((cat) => {
                const activeRecord = (statusData?.connectors || []).find(
                  (c: any) => c.providerKey === cat.providerKey
                );
                const isActive = activeRecord?.status === 'connected';
                return (
                  <div
                    key={cat.providerKey}
                    className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-md">
                          {cat.category.toUpperCase()}
                        </span>
                        <span
                          className={`px-2.5 py-1 text-xs font-semibold rounded-full flex items-center gap-1.5 ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                            }`}
                          />
                          {isActive ? (isAr ? 'متصل' : 'Connected') : isAr ? 'معطل' : 'Disabled'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {isAr ? cat.displayNameAr : cat.displayName}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
                        {isAr ? cat.descriptionAr : cat.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <button
                        onClick={async () => {
                          const nextStatus = isActive ? 'disabled' : 'connected';
                          await upsertIntegrationConnector(company.id, {
                            providerKey: cat.providerKey,
                            category: cat.category,
                            displayName: isAr ? cat.displayNameAr : cat.displayName,
                            authType: cat.authType,
                            status: nextStatus as any,
                            fieldMappings: cat.defaultMappings,
                          });
                          loadData();
                        }}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                          isActive
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        {isActive ? (isAr ? 'إيقاف التفعيل' : 'Disable') : isAr ? 'تفعيل الموصل' : 'Enable Connector'}
                      </button>

                      {isActive && (
                        <button
                          onClick={() => handleRunSync(cat.providerKey)}
                          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
                        >
                          <RefreshCw className="w-4 h-4" />
                          <span>{isAr ? 'تشغيل مزامنة فورية' : 'Run Sync Now'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: API KEYS */}
          {activeTab === 'apikeys' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {isAr ? 'مفاتيح واجهة برمجة التطبيقات (API Keys)' : 'Public REST API Keys'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {isAr
                      ? 'إنشاء مفاتيح مشفرة ومحددة الصلاحيات (Scopes) للوصول الآمن إلى بيانات الشركة والموظفين عبر REST API v1.'
                      : 'Generate scoped SHA-256 hashed API keys for external ERP, HRIS, and reporting system interoperability.'}
                  </p>
                </div>
                <button
                  onClick={() => setShowKeyModal(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-md shadow-indigo-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إنشاء مفتاح API جديد' : 'Generate New API Key'}</span>
                </button>
              </div>

              {/* API Key Creation Modal */}
              {showKeyModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إنشاء مفتاح API جديد' : 'Generate API Key'}
                    </h3>
                    <form onSubmit={handleCreateKey} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          {isAr ? 'اسم المفتاح / الغرض' : 'Key Name / Purpose'}
                        </label>
                        <input
                          type="text"
                          required
                          value={keyName}
                          onChange={(e) => setKeyName(e.target.value)}
                          placeholder="e.g., SAP SuccessFactors Sync Key"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                          {isAr ? 'الصلاحيات (Scopes)' : 'API Scopes'}
                        </label>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                          {API_SCOPE_CATALOG.map((s) => (
                            <label key={s.scope} className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedScopes.includes(s.scope)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedScopes([...selectedScopes, s.scope]);
                                  } else {
                                    setSelectedScopes(selectedScopes.filter((sc) => sc !== s.scope));
                                  }
                                }}
                                className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                              />
                              <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                                {s.scope}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-400">
                                {isAr ? s.labelAr : s.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setShowKeyModal(false)}
                          className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md"
                        >
                          {isAr ? 'إنشاء المفتاح' : 'Create Key'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Plaintext Key Reveal Modal */}
              {newPlainTextKey && (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
                    <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-8 h-8 flex-shrink-0" />
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          {isAr ? 'تم إنشاء مفتاح API بنجاح' : 'API Key Generated'}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {isAr ? 'انسخ هذا المفتاح الآن؛ لن يظهر مرة أخرى.' : 'Copy this key now. It will never be shown again.'}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl font-mono text-xs text-slate-800 dark:text-slate-200 break-all select-all">
                      {newPlainTextKey}
                    </div>
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(newPlainTextKey);
                          setCopiedKey(true);
                          setTimeout(() => setCopiedKey(false), 2000);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold"
                      >
                        {copiedKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedKey ? (isAr ? 'تم النسخ' : 'Copied!') : isAr ? 'نسخ المفتاح' : 'Copy Key'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setNewPlainTextKey(null);
                          setShowKeyModal(false);
                          loadData();
                        }}
                        className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold"
                      >
                        {isAr ? 'إغلاق' : 'Close'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* API Keys Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <th className="p-4">{isAr ? 'الاسم' : 'Name'}</th>
                      <th className="p-4">{isAr ? 'البادئة' : 'Key Prefix'}</th>
                      <th className="p-4">{isAr ? 'الصلاحيات' : 'Scopes'}</th>
                      <th className="p-4">{isAr ? 'الاستخدامات' : 'Calls'}</th>
                      <th className="p-4">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="p-4 text-right">{isAr ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {(statusData?.apiKeys || []).map((k: any) => (
                      <tr key={k.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-semibold text-slate-900 dark:text-white">{k.name}</td>
                        <td className="p-4 font-mono text-xs text-indigo-600 dark:text-indigo-400">{k.keyPrefix}...</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {(k.scopes || []).map((sc: string) => (
                              <span key={sc} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-mono text-[10px]">
                                {sc}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4 font-semibold text-slate-700 dark:text-slate-300">{k.callsCount || 0}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            k.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300'
                          }`}>
                            {k.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {k.status === 'active' && (
                            <button
                              onClick={() => handleRevokeKey(k.id)}
                              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                              title={isAr ? 'إبطال المفتاح' : 'Revoke Key'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(statusData?.apiKeys || []).length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          {isAr ? 'لا توجد مفاتيح API نشطة.' : 'No API keys generated yet.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: WEBHOOKS */}
          {activeTab === 'webhooks' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {isAr ? 'اشتراكات خطافات الويب (Webhooks)' : 'Outbound Webhook Subscriptions'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {isAr
                      ? 'إرسال إشعارات فورية الموقع موقعة بـ HMAC-SHA256 إلى خوادمك الخارجية عند وقوع أحداث الموارد البشرية.'
                      : 'Dispatch real-time HMAC-SHA256 signed event notifications to your server endpoints.'}
                  </p>
                </div>
                <button
                  onClick={() => setShowWhModal(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-md shadow-indigo-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة نقطة نهاية Webhook' : 'Add Webhook Endpoint'}</span>
                </button>
              </div>

              {/* Webhook Modal */}
              {showWhModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {isAr ? 'إضافة نقطة نهاية Webhook' : 'Add Webhook Endpoint'}
                    </h3>
                    <form onSubmit={handleCreateWebhook} className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          {isAr ? 'رابط HTTPS الخارجي' : 'Endpoint HTTPS URL'}
                        </label>
                        <input
                          type="url"
                          required
                          value={whUrl}
                          onChange={(e) => setWhUrl(e.target.value)}
                          placeholder="https://api.yourcompany.com/talentpulse/webhook"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                          {isAr ? 'الأحداث المشتركة' : 'Subscribed Events'}
                        </label>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                          {WEBHOOK_EVENT_CATALOG.map((ev) => (
                            <label key={ev.eventType} className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={whEvents.includes(ev.eventType)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setWhEvents([...whEvents, ev.eventType]);
                                  } else {
                                    setWhEvents(whEvents.filter((et) => et !== ev.eventType));
                                  }
                                }}
                                className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                              />
                              <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                                {ev.eventType}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-400">
                                {isAr ? ev.labelAr : ev.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setShowWhModal(false)}
                          className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md"
                        >
                          {isAr ? 'حفظ ونشر' : 'Create Webhook'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Webhooks Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <th className="p-4">{isAr ? 'الرابط' : 'Endpoint URL'}</th>
                      <th className="p-4">{isAr ? 'الأحداث المشتركة' : 'Events'}</th>
                      <th className="p-4">{isAr ? 'عمليات التسليم' : 'Deliveries'}</th>
                      <th className="p-4">{isAr ? 'الحالة' : 'Status'}</th>
                      <th className="p-4 text-right">{isAr ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {(statusData?.webhooks || []).map((wh: any) => (
                      <tr key={wh.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4 font-mono text-xs text-slate-800 dark:text-slate-200 break-all">{wh.endpointUrl}</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {(wh.subscribedEvents || []).map((ev: string) => (
                              <span key={ev} className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded font-mono text-[10px]">
                                {ev}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4 font-semibold text-slate-700 dark:text-slate-300">{wh.deliveriesCount || 0}</td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 rounded-full text-xs font-semibold">
                            {wh.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteWebhook(wh.id)}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(statusData?.webhooks || []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          {isAr ? 'لا توجد خطافات ويب مسجلة.' : 'No webhook subscriptions configured.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: ENTERPRISE SSO */}
          {activeTab === 'sso' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'الدخول الموحد المؤسسي (Enterprise SSO & OIDC / SAML 2.0)' : 'Enterprise SSO & Identity Federation'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {isAr
                    ? 'إعداد مزود الهوية المؤسسي (Microsoft Entra ID, Okta, Ping Identity) مع التحقق من النطاق وتوقيعات الاستحواذ الآمن.'
                    : 'Configure SAML 2.0 or OIDC assertion endpoints with verified domain ownership and JIT role mapping.'}
                </p>
              </div>

              <form onSubmit={handleSaveSso} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      {isAr ? 'بروتوكول الهوية' : 'Authentication Protocol'}
                    </label>
                    <select
                      value={ssoProtocol}
                      onChange={(e) => setSsoProtocol(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                    >
                      <option value="oidc">OpenID Connect (OIDC)</option>
                      <option value="saml2">SAML 2.0</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      {isAr ? 'اسم مزود الهوية (IdP Name)' : 'IdP Display Name'}
                    </label>
                    <input
                      type="text"
                      value={ssoIdpName}
                      onChange={(e) => setSsoIdpName(e.target.value)}
                      placeholder="e.g. Acme Corp Microsoft Entra ID"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      {isAr ? 'رابط المصدر (Issuer URL)' : 'Issuer / Entity URL'}
                    </label>
                    <input
                      type="url"
                      value={ssoIssuer}
                      onChange={(e) => setSsoIssuer(e.target.value)}
                      placeholder="https://login.microsoftonline.com/tenant-guid/v2.0"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                    />
                  </div>

                  {ssoProtocol === 'oidc' ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          Client ID
                        </label>
                        <input
                          type="text"
                          value={ssoClientId}
                          onChange={(e) => setSsoClientId(e.target.value)}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                          JWKS URI
                        </label>
                        <input
                          type="url"
                          value={ssoJwksUri}
                          onChange={(e) => setSsoJwksUri(e.target.value)}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                        SAML SSO URL
                      </label>
                      <input
                        type="url"
                        value={ssoAuthEndpoint}
                        onChange={(e) => setSsoAuthEndpoint(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                      />
                    </div>
                  )}

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      {isAr ? 'النطاقات المُتحقق منها (مفصولة بفاصلة)' : 'Verified Email Domains (comma separated)'}
                    </label>
                    <input
                      type="text"
                      value={ssoVerifiedDomain}
                      onChange={(e) => setSsoVerifiedDomain(e.target.value)}
                      placeholder="company.com, corp.company.sa"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="checkbox"
                    id="enforceSso"
                    checked={ssoEnforce}
                    onChange={(e) => setSsoEnforce(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                  <label htmlFor="enforceSso" className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    {isAr ? 'فرض تسجيل الدخول عبر SSO فقط وإلغاء كلمات المرور التقليدية للموظفين' : 'Enforce SSO login & disable traditional passwords for tenant domain'}
                  </label>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-500/20"
                  >
                    {isAr ? 'حفظ إعدادات SSO' : 'Save SSO Configuration'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: DATA IMPORT */}
          {activeTab === 'import' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {isAr ? 'الاستيراد والتبادل المجمع (Batch Import & Templates)' : 'Structured Batch Data Import'}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {isAr
                        ? 'استيراد الموظفين والإدارات والمسميات ومؤشرات الأداء عبر قوالب CSV مع فحص الأخطاء ومعاينة التكرار قبل الحفظ.'
                        : 'Schema-validated CSV/Excel import wizard with dry-run validation and conflict detection.'}
                    </p>
                  </div>
                  <select
                    value={importEntity}
                    onChange={(e) => setImportEntity(e.target.value)}
                    className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white text-sm font-semibold"
                  >
                    {Object.entries(IMPORT_ENTITY_TEMPLATES).map(([key, tpl]) => (
                      <option key={key} value={key}>
                        {isAr ? tpl.labelAr : tpl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase mb-2">
                    {isAr ? 'بيانات CSV أو نص JSON (مثال: employeeNumber, fullName, email, departmentCode)' : 'CSV Rows Data (Employee Number, Full Name, Email, Dept Code)'}
                  </label>
                  <textarea
                    rows={6}
                    value={importRowsText}
                    onChange={(e) => setImportRowsText(e.target.value)}
                    placeholder={`EMP-5001, Abdullah Al-Otaibi, abdullah.otaibi@company.com, TECH\nEMP-5002, Reem Al-Ghamdi, reem.ghamdi@company.com, FIN`}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => handleRunImport(true)}
                    className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-sm transition-colors"
                  >
                    {isAr ? 'فحص تجريبي (Dry Run)' : 'Dry Run Validate'}
                  </button>
                  <button
                    onClick={() => handleRunImport(false)}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-md shadow-indigo-500/20"
                  >
                    {isAr ? 'تنفيذ الاستيراد الفعلي' : 'Execute Import'}
                  </button>
                </div>
              </div>

              {importResult && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      {isAr ? 'نتيجة عملية الاستيراد' : 'Import Execution Summary'}
                    </h4>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      importResult.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    }`}>
                      {importResult.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <p className="text-xl font-bold text-slate-900 dark:text-white">{importResult.totalRows}</p>
                      <p className="text-xs text-slate-500">{isAr ? 'إجمالي السطور' : 'Total Rows'}</p>
                    </div>
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl">
                      <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">{importResult.validRows}</p>
                      <p className="text-xs text-emerald-600">{isAr ? 'سليم' : 'Valid'}</p>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl">
                      <p className="text-xl font-bold text-red-700 dark:text-red-400">{importResult.invalidRows}</p>
                      <p className="text-xs text-red-600">{isAr ? 'أخطاء' : 'Invalid'}</p>
                    </div>
                  </div>

                  {(importResult.validationIssues || []).length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                        {isAr ? 'أخطاء الفحص والتحقق' : 'Validation Issues'}
                      </p>
                      {importResult.validationIssues.map((iss: any, idx: number) => (
                        <div key={idx} className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-700 dark:text-red-300">
                          Row {iss.rowNumber}: {iss.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: AUDIT & SYNC JOBS */}
          {activeTab === 'audit' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'سجل عمليات المزامنة والتكامل' : 'Sync Jobs & Interoperability Audit Trail'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {isAr
                    ? 'سجل زمني غير قابل للتعديل لكافة عمليات المزامنة، الكشف عن التعارضات، وتجاوز المصادر.'
                    : 'Immutable history of automated and manual sync executions, conflict resolutions, and audit records.'}
                </p>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <th className="p-4">{isAr ? 'الموصل / المهمة' : 'Provider / Job'}</th>
                    <th className="p-4">{isAr ? 'النوع' : 'Type'}</th>
                    <th className="p-4">{isAr ? 'المعالجة' : 'Processed'}</th>
                    <th className="p-4">{isAr ? 'التعارضات' : 'Conflicts'}</th>
                    <th className="p-4">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="p-4">{isAr ? 'التاريخ والوقت' : 'Completed At'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {(statusData?.syncJobs || []).map((j: any) => (
                    <tr key={j.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-4 font-semibold text-slate-900 dark:text-white">{j.providerKey}</td>
                      <td className="p-4 font-mono text-xs text-indigo-600 dark:text-indigo-400">{j.jobType}</td>
                      <td className="p-4 font-semibold text-slate-700 dark:text-slate-300">
                        +{j.recordsCreated || 0} / upd {j.recordsUpdated || 0}
                      </td>
                      <td className="p-4 font-semibold text-amber-600">{j.conflictsCount || 0}</td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 rounded-full text-xs font-semibold">
                          {j.status}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500">
                        {j.completedAt ? new Date(j.completedAt).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                  {(statusData?.syncJobs || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        {isAr ? 'لا توجد سجلات مزامنة حديثة.' : 'No sync execution records found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};
