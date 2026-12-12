import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { recordAuditLog, sanitizeText } from '@/src/services/tenantService';
import type {
  Department,
  Employee,
  EmployeeEvaluation,
  EvaluationApprovalWorkflow,
  EvaluationCategoryConfig,
  EvaluationCycle,
  EvaluationCycleType,
  EvaluationEvidenceItem,
  EvaluationFramework,
  EvaluationHistoryEntry,
  EvaluationSnapshot,
  EvaluationTemplate,
  EvaluationTemplateCriterion,
  ManagerAssessmentItem,
  ManagerAssessmentRecord,
  PerformanceGradeBand,
  Position,
  Role,
  ScoreCalculationResult,
  SelfAssessmentItem,
  SelfAssessmentRecord,
} from '@/src/types/domain';

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function buildDeterministicEvaluationId(cycleId: string, employeeId: string): string {
  const raw = `eval_${cycleId}_${employeeId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  return raw.slice(0, 128);
}

async function getIdTokenOrThrow(): Promise<{ uid: string; token: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required.');
  const token = await user.getIdToken();
  return { uid: user.uid, token };
}

async function createNotificationSafe(
  companyId: string,
  recipientUid: string,
  title: string,
  titleAr: string,
  body: string,
  bodyAr: string,
): Promise<void> {
  if (!recipientUid) return;
  try {
    const id = generateId('notif');
    await setDoc(doc(db, 'companies', companyId, 'notifications', id), {
      id,
      companyId,
      recipientUid,
      title: sanitizeText(title, 160),
      titleAr: sanitizeText(titleAr, 160),
      body: sanitizeText(body, 500),
      bodyAr: sanitizeText(bodyAr, 500),
      category: 'evaluation',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Notification skipped due to permission boundary:', err);
  }
}

async function appendEvaluationHistory(
  companyId: string,
  evaluationId: string,
  actorUid: string,
  actorName: string,
  actorRole: Role | undefined,
  eventType: EvaluationHistoryEntry['eventType'],
  summary: string,
  options?: { scoreSnapshot?: number | null; gradeSnapshot?: string },
): Promise<void> {
  const historyId = generateId('hist');
  const path = `companies/${companyId}/evaluations/${evaluationId}/history/${historyId}`;
  const payload: Record<string, unknown> = {
    id: historyId,
    companyId,
    evaluationId,
    actorUid,
    actorName: sanitizeText(actorName, 120) || 'User',
    eventType,
    summary: sanitizeText(summary, 300),
    createdAt: serverTimestamp(),
  };
  if (actorRole) payload.actorRole = actorRole;
  if (options?.scoreSnapshot !== undefined) payload.scoreSnapshot = options.scoreSnapshot;
  if (options?.gradeSnapshot) payload.gradeSnapshot = sanitizeText(options.gradeSnapshot, 80);

  try {
    await setDoc(doc(db, 'companies', companyId, 'evaluations', evaluationId, 'history', historyId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// =========================================================
// Server-Side Validation & Scoring API Calls
// =========================================================
export async function validateFrameworkServer(
  companyId: string,
  payload: {
    categories: EvaluationCategoryConfig[];
    scaleMin: number;
    scaleMax: number;
    grades: PerformanceGradeBand[];
  },
): Promise<{ valid: boolean; totalWeight: number }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/evaluations/validate-framework', {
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
    throw new Error(data?.message || 'Framework validation failed.');
  }
  return data as { valid: boolean; totalWeight: number };
}

export async function validateCycleAssignmentServer(
  companyId: string,
  cycleId: string,
  templateId: string,
  employeeIds: string[],
): Promise<{
  valid: boolean;
  eligibleEmployeeIds: string[];
  duplicateEmployeeIds: string[];
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/evaluations/validate-assignment', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, cycleId, templateId, employeeIds }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Assignment validation failed.');
  }
  return data;
}

export async function calculateEvaluationScoreServer(
  companyId: string,
  evaluationId: string,
  items: ManagerAssessmentItem[],
): Promise<ScoreCalculationResult> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/evaluations/calculate-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, evaluationId, items }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<ScoreCalculationResult> & {
    message?: string;
  };
  if (res.status === 422) {
    return {
      canCalculate: false,
      calculatedScore: null,
      gradeLabel: null,
      gradeLabelAr: null,
      gradeColor: null,
      missingCriteriaTitles: data.missingCriteriaTitles || [],
      missingEvidenceTitles: data.missingEvidenceTitles || [],
      categoryScores: data.categoryScores || [],
    };
  }
  if (!res.ok) {
    throw new Error(data?.message || 'Unable to verify evaluation score on server.');
  }
  return data as ScoreCalculationResult;
}

export async function verifyEvaluationApprovalServer(
  companyId: string,
  evaluationId: string,
): Promise<
  ScoreCalculationResult & {
    ok: boolean;
    approvedBy: string;
    approvedAt: string;
  }
> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/evaluations/verify-approval', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, evaluationId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Approval verification failed.');
  }
  return data;
}

// =========================================================
// Evaluation Frameworks CRUD
// =========================================================
export async function listEvaluationFrameworks(companyId: string): Promise<EvaluationFramework[]> {
  const path = `companies/${companyId}/evaluationFrameworks`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluationFrameworks'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EvaluationFramework);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvaluationFramework(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    name: string;
    nameAr?: string;
    categories: EvaluationCategoryConfig[];
    scaleMin: number;
    scaleMax: number;
    grades: PerformanceGradeBand[];
    defaultFrequency: EvaluationCycleType;
    approvalWorkflow: EvaluationApprovalWorkflow;
    applicableDepartmentIds?: string[];
    applicableJobFamilies?: string[];
    applicablePositionIds?: string[];
    isDefault?: boolean;
  },
): Promise<string> {
  await validateFrameworkServer(companyId, {
    categories: input.categories,
    scaleMin: input.scaleMin,
    scaleMax: input.scaleMax,
    grades: input.grades,
  });

  const frameworkId = generateId('fw');
  const path = `companies/${companyId}/evaluationFrameworks/${frameworkId}`;
  const payload: Record<string, unknown> = {
    id: frameworkId,
    companyId,
    name: sanitizeText(input.name, 140),
    categories: input.categories.map((c) => ({
      key: sanitizeText(c.key, 60),
      name: sanitizeText(c.name, 120),
      nameAr: sanitizeText(c.nameAr, 120) || sanitizeText(c.name, 120),
      weight: Number(c.weight),
      description: sanitizeText(c.description, 240),
    })),
    scaleMin: Math.round(input.scaleMin),
    scaleMax: Math.round(input.scaleMax),
    grades: input.grades.map((g) => ({
      key: sanitizeText(g.key, 40),
      label: sanitizeText(g.label, 80),
      labelAr: sanitizeText(g.labelAr, 80) || sanitizeText(g.label, 80),
      minScore: Number(g.minScore),
      maxScore: Number(g.maxScore),
      color: sanitizeText(g.color, 24) || '#102B46',
    })),
    defaultFrequency: input.defaultFrequency,
    approvalWorkflow: input.approvalWorkflow,
    applicableDepartmentIds: (input.applicableDepartmentIds || []).slice(0, 100),
    applicableJobFamilies: (input.applicableJobFamilies || []).slice(0, 50),
    applicablePositionIds: (input.applicablePositionIds || []).slice(0, 200),
    isDefault: Boolean(input.isDefault),
    status: 'active',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.nameAr?.trim()) {
    payload.nameAr = sanitizeText(input.nameAr, 140);
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'evaluationFrameworks', frameworkId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_evaluation_framework',
      'evaluationFramework',
      frameworkId,
      `Created evaluation framework "${payload.name}"`,
      { actorRole, metadata: { workflow: input.approvalWorkflow, frequency: input.defaultFrequency } },
    );
    return frameworkId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEvaluationFramework(
  companyId: string,
  frameworkId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    name: string;
    nameAr?: string;
    categories: EvaluationCategoryConfig[];
    scaleMin: number;
    scaleMax: number;
    grades: PerformanceGradeBand[];
    defaultFrequency: EvaluationCycleType;
    approvalWorkflow: EvaluationApprovalWorkflow;
    applicableDepartmentIds?: string[];
    applicableJobFamilies?: string[];
    applicablePositionIds?: string[];
    isDefault?: boolean;
    status?: 'active' | 'archived';
  },
): Promise<void> {
  await validateFrameworkServer(companyId, {
    categories: input.categories,
    scaleMin: input.scaleMin,
    scaleMax: input.scaleMax,
    grades: input.grades,
  });

  const path = `companies/${companyId}/evaluationFrameworks/${frameworkId}`;
  const updates: Record<string, unknown> = {
    name: sanitizeText(input.name, 140),
    nameAr: sanitizeText(input.nameAr, 140),
    categories: input.categories.map((c) => ({
      key: sanitizeText(c.key, 60),
      name: sanitizeText(c.name, 120),
      nameAr: sanitizeText(c.nameAr, 120) || sanitizeText(c.name, 120),
      weight: Number(c.weight),
      description: sanitizeText(c.description, 240),
    })),
    scaleMin: Math.round(input.scaleMin),
    scaleMax: Math.round(input.scaleMax),
    grades: input.grades.map((g) => ({
      key: sanitizeText(g.key, 40),
      label: sanitizeText(g.label, 80),
      labelAr: sanitizeText(g.labelAr, 80) || sanitizeText(g.label, 80),
      minScore: Number(g.minScore),
      maxScore: Number(g.maxScore),
      color: sanitizeText(g.color, 24) || '#102B46',
    })),
    defaultFrequency: input.defaultFrequency,
    approvalWorkflow: input.approvalWorkflow,
    applicableDepartmentIds: (input.applicableDepartmentIds || []).slice(0, 100),
    applicableJobFamilies: (input.applicableJobFamilies || []).slice(0, 50),
    applicablePositionIds: (input.applicablePositionIds || []).slice(0, 200),
    isDefault: Boolean(input.isDefault),
    status: input.status || 'active',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'companies', companyId, 'evaluationFrameworks', frameworkId), updates);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'update_evaluation_framework',
      'evaluationFramework',
      frameworkId,
      `Updated scoring criteria & weights on evaluation framework "${updates.name}"`,
      { actorRole, metadata: { status: updates.status as string } },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Position-Specific Evaluation Templates CRUD
// =========================================================
export async function listEvaluationTemplates(companyId: string): Promise<EvaluationTemplate[]> {
  const path = `companies/${companyId}/evaluationTemplates`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluationTemplates'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EvaluationTemplate);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvaluationTemplate(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    frameworkId: string;
    title: string;
    titleAr?: string;
    description?: string;
    positionId?: string;
    positionTitle?: string;
    jobFamily?: string;
    categoryWeights: EvaluationTemplate['categoryWeights'];
    criteria: EvaluationTemplateCriterion[];
    approvalStatus?: 'draft' | 'approved';
  },
): Promise<string> {
  const templateId = generateId('tpl');
  const path = `companies/${companyId}/evaluationTemplates/${templateId}`;
  const approvalStatus = input.approvalStatus === 'approved' ? 'approved' : 'draft';
  const payload: Record<string, unknown> = {
    id: templateId,
    companyId,
    frameworkId: input.frameworkId,
    title: sanitizeText(input.title, 160),
    categoryWeights: input.categoryWeights,
    criteria: input.criteria.slice(0, 40),
    approvalStatus,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.titleAr?.trim()) payload.titleAr = sanitizeText(input.titleAr, 160);
  if (input.description?.trim()) payload.description = sanitizeText(input.description, 600);
  if (input.positionId) payload.positionId = input.positionId;
  if (input.positionTitle) payload.positionTitle = sanitizeText(input.positionTitle, 140);
  if (input.jobFamily) payload.jobFamily = sanitizeText(input.jobFamily, 100);
  if (approvalStatus === 'approved') payload.approvedBy = uid;

  try {
    await setDoc(doc(db, 'companies', companyId, 'evaluationTemplates', templateId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_evaluation_template',
      'evaluationTemplate',
      templateId,
      `Created evaluation template "${payload.title}" (${approvalStatus})`,
      { actorRole, metadata: { positionId: input.positionId || 'general', status: approvalStatus } },
    );
    return templateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEvaluationTemplate(
  companyId: string,
  templateId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: Partial<EvaluationTemplate>,
): Promise<void> {
  const path = `companies/${companyId}/evaluationTemplates/${templateId}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.frameworkId) updates.frameworkId = input.frameworkId;
  if (input.title) updates.title = sanitizeText(input.title, 160);
  if (input.titleAr !== undefined) updates.titleAr = sanitizeText(input.titleAr, 160);
  if (input.description !== undefined) updates.description = sanitizeText(input.description, 600);
  if (input.positionId !== undefined) updates.positionId = input.positionId || '';
  if (input.positionTitle !== undefined) updates.positionTitle = sanitizeText(input.positionTitle, 140);
  if (input.jobFamily !== undefined) updates.jobFamily = sanitizeText(input.jobFamily, 100);
  if (input.categoryWeights) updates.categoryWeights = input.categoryWeights;
  if (input.criteria) updates.criteria = input.criteria.slice(0, 40);
  if (input.approvalStatus) {
    updates.approvalStatus = input.approvalStatus;
    if (input.approvalStatus === 'approved') {
      updates.approvedBy = uid;
    }
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'evaluationTemplates', templateId), updates);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      input.approvalStatus === 'approved' ? 'publish_evaluation_template' : 'update_evaluation_template',
      'evaluationTemplate',
      templateId,
      `${input.approvalStatus === 'approved' ? 'Approved & published' : 'Updated'} evaluation template "${input.title || templateId}"`,
      { actorRole, metadata: { status: input.approvalStatus } },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Evaluation Cycles & Assignment
