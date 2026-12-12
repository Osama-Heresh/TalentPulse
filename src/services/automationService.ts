import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { createDeduplicatedNotification } from '@/src/services/continuousPerformanceService';
import { recordAuditLog, sanitizeText } from '@/src/services/tenantService';
import type {
  AdvisorChatMessage,
  BriefingCadence,
  CompanyNotification,
  CompanyReminderConfig,
  CopilotResponsePayload,
  CopilotSuggestedAction,
  ExternalNotificationPayload,
  IndividualDevelopmentPlan,
  Locale,
  ManagementBriefing,
  ManagementBriefingMetricsSnapshot,
  NotificationPreferenceConfig,
  ReminderRuleSetting,
  Role,
  SuccessionPlan,
  WorkflowEventRecord,
} from '@/src/types/domain';
import {
  createDefaultNotificationPreference,
  createDefaultReminderRules,
  normalizeNotificationCategory,
  priorityAtLeast,
  type EvaluatedWorkflowCandidate,
} from '@/src/utils/workflowEngine';

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

async function getIdTokenOrThrow(): Promise<{ uid: string; token: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  const token = await user.getIdToken();
  return { uid: user.uid, token };
}

// =========================================================
// Provider-Independent External Notification Adapter
// =========================================================
export interface ExternalNotificationDispatchResult {
  dispatched: boolean;
  status: 'not_configured_local_only' | 'sent' | 'skipped';
  providerName: string;
  message: string;
}

export interface ExternalNotificationAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  dispatch(payload: ExternalNotificationPayload): Promise<ExternalNotificationDispatchResult>;
}

/**
 * Default adapter used when no external email/SMS relay provider is configured.
 * Guarantees zero simulated or fake external deliveries.
 */
export const NotConfiguredExternalNotificationAdapter: ExternalNotificationAdapter = {
  providerName: 'No External Provider Configured',
  isConfigured: false,
  async dispatch(payload) {
    return {
      dispatched: false,
      status: 'not_configured_local_only',
      providerName: 'In-App Only',
      message: `In-app notification retained for ${payload.recipientUid}; external ${payload.channel.toUpperCase()} provider is not configured.`,
    };
  },
};

// =========================================================
// Firestore Queries (Tenant-Isolated & Role-Scoped)
// =========================================================

