import { auth } from '@/src/lib/firebase';
import type {
  ApiKeyRecord,
  CompanyIntegrationStatus,
  DataImportJob,
  IntegrationConnectorRecord,
  TenantSsoConfig,
  WebhookEndpoint,
} from '@/src/types/domain';

async function getIdTokenOrThrow(): Promise<{ uid: string; token: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  const token = await user.getIdToken();
  return { uid: user.uid, token };
}

export async function fetchCompanyIntegrationStatus(companyId: string): Promise<CompanyIntegrationStatus> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch(`/api/integrations/status?companyId=${encodeURIComponent(companyId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to fetch integration status.');
  }
  return data as CompanyIntegrationStatus;
}

export async function upsertIntegrationConnector(
  companyId: string,
  connector: Partial<IntegrationConnectorRecord>,
): Promise<{ ok: boolean; connector: IntegrationConnectorRecord }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/connectors/upsert', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...connector }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to save integration connector.');
  }
  return data;
}

export async function runIntegrationSyncJob(params: {
  companyId: string;
  providerKey: string;
  dryRun?: boolean;
}): Promise<{ ok: boolean; syncJob: any }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/sync/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to execute integration sync job.');
  }
  return data;
}

export async function createTenantApiKey(params: {
  companyId: string;
  name: string;
  scopes: string[];
  expiresDays: number;
}): Promise<{ ok: boolean; apiKeyRecord: ApiKeyRecord; rawPlainTextKey: string }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/apikeys/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to generate API key.');
  }
  return data;
}

export async function revokeTenantApiKey(companyId: string, keyId: string): Promise<void> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch(`/api/integrations/apikeys/${encodeURIComponent(keyId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to revoke API key.');
  }
}

export async function createTenantWebhookEndpoint(params: {
  companyId: string;
  endpointUrl: string;
  subscribedEvents: string[];
  secret?: string;
}): Promise<{ ok: boolean; webhook: WebhookEndpoint }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/webhooks/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to create webhook endpoint.');
  }
  return data;
}

export async function deleteTenantWebhookEndpoint(companyId: string, webhookId: string): Promise<void> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch(`/api/integrations/webhooks/${encodeURIComponent(webhookId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to delete webhook endpoint.');
  }
}

export async function configureTenantSso(
  companyId: string,
  config: Partial<TenantSsoConfig>,
): Promise<{ ok: boolean; ssoConfig: TenantSsoConfig }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/sso/config', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...config }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to configure Enterprise SSO.');
  }
  return data;
}

export async function executeBatchDataImport(params: {
  companyId: string;
  entityType: string;
  rows: Array<Record<string, unknown>>;
  dryRun?: boolean;
}): Promise<{ ok: boolean; importJob: DataImportJob }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/integrations/import/batch', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to execute batch import.');
  }
  return data;
}
