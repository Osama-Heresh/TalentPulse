import { auth } from '@/src/lib/firebase';
import type {
  BillingInterval,
  BillingInvoice,
  BillingInvoiceLineItem,
  BillingWebhookRecord,
  Company,
  CompanyMember,
  EntitlementSnapshot,
  PaymentMode,
  PaymentProviderId,
  PaymentProviderStatus,
  PaymentRecord,
  PlatformAdminRole,
  PlatformAdminUser,
  PlatformAuditLog,
  PlatformExecutiveMetrics,
  PlatformSaasSettings,
  PlanFeatureEntitlements,
  SubscriptionHistoryEntry,
  SubscriptionPlan,
  SubscriptionRequestRecord,
  SubscriptionStatus,
  SupportAccessGrant,
  TenantSubscription,
  TenantUsageMeter,
} from '@/src/types/domain';

async function getBearerToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  return user.getIdToken();
}

async function getOptionalBearerToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

async function apiJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    companyId?: string;
    body?: unknown;
    idempotencyKey?: string;
    optionalAuth?: boolean;
  } = {},
): Promise<T> {
  const token = options.optionalAuth ? await getOptionalBearerToken() : await getBearerToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.companyId) headers['X-Company-Id'] = options.companyId;
  if (options.idempotencyKey) headers['X-Idempotency-Key'] = options.idempotencyKey;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { code?: string; messageAr?: string; status?: number };
    err.code = typeof data?.error === 'string' ? data.error : undefined;
    err.messageAr = typeof data?.messageAr === 'string' ? data.messageAr : undefined;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export interface PublicSaasConfig {
  publicRegistrationEnabled: boolean;
  defaultTrialDays: number;
  defaultGracePeriodDays: number;
  activeManualPaymentEnabled: boolean;
  defaultCurrency: string;
  plans: SubscriptionPlan[];
}

export async function fetchPublicSaasConfig(): Promise<PublicSaasConfig> {
  return apiJson<PublicSaasConfig>('/api/saas/public-config', { optionalAuth: true });
}

export interface TenantSaasSummaryResponse {
  entitlement: EntitlementSnapshot;
  subscription: TenantSubscription | null;
  plan: SubscriptionPlan;
  plans: SubscriptionPlan[];
  usageMeter: TenantUsageMeter;
  settings: Pick<
    PlatformSaasSettings,
    | 'defaultTrialDays'
    | 'defaultGracePeriodDays'
    | 'expirationPolicy'
    | 'taxEnabled'
    | 'taxLabel'
    | 'taxLabelAr'
    | 'taxRatePercent'
    | 'platformLegalName'
    | 'platformLegalNameAr'
    | 'platformBillingEmail'
    | 'platformSupportEmail'
    | 'platformSupportPhone'
    | 'bankTransferInstructions'
    | 'bankTransferInstructionsAr'
    | 'activeManualPaymentEnabled'
  >;
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
  requests: SubscriptionRequestRecord[];
  history: SubscriptionHistoryEntry[];
  supportGrants: SupportAccessGrant[];
  companyAdmins: CompanyMember[];
  providerStatuses: PaymentProviderStatus[];
}

export async function fetchTenantSaasSummary(
  companyId: string,
): Promise<TenantSaasSummaryResponse> {
  return apiJson<TenantSaasSummaryResponse>('/api/saas/tenant/summary', { companyId });
}

export async function authorizeEmployeeCapacity(
  companyId: string,
  additionalActiveEmployees: number,
): Promise<{ allowed: boolean; entitlement: EntitlementSnapshot }> {
  return apiJson<{ allowed: boolean; entitlement: EntitlementSnapshot }>(
    '/api/saas/entitlements/authorize-employee',
    {
      method: 'POST',
      companyId,
      body: { additionalActiveEmployees },
    },
  );
}