export async function listWorkflowEvents(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<WorkflowEventRecord[]> {
  const path = `companies/${companyId}/workflowEvents`;
  try {
    const colRef = collection(db, 'companies', companyId, 'workflowEvents');
    const q = options?.employeeOnlyUid
      ? query(
          colRef,
          where('recipientUids', 'array-contains', options.employeeOnlyUid),
          limit(80),
        )
      : query(colRef, orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WorkflowEventRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listReminderConfigs(companyId: string): Promise<CompanyReminderConfig[]> {
  const path = `companies/${companyId}/reminderConfigs`;
  try {
    const q = query(collection(db, 'companies', companyId, 'reminderConfigs'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CompanyReminderConfig);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listNotificationPreferences(
  companyId: string,
  options?: { uid?: string; isAdmin?: boolean },
): Promise<NotificationPreferenceConfig[]> {
  const path = `companies/${companyId}/notificationPreferences`;
  try {
    const colRef = collection(db, 'companies', companyId, 'notificationPreferences');
    if (options?.isAdmin) {
      const snap = await getDocs(query(colRef, limit(60)));
      return snap.docs.map((d) => d.data() as NotificationPreferenceConfig);
    }
    const [roleSnap, userSnap] = await Promise.all([
      getDocs(query(colRef, where('scope', '==', 'role_policy'), limit(12))),
      options?.uid
        ? getDocs(query(colRef, where('userId', '==', options.uid), limit(5)))
        : Promise.resolve(null),
    ]);
    const list: NotificationPreferenceConfig[] = roleSnap.docs.map(
      (d) => d.data() as NotificationPreferenceConfig,
    );
    if (userSnap) {
      userSnap.docs.forEach((d) => list.push(d.data() as NotificationPreferenceConfig));
    }
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listManagementBriefings(
  companyId: string,
  canReadBriefings: boolean,
): Promise<ManagementBriefing[]> {
  if (!canReadBriefings) return [];
  const path = `companies/${companyId}/managementBriefings`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'managementBriefings'),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ManagementBriefing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// =========================================================
// Notification Filtering & Preference Persistence
// =========================================================

export function filterNotificationsByPreferences(
  notifications: CompanyNotification[],
  preferences: NotificationPreferenceConfig[],
  role: Role,
  uid: string,
): CompanyNotification[] {
  const userPref = preferences.find((p) => p.scope === 'user_preference' && p.userId === uid);
  const rolePref = preferences.find((p) => p.scope === 'role_policy' && p.targetRole === role);
  const active = userPref || rolePref;
  if (!active) return notifications;
  if (!active.inAppEnabled) return [];
  const allowedCats = new Set(active.enabledCategories);
  return notifications.filter((n) => {
    const normCat = normalizeNotificationCategory(n.category);
    const catAllowed = allowedCats.has(normCat) || allowedCats.has(n.category);
    return catAllowed && priorityAtLeast(n.priority, active.minimumPriority);
  });
}

export async function saveReminderConfig(
  companyId: string,
  input: {
    scope: 'company_default' | 'department_override';
    departmentId?: string;
    departmentName?: string;
    enabled: boolean;
    rules: ReminderRuleSetting[];
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const configId =
    input.scope === 'company_default'
      ? 'company_default'
      : `dept_${(input.departmentId || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const path = `companies/${companyId}/reminderConfigs/${configId}`;

  const cleanRules = (input.rules.length > 0 ? input.rules : createDefaultReminderRules())
    .slice(0, 12)
    .map((r) => ({
      category: r.category,
      enabled: Boolean(r.enabled),
      leadDays: Math.max(0, Math.min(365, Math.round(Number(r.leadDays) || 0))),
      priority: r.priority,
    }));

  try {
    const existingSnap = await getDocs(
      query(
        collection(db, 'companies', companyId, 'reminderConfigs'),
        where('id', '==', configId),
        limit(1),
      ),
    );
    const payload: Record<string, unknown> = {
      id: configId,
      companyId,
      scope: input.scope,
      enabled: Boolean(input.enabled),
      rules: cleanRules,
      updatedBy: actor.uid,
      updatedByName: sanitizeText(actor.actorName, 120) || 'Admin',
      updatedAt: serverTimestamp(),
    };
    if (input.scope === 'department_override' && input.departmentId) {
      payload.departmentId = input.departmentId;
      if (input.departmentName) {
        payload.departmentName = sanitizeText(input.departmentName, 140);
      }
    }

    if (existingSnap.empty) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'companies', companyId, 'reminderConfigs', configId), payload);
    } else {
      await updateDoc(doc(db, 'companies', companyId, 'reminderConfigs', configId), payload);
    }

    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'save_reminder_config',
      'reminderConfig',
      configId,
      `Updated automated reminder settings (${input.scope}${input.departmentName ? `: ${input.departmentName}` : ''})`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveNotificationPreference(
  companyId: string,
  input: Omit<NotificationPreferenceConfig, 'id' | 'companyId' | 'createdAt' | 'updatedAt' | 'updatedBy'>,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const base = createDefaultNotificationPreference(companyId, input.scope, {
    targetRole: input.targetRole,
    userId: input.scope === 'user_preference' ? actor.uid : undefined,
    updatedBy: actor.uid,
  });
  const prefId = base.id;
  const path = `companies/${companyId}/notificationPreferences/${prefId}`;

  try {
    const existingSnap = await getDocs(
      query(
        collection(db, 'companies', companyId, 'notificationPreferences'),
        where('id', '==', prefId),
        limit(1),
      ),
    );
    const payload: Record<string, unknown> = {
      id: prefId,
      companyId,
      scope: input.scope,
      enabledCategories: input.enabledCategories.slice(0, 15),
      minimumPriority: input.minimumPriority,
      inAppEnabled: Boolean(input.inAppEnabled),
      externalChannelPreference: input.externalChannelPreference,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    };
    if (input.scope === 'role_policy' && input.targetRole) {
      payload.targetRole = input.targetRole;
    }
    if (input.scope === 'user_preference') {
      payload.userId = actor.uid;
    }

    if (existingSnap.empty) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'companies', companyId, 'notificationPreferences', prefId), payload);
    } else {
      await updateDoc(doc(db, 'companies', companyId, 'notificationPreferences', prefId), payload);
    }

    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'save_notification_preference',
      'notificationPreference',
      prefId,
      `Saved ${input.scope} notification preferences`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================
// Idempotent Workflow Sync (Client-Assisted & Server Endpoint)
// =========================================================

export async function persistWorkflowCandidatesIdempotent(params: {
  companyId: string;
  actorUid: string;
  candidates: EvaluatedWorkflowCandidate[];
  existingEvents: WorkflowEventRecord[];
}): Promise<{ createdEvents: number; notificationsAttempted: number }> {
  const { companyId, actorUid, candidates, existingEvents } = params;
  const existingKeys = new Set(existingEvents.map((e) => e.eventKey));
  let createdEvents = 0;
  let notificationsAttempted = 0;

  for (const cand of candidates.slice(0, 25)) {
    const safeEventId = `wf_${cand.eventKey}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    if (!existingKeys.has(cand.eventKey)) {
      try {
        const eventPayload: Record<string, unknown> = {
          id: safeEventId,
          companyId,
          eventKey: cand.eventKey.slice(0, 180),
          eventType: cand.eventType,
          category: cand.category,
          priority: cand.priority,
          status: 'notified',
          title: sanitizeText(cand.title, 180),
          titleAr: sanitizeText(cand.titleAr, 180),
          summary: sanitizeText(cand.summary, 600),
          summaryAr: sanitizeText(cand.summaryAr, 600),
          entityType: cand.entityType,
          entityId: cand.entityId,
          recipientUids: cand.recipientUids.slice(0, 50),
          targetModule: cand.targetModule,
          triggerDate: cand.triggerDate,
          triggeredByUid: actorUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cand.departmentId) eventPayload.departmentId = cand.departmentId;
        if (cand.employeeId) eventPayload.employeeId = cand.employeeId;
        if (cand.dueDate) eventPayload.dueDate = cand.dueDate;

        await setDoc(doc(db, 'companies', companyId, 'workflowEvents', safeEventId), eventPayload, {
          merge: false,
        });
        createdEvents += 1;
        existingKeys.add(cand.eventKey);
      } catch {
        // Expected if deterministic event document already exists or role scoped
      }
    }

    for (const rUid of cand.recipientUids.slice(0, 8)) {
      notificationsAttempted += 1;
      await createDeduplicatedNotification(
        companyId,
        `n_${cand.eventKey}_${rUid}`,
        rUid,
        cand.title,
        cand.titleAr,
        cand.summary,
        cand.summaryAr,
        {
          category: cand.category,
          priority: cand.priority,
          relatedEntityType: cand.entityType,
          relatedEntityId: cand.entityId,
          relatedEmployeeId: cand.employeeId,
          targetModule: cand.targetModule,
          workflowEventId: safeEventId,
        },
      );
    }
  }

  return { createdEvents, notificationsAttempted };
}

export async function runWorkflowEngineServer(params: {
  companyId: string;
  departmentId?: string;
}): Promise<{
  evaluatedCount: number;
  createdEventsCount: number;
  notificationsDispatchedCount: number;
  deduplicatedSkippedCount: number;
  schedulerNotice: string;
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/workflows/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify({
      companyId: params.companyId,
      departmentId: params.departmentId || 'all',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to execute workflow cycle.');
  }
  return data;
}

// =========================================================
// Employee Acknowledgments & Succession Review Helpers
// =========================================================

export async function acknowledgeDevelopmentPlanEmployee(
  companyId: string,
  plan: IndividualDevelopmentPlan,
  note: string,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/developmentPlans/${plan.id}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'developmentPlans', plan.id), {
      acknowledgedAt: new Date().toISOString(),
      employeeAcknowledgmentNote: sanitizeText(note, 500) || 'Acknowledged by employee.',
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'acknowledge_idp',
      'developmentPlan',
      plan.id,
      `Employee acknowledged Individual Development Plan "${plan.title}"`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markSuccessionPlanReviewed(
  companyId: string,
  plan: SuccessionPlan,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/successionPlans/${plan.id}`;
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'companies', companyId, 'successionPlans', plan.id), {
      lastReviewedBy: actor.uid,
      lastReviewedByName: sanitizeText(actor.actorName, 120),
      lastReviewedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'review_succession_plan',
      'successionPlan',
      plan.id,
      `Marked succession plan for "${plan.positionTitle}" as reviewed`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Management Briefings CRUD & Immutable Approval
// =========================================================

export async function createManagementBriefingDraft(
  companyId: string,
  input: {
    cadence: BriefingCadence;
    periodLabel: string;
    periodStart: string;
    periodEnd: string;
    departmentId?: string;
    departmentName?: string;
    title: string;
    titleAr?: string;
    executiveNarrative: string;
    executiveNarrativeAr?: string;
    metricsSnapshot: ManagementBriefingMetricsSnapshot;
    dataSourcesUsed: string[];
    aiAssisted: boolean;
    modelUsed?: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const briefingId = generateId('briefing');
  const path = `companies/${companyId}/managementBriefings/${briefingId}`;
  const payload: Record<string, unknown> = {
    id: briefingId,
    companyId,
    cadence: input.cadence,
    periodLabel: sanitizeText(input.periodLabel, 80),
    periodStart: input.periodStart.slice(0, 32),
    periodEnd: input.periodEnd.slice(0, 32),
    title: sanitizeText(input.title, 200),
    executiveNarrative: sanitizeText(input.executiveNarrative, 8000),
    metricsSnapshot: input.metricsSnapshot,
    dataSourcesUsed: input.dataSourcesUsed.slice(0, 20),
    status: 'draft',
    aiAssisted: Boolean(input.aiAssisted),
    generatedBy: actor.uid,
    generatedByName: sanitizeText(actor.actorName, 120) || 'Manager',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.departmentId && input.departmentId !== 'all') {
    payload.departmentId = input.departmentId;
  }
  if (input.departmentName) {
    payload.departmentName = sanitizeText(input.departmentName, 140);
  }
  if (input.titleAr) payload.titleAr = sanitizeText(input.titleAr, 200);
  if (input.executiveNarrativeAr) {
    payload.executiveNarrativeAr = sanitizeText(input.executiveNarrativeAr, 8000);
  }
  if (input.modelUsed) payload.modelUsed = sanitizeText(input.modelUsed, 80);

  try {
    await setDoc(doc(db, 'companies', companyId, 'managementBriefings', briefingId), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'create_management_briefing_draft',
      'managementBriefing',
      briefingId,
      `Created ${input.cadence} management briefing draft (${input.periodLabel})`,
      { actorRole: actor.actorRole },
    );
    return briefingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateManagementBriefingDraft(
  companyId: string,
  briefingId: string,
  patch: {
    title: string;
    titleAr?: string;
    executiveNarrative: string;
    executiveNarrativeAr?: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/managementBriefings/${briefingId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'managementBriefings', briefingId), {
      title: sanitizeText(patch.title, 200),
      ...(patch.titleAr !== undefined ? { titleAr: sanitizeText(patch.titleAr, 200) } : {}),
      executiveNarrative: sanitizeText(patch.executiveNarrative, 8000),
      ...(patch.executiveNarrativeAr !== undefined
        ? { executiveNarrativeAr: sanitizeText(patch.executiveNarrativeAr, 8000) }
        : {}),
      status: 'draft',
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'update_management_briefing_draft',
      'managementBriefing',
      briefingId,
      `Edited management briefing draft (${briefingId})`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveManagementBriefing(
  companyId: string,
  briefing: ManagementBriefing,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/managementBriefings/${briefing.id}`;
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'companies', companyId, 'managementBriefings', briefing.id), {
      status: 'approved',
      approvedBy: actor.uid,
      approvedByName: sanitizeText(actor.actorName, 120) || 'HR Admin',
      approvedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'approve_management_briefing',
      'managementBriefing',
      briefing.id,
      `Approved and locked historical ${briefing.cadence} management briefing (${briefing.periodLabel})`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Server-Side AI HR Copilot & Confirmed Action Execution
// =========================================================

export async function askHrCopilotServer(params: {
  companyId: string;
  question: string;
  language: Locale;
  departmentId?: string;
  conversationHistory?: AdvisorChatMessage[];
}): Promise<CopilotResponsePayload> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/hr-copilot', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify({
      companyId: params.companyId,
      question: params.question,
      language: params.language,
      departmentId: params.departmentId || 'all',
      conversationHistory: (params.conversationHistory || []).slice(-6),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to consult AI HR Copilot.');
  }
  return data as CopilotResponsePayload;
}

export async function executeConfirmedCopilotActionServer(params: {
  companyId: string;
  action: CopilotSuggestedAction;
  note?: string;
}): Promise<{
  executed: boolean;
  auditLogged: boolean;
  notificationCreated: boolean;
  message: string;
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/workflows/execute-action', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': params.companyId,
    },
    body: JSON.stringify({
      companyId: params.companyId,
      userConfirmed: true,
      action: params.action,
      note: params.note || '',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to execute confirmed action.');
  }
  return data;
}

export async function generateManagementBriefingNarrativeServer(params: {
  companyId: string;
  cadence: BriefingCadence;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  departmentName?: string;
  metricsSnapshot: ManagementBriefingMetricsSnapshot;
  language: Locale;
}): Promise<{ narrative: string; model: string }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/management-briefing', {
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
    throw new Error(data?.message || 'Failed to generate AI management briefing narrative.');
  }
  return data;
}
