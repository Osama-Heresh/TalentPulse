import { auth } from '@/src/lib/firebase';
import type {
  ErpPayrollConfig,
  ForecastHorizonYears,
  StrategicAdvisorResponse,
  StrategicAnalyticsFilters,
  StrategicPlanSnapshot,
  WorkforceCostPlan,
  WorkforceCostSummary,
  WorkforceForecastAssumptions,
  WorkforceForecastModel,
  WorkforceScenario,
  WorkforceScenarioVersion,
} from '@/src/types/domain';

export interface StrategicWorkspacePayload {
  ok: boolean;
  costAccessAuthorized: boolean;
  allowedDepartmentIds: string[] | null;
  forecastModels: WorkforceForecastModel[];
  costPlans: WorkforceCostPlan[];
  erpConfig: ErpPayrollConfig | null;
  erpCostSummary: WorkforceCostSummary | null;
  scenarios: WorkforceScenario[];
  scenarioVersions: WorkforceScenarioVersion[];
  snapshots: StrategicPlanSnapshot[];
}

async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  return user.getIdToken();
}

export async function fetchStrategicWorkspace(
  companyId: string,
): Promise<StrategicWorkspacePayload> {
  const token = await getIdTokenOrThrow();
  const res = await fetch(
    `/api/strategic-planning/workspace?companyId=${encodeURIComponent(companyId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Company-Id': companyId,
      },
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to load strategic workforce workspace.');
  }
  return data as StrategicWorkspacePayload;
}

export async function saveForecastModel(
  companyId: string,
  payload: {
    id?: string;
    name: string;
    nameAr?: string;
    horizonYears: ForecastHorizonYears;
    assumptions: WorkforceForecastAssumptions;
    status?: 'draft' | 'approved' | 'archived';
  },
): Promise<WorkforceForecastModel> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/strategic-planning/forecast-models', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to save workforce forecast model.');
  }
  return data.model as WorkforceForecastModel;
}

export async function saveWorkforceCostPlan(
  companyId: string,
  payload: Partial<WorkforceCostPlan>,
): Promise<WorkforceCostPlan> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/strategic-planning/cost-plans', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to save aggregated workforce cost plan.');
  }
  return data.costPlan as WorkforceCostPlan;
}

export async function saveWorkforceScenario(
  companyId: string,
  payload: Partial<WorkforceScenario> & { changeSummary?: string; currency?: string },
): Promise<WorkforceScenario> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/strategic-planning/scenarios', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to save workforce scenario.');
  }
  return data.scenario as WorkforceScenario;
}

export async function createStrategicSnapshot(
  companyId: string,
  payload: {
    title: string;
    titleAr?: string;
    horizonYears: ForecastHorizonYears;
    reportingPeriod: string;
    scenarioIdsIncluded: string[];
    forecastSummary: StrategicPlanSnapshot['forecastSummary'];
    costSummaryRedacted: boolean;
    totalEstimatedCost?: number | null;
  },
): Promise<StrategicPlanSnapshot> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/strategic-planning/snapshots', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to lock strategic plan snapshot.');
  }
  return data.snapshot as StrategicPlanSnapshot;
}

export async function askStrategicAdvisor(
  companyId: string,
  payload: {
    question: string;
    language: 'en' | 'ar';
    horizonYears: ForecastHorizonYears;
    filters: StrategicAnalyticsFilters;
    assumptions: WorkforceForecastAssumptions;
  },
): Promise<StrategicAdvisorResponse> {
  const token = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/strategic-advisor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to consult AI Strategic Workforce Advisor.');
  }
  return data as StrategicAdvisorResponse;
}