// =========================================================
export async function listEvaluationCycles(companyId: string): Promise<EvaluationCycle[]> {
  const path = `companies/${companyId}/evaluationCycles`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluationCycles'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EvaluationCycle);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvaluationCycle(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    name: string;
    nameAr?: string;
    cycleType: EvaluationCycleType;
    periodLabel: string;
    frameworkId: string;
    startDate: string;
    endDate: string;
    measurementCutoffDate?: string;
    selfAssessmentDeadline: string;
    managerReviewDeadline: string;
    departmentIds: string[];
    positionIds: string[];
    employeeIds: string[];
    status: 'draft' | 'open';
  },
): Promise<string> {
  const cycleId = generateId('cyc');
  const path = `companies/${companyId}/evaluationCycles/${cycleId}`;
  const payload: Record<string, unknown> = {
    id: cycleId,
    companyId,
    name: sanitizeText(input.name, 140),
    cycleType: input.cycleType,
    periodLabel: sanitizeText(input.periodLabel, 40),
    frameworkId: input.frameworkId,
    startDate: input.startDate,
    endDate: input.endDate,
    selfAssessmentDeadline: input.selfAssessmentDeadline,
    managerReviewDeadline: input.managerReviewDeadline,
    departmentIds: input.departmentIds.slice(0, 200),
    positionIds: input.positionIds.slice(0, 300),
    employeeIds: input.employeeIds.slice(0, 500),
    status: input.status,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.nameAr?.trim()) payload.nameAr = sanitizeText(input.nameAr, 140);
  if (input.measurementCutoffDate?.trim()) {
    payload.measurementCutoffDate = input.measurementCutoffDate.trim().slice(0, 32);
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'evaluationCycles', cycleId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_evaluation_cycle',
      'evaluationCycle',
      cycleId,
      `Created evaluation cycle "${payload.name}" (${payload.periodLabel})`,
      { actorRole, metadata: { cycleType: input.cycleType, status: input.status } },
    );
    return cycleId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEvaluationCycleStatus(
  companyId: string,
  cycleId: string,
  cycleName: string,
  status: EvaluationCycle['status'],
  uid: string,
  actorName: string,
  actorRole?: Role,
): Promise<void> {
  const path = `companies/${companyId}/evaluationCycles/${cycleId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'evaluationCycles', cycleId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'update_cycle_status',
      'evaluationCycle',
      cycleId,
      `Changed cycle "${cycleName}" status to ${status}`,
      { actorRole, metadata: { status } },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Assigned Employee Evaluations & Snapshots
// =========================================================
export async function listEvaluations(companyId: string): Promise<EmployeeEvaluation[]> {
  const path = `companies/${companyId}/evaluations`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluations'),
      orderBy('createdAt', 'desc'),
      limit(250),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployeeEvaluation);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getMyLinkedEvaluations(
  companyId: string,
  uid: string,
): Promise<EmployeeEvaluation[]> {
  const path = `companies/${companyId}/evaluations`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluations'),
      where('linkedEmployeeUserId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployeeEvaluation);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function assignEvaluationsForCycle(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  params: {
    cycle: EvaluationCycle;
    template: EvaluationTemplate;
    framework: EvaluationFramework;
    employees: Employee[];
    allEmployees: Employee[];
    departments: Department[];
    positions: Position[];
    overrideEvaluatorUid?: string;
    overrideEvaluatorName?: string;
  },
): Promise<{ createdCount: number; skippedDuplicates: string[] }> {
  const { cycle, template, framework, employees, allEmployees, departments, positions } = params;
  const targetIds = employees.map((e) => e.id);
  const validation = await validateCycleAssignmentServer(companyId, cycle.id, template.id, targetIds);

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const posMap = new Map(positions.map((p) => [p.id, p]));
  const empMap = new Map(allEmployees.map((e) => [e.id, e]));
  const eligibleSet = new Set(validation.eligibleEmployeeIds);
  const toAssign = employees.filter((e) => eligibleSet.has(e.id));

  let createdCount = 0;
  for (const emp of toAssign) {
    const evalId = buildDeterministicEvaluationId(cycle.id, emp.id);
    const dept = deptMap.get(emp.departmentId);
    const pos = emp.positionId ? posMap.get(emp.positionId) : undefined;
    const mgrEmp = emp.managerEmployeeId ? empMap.get(emp.managerEmployeeId) : undefined;
    const evaluatorUid = params.overrideEvaluatorUid || mgrEmp?.linkedUserId || '';
    const evaluatorName = params.overrideEvaluatorName || mgrEmp?.fullName || dept?.managerName || '';

    const snapshot: EvaluationSnapshot = {
      employeeName: emp.fullName,
      employeeNameAr: emp.fullNameAr || emp.fullName,
      employeeNumber: emp.employeeNumber,
      departmentName: dept?.name || emp.departmentId,
      positionTitle: pos?.title || template.positionTitle || 'Assigned Role',
      positionTitleAr: pos?.titleAr || pos?.title || template.positionTitle || 'Assigned Role',
      jobFamily: pos?.jobFamily || template.jobFamily || '',
      templateTitle: template.title,
      frameworkName: framework.name,
      scaleMin: framework.scaleMin,
      scaleMax: framework.scaleMax,
      approvalWorkflow: framework.approvalWorkflow,
      categoryWeights: template.categoryWeights,
      grades: framework.grades,
      criteria: template.criteria,
    };

    const evalPayload: Record<string, unknown> = {
      id: evalId,
      companyId,
      cycleId: cycle.id,
      periodLabel: cycle.periodLabel,
      cycleType: cycle.cycleType,
      employeeId: emp.id,
      departmentId: emp.departmentId,
      templateId: template.id,
      frameworkId: framework.id,
      dueDate: cycle.managerReviewDeadline,
      status: 'not_started',
      snapshot,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (emp.linkedUserId) evalPayload.linkedEmployeeUserId = emp.linkedUserId;
    if (emp.managerEmployeeId) evalPayload.evaluatorEmployeeId = emp.managerEmployeeId;
    if (evaluatorUid) evalPayload.evaluatorUid = evaluatorUid;
    if (evaluatorName) evalPayload.evaluatorName = sanitizeText(evaluatorName, 120);
    if (emp.positionId) evalPayload.positionId = emp.positionId;
    if (emp.branchId) evalPayload.branchId = emp.branchId;
    if (cycle.measurementCutoffDate) {
      evalPayload.measurementCutoffDate = cycle.measurementCutoffDate;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', companyId, 'evaluations', evalId), evalPayload);

    const historyId = generateId('hist');
    batch.set(
      doc(db, 'companies', companyId, 'evaluations', evalId, 'history', historyId),
      {
        id: historyId,
        companyId,
        evaluationId: evalId,
        actorUid: uid,
        actorName: sanitizeText(actorName, 120) || 'Admin',
        ...(actorRole ? { actorRole } : {}),
        eventType: 'created',
        summary: `Assigned evaluation for ${cycle.name} (${cycle.periodLabel}) using template "${template.title}"`,
        createdAt: serverTimestamp(),
      },
    );

    try {
      await batch.commit();
      createdCount += 1;
      if (emp.linkedUserId) {
        await createNotificationSafe(
          companyId,
          emp.linkedUserId,
          `New Performance Evaluation Assigned (${cycle.periodLabel})`,
          `تم تعيين تقييم أداء جديد (${cycle.periodLabel})`,
          `Your ${cycle.name} evaluation is open. Self-assessment deadline: ${cycle.selfAssessmentDeadline}.`,
          `تم فتح تقييمك لدورة ${cycle.name}. آخر موعد للتقييم الذاتي: ${cycle.selfAssessmentDeadline}.`,
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `companies/${companyId}/evaluations/${evalId}`);
    }
  }

  if (createdCount > 0) {
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'assign_cycle_evaluations',
      'evaluationCycle',
      cycle.id,
      `Assigned ${createdCount} evaluations in cycle "${cycle.name}"`,
      { actorRole, metadata: { templateId: template.id, createdCount } },
    );
  }

  return {
    createdCount,
    skippedDuplicates: validation.duplicateEmployeeIds,
  };
}

// =========================================================
// Self-Assessment & Evidence Workflow
// =========================================================
export async function getSelfAssessment(
  companyId: string,
  evaluationId: string,
): Promise<SelfAssessmentRecord | null> {
  const path = `companies/${companyId}/evaluations/${evaluationId}/selfAssessment/current`;
  try {
    const snap = await getDoc(doc(db, 'companies', companyId, 'evaluations', evaluationId, 'selfAssessment', 'current'));
    return snap.exists() ? (snap.data() as SelfAssessmentRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveOrSubmitSelfAssessment(
  companyId: string,
  evaluation: EmployeeEvaluation,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  items: SelfAssessmentItem[],
  overallComments: string,
  submitFinal: boolean,
): Promise<void> {
  if (!['not_started', 'in_progress', 'returned_for_revision'].includes(evaluation.status)) {
    throw new Error('Self-assessment is locked unless formally returned for revision.');
  }

  const selfRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'selfAssessment',
    'current',
  );
  const evalRef = doc(db, 'companies', companyId, 'evaluations', evaluation.id);
  const submittedAt = submitFinal ? new Date().toISOString() : undefined;

  const selfPayload: Record<string, unknown> = {
    evaluationId: evaluation.id,
    companyId,
    employeeId: evaluation.employeeId,
    submittedByUid: uid,
    items: items.slice(0, 40).map((it) => ({
      criterionId: it.criterionId,
      achievementSummary: sanitizeText(it.achievementSummary, 600),
      completionPercent: Math.max(0, Math.min(100, Number(it.completionPercent) || 0)),
      employeeComment: sanitizeText(it.employeeComment, 500),
    })),
    overallComments: sanitizeText(overallComments, 1500),
    status: submitFinal ? 'submitted' : 'draft',
    updatedAt: serverTimestamp(),
  };
  if (submittedAt) selfPayload.submittedAt = submittedAt;

  const evalUpdates: Record<string, unknown> = {
    status: submitFinal ? 'awaiting_manager' : 'in_progress',
    updatedAt: serverTimestamp(),
  };
  if (submittedAt) evalUpdates.selfSubmittedAt = submittedAt;

  try {
    const batch = writeBatch(db);
    batch.set(selfRef, selfPayload, { merge: false });
    batch.update(evalRef, evalUpdates);
    await batch.commit();

    await appendEvaluationHistory(
      companyId,
      evaluation.id,
      uid,
      actorName,
      actorRole,
      submitFinal ? 'self_submitted' : 'self_saved',
      submitFinal
        ? `Employee submitted self-assessment for ${evaluation.periodLabel}`
        : `Employee saved self-assessment draft`,
    );

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      submitFinal ? 'submit_self_assessment' : 'save_self_assessment',
      'evaluation',
      evaluation.id,
      `${submitFinal ? 'Submitted' : 'Saved draft'} self-assessment for ${evaluation.snapshot.employeeName}`,
      { actorRole, metadata: { cycleId: evaluation.cycleId } },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `companies/${companyId}/evaluations/${evaluation.id}/selfAssessment/current`);
  }
}

export async function listEvaluationEvidence(
  companyId: string,
  evaluationId: string,
): Promise<EvaluationEvidenceItem[]> {
  const path = `companies/${companyId}/evaluations/${evaluationId}/evidence`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluations', evaluationId, 'evidence'),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EvaluationEvidenceItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadEvaluationEvidenceFile(
  companyId: string,
  evaluationId: string,
  criterionId: string,
  title: string,
  notes: string,
  file: File,
  submittedByRole: 'employee' | 'manager' | 'hr',
  actorName: string,
  actorRole?: Role,
): Promise<EvaluationEvidenceItem> {
  const { uid, token } = await getIdTokenOrThrow();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'evaluation_evidence');
  formData.append('evaluationId', evaluationId);
  formData.append('file', file);

  const res = await fetch(
    `/api/storage/upload?companyId=${encodeURIComponent(companyId)}&category=evaluation_evidence&evaluationId=${encodeURIComponent(evaluationId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Company-Id': companyId,
        'X-Upload-Category': 'evaluation_evidence',
        'X-Evaluation-Id': evaluationId,
      },
      body: formData,
    },
  );
  const uploadData = await res.json().catch(() => ({}));
  if (!res.ok || !uploadData?.storagePath) {
    throw new Error(uploadData?.message || 'Unable to upload protected evidence file.');
  }

  const evidenceId = generateId('ev');
  const evidenceDoc: Record<string, unknown> = {
    id: evidenceId,
    companyId,
    evaluationId,
    criterionId,
    submittedByRole,
    uploadedByUid: uid,
    uploadedByName: sanitizeText(actorName, 120) || 'User',
    title: sanitizeText(title, 160) || file.name.slice(0, 160),
    fileName: sanitizeText(file.name, 180) || 'evidence',
    storagePath: String(uploadData.storagePath),
    contentType: String(uploadData.contentType || file.type || 'application/octet-stream').slice(0, 140),
    sizeBytes: Number(uploadData.sizeBytes || file.size),
    createdAt: serverTimestamp(),
  };
  if (notes.trim()) evidenceDoc.notes = sanitizeText(notes, 400);

  const path = `companies/${companyId}/evaluations/${evaluationId}/evidence/${evidenceId}`;
  try {
    await setDoc(doc(db, 'companies', companyId, 'evaluations', evaluationId, 'evidence', evidenceId), evidenceDoc);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'upload_evaluation_evidence',
      'evaluation',
      evaluationId,
      `Uploaded supporting evidence "${evidenceDoc.title}" (${evidenceDoc.fileName})`,
      { actorRole, metadata: { criterionId, fileName: String(evidenceDoc.fileName) } },
    );
    return {
      ...(evidenceDoc as unknown as EvaluationEvidenceItem),
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEvaluationEvidence(
  companyId: string,
  evaluationId: string,
  evidenceId: string,
): Promise<void> {
  const path = `companies/${companyId}/evaluations/${evaluationId}/evidence/${evidenceId}`;
  try {
    await deleteDoc(doc(db, 'companies', companyId, 'evaluations', evaluationId, 'evidence', evidenceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// Manager Assessment, Revision & Approval Workflow
// =========================================================
export async function getManagerAssessment(
  companyId: string,
  evaluationId: string,
): Promise<ManagerAssessmentRecord | null> {
  const path = `companies/${companyId}/evaluations/${evaluationId}/managerAssessment/current`;
  try {
    const snap = await getDoc(
      doc(db, 'companies', companyId, 'evaluations', evaluationId, 'managerAssessment', 'current'),
    );
    return snap.exists() ? (snap.data() as ManagerAssessmentRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveManagerAssessmentDraft(
  companyId: string,
  evaluation: EmployeeEvaluation,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    items: ManagerAssessmentItem[];
    strengths: string[];
    weaknesses: string[];
    trainingRecommendations: string[];
    overallComments: string;
  },
): Promise<void> {
  const mgrRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'managerAssessment',
    'current',
  );
  const payload: Record<string, unknown> = {
    evaluationId: evaluation.id,
    companyId,
    evaluatorUid: uid,
    items: input.items.slice(0, 40).map((it) => ({
      criterionId: it.criterionId,
      score: typeof it.score === 'number' && Number.isFinite(it.score) ? it.score : null,
      managerComment: sanitizeText(it.managerComment, 500),
      evidenceSummary: sanitizeText(it.evidenceSummary, 400),
    })),
    strengths: input.strengths.map((s) => sanitizeText(s, 180)).filter(Boolean).slice(0, 15),
    weaknesses: input.weaknesses.map((s) => sanitizeText(s, 180)).filter(Boolean).slice(0, 15),
    trainingRecommendations: input.trainingRecommendations
      .map((s) => sanitizeText(s, 180))
      .filter(Boolean)
      .slice(0, 15),
    overallComments: sanitizeText(input.overallComments, 1500),
    status: 'draft',
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(mgrRef, payload, { merge: false });
    await appendEvaluationHistory(
      companyId,
      evaluation.id,
      uid,
      actorName,
      actorRole,
      'manager_saved',
      `Saved manager evaluation draft`,
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `companies/${companyId}/evaluations/${evaluation.id}/managerAssessment/current`,
    );
  }
}

export async function submitManagerAssessment(
  companyId: string,
  evaluation: EmployeeEvaluation,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    items: ManagerAssessmentItem[];
    strengths: string[];
    weaknesses: string[];
    trainingRecommendations: string[];
    overallComments: string;
  },
): Promise<ScoreCalculationResult> {
  // Server-side validation prevents calculating scores with missing criteria or missing required evidence
  const scoreResult = await calculateEvaluationScoreServer(companyId, evaluation.id, input.items);
  if (!scoreResult.canCalculate || scoreResult.calculatedScore === null) {
    const missingDesc = [
      scoreResult.missingCriteriaTitles.length
        ? `Missing scores: ${scoreResult.missingCriteriaTitles.join(', ')}`
        : '',
      scoreResult.missingEvidenceTitles.length
        ? `Missing required evidence: ${scoreResult.missingEvidenceTitles.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join(' | ');
    throw new Error(missingDesc || 'Cannot calculate evaluation score until all required data is provided.');
  }

  const submittedAt = new Date().toISOString();
  const mgrRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'managerAssessment',
    'current',
  );
  const evalRef = doc(db, 'companies', companyId, 'evaluations', evaluation.id);

  const mgrPayload: Record<string, unknown> = {
    evaluationId: evaluation.id,
    companyId,
    evaluatorUid: uid,
    items: input.items.slice(0, 40).map((it) => ({
      criterionId: it.criterionId,
      score: Number(it.score),
      managerComment: sanitizeText(it.managerComment, 500),
      evidenceSummary: sanitizeText(it.evidenceSummary, 400),
    })),
    strengths: input.strengths.map((s) => sanitizeText(s, 180)).filter(Boolean).slice(0, 15),
    weaknesses: input.weaknesses.map((s) => sanitizeText(s, 180)).filter(Boolean).slice(0, 15),
    trainingRecommendations: input.trainingRecommendations
      .map((s) => sanitizeText(s, 180))
      .filter(Boolean)
      .slice(0, 15),
    overallComments: sanitizeText(input.overallComments, 1500),
    status: 'submitted',
    submittedAt,
    updatedAt: serverTimestamp(),
  };

  const evalUpdates: Record<string, unknown> = {
    status: 'manager_submitted',
    managerSubmittedAt: submittedAt,
    calculatedScore: scoreResult.calculatedScore,
    gradeLabel: scoreResult.gradeLabel || '',
    gradeLabelAr: scoreResult.gradeLabelAr || '',
    gradeColor: scoreResult.gradeColor || '#102B46',
    returnedReason: '',
    insufficientDataReason: '',
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(mgrRef, mgrPayload, { merge: false });
    batch.update(evalRef, evalUpdates);
    await batch.commit();

    await appendEvaluationHistory(
      companyId,
      evaluation.id,
      uid,
      actorName,
      actorRole,
      'manager_submitted',
      `Manager submitted evaluation (${scoreResult.calculatedScore} — ${scoreResult.gradeLabel || 'Graded'})`,
      {
        scoreSnapshot: scoreResult.calculatedScore,
        gradeSnapshot: scoreResult.gradeLabel || undefined,
      },
    );

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'submit_manager_evaluation',
      'evaluation',
      evaluation.id,
      `Submitted manager assessment for ${evaluation.snapshot.employeeName} (Score: ${scoreResult.calculatedScore})`,
      {
        actorRole,
        metadata: {
          score: scoreResult.calculatedScore,
          grade: scoreResult.gradeLabel || undefined,
        },
      },
    );

    return scoreResult;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `companies/${companyId}/evaluations/${evaluation.id}`);
  }
}

export async function returnEvaluationForRevision(
  companyId: string,
  evaluation: EmployeeEvaluation,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  reason: string,
  existingManagerItems: ManagerAssessmentItem[],
): Promise<void> {
  const cleanReason = sanitizeText(reason, 600);
  if (cleanReason.length < 3) {
    throw new Error('Please provide a clear reason for returning the evaluation.');
  }

  const evalRef = doc(db, 'companies', companyId, 'evaluations', evaluation.id);
  const selfRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'selfAssessment',
    'current',
  );
  const mgrRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'managerAssessment',
    'current',
  );

  try {
    const selfSnap = await getDoc(selfRef);
    const batch = writeBatch(db);
    batch.update(evalRef, {
      status: 'returned_for_revision',
      returnedReason: cleanReason,
      calculatedScore: null,
      gradeLabel: '',
      gradeLabelAr: '',
      updatedAt: serverTimestamp(),
    });
    if (selfSnap.exists()) {
      batch.update(selfRef, {
        status: 'returned',
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(
      mgrRef,
      {
        evaluationId: evaluation.id,
        companyId,
        evaluatorUid: uid,
        items: existingManagerItems.slice(0, 40),
        revisionReason: cleanReason,
        status: 'returned',
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await batch.commit();

    await appendEvaluationHistory(
      companyId,
      evaluation.id,
      uid,
      actorName,
      actorRole,
      'returned_for_revision',
      `Returned evaluation for revision: ${cleanReason}`,
    );

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'return_evaluation_revision',
      'evaluation',
      evaluation.id,
      `Returned ${evaluation.snapshot.employeeName}'s evaluation for revision`,
      { actorRole, metadata: { reason: cleanReason } },
    );

    if (evaluation.linkedEmployeeUserId) {
      await createNotificationSafe(
        companyId,
        evaluation.linkedEmployeeUserId,
        `Evaluation Returned for Revision (${evaluation.periodLabel})`,
        `تمت إعادة التقييم للمراجعة (${evaluation.periodLabel})`,
        `Revision requested: ${cleanReason}`,
        `ملاحظة المراجعة: ${cleanReason}`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `companies/${companyId}/evaluations/${evaluation.id}`);
  }
}

export async function approveEvaluation(
  companyId: string,
  evaluation: EmployeeEvaluation,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
): Promise<void> {
  const verified = await verifyEvaluationApprovalServer(companyId, evaluation.id);

  const evalRef = doc(db, 'companies', companyId, 'evaluations', evaluation.id);
  const mgrRef = doc(
    db,
    'companies',
    companyId,
    'evaluations',
    evaluation.id,
    'managerAssessment',
    'current',
  );

  try {
    const batch = writeBatch(db);
    batch.update(evalRef, {
      status: 'approved',
      approvedBy: verified.approvedBy,
      approvedAt: verified.approvedAt,
      calculatedScore: verified.calculatedScore,
      gradeLabel: verified.gradeLabel || '',
      gradeLabelAr: verified.gradeLabelAr || '',
      gradeColor: verified.gradeColor || '#168B74',
      updatedAt: serverTimestamp(),
    });
    batch.update(mgrRef, {
      status: 'approved',
      approvedBy: verified.approvedBy,
      approvedAt: verified.approvedAt,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await appendEvaluationHistory(
      companyId,
      evaluation.id,
      uid,
      actorName,
      actorRole,
      'approved',
      `Evaluation formally approved (${verified.calculatedScore} — ${verified.gradeLabel || ''})`,
      {
        scoreSnapshot: verified.calculatedScore,
        gradeSnapshot: verified.gradeLabel || undefined,
      },
    );

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'approve_evaluation',
      'evaluation',
      evaluation.id,
      `Approved evaluation for ${evaluation.snapshot.employeeName} (Score: ${verified.calculatedScore})`,
      {
        actorRole,
        metadata: {
          score: verified.calculatedScore ?? 0,
          grade: verified.gradeLabel || '',
        },
      },
    );

    if (evaluation.linkedEmployeeUserId) {
      await createNotificationSafe(
        companyId,
        evaluation.linkedEmployeeUserId,
        `Performance Evaluation Approved (${evaluation.periodLabel})`,
        `تم اعتماد تقييم الأداء (${evaluation.periodLabel})`,
        `Your final score is ${verified.calculatedScore} (${verified.gradeLabel || ''}).`,
        `النتيجة النهائية المعتمدة: ${verified.calculatedScore} (${verified.gradeLabelAr || verified.gradeLabel || ''}).`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `companies/${companyId}/evaluations/${evaluation.id}`);
  }
}

export async function listEvaluationHistory(
  companyId: string,
  evaluationId: string,
): Promise<EvaluationHistoryEntry[]> {
  const path = `companies/${companyId}/evaluations/${evaluationId}/history`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'evaluations', evaluationId, 'history'),
      orderBy('createdAt', 'desc'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EvaluationHistoryEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
