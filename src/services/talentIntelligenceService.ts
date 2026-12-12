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
import {
  createDeduplicatedNotification,
  recordPerformanceTimelineEvent,
} from '@/src/services/continuousPerformanceService';
import { recordAuditLog, sanitizeText } from '@/src/services/tenantService';
import type {
  AdvisorChatMessage,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  Locale,
  NineBoxCategoryConfig,
  NineBoxCategoryKey,
  ObjectiveTask,
  Position,
  PromotionReadinessStatus,
  RetentionObservationRecord,
  Role,
  SkillsGapAnalysis,
  SuccessionCandidate,
  SuccessionCriticality,
  SuccessionPlan,
  TalentAssessment,
  TalentMatrixConfig,
  TalentReportType,
  TrainingEnrollment,
} from '@/src/types/domain';
import {
  assessEmployeeNineBox,
  createDefaultTalentMatrixConfig,
} from '@/src/utils/talentIntelligence';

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

function sanitizeStringArray(arr: string[] | undefined, maxItems: number, maxLen = 200): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((s) => sanitizeText(s, maxLen)).filter(Boolean).slice(0, maxItems);
}

// =========================================================
// Firestore Queries (Tenant-Isolated & Role-Scoped)
// =========================================================

export async function listTalentMatrixConfigs(companyId: string): Promise<TalentMatrixConfig[]> {
  const path = `companies/${companyId}/talentMatrixConfigs`;
  try {
    const q = query(collection(db, 'companies', companyId, 'talentMatrixConfigs'), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TalentMatrixConfig);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listTalentAssessments(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<TalentAssessment[]> {
  const path = `companies/${companyId}/talentAssessments`;
  try {
    const colRef = collection(db, 'companies', companyId, 'talentAssessments');
    const q = options?.employeeOnlyUid
      ? query(
          colRef,
          where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
          where('approvalStatus', '==', 'hr_approved'),
          limit(40),
        )
      : query(colRef, orderBy('updatedAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TalentAssessment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listSuccessionPlans(
  companyId: string,
  canReadSuccession: boolean,
): Promise<SuccessionPlan[]> {
  if (!canReadSuccession) return [];
  const path = `companies/${companyId}/successionPlans`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'successionPlans'),
      orderBy('importanceScore', 'desc'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SuccessionPlan);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listRetentionRecords(
  companyId: string,
  canReadRetention: boolean,
): Promise<RetentionObservationRecord[]> {
  if (!canReadRetention) return [];
  const path = `companies/${companyId}/retentionRecords`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'retentionRecords'),
      orderBy('updatedAt', 'desc'),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RetentionObservationRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// =========================================================
// Nine-Box Matrix Config & Snapshots
// =========================================================

export async function saveTalentMatrixConfig(
  companyId: string,
  input: {
    highMinScore: number;
    mediumMinScore: number;
    minPotentialSignalsRequired: number;
    categories: NineBoxCategoryConfig[];
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/talentMatrixConfigs/default`;
  const highMinScore = Math.max(50, Math.min(100, Number(input.highMinScore) || 85));
  const mediumMinScore = Math.max(
    20,
    Math.min(highMinScore - 1, Number(input.mediumMinScore) || 65),
  );
  const minPotentialSignalsRequired = Math.max(
    1,
    Math.min(7, Math.round(Number(input.minPotentialSignalsRequired) || 3)),
  );
  const base = createDefaultTalentMatrixConfig(companyId, actor.uid);
  const categories =
    input.categories.length === 9
      ? input.categories.map((c, idx) => ({
          ...base.categories[idx],
          label: sanitizeText(c.label, 120) || base.categories[idx].label,
          labelAr: sanitizeText(c.labelAr, 120) || base.categories[idx].labelAr,
          description: sanitizeText(c.description, 400) || base.categories[idx].description,
          descriptionAr: sanitizeText(c.descriptionAr, 400) || base.categories[idx].descriptionAr,
          developmentRecommendation:
            sanitizeText(c.developmentRecommendation, 500) ||
            base.categories[idx].developmentRecommendation,
          developmentRecommendationAr:
            sanitizeText(c.developmentRecommendationAr, 500) ||
            base.categories[idx].developmentRecommendationAr,
          accentHex: sanitizeText(c.accentHex, 16) || base.categories[idx].accentHex,
        }))
      : base.categories;

  try {
    const existingSnap = await getDocs(
      query(collection(db, 'companies', companyId, 'talentMatrixConfigs'), limit(1)),
    );
    const existsDefault = existingSnap.docs.some((d) => d.id === 'default');
    const payload = {
      id: 'default',
      companyId,
      highMinScore,
      mediumMinScore,
      minPotentialSignalsRequired,
      categories,
      updatedBy: actor.uid,
      createdAt: existsDefault ? existingSnap.docs[0].data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'companies', companyId, 'talentMatrixConfigs', 'default'), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'update_nine_box_config',
      'talent_matrix_config',
      'default',
      `Updated Nine-Box thresholds (High >= ${highMinScore}, Medium >= ${mediumMinScore}, min signals ${minPotentialSignalsRequired})`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function generatePeriodTalentSnapshots(params: {
  companyId: string;
  periodId: string;
  periodLabel: string;
  employees: Employee[];
  departments: Department[];
  positions: Position[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  config: TalentMatrixConfig;
  existingAssessments: TalentAssessment[];
  actor: { uid: string; actorName: string; actorRole?: Role };
  locale: Locale;
}): Promise<number> {
  const {
    companyId,
    periodId,
    periodLabel,
    employees,
    departments,
    positions,
    evaluations,
    objectives,
    tasks,
    kpis,
    skillsGaps,
    idps,
    enrollments,
    config,
    existingAssessments,
    actor,
    locale,
  } = params;

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const posMap = new Map(positions.map((p) => [p.id, p]));
  const existingMap = new Map(existingAssessments.map((a) => [a.id, a]));
  const activeEmps = employees.filter((e) => e.status === 'active' || e.status === 'on_leave');

  let written = 0;
  for (const emp of activeEmps) {
    const computed = assessEmployeeNineBox({
      companyId,
      employee: emp,
      employees,
      department: deptMap.get(emp.departmentId),
      position: emp.positionId ? posMap.get(emp.positionId) : undefined,
      evaluations,
      objectives,
      tasks,
      kpis,
      skillsGaps,
      idps,
      enrollments,
      config,
      periodId: sanitizeText(periodId, 60),
      periodLabel: sanitizeText(periodLabel, 80),
      actorUid: actor.uid,
      locale,
    });

    const prior = existingMap.get(computed.id);
    if (prior?.approvalStatus === 'hr_approved') {
      // Preserve approved historical snapshot intact
      continue;
    }

    const path = `companies/${companyId}/talentAssessments/${computed.id}`;
    const docPayload: Record<string, unknown> = {
      ...computed,
      finalBoxKey: prior?.manualOverrideApplied ? prior.finalBoxKey : computed.computedBoxKey,
      manualOverrideApplied: prior?.manualOverrideApplied ?? false,
      approvalStatus: prior?.manualOverrideApplied ? 'pending_hr_approval' : computed.approvalStatus,
      createdBy: prior?.createdBy || actor.uid,
      createdAt: prior?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (prior?.overrideReason) docPayload.overrideReason = prior.overrideReason;
    if (prior?.overrideBy) docPayload.overrideBy = prior.overrideBy;
    if (prior?.overrideByName) docPayload.overrideByName = prior.overrideByName;
    if (prior?.overrideAt) docPayload.overrideAt = prior.overrideAt;
    if (!docPayload.linkedEmployeeUserId) delete docPayload.linkedEmployeeUserId;
    if (!docPayload.branchId) delete docPayload.branchId;
    if (!docPayload.positionId) delete docPayload.positionId;
    if (!docPayload.jobFamily) delete docPayload.jobFamily;
    if (!docPayload.jobLevel) delete docPayload.jobLevel;
    if (!docPayload.managerEmployeeId) delete docPayload.managerEmployeeId;

    try {
      await setDoc(doc(db, 'companies', companyId, 'talentAssessments', computed.id), docPayload);
      written += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  await recordAuditLog(
    companyId,
    actor.uid,
    actor.actorName,
    'compute_talent_matrix_snapshots',
    'talent_assessment',
    sanitizeText(periodId, 60),
    `Computed/refreshed ${written} Nine-Box snapshot(s) for period "${periodLabel}"`,
    { actorRole: actor.actorRole, metadata: { count: written, periodLabel } },
  );

  return written;
}

export async function applyTalentManualOverride(
  companyId: string,
  assessment: TalentAssessment,
  input: {
    finalBoxKey: NineBoxCategoryKey | 'insufficient_evidence';
    promotionReadiness: PromotionReadinessStatus;
    requiresAdditionalDevelopment: boolean;
    overrideReason: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const reason = sanitizeText(input.overrideReason, 800);
  if (reason.length < 5) {
    throw new Error('A documented evidence-based reason (minimum 5 characters) is required for manual adjustments.');
  }

  const path = `companies/${companyId}/talentAssessments/${assessment.id}`;
  const nowIso = new Date().toISOString();
  try {
    await updateDoc(doc(db, 'companies', companyId, 'talentAssessments', assessment.id), {
      finalBoxKey: input.finalBoxKey,
      promotionReadiness: input.promotionReadiness,
      requiresAdditionalDevelopment: Boolean(input.requiresAdditionalDevelopment),
      manualOverrideApplied: true,
      overrideReason: reason,
      overrideBy: actor.uid,
      overrideByName: sanitizeText(actor.actorName, 120),
      overrideAt: nowIso,
      approvalStatus: 'pending_hr_approval',
      updatedAt: serverTimestamp(),
    });

    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'override_talent_classification',
      'talent_assessment',
      assessment.id,
      `Adjusted Nine-Box classification for ${assessment.evidenceSnapshot.employeeName} (${assessment.computedBoxKey} -> ${input.finalBoxKey}). Reason: ${reason}`,
      {
        actorRole: actor.actorRole,
        metadata: {
          fromBox: assessment.computedBoxKey,
          toBox: input.finalBoxKey,
          periodLabel: assessment.periodLabel,
        },
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewTalentAssessmentHr(
  companyId: string,
  assessment: TalentAssessment,
  decision: 'hr_approved' | 'rejected',
  notes: string,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/talentAssessments/${assessment.id}`;
  const nowIso = new Date().toISOString();
  const cleanNotes = sanitizeText(notes, 800);
  try {
    await updateDoc(doc(db, 'companies', companyId, 'talentAssessments', assessment.id), {
      approvalStatus: decision,
      hrApprovedBy: actor.uid,
      hrApprovedByName: sanitizeText(actor.actorName, 120),
      hrApprovedAt: nowIso,
      hrApprovalNotes: cleanNotes,
      updatedAt: serverTimestamp(),
    });

    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      decision === 'hr_approved' ? 'hr_approve_talent_classification' : 'hr_reject_talent_classification',
      'talent_assessment',
      assessment.id,
      `HR ${decision === 'hr_approved' ? 'approved' : 'returned'} Nine-Box classification (${assessment.finalBoxKey}) for ${assessment.evidenceSnapshot.employeeName}`,
      { actorRole: actor.actorRole, metadata: { periodLabel: assessment.periodLabel, finalBoxKey: assessment.finalBoxKey } },
    );

    if (decision === 'hr_approved') {
      await recordPerformanceTimelineEvent(companyId, {
        employeeId: assessment.employeeId,
        linkedEmployeeUserId: assessment.linkedEmployeeUserId,
        departmentId: assessment.departmentId,
        category: 'talent',
        eventType: 'nine_box_approved',
        title: `Talent Assessment Approved (${assessment.periodLabel})`,
        titleAr: `اعتماد تقييم الموهبة (${assessment.periodLabel})`,
        summary: `HR approved Nine-Box placement (${assessment.finalBoxKey}) for ${assessment.periodLabel}.`,
        summaryAr: `اعتمدت الموارد البشرية تصنيف مصفوفة المواهب لفترة ${assessment.periodLabel}.`,
        actorUid: actor.uid,
        actorName: actor.actorName,
        actorRole: actor.actorRole,
        relatedEntityId: assessment.id,
        eventDate: nowIso.slice(0, 10),
        visibility: 'employee_and_management',
      });

      if (assessment.linkedEmployeeUserId) {
        await createDeduplicatedNotification(
          companyId,
          `talent_approved_${assessment.id}`,
          assessment.linkedEmployeeUserId,
          `Talent Development Review (${assessment.periodLabel})`,
          `تقييم التطوير والمواهب (${assessment.periodLabel})`,
          `HR approved your ${assessment.periodLabel} talent & development review.`,
          `اعتمدت الموارد البشرية مراجعة الموهبة والتطوير الخاصة بك لفترة ${assessment.periodLabel}.`,
        );
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Succession Planning CRUD
// =========================================================

export async function saveSuccessionPlan(
  companyId: string,
  input: {
    id?: string;
    position: Position;
    incumbentEmployee?: Employee;
    criticality: SuccessionCriticality;
    importanceScore: number;
    vacancyImpactSummary: string;
    successors: SuccessionCandidate[];
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const isEdit = Boolean(input.id);
  const planId = input.id || `sp_${input.position.id}`;
  const path = `companies/${companyId}/successionPlans/${planId}`;
  const nowIso = new Date().toISOString();

  const cleanSuccessors: SuccessionCandidate[] = (input.successors || []).slice(0, 10).map((s) => ({
    candidateId: sanitizeText(s.candidateId || generateId('cand'), 64),
    employeeId: sanitizeText(s.employeeId, 128),
    employeeName: sanitizeText(s.employeeName, 140),
    employeeNameAr: s.employeeNameAr ? sanitizeText(s.employeeNameAr, 140) : '',
    currentPositionTitle: sanitizeText(s.currentPositionTitle, 140),
    departmentId: sanitizeText(s.departmentId, 128),
    readinessLevel: s.readinessLevel,
    missingCompetencies: sanitizeStringArray(s.missingCompetencies, 15, 120),
    missingQualifications: sanitizeStringArray(s.missingQualifications, 10, 120),
    linkedIdpIds: sanitizeStringArray(s.linkedIdpIds, 10, 128),
    assignedDevelopmentActivities: sanitizeStringArray(s.assignedDevelopmentActivities, 15, 180),
    progressPercent: Math.max(0, Math.min(100, Math.round(Number(s.progressPercent) || 0))),
    progressNotes: sanitizeText(s.progressNotes || '', 500),
    lastReviewedAt: nowIso.slice(0, 10),
  }));

  const coverageStatus: SuccessionPlan['coverageStatus'] =
    cleanSuccessors.length === 0
      ? 'no_identified_successor'
      : cleanSuccessors.some((s) => s.readinessLevel === 'ready_now')
        ? 'covered_ready_now'
        : 'pipeline_in_progress';

  const payload: Record<string, unknown> = {
    id: planId,
    companyId,
    positionId: input.position.id,
    positionTitle: sanitizeText(input.position.title, 160),
    departmentId: input.position.departmentId,
    jobFamily: sanitizeText(input.position.jobFamily || 'General', 100),
    jobLevel: input.position.jobLevel,
    criticality: input.criticality,
    importanceScore: Math.max(1, Math.min(100, Math.round(Number(input.importanceScore) || 80))),
    vacancyImpactSummary: sanitizeText(input.vacancyImpactSummary, 1000) || 'Critical operational continuity role.',
    coverageStatus,
    successors: cleanSuccessors,
    advisoryNotice:
      'Advisory succession plan — requires authorized human & executive decision; never auto-appoints or auto-promotes.',
    lastReviewedBy: actor.uid,
    lastReviewedByName: sanitizeText(actor.actorName, 120),
    lastReviewedAt: nowIso.slice(0, 10),
    updatedAt: serverTimestamp(),
  };

  if (input.position.titleAr) payload.positionTitleAr = sanitizeText(input.position.titleAr, 160);
  if (input.incumbentEmployee) {
    payload.incumbentEmployeeId = input.incumbentEmployee.id;
    payload.incumbentEmployeeName = sanitizeText(input.incumbentEmployee.fullName, 140);
  }

  try {
    if (isEdit) {
      await updateDoc(doc(db, 'companies', companyId, 'successionPlans', planId), payload);
    } else {
      await setDoc(doc(db, 'companies', companyId, 'successionPlans', planId), {
        ...payload,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    }

    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      isEdit ? 'update_succession_plan' : 'create_succession_plan',
      'succession_plan',
      planId,
      `${isEdit ? 'Updated' : 'Created'} advisory succession plan for "${payload.positionTitle}" (${coverageStatus}, ${cleanSuccessors.length} candidate(s))`,
      {
        actorRole: actor.actorRole,
        metadata: {
          criticality: input.criticality,
          coverageStatus,
          candidateCount: cleanSuccessors.length,
        },
      },
    );

    return planId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// =========================================================
// Retention Observation Records (Aggregated Department Level)
// =========================================================

export async function saveRetentionObservationRecord(
  companyId: string,
  input: {
    periodLabel: string;
    departmentId: string;
    branchId?: string;
    headcountStart: number;
    headcountEnd: number;
    voluntaryExits: number;
    involuntaryExits: number;
    retirements: number;
    internalTransfersIn: number;
    internalTransfersOut: number;
    engagementSurveyScore?: number | null;
    documentedConcernThemes: string[];
    notes?: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const recordId = generateId('ret');
  const path = `companies/${companyId}/retentionRecords/${recordId}`;

  const payload: Record<string, unknown> = {
    id: recordId,
    companyId,
    periodLabel: sanitizeText(input.periodLabel, 64),
    departmentId: sanitizeText(input.departmentId, 128),
    headcountStart: Math.max(0, Math.round(Number(input.headcountStart) || 0)),
    headcountEnd: Math.max(0, Math.round(Number(input.headcountEnd) || 0)),
    voluntaryExits: Math.max(0, Math.round(Number(input.voluntaryExits) || 0)),
    involuntaryExits: Math.max(0, Math.round(Number(input.involuntaryExits) || 0)),
    retirements: Math.max(0, Math.round(Number(input.retirements) || 0)),
    internalTransfersIn: Math.max(0, Math.round(Number(input.internalTransfersIn) || 0)),
    internalTransfersOut: Math.max(0, Math.round(Number(input.internalTransfersOut) || 0)),
    documentedConcernThemes: sanitizeStringArray(input.documentedConcernThemes, 20, 140),
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.branchId) payload.branchId = sanitizeText(input.branchId, 128);
  if (typeof input.engagementSurveyScore === 'number' && !Number.isNaN(input.engagementSurveyScore)) {
    payload.engagementSurveyScore = Math.max(0, Math.min(100, Number(input.engagementSurveyScore)));
  }
  if (input.notes?.trim()) payload.notes = sanitizeText(input.notes, 1000);

  try {
    await setDoc(doc(db, 'companies', companyId, 'retentionRecords', recordId), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'create_retention_record',
      'retention_record',
      recordId,
      `Recorded aggregated retention period "${payload.periodLabel}" for department ${payload.departmentId}`,
      { actorRole: actor.actorRole, metadata: { periodLabel: String(payload.periodLabel) } },
    );
    return recordId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function logSensitiveTalentReportExport(
  companyId: string,
  reportType: TalentReportType | 'full_talent_workbook',
  format: 'excel' | 'pdf_print',
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  try {
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'export_talent_management_report',
      'talent_report',
      reportType,
      `Exported ${reportType} management report (${format})`,
      { actorRole: actor.actorRole, metadata: { reportType, format } },
    );
  } catch {
    // Non-blocking audit telemetry for client export
  }
}

// =========================================================
// Protected Server-Side Gemini AI Talent Advisor
// =========================================================

export async function askTalentAdvisorServer(params: {
  companyId: string;
  question: string;
  language: Locale;
  departmentId?: string;
  periodLabel?: string;
  conversationHistory?: AdvisorChatMessage[];
}): Promise<{
  model: string;
  answer: string;
  scopeSummary: string;
  periodUsed: string;
  dataSourcesUsed: string[];
  fairnessNotice: string;
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/talent-advisor', {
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
      departmentId: params.departmentId,
      periodLabel: params.periodLabel,
      conversationHistory: (params.conversationHistory || []).slice(-6).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 600),
      })),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to consult AI Talent Advisor.');
  }
  return data;
}
