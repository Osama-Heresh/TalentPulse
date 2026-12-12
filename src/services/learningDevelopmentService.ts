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
  CertificateVerificationStatus,
  Employee,
  IdpActivityItem,
  IdpApprovalStatus,
  IndividualDevelopmentPlan,
  Locale,
  Role,
  SkillGapFinding,
  SkillsGapAnalysis,
  TrainingCatalogCourse,
  TrainingDeliveryMethod,
  TrainingEnrollment,
  TrainingEnrollmentStatus,
  TrainingRecommendationDraft,
} from '@/src/types/domain';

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

export async function listSkillsGapAnalyses(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<SkillsGapAnalysis[]> {
  const path = `companies/${companyId}/skillsGapAnalyses`;
  try {
    const colRef = collection(db, 'companies', companyId, 'skillsGapAnalyses');
    const q = options?.employeeOnlyUid
      ? query(colRef, where('linkedEmployeeUserId', '==', options.employeeOnlyUid), limit(50))
      : query(colRef, orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SkillsGapAnalysis);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listDevelopmentPlans(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<IndividualDevelopmentPlan[]> {
  const path = `companies/${companyId}/developmentPlans`;
  try {
    const colRef = collection(db, 'companies', companyId, 'developmentPlans');
    const q = options?.employeeOnlyUid
      ? query(colRef, where('linkedEmployeeUserId', '==', options.employeeOnlyUid), limit(50))
      : query(colRef, orderBy('updatedAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as IndividualDevelopmentPlan);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listTrainingCatalog(companyId: string): Promise<TrainingCatalogCourse[]> {
  const path = `companies/${companyId}/trainingCatalog`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'trainingCatalog'),
      orderBy('updatedAt', 'desc'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TrainingCatalogCourse);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listTrainingEnrollments(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<TrainingEnrollment[]> {
  const path = `companies/${companyId}/trainingEnrollments`;
  try {
    const colRef = collection(db, 'companies', companyId, 'trainingEnrollments');
    const q = options?.employeeOnlyUid
      ? query(colRef, where('linkedEmployeeUserId', '==', options.employeeOnlyUid), limit(80))
      : query(colRef, orderBy('updatedAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TrainingEnrollment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// =========================================================
// Protected Server-Side Gemini AI Calls
// =========================================================

export async function analyzeEmployeeSkillsGapServer(
  companyId: string,
  employeeId: string,
  language: Locale,
): Promise<{
  model: string;
  positionTitle: string;
  analysis: {
    demonstratedSkills: string[];
    improvementSkills: string[];
    missingCompetencies: string[];
    strengths: string[];
    developmentPriorities: string[];
    insufficientEvidenceNotes?: string;
    summaryExplanation: string;
    findings: SkillGapFinding[];
  };
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/skills-gap', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, employeeId, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to run AI skills-gap analysis.');
  }
  return data;
}

export async function generateIdpProposalServer(
  companyId: string,
  employeeId: string,
  language: Locale,
  options?: { skillsGapId?: string; targetCompletionDate?: string },
): Promise<{
  model: string;
  positionTitle: string;
  draft: {
    title: string;
    titleAr?: string;
    developmentObjectives: string[];
    identifiedSkillGaps: string[];
    desiredCompetencyLevel: string;
    successCriteria: string;
    reviewDates: string[];
    activities: IdpActivityItem[];
  };
}> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/generate-idp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({
      companyId,
      employeeId,
      skillsGapId: options?.skillsGapId,
      targetCompletionDate: options?.targetCompletionDate,
      language,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to generate AI Individual Development Plan.');
  }
  return data;
}

export async function recommendTrainingServer(
  companyId: string,
  employeeId: string,
  language: Locale,
  focusTopic?: string,
): Promise<{ model: string; recommendations: TrainingRecommendationDraft[] }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/recommend-training', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, employeeId, focusTopic, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to generate training recommendations.');
  }
  return data;
}

export async function askDevelopmentAdvisorServer(
  companyId: string,
  question: string,
  language: Locale,
  options?: { employeeId?: string; conversationHistory?: AdvisorChatMessage[] },
): Promise<{ model: string; answer: string; scopeSummary: string; fairnessNotice: string }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/ai/development-advisor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({
      companyId,
      question,
      language,
      employeeId: options?.employeeId || undefined,
      conversationHistory: (options?.conversationHistory || []).map((m) => ({
        role: m.role,
        content: m.content,
      })),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to consult AI Development Advisor.');
  }
  return data;
}

// =========================================================
// Protected Training Certificate Upload Proxy
// =========================================================

export async function uploadTrainingCertificateFile(
  companyId: string,
  employeeId: string,
  file: File,
): Promise<{ storagePath: string; fileName: string }> {
  const { token } = await getIdTokenOrThrow();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'training_certificate');
  formData.append('employeeId', employeeId);
  formData.append('file', file);

  const res = await fetch('/api/storage/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
      'X-Upload-Category': 'training_certificate',
      'X-Employee-Id': employeeId,
    },
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to upload training certificate.');
  }
  return {
    storagePath: String(data.storagePath),
    fileName: file.name,
  };
}

// =========================================================
// Skills-Gap Persistence & Manager Review
// =========================================================

export async function saveSkillsGapAnalysis(
  companyId: string,
  employee: Employee,
  input: {
    positionTitle: string;
    demonstratedSkills: string[];
    improvementSkills: string[];
    missingCompetencies: string[];
    strengths: string[];
    developmentPriorities: string[];
    findings: SkillGapFinding[];
    insufficientEvidenceNotes?: string;
    summaryExplanation: string;
    modelUsed: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const analysisId = generateId('gap');
  const path = `companies/${companyId}/skillsGapAnalyses/${analysisId}`;

  const findingsClean = (input.findings || []).slice(0, 40).map((f) => ({
    skillOrCompetency: sanitizeText(f.skillOrCompetency, 160),
    category: f.category,
    gapStatus: f.gapStatus,
    currentLevel: sanitizeText(f.currentLevel, 100),
    targetLevel: sanitizeText(f.targetLevel, 100),
    priority: f.priority,
    explanation: sanitizeText(f.explanation, 500),
    supportingEvidence: sanitizeStringArray(f.supportingEvidence, 8, 200),
  }));

  const payload: Record<string, unknown> = {
    id: analysisId,
    companyId,
    employeeId: employee.id,
    departmentId: employee.departmentId,
    positionTitle: sanitizeText(input.positionTitle, 160) || 'Assigned Role',
    demonstratedSkills: sanitizeStringArray(input.demonstratedSkills, 30, 140),
    improvementSkills: sanitizeStringArray(input.improvementSkills, 30, 140),
    missingCompetencies: sanitizeStringArray(input.missingCompetencies, 30, 140),
    strengths: sanitizeStringArray(input.strengths, 25, 160),
    developmentPriorities: sanitizeStringArray(input.developmentPriorities, 20, 180),
    findings: findingsClean,
    summaryExplanation: sanitizeText(input.summaryExplanation, 2000),
    modelUsed: sanitizeText(input.modelUsed, 80) || 'gemini-4-hydrogen',
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (employee.linkedUserId) payload.linkedEmployeeUserId = employee.linkedUserId;
  if (employee.positionId) payload.positionId = employee.positionId;
  if (input.insufficientEvidenceNotes?.trim()) {
    payload.insufficientEvidenceNotes = sanitizeText(input.insufficientEvidenceNotes, 1200);
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'skillsGapAnalyses', analysisId), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'create_skills_gap_analysis',
      'skills_gap',
      analysisId,
      `Saved AI skills-gap analysis for ${employee.fullName}`,
      { actorRole: actor.actorRole, metadata: { employeeId: employee.id } },
    );
    return analysisId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewSkillsGapAnalysis(
  companyId: string,
  analysisId: string,
  reviewerNotes: string,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/skillsGapAnalyses/${analysisId}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'skillsGapAnalyses', analysisId), {
      reviewedBy: actor.uid,
      reviewedAt: new Date().toISOString(),
      reviewerNotes: sanitizeText(reviewerNotes, 1000),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'review_skills_gap_analysis',
      'skills_gap',
      analysisId,
      `Reviewed AI skills-gap analysis ${analysisId}`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Individual Development Plans (IDPs)
// =========================================================

export async function createDevelopmentPlan(
  companyId: string,
  employee: Employee,
  input: {
    positionTitle: string;
    skillsGapId?: string;
    title: string;
    titleAr?: string;
    developmentObjectives: string[];
    identifiedSkillGaps: string[];
    desiredCompetencyLevel: string;
    activities: IdpActivityItem[];
    targetCompletionDate: string;
    reviewDates: string[];
    successCriteria: string;
    aiGenerated: boolean;
    managerName?: string;
    approvalStatus?: IdpApprovalStatus;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const planId = generateId('idp');
  const path = `companies/${companyId}/developmentPlans/${planId}`;

  const cleanActivities = (input.activities || []).slice(0, 30).map((a, idx) => ({
    id: sanitizeText(a.id || `act_${idx + 1}`, 40),
    title: sanitizeText(a.title, 180),
    type: a.type,
    targetSkill: sanitizeText(a.targetSkill, 140),
    difficulty: a.difficulty || 'intermediate',
    estimatedDuration: sanitizeText(a.estimatedDuration, 80) || '4 weeks',
    suggestedCompletionDate: sanitizeText(a.suggestedCompletionDate, 32) || input.targetCompletionDate,
    priority: a.priority || 'medium',
    expectedOutcome: sanitizeText(a.expectedOutcome, 300),
    successMeasurement: sanitizeText(a.successMeasurement, 300),
    catalogCourseId: a.catalogCourseId ? sanitizeText(a.catalogCourseId, 128) : '',
    verifiedCourse: Boolean(a.verifiedCourse),
    status: a.status || 'planned',
  }));

  const status: IdpApprovalStatus = input.approvalStatus || 'pending_approval';
  const payload: Record<string, unknown> = {
    id: planId,
    companyId,
    employeeId: employee.id,
    departmentId: employee.departmentId,
    positionTitle: sanitizeText(input.positionTitle, 160) || 'Assigned Role',
    title: sanitizeText(input.title, 180),
    developmentObjectives: sanitizeStringArray(input.developmentObjectives, 20, 220),
    identifiedSkillGaps: sanitizeStringArray(input.identifiedSkillGaps, 25, 160),
    desiredCompetencyLevel: sanitizeText(input.desiredCompetencyLevel, 160),
    activities: cleanActivities,
    targetCompletionDate: sanitizeText(input.targetCompletionDate, 32),
    reviewDates: sanitizeStringArray(input.reviewDates, 12, 32),
    progressPercent: 0,
    successCriteria: sanitizeText(input.successCriteria, 1000),
    aiGenerated: Boolean(input.aiGenerated),
    approvalStatus: status,
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (employee.linkedUserId) payload.linkedEmployeeUserId = employee.linkedUserId;
  if (employee.positionId) payload.positionId = employee.positionId;
  if (employee.managerEmployeeId) payload.managerEmployeeId = employee.managerEmployeeId;
  if (input.managerName) payload.managerName = sanitizeText(input.managerName, 120);
  if (input.skillsGapId) payload.skillsGapId = input.skillsGapId;
  if (input.titleAr?.trim()) payload.titleAr = sanitizeText(input.titleAr, 180);
  if (status === 'approved') {
    payload.approvedBy = actor.uid;
    payload.approvedAt = new Date().toISOString();
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'developmentPlans', planId), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'create_development_plan',
      'development_plan',
      planId,
      `Created Individual Development Plan "${payload.title}" for ${employee.fullName}`,
      { actorRole: actor.actorRole, metadata: { status, aiGenerated: Boolean(input.aiGenerated) } },
    );

    if (status === 'approved' && employee.linkedUserId) {
      await createDeduplicatedNotification(
        companyId,
        `idp_approved_${planId}`,
        employee.linkedUserId,
        `Development Plan Ready: ${String(payload.title)}`,
        `خطة التطوير الفردية جاهزة: ${String(payload.titleAr || payload.title)}`,
        'Your manager has approved your Individual Development Plan. Please review and acknowledge.',
        'اعتمد مديرك خطة التطوير الفردية الخاصة بك. يرجى الاطلاع والتأكيد.',
      );
    }

    return planId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewDevelopmentPlan(
  companyId: string,
  plan: IndividualDevelopmentPlan,
  decision: 'approved' | 'changes_requested' | 'completed',
  managerComments: string,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/developmentPlans/${plan.id}`;
  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    approvalStatus: decision,
    managerComments: sanitizeText(managerComments, 1000),
    updatedAt: serverTimestamp(),
  };
  if (decision === 'approved') {
    patch.approvedBy = actor.uid;
    patch.approvedAt = nowIso;
  }
  if (decision === 'completed') {
    patch.progressPercent = 100;
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'developmentPlans', plan.id), patch);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      `idp_${decision}`,
      'development_plan',
      plan.id,
      `Marked IDP "${plan.title}" as ${decision}`,
      { actorRole: actor.actorRole },
    );

    if (decision === 'approved') {
      await recordPerformanceTimelineEvent(companyId, {
        employeeId: plan.employeeId,
        linkedEmployeeUserId: plan.linkedEmployeeUserId,
        departmentId: plan.departmentId,
        category: 'development',
        eventType: 'idp_approved',
        title: `IDP Approved: ${plan.title}`,
        titleAr: plan.titleAr ? `اعتماد خطة التطوير: ${plan.titleAr}` : undefined,
        summary: `Target completion ${plan.targetCompletionDate}. ${managerComments || ''}`.trim(),
        actorUid: actor.uid,
        actorName: actor.actorName,
        actorRole: actor.actorRole,
        relatedEntityId: plan.id,
        visibility: 'employee_and_management',
      });
    }

    if (plan.linkedEmployeeUserId && decision === 'approved') {
      await createDeduplicatedNotification(
        companyId,
        `idp_approved_${plan.id}`,
        plan.linkedEmployeeUserId,
        `Development Plan Approved: ${plan.title}`,
        `تم اعتماد خطة التطوير: ${plan.titleAr || plan.title}`,
        'Your Individual Development Plan is now active. Review and acknowledge your activities.',
        'أصبحت خطة التطوير الفردية نشطة الآن. يرجى مراجعتها وتأكيد الاطلاع.',
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDevelopmentPlanProgressEmployee(
  companyId: string,
  plan: IndividualDevelopmentPlan,
  input: {
    activities: IdpActivityItem[];
    supportingEvidenceNotes?: string;
    employeeComments?: string;
    acknowledge?: boolean;
    employeeAcknowledgmentNote?: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/developmentPlans/${plan.id}`;
  const total = input.activities.length;
  const completedCount = input.activities.filter((a) => a.status === 'completed').length;
  const inProgressCount = input.activities.filter((a) => a.status === 'in_progress').length;
  const computedProgress =
    total > 0 ? Math.min(100, Math.round(((completedCount + inProgressCount * 0.5) / total) * 100)) : plan.progressPercent;

  const patch: Record<string, unknown> = {
    activities: input.activities,
    progressPercent: computedProgress,
    updatedAt: serverTimestamp(),
  };
  if (input.supportingEvidenceNotes !== undefined) {
    patch.supportingEvidenceNotes = sanitizeText(input.supportingEvidenceNotes, 1000);
  }
  if (input.employeeComments !== undefined) {
    patch.employeeComments = sanitizeText(input.employeeComments, 800);
  }
  if (input.acknowledge && !plan.acknowledgedAt) {
    patch.acknowledgedAt = new Date().toISOString();
  }
  if (input.employeeAcknowledgmentNote !== undefined) {
    patch.employeeAcknowledgmentNote = sanitizeText(input.employeeAcknowledgmentNote, 500);
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'developmentPlans', plan.id), patch);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'employee_update_idp_progress',
      'development_plan',
      plan.id,
      `Employee updated IDP "${plan.title}" progress to ${computedProgress}%`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Company Training Catalogue CRUD
// =========================================================

export async function saveTrainingCatalogCourse(
  companyId: string,
  input: {
    id?: string;
    title: string;
    titleAr?: string;
    provider: string;
    category: string;
    deliveryMethod: TrainingDeliveryMethod;
    description: string;
    descriptionAr?: string;
    skillsAddressed: string[];
    learningObjectives: string[];
    durationHours: number;
    durationLabel: string;
    costAmount?: number;
    costCurrency?: string;
    certificationAvailable: boolean;
    verifiedUrl?: string;
    targetJobFamilies: string[];
    prerequisites: string[];
    status: 'active' | 'inactive';
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const isEdit = Boolean(input.id);
  const courseId = input.id || generateId('crs');
  const path = `companies/${companyId}/trainingCatalog/${courseId}`;

  const payload: Record<string, unknown> = {
    id: courseId,
    companyId,
    title: sanitizeText(input.title, 180),
    provider: sanitizeText(input.provider, 160),
    category: sanitizeText(input.category, 80),
    deliveryMethod: input.deliveryMethod,
    description: sanitizeText(input.description, 1500),
    skillsAddressed: sanitizeStringArray(input.skillsAddressed, 25, 140),
    learningObjectives: sanitizeStringArray(input.learningObjectives, 20, 200),
    durationHours: Math.max(0, Math.min(2000, Number(input.durationHours) || 0)),
    durationLabel: sanitizeText(input.durationLabel, 80) || `${Number(input.durationHours) || 0}h`,
    certificationAvailable: Boolean(input.certificationAvailable),
    targetJobFamilies: sanitizeStringArray(input.targetJobFamilies, 20, 100),
    prerequisites: sanitizeStringArray(input.prerequisites, 15, 140),
    status: input.status || 'active',
    updatedAt: serverTimestamp(),
  };

  if (input.titleAr?.trim()) payload.titleAr = sanitizeText(input.titleAr, 180);
  if (input.descriptionAr?.trim()) payload.descriptionAr = sanitizeText(input.descriptionAr, 1500);
  if (typeof input.costAmount === 'number' && Number.isFinite(input.costAmount) && input.costAmount >= 0) {
    payload.costAmount = Number(input.costAmount);
    payload.costCurrency = sanitizeText(input.costCurrency || 'USD', 12);
  }
  if (input.verifiedUrl?.trim()) {
    const cleanUrl = sanitizeText(input.verifiedUrl, 500);
    if (/^https?:\/\//i.test(cleanUrl)) {
      payload.verifiedUrl = cleanUrl;
    }
  }

  try {
    if (isEdit) {
      await updateDoc(doc(db, 'companies', companyId, 'trainingCatalog', courseId), payload);
    } else {
      await setDoc(doc(db, 'companies', companyId, 'trainingCatalog', courseId), {
        ...payload,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    }
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      isEdit ? 'update_training_course' : 'create_training_course',
      'training_course',
      courseId,
      `${isEdit ? 'Updated' : 'Created'} training course "${payload.title}"`,
      { actorRole: actor.actorRole },
    );
    return courseId;
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// =========================================================
// Training Enrollment, Completion & Certificate Verification
// =========================================================

export async function assignTrainingEnrollment(
  companyId: string,
  employee: Employee,
  input: {
    courseId?: string;
    courseTitle: string;
    courseTitleAr?: string;
    provider: string;
    category: string;
    deliveryMethod: TrainingDeliveryMethod;
    dueDate: string;
    idpId?: string;
    costAmount?: number;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<string> {
  const enrollmentId = generateId('enr');
  const path = `companies/${companyId}/trainingEnrollments/${enrollmentId}`;

  const payload: Record<string, unknown> = {
    id: enrollmentId,
    companyId,
    courseTitle: sanitizeText(input.courseTitle, 180),
    provider: sanitizeText(input.provider, 160) || 'Internal',
    category: sanitizeText(input.category, 80) || 'General Development',
    deliveryMethod: input.deliveryMethod,
    employeeId: employee.id,
    departmentId: employee.departmentId,
    assignedBy: actor.uid,
    assignedByName: sanitizeText(actor.actorName, 120),
    dueDate: sanitizeText(input.dueDate, 32),
    status: 'assigned',
    progressPercent: 0,
    verificationStatus: 'not_submitted',
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.courseId) payload.courseId = input.courseId;
  if (input.courseTitleAr?.trim()) payload.courseTitleAr = sanitizeText(input.courseTitleAr, 180);
  if (employee.linkedUserId) payload.linkedEmployeeUserId = employee.linkedUserId;
  if (employee.branchId) payload.branchId = employee.branchId;
  if (employee.positionId) payload.positionId = employee.positionId;
  if (input.idpId) payload.idpId = input.idpId;
  if (typeof input.costAmount === 'number' && Number.isFinite(input.costAmount) && input.costAmount >= 0) {
    payload.costAmount = Number(input.costAmount);
  }

  try {
    await setDoc(doc(db, 'companies', companyId, 'trainingEnrollments', enrollmentId), payload);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      'assign_training',
      'training_enrollment',
      enrollmentId,
      `Assigned "${payload.courseTitle}" to ${employee.fullName}`,
      { actorRole: actor.actorRole, metadata: { employeeId: employee.id } },
    );
    if (employee.linkedUserId) {
      await createDeduplicatedNotification(
        companyId,
        `training_assigned_${enrollmentId}`,
        employee.linkedUserId,
        `Training Assigned: ${String(payload.courseTitle)}`,
        `تم تعيين برنامج تدريبي: ${String(payload.courseTitleAr || payload.courseTitle)}`,
        `Assigned by ${actor.actorName}. Target due date: ${input.dueDate}.`,
        `تم التعيين بواسطة ${actor.actorName}. الموعد المستهدف: ${input.dueDate}.`,
      );
    }
    return enrollmentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTrainingEnrollmentEmployee(
  companyId: string,
  enrollment: TrainingEnrollment,
  input: {
    status: TrainingEnrollmentStatus;
    progressPercent: number;
    employeeFeedback?: string;
    employeeRating?: number;
    certificateStoragePath?: string;
    certificateFileName?: string;
  },
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/trainingEnrollments/${enrollment.id}`;
  const nowIso = new Date().toISOString();
  const safeProgress =
    input.status === 'completed'
      ? 100
      : Math.max(0, Math.min(100, Math.round(Number(input.progressPercent) || 0)));

  const patch: Record<string, unknown> = {
    status: input.status,
    progressPercent: safeProgress,
    updatedAt: serverTimestamp(),
  };

  if (!enrollment.acknowledgedAt && ['accepted', 'in_progress', 'completed'].includes(input.status)) {
    patch.acknowledgedAt = nowIso;
  }
  if (!enrollment.startedAt && ['in_progress', 'completed'].includes(input.status)) {
    patch.startedAt = nowIso.slice(0, 10);
  }
  if (input.status === 'completed') {
    patch.completedAt = enrollment.completedAt || nowIso.slice(0, 10);
  }
  if (input.employeeFeedback !== undefined) {
    patch.employeeFeedback = sanitizeText(input.employeeFeedback, 1000);
  }
  if (typeof input.employeeRating === 'number' && input.employeeRating >= 1 && input.employeeRating <= 5) {
    patch.employeeRating = Math.round(input.employeeRating);
  }
  if (input.certificateStoragePath && input.certificateFileName) {
    patch.certificateStoragePath = sanitizeText(input.certificateStoragePath, 400);
    patch.certificateFileName = sanitizeText(input.certificateFileName, 180);
    patch.verificationStatus = 'pending_verification';
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'trainingEnrollments', enrollment.id), patch);
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      input.certificateStoragePath ? 'upload_training_certificate' : 'update_training_progress',
      'training_enrollment',
      enrollment.id,
      `Updated training "${enrollment.courseTitle}" (${input.status}, ${safeProgress}%)`,
      { actorRole: actor.actorRole },
    );

    if (input.status === 'completed' && enrollment.status !== 'completed') {
      await recordPerformanceTimelineEvent(companyId, {
        employeeId: enrollment.employeeId,
        linkedEmployeeUserId: enrollment.linkedEmployeeUserId,
        departmentId: enrollment.departmentId,
        category: 'training',
        eventType: 'training_completed',
        title: `Training Completed: ${enrollment.courseTitle}`,
        titleAr: enrollment.courseTitleAr ? `إتمام تدريب: ${enrollment.courseTitleAr}` : undefined,
        summary: `Completed on ${String(patch.completedAt)}. ${
          input.certificateFileName ? `Certificate: ${input.certificateFileName}` : ''
        }`.trim(),
        actorUid: actor.uid,
        actorName: actor.actorName,
        actorRole: actor.actorRole,
        relatedEntityId: enrollment.id,
        visibility: 'employee_and_management',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function verifyTrainingCertificate(
  companyId: string,
  enrollment: TrainingEnrollment,
  decision: Extract<CertificateVerificationStatus, 'verified' | 'rejected'>,
  verifierComment: string,
  actor: { uid: string; actorName: string; actorRole?: Role },
): Promise<void> {
  const path = `companies/${companyId}/trainingEnrollments/${enrollment.id}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'trainingEnrollments', enrollment.id), {
      verificationStatus: decision,
      verifiedBy: actor.uid,
      verifiedAt: new Date().toISOString(),
      verifierComment: sanitizeText(verifierComment, 600),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      actor.uid,
      actor.actorName,
      decision === 'verified' ? 'verify_training_certificate' : 'reject_training_certificate',
      'training_enrollment',
      enrollment.id,
      `${decision === 'verified' ? 'Verified' : 'Rejected'} training completion/certificate for "${enrollment.courseTitle}"`,
      { actorRole: actor.actorRole },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
