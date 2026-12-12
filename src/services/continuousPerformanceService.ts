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
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { recordAuditLog, sanitizeText } from '@/src/services/tenantService';
import {
  calculateKpiAchievement,
  computeObjectiveProgressFromTasks,
  isTaskApproachingDeadline,
  isTaskOverdue,
} from '@/src/utils/continuousPerformance';
import type {
  CheckInFrequency,
  ContinuousEvidenceBundle,
  ContinuousEvidenceCandidate,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  EvaluationEvidenceItem,
  KpiDirection,
  KpiMeasurementRecord,
  KpiMetricType,
  ManagerCheckIn,
  ObjectiveScope,
  ObjectiveStatus,
  ObjectiveTask,
  ObjectiveType,
  PerformanceTimelineEvent,
  Role,
  TaskPriority,
  TaskProgressHistoryEntry,
  TaskStatus,
  TimelineCategory,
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

/**
 * Deduplicated notification creator using deterministic doc IDs so repeated checks
 * never spam the user's notification inbox.
 */
export async function createDeduplicatedNotification(
  companyId: string,
  deterministicKey: string,
  recipientUid: string,
  title: string,
  titleAr: string,
  body: string,
  bodyAr: string,
  options?: {
    category?:
      | 'evaluation'
      | 'evaluations'
      | 'objectives_kpis'
      | 'tasks'
      | 'learning_development'
      | 'talent_succession'
      | 'hr_approvals'
      | 'system_announcements';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    relatedEntityType?: string;
    relatedEntityId?: string;
    relatedEmployeeId?: string;
    targetModule?: string;
    workflowEventId?: string;
  },
): Promise<void> {
  if (!recipientUid) return;
  const safeId = deterministicKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (!safeId) return;
  try {
    const payload: Record<string, unknown> = {
      id: safeId,
      companyId,
      recipientUid,
      title: sanitizeText(title, 160),
      titleAr: sanitizeText(titleAr, 160),
      body: sanitizeText(body, 500),
      bodyAr: sanitizeText(bodyAr, 500),
      category: options?.category || 'evaluation',
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (options?.priority) payload.priority = options.priority;
    if (options?.relatedEntityType) payload.relatedEntityType = sanitizeText(options.relatedEntityType, 64);
    if (options?.relatedEntityId) payload.relatedEntityId = sanitizeText(options.relatedEntityId, 128);
    if (options?.relatedEmployeeId) payload.relatedEmployeeId = sanitizeText(options.relatedEmployeeId, 128);
    if (options?.targetModule) payload.targetModule = sanitizeText(options.targetModule, 64);
    if (options?.workflowEventId) payload.workflowEventId = sanitizeText(options.workflowEventId, 128);

    await setDoc(doc(db, 'companies', companyId, 'notifications', safeId), payload, {
      merge: false,
    });
  } catch {
    // Expected if notification already exists (immutable rule blocks overwrite) or role lacks permission
  }
}

export async function recordPerformanceTimelineEvent(
  companyId: string,
  input: {
    employeeId: string;
    linkedEmployeeUserId?: string;
    departmentId: string;
    category: TimelineCategory;
    eventType: string;
    title: string;
    titleAr?: string;
    summary: string;
    summaryAr?: string;
    actorUid: string;
    actorName: string;
    actorRole?: Role;
    relatedEntityId?: string;
    eventDate?: string;
    visibility?: 'employee_and_management' | 'management_only';
  },
): Promise<void> {
  const eventId = generateId('tl');
  const path = `companies/${companyId}/performanceTimeline/${eventId}`;
  const payload: Record<string, unknown> = {
    id: eventId,
    companyId,
    employeeId: input.employeeId,
    departmentId: input.departmentId,
    category: input.category,
    eventType: sanitizeText(input.eventType, 80),
    title: sanitizeText(input.title, 180),
    summary: sanitizeText(input.summary, 500),
    actorUid: input.actorUid,
    actorName: sanitizeText(input.actorName, 120) || 'User',
    eventDate: (input.eventDate || new Date().toISOString().slice(0, 10)).slice(0, 32),
    visibility: input.visibility || 'employee_and_management',
    createdAt: serverTimestamp(),
  };
  if (input.linkedEmployeeUserId) payload.linkedEmployeeUserId = input.linkedEmployeeUserId;
  if (input.titleAr) payload.titleAr = sanitizeText(input.titleAr, 180);
  if (input.summaryAr) payload.summaryAr = sanitizeText(input.summaryAr, 500);
  if (input.actorRole) payload.actorRole = input.actorRole;
  if (input.relatedEntityId) payload.relatedEntityId = sanitizeText(input.relatedEntityId, 128);

  try {
    await setDoc(doc(db, 'companies', companyId, 'performanceTimeline', eventId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// =========================================================
// Protected Objective/Task/KPI Evidence Upload & Download
// =========================================================
export async function uploadObjectiveEvidenceFile(
  companyId: string,
  objectiveId: string,
  file: File,
): Promise<{ storagePath: string; fileName: string; contentType: string; sizeBytes: number }> {
  const { token } = await getIdTokenOrThrow();
  const formData = new FormData();
  formData.append('companyId', companyId);
  formData.append('category', 'objective_evidence');
  formData.append('objectiveId', objectiveId);
  formData.append('file', file);

  const res = await fetch(
    `/api/storage/upload?companyId=${encodeURIComponent(companyId)}&category=objective_evidence&objectiveId=${encodeURIComponent(objectiveId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Company-Id': companyId,
        'X-Upload-Category': 'objective_evidence',
        'X-Objective-Id': objectiveId,
      },
      body: formData,
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.storagePath) {
    throw new Error(data?.message || 'Unable to upload objective/KPI supporting evidence.');
  }
  return {
    storagePath: String(data.storagePath),
    fileName: file.name.slice(0, 180),
    contentType: String(data.contentType || file.type || 'application/octet-stream'),
    sizeBytes: Number(data.sizeBytes || file.size),
  };
}

// =========================================================
// Objectives & Goals (Cascading Company -> Dept -> Employee)
// =========================================================
export async function listObjectives(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<EmployeeObjective[]> {
  const path = `companies/${companyId}/objectives`;
  try {
    if (options?.employeeOnlyUid) {
      const [mineSnap, companySnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'companies', companyId, 'objectives'),
            where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
            limit(100),
          ),
        ),
        getDocs(
          query(
            collection(db, 'companies', companyId, 'objectives'),
            where('scope', '==', 'company'),
            limit(50),
          ),
        ),
      ]);
      const map = new Map<string, EmployeeObjective>();
      mineSnap.docs.forEach((d) => map.set(d.id, d.data() as EmployeeObjective));
      companySnap.docs.forEach((d) => map.set(d.id, d.data() as EmployeeObjective));
      return Array.from(map.values());
    }

    const q = query(
      collection(db, 'companies', companyId, 'objectives'),
      orderBy('createdAt', 'desc'),
      limit(250),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployeeObjective);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createObjective(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    title: string;
    titleAr?: string;
    description?: string;
    objectiveType: ObjectiveType;
    scope: ObjectiveScope;
    parentObjectiveId?: string;
    departmentId?: string;
    positionId?: string;
    branchId?: string;
    employeeId?: string;
    linkedEmployeeUserId?: string;
    managerEmployeeId?: string;
    managerUid?: string;
    managerName?: string;
    startDate: string;
    dueDate: string;
    targetValue?: number;
    targetDisplay?: string;
    measurementUnit?: string;
    weight: number;
    priority: TaskPriority;
    positionKpiId?: string;
    positionKpiName?: string;
    successCriteria?: string;
    status: ObjectiveStatus;
  },
): Promise<string> {
  const objectiveId = generateId('obj');
  const path = `companies/${companyId}/objectives/${objectiveId}`;
  const payload: Record<string, unknown> = {
    id: objectiveId,
    companyId,
    title: sanitizeText(input.title, 180),
    objectiveType: input.objectiveType,
    scope: input.scope,
    startDate: input.startDate.slice(0, 32),
    dueDate: input.dueDate.slice(0, 32),
    weight: Math.max(0, Math.min(100, Number(input.weight) || 0)),
    priority: input.priority,
    status: input.status,
    progressPercent: 0,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.titleAr?.trim()) payload.titleAr = sanitizeText(input.titleAr, 180);
  if (input.description?.trim()) payload.description = sanitizeText(input.description, 1200);
  if (input.parentObjectiveId) payload.parentObjectiveId = input.parentObjectiveId;
  if (input.departmentId) payload.departmentId = input.departmentId;
  if (input.positionId) payload.positionId = input.positionId;
  if (input.branchId) payload.branchId = input.branchId;
  if (input.employeeId) payload.employeeId = input.employeeId;
  if (input.linkedEmployeeUserId) payload.linkedEmployeeUserId = input.linkedEmployeeUserId;
  if (input.managerEmployeeId) payload.managerEmployeeId = input.managerEmployeeId;
  if (input.managerUid) payload.managerUid = input.managerUid;
  if (input.managerName?.trim()) payload.managerName = sanitizeText(input.managerName, 120);
  if (typeof input.targetValue === 'number' && Number.isFinite(input.targetValue)) {
    payload.targetValue = input.targetValue;
  }
  if (input.targetDisplay?.trim()) payload.targetDisplay = sanitizeText(input.targetDisplay, 120);
  if (input.measurementUnit?.trim()) payload.measurementUnit = sanitizeText(input.measurementUnit, 40);
  if (input.positionKpiId) payload.positionKpiId = sanitizeText(input.positionKpiId, 128);
  if (input.positionKpiName?.trim()) payload.positionKpiName = sanitizeText(input.positionKpiName, 140);
  if (input.successCriteria?.trim()) payload.successCriteria = sanitizeText(input.successCriteria, 600);

  try {
    await setDoc(doc(db, 'companies', companyId, 'objectives', objectiveId), payload);

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_objective',
      'objective',
      objectiveId,
      `Created ${input.scope} objective "${payload.title}"`,
      { actorRole, metadata: { scope: input.scope, objectiveType: input.objectiveType } },
    );

    if (input.employeeId && input.departmentId) {
      await recordPerformanceTimelineEvent(companyId, {
        employeeId: input.employeeId,
        linkedEmployeeUserId: input.linkedEmployeeUserId,
        departmentId: input.departmentId,
        category: 'objective',
        eventType: 'objective_assigned',
        title: `Objective Assigned: ${payload.title}`,
        titleAr: input.titleAr ? `تعيين هدف: ${input.titleAr}` : undefined,
        summary: `Due ${input.dueDate} · Weight ${payload.weight}% · Priority ${input.priority}`,
        actorUid: uid,
        actorName,
        actorRole,
        relatedEntityId: objectiveId,
        visibility: 'employee_and_management',
      });
    }

    if (input.linkedEmployeeUserId) {
      await createDeduplicatedNotification(
        companyId,
        `notif_obj_assign_${objectiveId}`,
        input.linkedEmployeeUserId,
        `New Objective Assigned: ${String(payload.title).slice(0, 80)}`,
        `تم تعيين هدف جديد: ${String(input.titleAr || payload.title).slice(0, 80)}`,
        `Due ${input.dueDate} (${input.objectiveType}, weight ${payload.weight}%).`,
        `تاريخ الاستحقاق ${input.dueDate} (الوزن ${payload.weight}%).`,
      );
    }

    return objectiveId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateObjective(
  companyId: string,
  objectiveId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  patch: Partial<EmployeeObjective>,
  options?: { employeeProgressOnly?: boolean },
): Promise<void> {
  const path = `companies/${companyId}/objectives/${objectiveId}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (options?.employeeProgressOnly) {
    if (typeof patch.progressPercent === 'number') {
      updates.progressPercent = Math.max(0, Math.min(100, Number(patch.progressPercent)));
    }
    if (patch.supportingEvidenceNotes !== undefined) {
      updates.supportingEvidenceNotes = sanitizeText(patch.supportingEvidenceNotes, 800);
    }
  } else {
    if (patch.title !== undefined) updates.title = sanitizeText(patch.title, 180);
    if (patch.titleAr !== undefined) updates.titleAr = sanitizeText(patch.titleAr, 180);
    if (patch.description !== undefined) updates.description = sanitizeText(patch.description, 1200);
    if (patch.objectiveType) updates.objectiveType = patch.objectiveType;
    if (patch.status) updates.status = patch.status;
    if (patch.priority) updates.priority = patch.priority;
    if (patch.startDate) updates.startDate = patch.startDate;
    if (patch.dueDate) updates.dueDate = patch.dueDate;
    if (typeof patch.weight === 'number') updates.weight = Math.max(0, Math.min(100, patch.weight));
    if (typeof patch.progressPercent === 'number') {
      updates.progressPercent = Math.max(0, Math.min(100, Number(patch.progressPercent)));
    }
    if (typeof patch.targetValue === 'number') updates.targetValue = patch.targetValue;
    if (patch.targetDisplay !== undefined) updates.targetDisplay = sanitizeText(patch.targetDisplay, 120);
    if (patch.measurementUnit !== undefined) updates.measurementUnit = sanitizeText(patch.measurementUnit, 40);
    if (patch.successCriteria !== undefined) updates.successCriteria = sanitizeText(patch.successCriteria, 600);
    if (patch.supportingEvidenceNotes !== undefined) {
      updates.supportingEvidenceNotes = sanitizeText(patch.supportingEvidenceNotes, 800);
    }
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'objectives', objectiveId), updates);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'update_objective',
      'objective',
      objectiveId,
      `Updated objective ${patch.title || objectiveId}`,
      { actorRole, metadata: { status: patch.status } },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Tasks & Milestones + Progress History
// =========================================================
export async function listObjectiveTasks(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<ObjectiveTask[]> {
  const path = `companies/${companyId}/objectiveTasks`;
  try {
    const q = options?.employeeOnlyUid
      ? query(
          collection(db, 'companies', companyId, 'objectiveTasks'),
          where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
          limit(150),
        )
      : query(
          collection(db, 'companies', companyId, 'objectiveTasks'),
          orderBy('createdAt', 'desc'),
          limit(300),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ObjectiveTask);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listTaskProgressHistory(
  companyId: string,
  taskId: string,
): Promise<TaskProgressHistoryEntry[]> {
  const path = `companies/${companyId}/objectiveTasks/${taskId}/history`;
  try {
    const q = query(
      collection(db, 'companies', companyId, 'objectiveTasks', taskId, 'history'),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TaskProgressHistoryEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createObjectiveTask(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    objective: EmployeeObjective;
    employee: Employee;
    title: string;
    titleAr?: string;
    description?: string;
    priority: TaskPriority;
    startDate: string;
    dueDate: string;
    expectedDeliverable?: string;
    isMilestone: boolean;
    requiresManagerApproval: boolean;
  },
): Promise<string> {
  const taskId = generateId('task');
  const histId = generateId('thist');
  const path = `companies/${companyId}/objectiveTasks/${taskId}`;

  const taskPayload: Record<string, unknown> = {
    id: taskId,
    companyId,
    objectiveId: input.objective.id,
    title: sanitizeText(input.title, 180),
    employeeId: input.employee.id,
    departmentId: input.employee.departmentId || input.objective.departmentId || '',
    priority: input.priority,
    startDate: input.startDate.slice(0, 32),
    dueDate: input.dueDate.slice(0, 32),
    completionPercent: 0,
    status: 'not_started',
    isMilestone: Boolean(input.isMilestone),
    requiresManagerApproval: Boolean(input.requiresManagerApproval),
    completionApprovalStatus: 'not_required',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.titleAr?.trim()) taskPayload.titleAr = sanitizeText(input.titleAr, 180);
  if (input.description?.trim()) taskPayload.description = sanitizeText(input.description, 1000);
  if (input.employee.linkedUserId) taskPayload.linkedEmployeeUserId = input.employee.linkedUserId;
  if (input.objective.managerUid) taskPayload.managerUid = input.objective.managerUid;
  if (input.expectedDeliverable?.trim()) {
    taskPayload.expectedDeliverable = sanitizeText(input.expectedDeliverable, 400);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', companyId, 'objectiveTasks', taskId), taskPayload);
    batch.set(doc(db, 'companies', companyId, 'objectiveTasks', taskId, 'history', histId), {
      id: histId,
      companyId,
      taskId,
      objectiveId: input.objective.id,
      actorUid: uid,
      actorName: sanitizeText(actorName, 120) || 'Manager',
      ...(actorRole ? { actorRole } : {}),
      newStatus: 'not_started',
      previousPercent: 0,
      newPercent: 0,
      note: `Assigned ${input.isMilestone ? 'milestone' : 'task'} due ${input.dueDate}`,
      actionType: 'created',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    if (input.employee.linkedUserId) {
      await createDeduplicatedNotification(
        companyId,
        `notif_task_assign_${taskId}`,
        input.employee.linkedUserId,
        `New ${input.isMilestone ? 'Milestone' : 'Task'}: ${String(taskPayload.title).slice(0, 80)}`,
        `${input.isMilestone ? 'معلم رئيسي' : 'مهمة'} جديدة: ${String(input.titleAr || taskPayload.title).slice(0, 80)}`,
        `Linked to "${input.objective.title}". Due: ${input.dueDate}.`,
        `مرتبطة بالهدف "${input.objective.titleAr || input.objective.title}". الاستحقاق: ${input.dueDate}.`,
      );
    }

    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskProgressByEmployee(
  companyId: string,
  task: ObjectiveTask,
  allTasksForObjective: ObjectiveTask[],
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    status: Exclude<TaskStatus, 'cancelled'>;
    completionPercent: number;
    employeeComments?: string;
    supportingEvidenceSummary?: string;
    evidenceFile?: File | null;
  },
): Promise<void> {
  if (task.completionApprovalStatus === 'approved') {
    throw new Error('This task has already been approved by management and is locked.');
  }

  let evidenceStoragePath = task.evidenceStoragePath;
  let evidenceFileName = task.evidenceFileName;
  if (input.evidenceFile) {
    const uploaded = await uploadObjectiveEvidenceFile(companyId, task.objectiveId, input.evidenceFile);
    evidenceStoragePath = uploaded.storagePath;
    evidenceFileName = uploaded.fileName;
  }

  const pct =
    input.status === 'completed'
      ? 100
      : Math.max(0, Math.min(100, Math.round(input.completionPercent)));
  const approvalStatus =
    input.status === 'completed' && task.requiresManagerApproval ? 'pending' : 'not_required';
  const completedAt = input.status === 'completed' ? new Date().toISOString().slice(0, 10) : '';

  const taskUpdates: Record<string, unknown> = {
    completionPercent: pct,
    status: input.status,
    employeeComments: sanitizeText(input.employeeComments, 800),
    supportingEvidenceSummary: sanitizeText(input.supportingEvidenceSummary, 600),
    completionApprovalStatus: approvalStatus,
    updatedAt: serverTimestamp(),
  };
  if (completedAt) taskUpdates.completedAt = completedAt;
  if (evidenceStoragePath) taskUpdates.evidenceStoragePath = evidenceStoragePath;
  if (evidenceFileName) taskUpdates.evidenceFileName = evidenceFileName;

  const histId = generateId('thist');
  const path = `companies/${companyId}/objectiveTasks/${task.id}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'companies', companyId, 'objectiveTasks', task.id), taskUpdates);
    batch.set(doc(db, 'companies', companyId, 'objectiveTasks', task.id, 'history', histId), {
      id: histId,
      companyId,
      taskId: task.id,
      objectiveId: task.objectiveId,
      actorUid: uid,
      actorName: sanitizeText(actorName, 120) || 'Employee',
      ...(actorRole ? { actorRole } : {}),
      previousStatus: task.status,
      newStatus: input.status,
      previousPercent: task.completionPercent,
      newPercent: pct,
      note:
        sanitizeText(input.employeeComments, 500) ||
        `Updated progress from ${task.completionPercent}% to ${pct}% (${input.status})`,
      actionType: 'employee_update',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    // Roll up objective progress percentage cleanly
    const updatedTaskList = allTasksForObjective.map((t) =>
      t.id === task.id ? { ...t, completionPercent: pct, status: input.status } : t,
    );
    const rollupPct = computeObjectiveProgressFromTasks(updatedTaskList);
    await updateDoc(doc(db, 'companies', companyId, 'objectives', task.objectiveId), {
      progressPercent: rollupPct,
      updatedAt: serverTimestamp(),
    });

    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'update_task_progress',
      'objectiveTask',
      task.id,
      `Updated task "${task.title}" to ${pct}% (${input.status})`,
      { actorRole, metadata: { objectiveId: task.objectiveId, pct } },
    );

    if (input.status === 'completed' || input.status === 'blocked') {
      await recordPerformanceTimelineEvent(companyId, {
        employeeId: task.employeeId,
        linkedEmployeeUserId: task.linkedEmployeeUserId,
        departmentId: task.departmentId || 'dept',
        category: task.isMilestone ? 'milestone' : 'task',
        eventType: input.status === 'completed' ? 'task_completed' : 'task_blocked',
        title: `${task.isMilestone ? 'Milestone' : 'Task'} ${input.status === 'completed' ? 'Completed' : 'Blocked'}: ${task.title}`,
        summary:
          sanitizeText(input.employeeComments, 400) ||
          `Progress set to ${pct}%${task.requiresManagerApproval ? ' (awaiting manager approval)' : ''}`,
        actorUid: uid,
        actorName,
        actorRole,
        relatedEntityId: task.id,
        visibility: 'employee_and_management',
      });
    }

    if (task.managerUid && (input.status === 'completed' || input.status === 'blocked')) {
      await createDeduplicatedNotification(
        companyId,
        `notif_task_prog_${task.id}_${input.status}_${pct}`,
        task.managerUid,
        `Employee Progress Submitted: ${task.title.slice(0, 70)}`,
        `تحديث تقدم موظف: ${task.title.slice(0, 70)}`,
        `${actorName} marked "${task.title}" as ${input.status} (${pct}%).`,
        `قام ${actorName} بتحديث "${task.title}" إلى ${input.status} (${pct}%).`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewTaskByManager(
  companyId: string,
  task: ObjectiveTask,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  decision: 'approved' | 'changes_requested',
  managerComments: string,
): Promise<void> {
  const path = `companies/${companyId}/objectiveTasks/${task.id}`;
  const cleanComment = sanitizeText(managerComments, 800);
  const nowStr = new Date().toISOString();

  const updates: Record<string, unknown> = {
    managerComments: cleanComment,
    completionApprovalStatus: decision,
    updatedAt: serverTimestamp(),
  };
  if (decision === 'approved') {
    updates.status = 'completed';
    updates.completionPercent = 100;
    updates.approvedAt = nowStr;
    updates.approvedBy = uid;
  } else {
    updates.status = 'in_progress';
  }

  const histId = generateId('thist');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'companies', companyId, 'objectiveTasks', task.id), updates);
    batch.set(doc(db, 'companies', companyId, 'objectiveTasks', task.id, 'history', histId), {
      id: histId,
      companyId,
      taskId: task.id,
      objectiveId: task.objectiveId,
      actorUid: uid,
      actorName: sanitizeText(actorName, 120) || 'Manager',
      ...(actorRole ? { actorRole } : {}),
      previousStatus: task.status,
      newStatus: decision === 'approved' ? 'completed' : 'in_progress',
      previousPercent: task.completionPercent,
      newPercent: decision === 'approved' ? 100 : task.completionPercent,
      note:
        cleanComment ||
        (decision === 'approved' ? 'Manager approved task completion' : 'Manager requested corrections'),
      actionType: decision === 'approved' ? 'approved' : 'changes_requested',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    await recordPerformanceTimelineEvent(companyId, {
      employeeId: task.employeeId,
      linkedEmployeeUserId: task.linkedEmployeeUserId,
      departmentId: task.departmentId || 'dept',
      category: task.isMilestone ? 'milestone' : 'task',
      eventType: decision === 'approved' ? 'task_approved' : 'task_changes_requested',
      title:
        decision === 'approved'
          ? `Approved: ${task.title}`
          : `Corrections Requested: ${task.title}`,
      summary: cleanComment || (decision === 'approved' ? 'Completion verified by manager.' : 'Update requested.'),
      actorUid: uid,
      actorName,
      actorRole,
      relatedEntityId: task.id,
      visibility: 'employee_and_management',
    });

    if (task.linkedEmployeeUserId) {
      await createDeduplicatedNotification(
        companyId,
        `notif_task_rev_${task.id}_${decision}_${nowStr.slice(0, 10)}`,
        task.linkedEmployeeUserId,
        decision === 'approved'
          ? `Task Approved: ${task.title.slice(0, 75)}`
          : `Correction Requested: ${task.title.slice(0, 75)}`,
        decision === 'approved'
          ? `تم اعتماد المهمة: ${task.title.slice(0, 75)}`
          : `مطلوب تحديث المهمة: ${task.title.slice(0, 75)}`,
        cleanComment || `Manager updated review status to ${decision}.`,
        cleanComment || `قام المدير بتحديث حالة المراجعة إلى ${decision}.`,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// KPI Measurement Engine
// =========================================================
export async function listKpiMeasurements(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<KpiMeasurementRecord[]> {
  const path = `companies/${companyId}/kpiMeasurements`;
  try {
    const q = options?.employeeOnlyUid
      ? query(
          collection(db, 'companies', companyId, 'kpiMeasurements'),
          where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
          limit(150),
        )
      : query(
          collection(db, 'companies', companyId, 'kpiMeasurements'),
          orderBy('createdAt', 'desc'),
          limit(300),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as KpiMeasurementRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function calculateKpiAchievementServer(
  companyId: string,
  input: {
    metricType: KpiMetricType;
    direction: KpiDirection;
    targetValue: number;
    actualValue: number | null;
    status?: string;
  },
): Promise<{ valid: boolean; achievementPercent: number | null; message?: string }> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/kpi/calculate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Company-Id': companyId,
    },
    body: JSON.stringify({ companyId, ...input }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 422) {
    return {
      valid: false,
      achievementPercent: null,
      message: data?.message || 'KPI measurement is incomplete or invalid.',
    };
  }
  if (!res.ok) {
    throw new Error(data?.message || 'Unable to verify KPI calculation.');
  }
  return {
    valid: Boolean(data.valid),
    achievementPercent:
      typeof data.achievementPercent === 'number' ? data.achievementPercent : null,
  };
}

export async function createKpiMeasurementAssignment(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    employee: Employee;
    positionKpiId?: string;
    objectiveId?: string;
    kpiName: string;
    kpiNameAr?: string;
    metricType: KpiMetricType;
    direction: KpiDirection;
    targetValue: number;
    actualValue?: number | null;
    unit: string;
    measurementPeriod: string;
    periodEndDate: string;
    dataSource?: string;
    evidenceNotes?: string;
  },
): Promise<string> {
  const kpiId = generateId('kpim');
  const path = `companies/${companyId}/kpiMeasurements/${kpiId}`;
  const hasActual = typeof input.actualValue === 'number' && Number.isFinite(input.actualValue);

  let calc: { valid: boolean; achievementPercent: number | null; message?: string } = {
    valid: false,
    achievementPercent: null,
  };
  if (hasActual) {
    calc = await calculateKpiAchievementServer(companyId, {
      metricType: input.metricType,
      direction: input.direction,
      targetValue: input.targetValue,
      actualValue: input.actualValue ?? null,
    });
  } else {
    const localPreview = calculateKpiAchievement({
      metricType: input.metricType,
      direction: input.direction,
      targetValue: input.targetValue,
      actualValue: null,
    });
    calc = { valid: false, achievementPercent: null, message: localPreview.reason };
  }

  const status = !hasActual
    ? 'pending_measurement'
    : calc.valid
      ? 'pending_review'
      : 'invalid';

  const payload: Record<string, unknown> = {
    id: kpiId,
    companyId,
    employeeId: input.employee.id,
    departmentId: input.employee.departmentId,
    kpiName: sanitizeText(input.kpiName, 160),
    metricType: input.metricType,
    direction: input.direction,
    targetValue: Number(input.targetValue),
    actualValue: hasActual ? Number(input.actualValue) : null,
    unit: sanitizeText(input.unit, 40) || '%',
    measurementPeriod: sanitizeText(input.measurementPeriod, 40),
    periodEndDate: input.periodEndDate.slice(0, 32),
    achievementPercent: calc.achievementPercent,
    calculationValid: calc.valid,
    status,
    lastUpdatedDate: new Date().toISOString().slice(0, 10),
    responsibleEmployeeName: sanitizeText(input.employee.fullName, 140),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.employee.linkedUserId) payload.linkedEmployeeUserId = input.employee.linkedUserId;
  if (input.employee.branchId) payload.branchId = input.employee.branchId;
  if (input.employee.positionId) payload.positionId = input.employee.positionId;
  if (input.positionKpiId) payload.positionKpiId = sanitizeText(input.positionKpiId, 128);
  if (input.objectiveId) payload.objectiveId = input.objectiveId;
  if (input.kpiNameAr?.trim()) payload.kpiNameAr = sanitizeText(input.kpiNameAr, 160);
  if (input.dataSource?.trim()) payload.dataSource = sanitizeText(input.dataSource, 160);
  if (input.evidenceNotes?.trim()) payload.evidenceNotes = sanitizeText(input.evidenceNotes, 600);
  if (calc.message) payload.validationMessage = sanitizeText(calc.message, 300);

  try {
    await setDoc(doc(db, 'companies', companyId, 'kpiMeasurements', kpiId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_kpi_measurement',
      'kpiMeasurement',
      kpiId,
      `Created KPI measurement "${payload.kpiName}" for ${input.employee.fullName}`,
      { actorRole, metadata: { period: input.measurementPeriod, direction: input.direction } },
    );

    if (input.employee.linkedUserId && status === 'pending_measurement') {
      await createDeduplicatedNotification(
        companyId,
        `notif_kpi_req_${kpiId}`,
        input.employee.linkedUserId,
        `KPI Measurement Required: ${String(payload.kpiName).slice(0, 70)}`,
        `مطلوب إدخال نتيجة مؤشر الأداء: ${String(payload.kpiName).slice(0, 70)}`,
        `Period ${input.measurementPeriod} (Target: ${input.targetValue} ${payload.unit}).`,
        `الفترة ${input.measurementPeriod} (المستهدف: ${input.targetValue} ${payload.unit}).`,
      );
    }
    return kpiId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitKpiMeasurementResult(
  companyId: string,
  record: KpiMeasurementRecord,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    actualValue: number | null;
    evidenceNotes?: string;
    evidenceFile?: File | null;
  },
): Promise<void> {
  if (record.status === 'approved') {
    throw new Error('Approved KPI measurements cannot be overwritten.');
  }

  let evidenceStoragePath = record.evidenceStoragePath;
  let evidenceFileName = record.evidenceFileName;
  if (input.evidenceFile && record.objectiveId) {
    const uploaded = await uploadObjectiveEvidenceFile(companyId, record.objectiveId, input.evidenceFile);
    evidenceStoragePath = uploaded.storagePath;
    evidenceFileName = uploaded.fileName;
  }

  const calc = await calculateKpiAchievementServer(companyId, {
    metricType: record.metricType,
    direction: record.direction,
    targetValue: record.targetValue,
    actualValue: input.actualValue,
  });

  const nextStatus =
    input.actualValue === null || input.actualValue === undefined
      ? 'pending_measurement'
      : calc.valid
        ? 'pending_review'
        : 'invalid';

  const updates: Record<string, unknown> = {
    actualValue: input.actualValue,
    achievementPercent: calc.achievementPercent,
    calculationValid: calc.valid,
    validationMessage: sanitizeText(calc.message || '', 300),
    status: nextStatus,
    lastUpdatedDate: new Date().toISOString().slice(0, 10),
    updatedAt: serverTimestamp(),
  };
  if (input.evidenceNotes !== undefined) {
    updates.evidenceNotes = sanitizeText(input.evidenceNotes, 600);
  }
  if (evidenceStoragePath) updates.evidenceStoragePath = evidenceStoragePath;
  if (evidenceFileName) updates.evidenceFileName = evidenceFileName;

  const path = `companies/${companyId}/kpiMeasurements/${record.id}`;
  try {
    await updateDoc(doc(db, 'companies', companyId, 'kpiMeasurements', record.id), updates);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'submit_kpi_measurement',
      'kpiMeasurement',
      record.id,
      `Recorded KPI "${record.kpiName}" actual=${input.actualValue ?? 'N/A'} (${calc.achievementPercent ?? 'Invalid'}%)`,
      { actorRole, metadata: { valid: calc.valid } },
    );

    await recordPerformanceTimelineEvent(companyId, {
      employeeId: record.employeeId,
      linkedEmployeeUserId: record.linkedEmployeeUserId,
      departmentId: record.departmentId,
      category: 'kpi',
      eventType: 'kpi_measured',
      title: `KPI Recorded: ${record.kpiName}`,
      summary: calc.valid
        ? `Actual ${input.actualValue} ${record.unit} vs Target ${record.targetValue} ${record.unit} (${calc.achievementPercent}%)`
        : `Measurement flagged invalid: ${calc.message || 'Missing/invalid actual'}`,
      actorUid: uid,
      actorName,
      actorRole,
      relatedEntityId: record.id,
      visibility: 'employee_and_management',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewKpiMeasurementByManager(
  companyId: string,
  record: KpiMeasurementRecord,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  decision: 'approved' | 'invalid',
  managerComment: string,
): Promise<void> {
  if (decision === 'approved' && (!record.calculationValid || record.achievementPercent === null)) {
    throw new Error('Cannot approve a KPI measurement without a valid computed achievement result.');
  }

  const path = `companies/${companyId}/kpiMeasurements/${record.id}`;
  const nowStr = new Date().toISOString();
  const updates: Record<string, unknown> = {
    status: decision,
    reviewedBy: uid,
    reviewedAt: nowStr,
    managerComment: sanitizeText(managerComment, 500),
    updatedAt: serverTimestamp(),
  };
  if (decision === 'invalid') {
    updates.calculationValid = false;
    updates.achievementPercent = null;
    updates.validationMessage = sanitizeText(managerComment, 300) || 'Marked invalid by reviewer';
  }

  try {
    await updateDoc(doc(db, 'companies', companyId, 'kpiMeasurements', record.id), updates);
    await recordPerformanceTimelineEvent(companyId, {
      employeeId: record.employeeId,
      linkedEmployeeUserId: record.linkedEmployeeUserId,
      departmentId: record.departmentId,
      category: 'kpi',
      eventType: decision === 'approved' ? 'kpi_approved' : 'kpi_invalidated',
      title:
        decision === 'approved'
          ? `KPI Approved: ${record.kpiName} (${record.achievementPercent}%)`
          : `KPI Marked Invalid: ${record.kpiName}`,
      summary: sanitizeText(managerComment, 400) || `Reviewed by ${actorName}`,
      actorUid: uid,
      actorName,
      actorRole,
      relatedEntityId: record.id,
      visibility: 'employee_and_management',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Continuous Manager Check-ins
// =========================================================
export async function listManagerCheckIns(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<ManagerCheckIn[]> {
  const path = `companies/${companyId}/checkIns`;
  try {
    const q = options?.employeeOnlyUid
      ? query(
          collection(db, 'companies', companyId, 'checkIns'),
          where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
          limit(100),
        )
      : query(
          collection(db, 'companies', companyId, 'checkIns'),
          orderBy('createdAt', 'desc'),
          limit(250),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ManagerCheckIn);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createManagerCheckIn(
  companyId: string,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  input: {
    employee: Employee;
    frequency: CheckInFrequency;
    scheduledDate: string;
    conductedDate?: string;
    status: 'scheduled' | 'completed';
    objectiveIds: string[];
    progressSummary?: string;
    challenges?: string;
    managerFeedback?: string;
    obstacles?: string;
    correctiveActions?: string;
    developmentNeeds?: string;
    nextFollowUpDate?: string;
  },
): Promise<string> {
  const checkInId = generateId('ci');
  const path = `companies/${companyId}/checkIns/${checkInId}`;
  const payload: Record<string, unknown> = {
    id: checkInId,
    companyId,
    employeeId: input.employee.id,
    managerUid: uid,
    managerName: sanitizeText(actorName, 120) || 'Manager',
    departmentId: input.employee.departmentId,
    frequency: input.frequency,
    scheduledDate: input.scheduledDate.slice(0, 32),
    status: input.status,
    objectiveIds: input.objectiveIds.slice(0, 30),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.employee.linkedUserId) payload.linkedEmployeeUserId = input.employee.linkedUserId;
  if (input.employee.managerEmployeeId) payload.managerEmployeeId = input.employee.managerEmployeeId;
  if (input.employee.branchId) payload.branchId = input.employee.branchId;
  if (input.conductedDate) payload.conductedDate = input.conductedDate.slice(0, 32);
  if (input.progressSummary?.trim()) payload.progressSummary = sanitizeText(input.progressSummary, 1000);
  if (input.challenges?.trim()) payload.challenges = sanitizeText(input.challenges, 800);
  if (input.managerFeedback?.trim()) payload.managerFeedback = sanitizeText(input.managerFeedback, 1000);
  if (input.obstacles?.trim()) payload.obstacles = sanitizeText(input.obstacles, 800);
  if (input.correctiveActions?.trim()) payload.correctiveActions = sanitizeText(input.correctiveActions, 800);
  if (input.developmentNeeds?.trim()) payload.developmentNeeds = sanitizeText(input.developmentNeeds, 800);
  if (input.nextFollowUpDate) payload.nextFollowUpDate = input.nextFollowUpDate.slice(0, 32);

  try {
    await setDoc(doc(db, 'companies', companyId, 'checkIns', checkInId), payload);
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'create_manager_checkin',
      'checkIn',
      checkInId,
      `${input.status === 'completed' ? 'Recorded' : 'Scheduled'} ${input.frequency} check-in for ${input.employee.fullName}`,
      { actorRole, metadata: { frequency: input.frequency, status: input.status } },
    );

    await recordPerformanceTimelineEvent(companyId, {
      employeeId: input.employee.id,
      linkedEmployeeUserId: input.employee.linkedUserId,
      departmentId: input.employee.departmentId,
      category: 'checkin',
      eventType: input.status === 'completed' ? 'checkin_completed' : 'checkin_scheduled',
      title: `${input.frequency.toUpperCase()} Manager Check-in (${input.scheduledDate})`,
      summary:
        sanitizeText(input.managerFeedback || input.progressSummary, 450) ||
        `Check-in ${input.status} with ${actorName}`,
      actorUid: uid,
      actorName,
      actorRole,
      relatedEntityId: checkInId,
      eventDate: input.conductedDate || input.scheduledDate,
      visibility: 'employee_and_management',
    });

    if (input.employee.linkedUserId) {
      await createDeduplicatedNotification(
        companyId,
        `notif_ci_${checkInId}`,
        input.employee.linkedUserId,
        `Manager Check-in ${input.status === 'completed' ? 'Notes Ready' : 'Scheduled'} (${input.scheduledDate})`,
        `${input.status === 'completed' ? 'ملاحظات جلسة المتابعة جاهزة' : 'تم جدولة جلسة متابعة'} (${input.scheduledDate})`,
        `Frequency: ${input.frequency}. Review feedback and acknowledge check-in notes.`,
        `التكرار: ${input.frequency}. يرجى مراجعة الملاحظات واعتماد الاطلاع.`,
      );
    }

    return checkInId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acknowledgeCheckInByEmployee(
  companyId: string,
  checkIn: ManagerCheckIn,
  uid: string,
  actorName: string,
  actorRole: Role | undefined,
  note: string,
): Promise<void> {
  const path = `companies/${companyId}/checkIns/${checkIn.id}`;
  const ackAt = new Date().toISOString();
  const cleanNote = sanitizeText(note, 500);
  try {
    await updateDoc(doc(db, 'companies', companyId, 'checkIns', checkIn.id), {
      status: 'acknowledged',
      acknowledgedAt: ackAt,
      employeeAcknowledgmentNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'acknowledge_checkin',
      'checkIn',
      checkIn.id,
      `Employee acknowledged check-in from ${checkIn.scheduledDate}`,
      { actorRole },
    );
    await recordPerformanceTimelineEvent(companyId, {
      employeeId: checkIn.employeeId,
      linkedEmployeeUserId: checkIn.linkedEmployeeUserId,
      departmentId: checkIn.departmentId,
      category: 'checkin',
      eventType: 'checkin_acknowledged',
      title: `Check-in Acknowledged (${checkIn.scheduledDate})`,
      summary: cleanNote || 'Employee formally acknowledged manager feedback and action items.',
      actorUid: uid,
      actorName,
      actorRole,
      relatedEntityId: checkIn.id,
      visibility: 'employee_and_management',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================
// Performance Timeline & Reminder Dispatch
// =========================================================
export async function listPerformanceTimeline(
  companyId: string,
  options?: { employeeOnlyUid?: string },
): Promise<PerformanceTimelineEvent[]> {
  const path = `companies/${companyId}/performanceTimeline`;
  try {
    const q = options?.employeeOnlyUid
      ? query(
          collection(db, 'companies', companyId, 'performanceTimeline'),
          where('linkedEmployeeUserId', '==', options.employeeOnlyUid),
          where('visibility', '==', 'employee_and_management'),
          limit(150),
        )
      : query(
          collection(db, 'companies', companyId, 'performanceTimeline'),
          orderBy('createdAt', 'desc'),
          limit(250),
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PerformanceTimelineEvent);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Generates deduplicated task approaching/overdue and evaluation deadline reminders
 * without producing repeated spam across reloads.
 */
export async function syncContinuousReminderNotifications(params: {
  companyId: string;
  currentUid: string;
  tasks: ObjectiveTask[];
  evaluations: EmployeeEvaluation[];
  kpis: KpiMeasurementRecord[];
}): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const { companyId, currentUid, tasks, evaluations, kpis } = params;

  const myTasks = tasks.filter((t) => t.linkedEmployeeUserId === currentUid);
  for (const t of myTasks.slice(0, 8)) {
    if (isTaskOverdue(t, today)) {
      await createDeduplicatedNotification(
        companyId,
        `notif_task_overdue_${t.id}_${today}`,
        currentUid,
        `Overdue Task: ${t.title.slice(0, 80)}`,
        `مهمة متأخرة: ${t.title.slice(0, 80)}`,
        `Due date ${t.dueDate} has passed (${t.completionPercent}% complete).`,
        `تجاوزت موعد الاستحقاق ${t.dueDate} (نسبة الإنجاز ${t.completionPercent}%).`,
      );
    } else if (isTaskApproachingDeadline(t, 3, today)) {
      await createDeduplicatedNotification(
        companyId,
        `notif_task_due_${t.id}_${today}`,
        currentUid,
        `Task Deadline Approaching: ${t.title.slice(0, 75)}`,
        `اقتراب موعد تسليم مهمة: ${t.title.slice(0, 75)}`,
        `Due on ${t.dueDate} (${t.completionPercent}% complete).`,
        `موعد الاستحقاق ${t.dueDate} (نسبة الإنجاز ${t.completionPercent}%).`,
      );
    }
  }

  const myPendingKpis = kpis.filter(
    (k) => k.linkedEmployeeUserId === currentUid && k.status === 'pending_measurement',
  );
  for (const k of myPendingKpis.slice(0, 5)) {
    await createDeduplicatedNotification(
      companyId,
      `notif_kpi_pending_${k.id}_${today}`,
      currentUid,
      `KPI Requires Measurement: ${k.kpiName.slice(0, 75)}`,
      `مؤشر أداء بانتظار القياس: ${k.kpiName.slice(0, 75)}`,
      `Period ${k.measurementPeriod} ends ${k.periodEndDate}.`,
      `الفترة ${k.measurementPeriod} تنتهي في ${k.periodEndDate}.`,
    );
  }

  const myEvals = evaluations.filter(
    (e) =>
      (e.linkedEmployeeUserId === currentUid || e.evaluatorUid === currentUid) &&
      !['approved', 'closed', 'manager_submitted'].includes(e.status),
  );
  for (const ev of myEvals.slice(0, 5)) {
    if (!ev.dueDate) continue;
    const diffMs =
      new Date(`${ev.dueDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays >= 0 && diffDays <= 5) {
      await createDeduplicatedNotification(
        companyId,
        `notif_eval_due_${ev.id}_${today}`,
        currentUid,
        `Evaluation Deadline Approaching (${ev.periodLabel})`,
        `اقتراب موعد التقييم (${ev.periodLabel})`,
        `${ev.snapshot.employeeName} — deadline ${ev.dueDate}.`,
        `${ev.snapshot.employeeName} — الموعد النهائي ${ev.dueDate}.`,
      );
    }
  }
}

// =========================================================
// Phase 3.1 Evaluation Integration (Read-Only + Single-Count Link)
// =========================================================
export async function retrieveContinuousEvidenceForEvaluation(
  companyId: string,
  evaluationId: string,
): Promise<ContinuousEvidenceBundle> {
  const { token } = await getIdTokenOrThrow();
  const res = await fetch('/api/evaluations/retrieve-continuous-evidence', {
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
    throw new Error(data?.message || 'Unable to retrieve continuous performance evidence.');
  }
  return data as ContinuousEvidenceBundle;
}

/**
 * Links selected continuous performance evidence candidates into an open evaluation
 * strictly avoiding double-counting (`sourceKind` + `sourceEntityId`) and refusing
 * to mutate submitted/approved historical evaluations.
 */
export async function attachContinuousEvidenceToEvaluation(
  companyId: string,
  evaluation: EmployeeEvaluation,
  criterionId: string,
  candidates: ContinuousEvidenceCandidate[],
  existingEvidence: EvaluationEvidenceItem[],
  actorName: string,
  actorRole: Role | undefined,
): Promise<EvaluationEvidenceItem[]> {
  if (['manager_submitted', 'approved', 'closed'].includes(evaluation.status)) {
    throw new Error(
      'Submitted or approved historical evaluations are immutable and cannot be auto-altered.',
    );
  }
  const { uid } = await getIdTokenOrThrow();
  const alreadyLinkedSet = new Set(
    existingEvidence
      .filter((e) => e.sourceKind && e.sourceEntityId)
      .map((e) => `${e.sourceKind}:${e.sourceEntityId}`),
  );

  const created: EvaluationEvidenceItem[] = [];
  for (const item of candidates) {
    const dedupKey = `${item.sourceKind}:${item.sourceEntityId}`;
    if (alreadyLinkedSet.has(dedupKey) || item.alreadyLinked) {
      continue;
    }
    const evidenceId = generateId('cev');
    const submittedByRole =
      actorRole === 'hr_manager' || actorRole === 'company_owner' || actorRole === 'super_admin'
        ? 'hr'
        : 'manager';

    const docPayload: Record<string, unknown> = {
      id: evidenceId,
      companyId,
      evaluationId: evaluation.id,
      criterionId,
      submittedByRole,
      uploadedByUid: uid,
      uploadedByName: sanitizeText(actorName, 120) || 'Manager',
      title: sanitizeText(`[${item.sourceKind.toUpperCase()}] ${item.title}`, 160),
      notes: sanitizeText(
        `${item.summary}${item.metricValueLabel ? ` | Result: ${item.metricValueLabel}` : ''} (${item.activityDate})`,
        400,
      ),
      fileName: sanitizeText(
        item.fileName || `continuous_${item.sourceKind}_${item.sourceEntityId}.ref`,
        180,
      ),
      storagePath: sanitizeText(
        item.storagePath || `continuous://${item.sourceKind}/${item.sourceEntityId}`,
        400,
      ),
      contentType: item.storagePath
        ? 'application/pdf'
        : 'application/vnd.talentpulse.continuous-ref',
      sizeBytes: 1,
      sourceKind: item.sourceKind,
      sourceEntityId: item.sourceEntityId,
      createdAt: serverTimestamp(),
    };

    const path = `companies/${companyId}/evaluations/${evaluation.id}/evidence/${evidenceId}`;
    try {
      await setDoc(
        doc(db, 'companies', companyId, 'evaluations', evaluation.id, 'evidence', evidenceId),
        docPayload,
      );
      alreadyLinkedSet.add(dedupKey);
      created.push({
        ...(docPayload as unknown as EvaluationEvidenceItem),
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  if (created.length > 0) {
    await recordAuditLog(
      companyId,
      uid,
      actorName,
      'attach_continuous_evidence',
      'evaluation',
      evaluation.id,
      `Linked ${created.length} continuous performance evidence record(s) to evaluation ${evaluation.id}`,
      { actorRole, metadata: { criterionId, count: created.length } },
    );
  }

  return created;
}