export async function authorizeTenantExport(
  companyId: string,
  exportName: string,
): Promise<{ allowed: boolean; entitlement: EntitlementSnapshot }> {
  const idempotencyKey = `exp_${exportName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return apiJson<{ allowed: boolean; entitlement: EntitlementSnapshot }>(
    '/api/saas/entitlements/authorize-export',
    {
      method: 'POST',
      companyId,
      body: { exportName, idempotencyKey },
      idempotencyKey,
    },
  );
}

export async function initializeOnboardingSubscription(
  companyId: string,
  input: {
    planId: string;
    billingInterval: BillingInterval;
    startMode: 'trial' | 'manual_invoice';
    billingContactName?: string;
    billingContactEmail?: string;
  },
): Promise<{ ok: boolean; subscription: TenantSubscription; invoice?: BillingInvoice | null }> {
  return apiJson('/api/saas/tenant/onboarding-subscription', {
    method: 'POST',
    companyId,
    body: input,
  });
}

export async function submitTenantSubscriptionRequest(
  companyId: string,
  input: {
    requestType: SubscriptionRequestRecord['requestType'];
    targetPlanId?: string;
    targetBillingInterval?: BillingInterval;
    reason?: string;
    paymentReference?: string;
    invoiceId?: string;
    amount?: number;
    paymentDate?: string;
    paymentMethod?: 'bank_transfer' | 'wire' | 'check' | 'cash';
  },
): Promise<{ ok: boolean; requestId: string; paymentRecordId?: string }> {
  return apiJson('/api/saas/tenant/request', {
    method: 'POST',
    companyId,
    body: input,
  });
}

export async function updateTenantBillingContact(
  companyId: string,
  input: {
    billingContactName: string;
    billingContactEmail: string;
    billingContactPhone: string;
    billingAddress: string;
    taxNumber: string;
    autoRenew: boolean;
    cancelAtPeriodEnd?: boolean;
    cancellationReason?: string;
  },
): Promise<{ ok: boolean }> {
  return apiJson('/api/saas/tenant/billing-contact', {
    method: 'PUT',
    companyId,
    body: input,
  });
}

export async function revokeSupportAccessAsCustomer(
  companyId: string,
  grantId: string,
): Promise<{ ok: boolean }> {
  return apiJson('/api/saas/tenant/support-access/revoke', {
    method: 'POST',
    companyId,
    body: { grantId },
  });
}

// =========================================================
// Platform Owner Administration Console Service
// =========================================================
export interface PlatformSessionResponse {
  isPlatformStaff: boolean;
  platformAdmin: PlatformAdminUser | null;
  bootstrapLocked: boolean;
  canBootstrapOwner: boolean;
}

export async function fetchPlatformSession(): Promise<PlatformSessionResponse> {
  return apiJson<PlatformSessionResponse>('/api/platform/session');
}

export async function bootstrapPlatformOwner(
  displayName?: string,
): Promise<{ ok: boolean; platformAdmin: PlatformAdminUser }> {
  return apiJson('/api/platform/bootstrap-owner', {
    method: 'POST',
    body: { displayName },
  });
}

export interface PlatformOverviewResponse {
  platformAdmin: PlatformAdminUser;
  companies: Company[];
  subscriptions: TenantSubscription[];
  plans: SubscriptionPlan[];
  usageMeters: TenantUsageMeter[];
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
  requests: SubscriptionRequestRecord[];
  supportGrants: SupportAccessGrant[];
  settings: PlatformSaasSettings;
  metrics: PlatformExecutiveMetrics;
  providerStatuses: PaymentProviderStatus[];
  auditLogs: PlatformAuditLog[];
  webhookLogs: BillingWebhookRecord[];
  platformAdmins: PlatformAdminUser[];
}

export async function fetchPlatformOverview(): Promise<PlatformOverviewResponse> {
  return apiJson<PlatformOverviewResponse>('/api/platform/overview');
}

export interface PlatformMonitoringResponse {
  status: string;
  bootedAt: string;
  uptimeSeconds: number;
  memoryRssMb: number;
  heapUsedMb: number;
  counters: {
    authFailures: number;
    rateLimitBlocks: number;
    entitlementBlocks: number;
    aiRequests: number;
    aiTimeouts: number;
    aiUpstreamErrors: number;
    storageErrors: number;
    webhookRejections: number;
    apiV1Errors: number;
    unhandledErrors: number;
  };
  latency: {
    aiSampleCount: number;
    aiAverageMs: number;
    aiP95Ms: number;
  };
  activeCaches: {
    rateLimitBuckets: number;
    webhookDeduplicationKeys: number;
    webhookLogsBuffered: number;
  };
  recentSanitizedIncidents: Array<{
    timestamp: string;
    category: string;
    code: string;
    endpoint: string;
  }>;
}

export async function fetchPlatformMonitoring(): Promise<PlatformMonitoringResponse> {
  return apiJson<PlatformMonitoringResponse>('/api/platform/monitoring');
}

export async function seedDefaultPlans(): Promise<{
  ok: boolean;
  seededCount: number;
  plans: SubscriptionPlan[];
}> {
  return apiJson('/api/platform/plans/seed', { method: 'POST', body: {} });
}

export async function upsertSubscriptionPlan(
  plan: Partial<SubscriptionPlan> & { id: string; name: string },
): Promise<{ ok: boolean; plan: SubscriptionPlan }> {
  return apiJson('/api/platform/plans/upsert', { method: 'POST', body: plan });
}

export async function updateTenantSubscriptionAsPlatform(input: {
  companyId: string;
  planId: string;
  status: SubscriptionStatus;
  billingInterval: BillingInterval;
  currency?: string;
  extendDays?: number;
  currentPeriodEnd?: string;
  paymentMode?: TenantSubscription['paymentMode'];
  autoRenew?: boolean;
  cancelAtPeriodEnd?: boolean;
  customAgreementPrice?: number | null;
  customMaxActiveEmployees?: number | null;
  customMonthlyAiRequestsLimit?: number | null;
  customStorageLimitMb?: number | null;
  customFeatureOverrides?: Partial<PlanFeatureEntitlements>;
  customContractNotes?: string;
  summary?: string;
}): Promise<{ ok: boolean; subscription: TenantSubscription }> {
  return apiJson('/api/platform/subscriptions/update', {
    method: 'POST',
    body: input,
  });
}

export async function reviewSubscriptionRequest(input: {
  companyId: string;
  requestId: string;
  decision: 'approved' | 'rejected';
  reviewNote?: string;
}): Promise<{ ok: boolean; decision: 'approved' | 'rejected' }> {
  return apiJson('/api/platform/requests/review', {
    method: 'POST',
    body: input,
  });
}

export async function createBillingInvoice(input: {
  companyId: string;
  subscriptionPlanId?: string;
  billingInterval?: BillingInterval;
  dueDate?: string;
  currency?: string;
  discountAmount?: number;
  taxEnabled?: boolean;
  taxRatePercent?: number;
  taxLabel?: string;
  paymentMode?: PaymentMode;
  paymentProvider?: PaymentProviderId;
  notes?: string;
  lineItems?: BillingInvoiceLineItem[];
}): Promise<{ ok: boolean; invoice: BillingInvoice }> {
  return apiJson('/api/platform/invoices/create', {
    method: 'POST',
    body: input,
  });
}

export async function recordManualPayment(input: {
  companyId: string;
  invoiceId: string;
  referenceNumber: string;
  amount?: number;
  paymentDate?: string;
  paymentMethod?: PaymentRecord['paymentMethod'];
  verifyImmediately?: boolean;
  notes?: string;
}): Promise<{ ok: boolean; payment: PaymentRecord }> {
  return apiJson('/api/platform/payments/record-manual', {
    method: 'POST',
    body: input,
  });
}

export async function verifyPaymentRecord(input: {
  companyId: string;
  paymentId: string;
  decision: 'verified' | 'failed';
}): Promise<{ ok: boolean; status: 'verified' | 'failed' }> {
  return apiJson('/api/platform/payments/verify', {
    method: 'POST',
    body: input,
  });
}

export async function refundBillingInvoice(input: {
  companyId: string;
  invoiceId: string;
  refundAmount?: number;
  reason?: string;
}): Promise<{ ok: boolean; creditNote: BillingInvoice }> {
  return apiJson('/api/platform/invoices/refund', {
    method: 'POST',
    body: input,
  });
}

export async function testSignedWebhook(input: {
  provider: PaymentProviderId;
  eventId?: string;
  eventType?: string;
  signature: string;
  payload?: Record<string, unknown>;
}): Promise<{
  ok: boolean;
  eventId: string;
  provider: PaymentProviderId;
  secretConfigured: boolean;
  signatureVerified: boolean;
  deduplicated: boolean;
}> {
  return apiJson('/api/platform/billing/verify-webhook-test', {
    method: 'POST',
    body: input,
  });
}

export async function updatePlatformSaasSettings(
  settings: Partial<PlatformSaasSettings>,
): Promise<{ ok: boolean; settings: PlatformSaasSettings }> {
  return apiJson('/api/platform/settings', {
    method: 'PUT',
    body: settings,
  });
}

export async function upsertPlatformAdminUser(input: {
  uid: string;
  email: string;
  displayName: string;
  role: PlatformAdminRole;
  active: boolean;
}): Promise<{ ok: boolean }> {
  return apiJson('/api/platform/admins/upsert', {
    method: 'POST',
    body: input,
  });
}

export async function grantSupportAccess(input: {
  companyId: string;
  supportAdminUid?: string;
  supportAdminEmail?: string;
  scope: 'read_only_diagnostics' | 'billing_support';
  purpose: string;
  durationHours: number;
}): Promise<{ ok: boolean; grant: SupportAccessGrant }> {
  return apiJson('/api/platform/support-access/grant', {
    method: 'POST',
    body: input,
  });
}

export async function revokeSupportAccessAsPlatform(
  companyId: string,
  grantId: string,
): Promise<{ ok: boolean }> {
  return apiJson('/api/platform/support-access/revoke', {
    method: 'POST',
    body: { companyId, grantId },
  });
}

export async function fetchScopedDiagnostics(companyId: string): Promise<{
  grant: SupportAccessGrant;
  subscription: TenantSubscription | null;
  usageMeter: TenantUsageMeter | null;
  invoicesCount: number;
  pendingRequestsCount: number;
}> {
  return apiJson(`/api/platform/diagnostics/${encodeURIComponent(companyId)}`);
}

export async function runSubscriptionBackfillMigration(): Promise<{
  ok: boolean;
  scannedCount: number;
  backfilledCount: number;
  skippedExistingCount: number;
}> {
  return apiJson('/api/platform/migrations/backfill-subscriptions', {
    method: 'POST',
    body: {},
  });
}
