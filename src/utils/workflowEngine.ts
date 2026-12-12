import type {
  ApprovalInboxItem,
  BriefingCadence,
  CompanyMember,
  CompanyNotification,
  CompanyReminderConfig,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  EvaluationCycle,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  Locale,
  ManagementBriefing,
  ManagementBriefingMetricsSnapshot,
  ManagerCheckIn,
  NotificationCategory,
  NotificationPreferenceConfig,
  NotificationPriority,
  ObjectiveTask,
  Position,
  ReminderCategoryKey,
  ReminderRuleSetting,
  RetentionObservationRecord,
  Role,
  SuccessionPlan,
  TalentAssessment,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkflowEventRecord,
  WorkflowEventType,
} from '@/src/types/domain';
import {
  computeRetentionIntelligence,
  computeWorkforceCapabilityMap,
} from '@/src/utils/talentIntelligence';

export const ALL_SMART_NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  'evaluations',
  'objectives_kpis',
  'tasks',
  'learning_development',
  'talent_succession',
  'hr_approvals',
  'system_announcements',
];

export const REMINDER_CATEGORIES: ReminderCategoryKey[] = [
  'upcoming_evaluation_deadlines',
  'overdue_self_assessments',
  'manager_review_deadlines',
  'incomplete_objectives',
  'delayed_tasks',
  'overdue_idp_activities',
  'training_completion_deadlines',
  'upcoming_certificate_expiry',
  'scheduled_succession_reviews',
];

export function createDefaultReminderRules(): ReminderRuleSetting[] {
  return [
    { category: 'upcoming_evaluation_deadlines', enabled: true, leadDays: 5, priority: 'high' },
    { category: 'overdue_self_assessments', enabled: true, leadDays: 0, priority: 'urgent' },
    { category: 'manager_review_deadlines', enabled: true, leadDays: 3, priority: 'high' },
    { category: 'incomplete_objectives', enabled: true, leadDays: 5, priority: 'medium' },
    { category: 'delayed_tasks', enabled: true, leadDays: 2, priority: 'high' },
    { category: 'overdue_idp_activities', enabled: true, leadDays: 3, priority: 'medium' },
    { category: 'training_completion_deadlines', enabled: true, leadDays: 5, priority: 'medium' },
    { category: 'upcoming_certificate_expiry', enabled: true, leadDays: 30, priority: 'low' },
    { category: 'scheduled_succession_reviews', enabled: true, leadDays: 90, priority: 'medium' },
  ];
}

export function resolveEffectiveReminderRule(
  configs: CompanyReminderConfig[],
  category: ReminderCategoryKey,
  departmentId?: string,
): ReminderRuleSetting {
  const defaults = createDefaultReminderRules();
  const baseRule = defaults.find((r) => r.category === category) || {
    category,
    enabled: true,
    leadDays: 3,
    priority: 'medium' as NotificationPriority,
  };

  const deptOverride = departmentId
    ? configs.find((c) => c.scope === 'department_override' && c.departmentId === departmentId)
    : undefined;
  const companyDefault = configs.find((c) => c.scope === 'company_default');

  if (deptOverride) {
    if (!deptOverride.enabled) {
      return { ...baseRule, enabled: false };
    }
    const found = deptOverride.rules.find((r) => r.category === category);
    if (found) return found;
  }

  if (companyDefault) {
    if (!companyDefault.enabled) {
      return { ...baseRule, enabled: false };
    }
    const found = companyDefault.rules.find((r) => r.category === category);
    if (found) return found;
  }

  return baseRule;
}

export function createDefaultNotificationPreference(
  companyId: string,
  scope: 'role_policy' | 'user_preference',
  options: { targetRole?: Role; userId?: string; updatedBy: string },
): Omit<NotificationPreferenceConfig, 'createdAt' | 'updatedAt'> {
  return {
    id: scope === 'role_policy' ? `role_${options.targetRole || 'employee'}` : `user_${options.userId || options.updatedBy}`,
    companyId,
    scope,
    targetRole: options.targetRole,
    userId: options.userId,
    enabledCategories: [...ALL_SMART_NOTIFICATION_CATEGORIES],
    minimumPriority: 'low',
    inAppEnabled: true,
    externalChannelPreference: 'none',
    updatedBy: options.updatedBy,
  };
}

function diffDaysFromToday(dateStr: string | undefined, todayIso: string): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return null;
  const targetMs = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`).getTime();
  const todayMs = new Date(`${todayIso.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(targetMs) || Number.isNaN(todayMs)) return null;
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function normalizeNotificationCategory(cat: CompanyNotification['category']): NotificationCategory {
  if (cat === 'evaluation') return 'evaluations';
  if (cat === 'system' || cat === 'onboarding' || cat === 'governance') return 'system_announcements';
  return cat;
}

const PRIORITY_RANK: Record<NotificationPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

export function priorityAtLeast(
  priority: NotificationPriority | undefined,
  minPriority: NotificationPriority,
): boolean {
  return PRIORITY_RANK[priority || 'medium'] >= PRIORITY_RANK[minPriority];
}

export interface EvaluatedWorkflowCandidate {
  eventKey: string;
  eventType: WorkflowEventType;
  category: WorkflowEventRecord['category'];
  priority: NotificationPriority;
  title: string;
  titleAr: string;
  summary: string;
  summaryAr: string;
  entityType: string;
  entityId: string;
  departmentId?: string;
  employeeId?: string;
  recipientUids: string[];
  targetModule: WorkflowEventRecord['targetModule'];
  dueDate?: string;
  triggerDate: string;
}

/**
 * Pure deterministic evaluator across all 16 lifecycle workflow events.
 * Uses deterministic `eventKey` strings so repeated executions are strictly idempotent.
 */
export function evaluateWorkflowTriggers(params: {
  todayIso?: string;
  actorUid: string;
  members: CompanyMember[];
  employees: Employee[];
  cycles: EvaluationCycle[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  checkIns: ManagerCheckIn[];
  successionPlans: SuccessionPlan[];
  reminderConfigs: CompanyReminderConfig[];
}): EvaluatedWorkflowCandidate[] {
  const today = (params.todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const {
    members,
    employees,
    cycles,
    evaluations,
    objectives,
    tasks,
    idps,
    enrollments,
    checkIns,
    successionPlans,
    reminderConfigs,
  } = params;

  const hrOwnerUids = members
    .filter((m) => m.status === 'active' && ['company_owner', 'hr_manager', 'super_admin'].includes(m.role))
    .map((m) => m.userId);
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const events: EvaluatedWorkflowCandidate[] = [];

  const pushUnique = (item: EvaluatedWorkflowCandidate) => {
    const recipients = Array.from(new Set(item.recipientUids.filter(Boolean))).slice(0, 45);
    if (recipients.length === 0) return;
    events.push({ ...item, recipientUids: recipients });
  };

  // 1. evaluation_cycle_created
  cycles
    .filter((c) => c.status === 'open')
    .slice(0, 10)
    .forEach((cyc) => {
      const targetUids = new Set<string>(hrOwnerUids);
      evaluations
        .filter((e) => e.cycleId === cyc.id)
        .forEach((e) => {
          if (e.linkedEmployeeUserId) targetUids.add(e.linkedEmployeeUserId);
          if (e.evaluatorUid) targetUids.add(e.evaluatorUid);
        });
      pushUnique({
        eventKey: `evaluation_cycle_created__${cyc.id}__${cyc.periodLabel}`,
        eventType: 'evaluation_cycle_created',
        category: 'evaluations',
        priority: 'medium',
        title: `Evaluation Cycle Open: ${cyc.name}`,
        titleAr: `بدء دورة التقييم: ${cyc.nameAr || cyc.name}`,
        summary: `Cycle "${cyc.name}" (${cyc.periodLabel}) is open. Self-assessment due ${cyc.selfAssessmentDeadline}; manager review due ${cyc.managerReviewDeadline}.`,
        summaryAr: `دورة "${cyc.nameAr || cyc.name}" (${cyc.periodLabel}) مفتوحة. آخر موعد للتقييم الذاتي ${cyc.selfAssessmentDeadline} ومراجعة المدير ${cyc.managerReviewDeadline}.`,
        entityType: 'evaluationCycle',
        entityId: cyc.id,
        recipientUids: Array.from(targetUids),
        targetModule: 'performance-evaluations',
        dueDate: cyc.managerReviewDeadline,
        triggerDate: today,
      });
    });

  // 2–7. Evaluation events
  evaluations.slice(0, 120).forEach((ev) => {
    const dueDays = diffDaysFromToday(ev.dueDate, today);
    const ruleUpcoming = resolveEffectiveReminderRule(reminderConfigs, 'upcoming_evaluation_deadlines', ev.departmentId);
    const ruleOverdueSelf = resolveEffectiveReminderRule(reminderConfigs, 'overdue_self_assessments', ev.departmentId);
    const ruleMgrDeadline = resolveEffectiveReminderRule(reminderConfigs, 'manager_review_deadlines', ev.departmentId);

    const isDone = ev.status === 'approved' || ev.status === 'closed';
    if (!isDone && dueDays !== null) {
      if (dueDays < 0) {
        const isSelfStage = ['not_started', 'in_progress', 'returned_for_revision'].includes(ev.status);
        if ((isSelfStage && ruleOverdueSelf.enabled) || (!isSelfStage && ruleMgrDeadline.enabled)) {
          const recipients = isSelfStage
            ? [ev.linkedEmployeeUserId || '', ev.evaluatorUid || '', ...hrOwnerUids]
            : [ev.evaluatorUid || '', ...hrOwnerUids];
          pushUnique({
            eventKey: `evaluation_overdue__${ev.id}__${today}`,
            eventType: 'evaluation_overdue',
            category: 'evaluations',
            priority: isSelfStage ? ruleOverdueSelf.priority : 'urgent',
            title: `Overdue Evaluation (${ev.periodLabel}): ${ev.snapshot.employeeName}`,
            titleAr: `تقييم متأخر (${ev.periodLabel}): ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
            summary: `Evaluation due ${ev.dueDate} is currently in "${ev.status}" stage and requires prompt action.`,
            summaryAr: `تجاوز التقييم الموعد النهائي ${ev.dueDate} وما زال في مرحلة "${ev.status}".`,
            entityType: 'evaluation',
            entityId: ev.id,
            departmentId: ev.departmentId,
            employeeId: ev.employeeId,
            recipientUids: recipients,
            targetModule: 'performance-evaluations',
            dueDate: ev.dueDate,
            triggerDate: today,
          });
        }
      } else if (dueDays <= ruleUpcoming.leadDays && ruleUpcoming.enabled) {
        const recipients = [ev.linkedEmployeeUserId || '', ev.evaluatorUid || ''];
        pushUnique({
          eventKey: `evaluation_deadline_approaching__${ev.id}__${today}`,
          eventType: 'evaluation_deadline_approaching',
          category: 'evaluations',
          priority: ruleUpcoming.priority,
          title: `Evaluation Due Soon (${ev.periodLabel}): ${ev.snapshot.employeeName}`,
          titleAr: `اقتراب موعد التقييم (${ev.periodLabel}): ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
          summary: `Due in ${dueDays} day(s) on ${ev.dueDate}. Current stage: ${ev.status}.`,
          summaryAr: `متبقي ${dueDays} يوم على الموعد النهائي ${ev.dueDate}. المرحلة الحالية: ${ev.status}.`,
          entityType: 'evaluation',
          entityId: ev.id,
          departmentId: ev.departmentId,
          employeeId: ev.employeeId,
          recipientUids: recipients,
          targetModule: 'performance-evaluations',
          dueDate: ev.dueDate,
          triggerDate: today,
        });
      }
    }

    if (ev.status === 'awaiting_manager' && ruleMgrDeadline.enabled) {
      pushUnique({
        eventKey: `self_assessment_submitted__${ev.id}`,
        eventType: 'self_assessment_submitted',
        category: 'evaluations',
        priority: ruleMgrDeadline.priority,
        title: `Self-Assessment Submitted: ${ev.snapshot.employeeName}`,
        titleAr: `تم إرسال التقييم الذاتي: ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
        summary: `${ev.snapshot.employeeName} completed self-assessment for ${ev.periodLabel}. Manager evaluation is ready.`,
        summaryAr: `أتم ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName} التقييم الذاتي لفترة ${ev.periodLabel} وبانتظار مراجعة المدير.`,
        entityType: 'evaluation',
        entityId: ev.id,
        departmentId: ev.departmentId,
        employeeId: ev.employeeId,
        recipientUids: [ev.evaluatorUid || '', ...hrOwnerUids],
        targetModule: 'approval-inbox',
        dueDate: ev.dueDate,
        triggerDate: today,
      });
    }

    if (ev.status === 'manager_submitted') {
      pushUnique({
        eventKey: `manager_evaluation_submitted__${ev.id}`,
        eventType: 'manager_evaluation_submitted',
        category: 'hr_approvals',
        priority: 'high',
        title: `Evaluation Awaiting HR Approval: ${ev.snapshot.employeeName}`,
        titleAr: `تقييم بانتظار اعتماد الموارد البشرية: ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
        summary: `Manager review submitted for ${ev.snapshot.employeeName} (${ev.periodLabel}). Ready for HR calibration & approval.`,
        summaryAr: `تم رفع تقييم المدير للموظف ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName} (${ev.periodLabel}) للاعتماد النهائي.`,
        entityType: 'evaluation',
        entityId: ev.id,
        departmentId: ev.departmentId,
        employeeId: ev.employeeId,
        recipientUids: hrOwnerUids,
        targetModule: 'approval-inbox',
        dueDate: ev.dueDate,
        triggerDate: today,
      });
    }

    if (ev.status === 'returned_for_revision' && ev.linkedEmployeeUserId) {
      pushUnique({
        eventKey: `evaluation_returned__${ev.id}__${today}`,
        eventType: 'evaluation_returned',
        category: 'evaluations',
        priority: 'high',
        title: `Evaluation Returned for Revision (${ev.periodLabel})`,
        titleAr: `إعادة تقييم الأداء للمراجعة (${ev.periodLabel})`,
        summary: ev.returnedReason || 'Please review requested updates and resubmit your self-assessment.',
        summaryAr: ev.returnedReason || 'يرجى مراجعة الملاحظات المطلوبة وإعادة إرسال التقييم الذاتي.',
        entityType: 'evaluation',
        entityId: ev.id,
        departmentId: ev.departmentId,
        employeeId: ev.employeeId,
        recipientUids: [ev.linkedEmployeeUserId],
        targetModule: 'performance-evaluations',
        dueDate: ev.dueDate,
        triggerDate: today,
      });
    }

    if (ev.status === 'approved' && ev.linkedEmployeeUserId) {
      pushUnique({
        eventKey: `evaluation_approved__${ev.id}`,
        eventType: 'evaluation_approved',
        category: 'evaluations',
        priority: 'medium',
        title: `Performance Evaluation Approved (${ev.periodLabel})`,
        titleAr: `اعتماد تقييم الأداء (${ev.periodLabel})`,
        summary: `Final score: ${ev.calculatedScore ?? 'N/A'} (${ev.gradeLabel || 'Approved'}).`,
        summaryAr: `النتيجة المعتمدة: ${ev.calculatedScore ?? 'N/A'} (${ev.gradeLabelAr || ev.gradeLabel || 'معتمد'}).`,
        entityType: 'evaluation',
        entityId: ev.id,
        departmentId: ev.departmentId,
        employeeId: ev.employeeId,
        recipientUids: [ev.linkedEmployeeUserId],
        targetModule: 'performance-evaluations',
        triggerDate: today,
      });
    }
  });

  // 8. objective_overdue
  objectives.slice(0, 120).forEach((obj) => {
    if (obj.status === 'completed' || obj.status === 'cancelled') return;
    const rule = resolveEffectiveReminderRule(reminderConfigs, 'incomplete_objectives', obj.departmentId);
    if (!rule.enabled) return;
    const d = diffDaysFromToday(obj.dueDate, today);
    if (d !== null && d < 0) {
      pushUnique({
        eventKey: `objective_overdue__${obj.id}__${today}`,
        eventType: 'objective_overdue',
        category: 'objectives_kpis',
        priority: rule.priority,
        title: `Objective Overdue: ${obj.title}`,
        titleAr: `هدف متأخر: ${obj.titleAr || obj.title}`,
        summary: `Due ${obj.dueDate} (${obj.progressPercent}% progress). Immediate milestone review recommended.`,
        summaryAr: `تجاوز الموعد ${obj.dueDate} (نسبة الإنجاز ${obj.progressPercent}%). يوصى بمراجعة خطة التنفيذ.`,
        entityType: 'objective',
        entityId: obj.id,
        departmentId: obj.departmentId,
        employeeId: obj.employeeId,
        recipientUids: [obj.linkedEmployeeUserId || '', obj.managerUid || ''],
        targetModule: 'kpis-objectives',
        dueDate: obj.dueDate,
        triggerDate: today,
      });
    }
  });

  // 9. task_awaiting_approval (+ delayed task reminders)
  tasks.slice(0, 120).forEach((task) => {
    const rule = resolveEffectiveReminderRule(reminderConfigs, 'delayed_tasks', task.departmentId);
    if (task.completionApprovalStatus === 'pending') {
      const empName = empMap.get(task.employeeId)?.fullName || 'Employee';
      pushUnique({
        eventKey: `task_awaiting_approval__${task.id}`,
        eventType: 'task_awaiting_approval',
        category: 'tasks',
        priority: 'high',
        title: `Task Completion Awaiting Approval: ${task.title}`,
        titleAr: `إنجاز مهمة بانتظار الاعتماد: ${task.titleAr || task.title}`,
        summary: `${empName} submitted completion (${task.completionPercent}%). Manager verification required.`,
        summaryAr: `أرسل ${empName} طلب اعتماد المهمة (${task.completionPercent}%).`,
        entityType: 'objectiveTask',
        entityId: task.id,
        departmentId: task.departmentId,
        employeeId: task.employeeId,
        recipientUids: [task.managerUid || '', ...hrOwnerUids],
        targetModule: 'approval-inbox',
        dueDate: task.dueDate,
        triggerDate: today,
      });
    } else if (rule.enabled && task.status !== 'completed' && task.status !== 'cancelled') {
      const d = diffDaysFromToday(task.dueDate, today);
      if (d !== null && d < 0) {
        pushUnique({
          eventKey: `task_delayed__${task.id}__${today}`,
          eventType: 'objective_overdue',
          category: 'tasks',
          priority: rule.priority,
          title: `Overdue Task: ${task.title}`,
          titleAr: `مهمة متأخرة: ${task.titleAr || task.title}`,
          summary: `Task due ${task.dueDate} is ${task.completionPercent}% complete.`,
          summaryAr: `المهمة المستحقة في ${task.dueDate} منجزة بنسبة ${task.completionPercent}%.`,
          entityType: 'objectiveTask',
          entityId: task.id,
          departmentId: task.departmentId,
          employeeId: task.employeeId,
          recipientUids: [task.linkedEmployeeUserId || '', task.managerUid || ''],
          targetModule: 'kpis-objectives',
          dueDate: task.dueDate,
          triggerDate: today,
        });
      }
    }
  });

  // 10 & 11. idp_awaiting_approval & employee_acknowledgment_pending
  idps.slice(0, 120).forEach((plan) => {
    const empName = empMap.get(plan.employeeId)?.fullName || 'Employee';
    const idpRule = resolveEffectiveReminderRule(reminderConfigs, 'overdue_idp_activities', plan.departmentId);
    if (plan.approvalStatus === 'pending_approval') {
      pushUnique({
        eventKey: `idp_awaiting_approval__${plan.id}`,
        eventType: 'idp_awaiting_approval',
        category: 'learning_development',
        priority: 'high',
        title: `Development Plan Awaiting Approval: ${plan.title}`,
        titleAr: `خطة تطوير بانتظار الاعتماد: ${plan.titleAr || plan.title}`,
        summary: `IDP for ${empName} (${plan.activities.length} activities) requires manager/HR approval.`,
        summaryAr: `خطة التطوير الخاصة بـ ${empName} (${plan.activities.length} أنشطة) بانتظار اعتماد المدير.`,
        entityType: 'developmentPlan',
        entityId: plan.id,
        departmentId: plan.departmentId,
        employeeId: plan.employeeId,
        recipientUids: [plan.managerUid || '', ...hrOwnerUids],
        targetModule: 'approval-inbox',
        dueDate: plan.targetCompletionDate,
        triggerDate: today,
      });
    }

    if (plan.approvalStatus === 'approved' && !plan.acknowledgedAt && plan.linkedEmployeeUserId) {
      pushUnique({
        eventKey: `employee_acknowledgment_pending__idp_${plan.id}__${today}`,
        eventType: 'employee_acknowledgment_pending',
        category: 'learning_development',
        priority: 'medium',
        title: `IDP Acknowledgment Pending: ${plan.title}`,
        titleAr: `بانتظار تأكيد الاطلاع على خطة التطوير: ${plan.titleAr || plan.title}`,
        summary: 'Your development plan has been approved. Please review and acknowledge your activities.',
        summaryAr: 'تم اعتماد خطة التطوير الخاصة بك. يرجى الاطلاع عليها وتأكيد استلامها.',
        entityType: 'developmentPlan',
        entityId: plan.id,
        departmentId: plan.departmentId,
        employeeId: plan.employeeId,
        recipientUids: [plan.linkedEmployeeUserId],
        targetModule: 'approval-inbox',
        dueDate: plan.targetCompletionDate,
        triggerDate: today,
      });
    }

    if (
      idpRule.enabled &&
      plan.approvalStatus === 'approved' &&
      plan.progressPercent < 100
    ) {
      const hasOverdueActivity = (plan.activities || []).some((a) => {
        if (a.status === 'completed') return false;
        const d = diffDaysFromToday(a.suggestedCompletionDate, today);
        return d !== null && d < 0;
      });
      if (hasOverdueActivity && plan.linkedEmployeeUserId) {
        pushUnique({
          eventKey: `idp_overdue_activity__${plan.id}__${today}`,
          eventType: 'training_overdue',
          category: 'learning_development',
          priority: idpRule.priority,
          title: `Overdue IDP Activity: ${plan.title}`,
          titleAr: `نشاط تطويري متأخر: ${plan.titleAr || plan.title}`,
          summary: `One or more activities in ${empName}'s IDP passed their suggested completion date.`,
          summaryAr: `تجاوز أحد أنشطة خطة التطوير الموعد المقترح للإنجاز.`,
          entityType: 'developmentPlan',
          entityId: plan.id,
          departmentId: plan.departmentId,
          employeeId: plan.employeeId,
          recipientUids: [plan.linkedEmployeeUserId, plan.managerUid || ''],
          targetModule: 'development-training',
          dueDate: plan.targetCompletionDate,
          triggerDate: today,
        });
      }
    }
  });

  // Employee acknowledgment pending on completed check-ins
  checkIns
    .filter((ci) => ci.status === 'completed' && !ci.acknowledgedAt && ci.linkedEmployeeUserId)
    .slice(0, 30)
    .forEach((ci) => {
      pushUnique({
        eventKey: `employee_acknowledgment_pending__checkin_${ci.id}__${today}`,
        eventType: 'employee_acknowledgment_pending',
        category: 'objectives_kpis',
        priority: 'medium',
        title: `Manager Check-in Acknowledgment Pending (${ci.scheduledDate})`,
        titleAr: `تأكيد جلسة متابعة المدير (${ci.scheduledDate})`,
        summary: `${ci.managerName || 'Manager'} logged a check-in summary awaiting your acknowledgment.`,
        summaryAr: `وثق ${ci.managerName || 'المدير'} ملخص جلسة المتابعة وبانتظار تأكيدك.`,
        entityType: 'checkIn',
        entityId: ci.id,
        departmentId: ci.departmentId,
        employeeId: ci.employeeId,
        recipientUids: [ci.linkedEmployeeUserId!],
        targetModule: 'approval-inbox',
        dueDate: ci.scheduledDate,
        triggerDate: today,
      });
    });

  // 12–14. Training deadlines & certificate verification
  enrollments.slice(0, 120).forEach((enr) => {
    const trainRule = resolveEffectiveReminderRule(reminderConfigs, 'training_completion_deadlines', enr.departmentId);
    const empName = empMap.get(enr.employeeId)?.fullName || 'Employee';
    const d = diffDaysFromToday(enr.dueDate, today);

    if (
      trainRule.enabled &&
      !['completed', 'cancelled'].includes(enr.status) &&
      d !== null
    ) {
      if (d < 0) {
        pushUnique({
          eventKey: `training_overdue__${enr.id}__${today}`,
          eventType: 'training_overdue',
          category: 'learning_development',
          priority: 'high',
          title: `Training Overdue: ${enr.courseTitle}`,
          titleAr: `تدريب متأخر: ${enr.courseTitleAr || enr.courseTitle}`,
          summary: `${empName}'s course due ${enr.dueDate} is at ${enr.progressPercent}% completion.`,
          summaryAr: `تجاوز التدريب الموعد ${enr.dueDate} بنسبة إنجاز ${enr.progressPercent}%.`,
          entityType: 'trainingEnrollment',
          entityId: enr.id,
          departmentId: enr.departmentId,
          employeeId: enr.employeeId,
          recipientUids: [enr.linkedEmployeeUserId || '', enr.managerUid || ''],
          targetModule: 'development-training',
          dueDate: enr.dueDate,
          triggerDate: today,
        });
      } else if (d <= trainRule.leadDays) {
        pushUnique({
          eventKey: `training_deadline_approaching__${enr.id}__${today}`,
          eventType: 'training_deadline_approaching',
          category: 'learning_development',
          priority: trainRule.priority,
          title: `Training Deadline Approaching: ${enr.courseTitle}`,
          titleAr: `اقتراب موعد إنهاء التدريب: ${enr.courseTitleAr || enr.courseTitle}`,
          summary: `Due in ${d} day(s) on ${enr.dueDate} (${enr.progressPercent}% complete).`,
          summaryAr: `متبقي ${d} يوم على موعد الإتمام ${enr.dueDate} (${enr.progressPercent}%).`,
          entityType: 'trainingEnrollment',
          entityId: enr.id,
          departmentId: enr.departmentId,
          employeeId: enr.employeeId,
          recipientUids: [enr.linkedEmployeeUserId || ''],
          targetModule: 'development-training',
          dueDate: enr.dueDate,
          triggerDate: today,
        });
      }
    }

    if (enr.verificationStatus === 'pending_verification') {
      pushUnique({
        eventKey: `certificate_awaiting_verification__${enr.id}`,
        eventType: 'certificate_awaiting_verification',
        category: 'learning_development',
        priority: 'high',
        title: `Certificate Awaiting Verification: ${enr.courseTitle}`,
        titleAr: `شهادة بانتظار التحقق: ${enr.courseTitleAr || enr.courseTitle}`,
        summary: `${empName} submitted training certificate "${enr.certificateFileName || 'Certificate'}" for verification.`,
        summaryAr: `رفع ${empName} شهادة إتمام "${enr.certificateFileName || 'الشهادة'}" للمراجعة والاعتماد.`,
        entityType: 'trainingEnrollment',
        entityId: enr.id,
        departmentId: enr.departmentId,
        employeeId: enr.employeeId,
        recipientUids: [enr.managerUid || '', ...hrOwnerUids],
        targetModule: 'approval-inbox',
        dueDate: enr.dueDate,
        triggerDate: today,
      });
    }
  });

  // 15 & 16. Succession review due & Critical position with no identified successor
  successionPlans.slice(0, 60).forEach((sp) => {
    const succRule = resolveEffectiveReminderRule(reminderConfigs, 'scheduled_succession_reviews', sp.departmentId);
    if (sp.coverageStatus === 'no_identified_successor') {
      pushUnique({
        eventKey: `critical_position_no_successor__${sp.id}__${today.slice(0, 7)}`,
        eventType: 'critical_position_no_successor',
        category: 'talent_succession',
        priority: sp.criticality === 'mission_critical' ? 'urgent' : 'high',
        title: `Critical Position Gap: ${sp.positionTitle}`,
        titleAr: `وظيفة حرجة بدون خليفة محدد: ${sp.positionTitleAr || sp.positionTitle}`,
        summary: `${sp.criticality.replace('_', ' ')} role has no identified succession pipeline candidate.`,
        summaryAr: `الوظيفة الحرجة (${sp.positionTitleAr || sp.positionTitle}) لا تضم مرشحين في خطة التعاقب الوظيفي.`,
        entityType: 'successionPlan',
        entityId: sp.id,
        departmentId: sp.departmentId,
        recipientUids: hrOwnerUids,
        targetModule: 'talent-intelligence',
        triggerDate: today,
      });
    }

    if (succRule.enabled) {
      const reviewedDaysAgo = sp.lastReviewedAt
        ? Math.abs(diffDaysFromToday(sp.lastReviewedAt.slice(0, 10), today) || 0)
        : 999;
      if (reviewedDaysAgo >= Math.max(30, succRule.leadDays)) {
        pushUnique({
          eventKey: `succession_review_due__${sp.id}__${today.slice(0, 7)}`,
          eventType: 'succession_review_due',
          category: 'talent_succession',
          priority: succRule.priority,
          title: `Succession Plan Review Due: ${sp.positionTitle}`,
          titleAr: `مراجعة خطة التعاقب مستحقة: ${sp.positionTitleAr || sp.positionTitle}`,
          summary: `Periodic succession review recommended (${sp.successors.length} candidate(s) tracked).`,
          summaryAr: `تستحق خطة التعاقب الوظيفي المراجعة الدورية (${sp.successors.length} مرشح).`,
          entityType: 'successionPlan',
          entityId: sp.id,
          departmentId: sp.departmentId,
          recipientUids: hrOwnerUids,
          targetModule: 'approval-inbox',
          triggerDate: today,
        });
      }
    }
  });

  return events;
}

/**
 * Computes strictly role-authorized Approval & Task Inbox items directly from
 * authoritative tenant records without duplicating state.
 */
export function buildApprovalInboxItems(params: {
  role: Role;
  uid: string;
  memberDepartmentId?: string;
  todayIso?: string;
  departments: Department[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
}): ApprovalInboxItem[] {
  const today = (params.todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const {
    role,
    uid,
    memberDepartmentId,
    departments,
    employees,
    evaluations,
    tasks,
    kpis,
    checkIns,
    idps,
    enrollments,
    talentAssessments,
    successionPlans,
  } = params;

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const myEmp = employees.find((e) => e.linkedUserId === uid);
  const isAdminOrHr = ['super_admin', 'company_owner', 'hr_manager'].includes(role);
  const isDeptMgr = role === 'dept_manager';
  const isSupervisor = role === 'supervisor';

  const managedDeptIds = new Set<string>();
  if (memberDepartmentId) managedDeptIds.add(memberDepartmentId);
  if (myEmp) {
    departments.forEach((d) => {
      if (d.managerEmployeeId === myEmp.id) managedDeptIds.add(d.id);
    });
  }
  const directReportIds = new Set<string>(
    myEmp ? employees.filter((e) => e.managerEmployeeId === myEmp.id).map((e) => e.id) : [],
  );

  const canManageRecord = (rec: {
    departmentId?: string;
    employeeId?: string;
    linkedEmployeeUserId?: string;
    managerUid?: string;
    evaluatorUid?: string;
  }): boolean => {
    if (rec.linkedEmployeeUserId && rec.linkedEmployeeUserId === uid && !isAdminOrHr) {
      // Non-HR leaders cannot approve their own records
      return false;
    }
    if (isAdminOrHr) return true;
    if (isDeptMgr) {
      if (rec.managerUid === uid || rec.evaluatorUid === uid) return true;
      if (managedDeptIds.size === 0) return true;
      return Boolean(rec.departmentId && managedDeptIds.has(rec.departmentId));
    }
    if (isSupervisor) {
      if (rec.managerUid === uid || rec.evaluatorUid === uid) return true;
      return Boolean(rec.employeeId && directReportIds.has(rec.employeeId));
    }
    return false;
  };

  const items: ApprovalInboxItem[] = [];
  const checkOverdue = (due?: string) => {
    const d = diffDaysFromToday(due, today);
    return d !== null && d < 0;
  };

  // 1. Evaluations
  evaluations.forEach((ev) => {
    const deptName = deptMap.get(ev.departmentId)?.name || ev.snapshot.departmentName;
    const overdue = checkOverdue(ev.dueDate);

    // Employee own self-review or revision
    if (
      ev.linkedEmployeeUserId === uid &&
      ['not_started', 'in_progress', 'returned_for_revision'].includes(ev.status)
    ) {
      items.push({
        id: `inbox_eval_self_${ev.id}`,
        itemType: 'evaluation_self_review',
        entityType: 'evaluation',
        entityId: ev.id,
        title:
          ev.status === 'returned_for_revision'
            ? `Revise Self-Assessment (${ev.periodLabel})`
            : `Complete Self-Assessment (${ev.periodLabel})`,
        titleAr:
          ev.status === 'returned_for_revision'
            ? `تعديل التقييم الذاتي (${ev.periodLabel})`
            : `إكمال التقييم الذاتي (${ev.periodLabel})`,
        subtitle: `${ev.snapshot.positionTitle} · ${deptName}`,
        subtitleAr: `${ev.snapshot.positionTitleAr || ev.snapshot.positionTitle} · ${deptName}`,
        employeeId: ev.employeeId,
        employeeName: ev.snapshot.employeeName,
        departmentId: ev.departmentId,
        departmentName: deptName,
        priority: ev.status === 'returned_for_revision' || overdue ? 'urgent' : 'high',
        dueDate: ev.dueDate,
        isOverdue: overdue,
        workflowStatus: ev.status,
        targetModule: 'performance-evaluations',
        permittedActions: ['open_module'],
        requiresFullScoringInModule: true,
        sourceCollection: 'evaluations',
        isDemo: ev.isDemo,
      });
    }

    // Manager review required
    if (
      ['awaiting_manager', 'not_started', 'in_progress'].includes(ev.status) &&
      ev.linkedEmployeeUserId !== uid &&
      canManageRecord(ev) &&
      (ev.status === 'awaiting_manager' || ev.evaluatorUid === uid)
    ) {
      items.push({
        id: `inbox_eval_mgr_${ev.id}`,
        itemType: 'evaluation_manager_review',
        entityType: 'evaluation',
        entityId: ev.id,
        title: `Manager Evaluation Review: ${ev.snapshot.employeeName}`,
        titleAr: `مراجعة تقييم المدير: ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
        subtitle: `${ev.periodLabel} · ${ev.snapshot.positionTitle}`,
        subtitleAr: `${ev.periodLabel} · ${ev.snapshot.positionTitleAr || ev.snapshot.positionTitle}`,
        employeeId: ev.employeeId,
        employeeName: ev.snapshot.employeeName,
        departmentId: ev.departmentId,
        departmentName: deptName,
        priority: overdue ? 'urgent' : 'high',
        dueDate: ev.dueDate,
        isOverdue: overdue,
        workflowStatus: ev.status,
        targetModule: 'performance-evaluations',
        permittedActions: ['open_module'],
        requiresFullScoringInModule: true,
        sourceCollection: 'evaluations',
        isDemo: ev.isDemo,
      });
    }

    // HR final approval
    if (isAdminOrHr && ev.status === 'manager_submitted') {
      items.push({
        id: `inbox_eval_hr_${ev.id}`,
        itemType: 'evaluation_hr_approval',
        entityType: 'evaluation',
        entityId: ev.id,
        title: `HR Calibration & Approval: ${ev.snapshot.employeeName}`,
        titleAr: `اعتماد الموارد البشرية للتقييم: ${ev.snapshot.employeeNameAr || ev.snapshot.employeeName}`,
        subtitle: `${ev.periodLabel} · Score ${ev.calculatedScore ?? 'Pending'} (${ev.gradeLabel || 'Submitted'})`,
        subtitleAr: `${ev.periodLabel} · الدرجة ${ev.calculatedScore ?? 'قيد المراجعة'} (${ev.gradeLabelAr || ev.gradeLabel || 'مرفوع'})`,
        employeeId: ev.employeeId,
        employeeName: ev.snapshot.employeeName,
        departmentId: ev.departmentId,
        departmentName: deptName,
        priority: overdue ? 'urgent' : 'high',
        dueDate: ev.dueDate,
        isOverdue: overdue,
        workflowStatus: ev.status,
        targetModule: 'performance-evaluations',
        permittedActions: ['approve', 'return', 'open_module'],
        requiresFullScoringInModule: false,
        sourceCollection: 'evaluations',
        isDemo: ev.isDemo,
      });
    }
  });

  // 2. IDPs awaiting approval + employee acknowledgment
  idps.forEach((plan) => {
    const emp = empMap.get(plan.employeeId);
    const deptName = deptMap.get(plan.departmentId)?.name || '';
    const overdue = checkOverdue(plan.targetCompletionDate);

    if (plan.approvalStatus === 'pending_approval' && canManageRecord(plan)) {
      items.push({
        id: `inbox_idp_${plan.id}`,
        itemType: 'idp_approval',
        entityType: 'developmentPlan',
        entityId: plan.id,
        title: `IDP Approval: ${plan.title}`,
        titleAr: `اعتماد خطة تطوير: ${plan.titleAr || plan.title}`,
        subtitle: `${emp?.fullName || plan.employeeId} · ${plan.activities.length} activities`,
        subtitleAr: `${emp?.fullNameAr || emp?.fullName || plan.employeeId} · ${plan.activities.length} أنشطة`,
        employeeId: plan.employeeId,
        employeeName: emp?.fullName,
        departmentId: plan.departmentId,
        departmentName: deptName,
        priority: overdue ? 'urgent' : 'high',
        dueDate: plan.targetCompletionDate,
        isOverdue: overdue,
        workflowStatus: plan.approvalStatus,
        targetModule: 'development-training',
        permittedActions: ['approve', 'return', 'open_module'],
        requiresFullScoringInModule: false,
        sourceCollection: 'developmentPlans',
        isDemo: plan.isDemo,
      });
    }

    if (
      plan.linkedEmployeeUserId === uid &&
      plan.approvalStatus === 'approved' &&
      !plan.acknowledgedAt
    ) {
      items.push({
        id: `inbox_ack_idp_${plan.id}`,
        itemType: 'employee_acknowledgment',
        entityType: 'developmentPlan',
        entityId: plan.id,
        title: `Acknowledge Development Plan: ${plan.title}`,
        titleAr: `تأكيد الاطلاع على خطة التطوير: ${plan.titleAr || plan.title}`,
        subtitle: `${plan.positionTitle} · Target ${plan.targetCompletionDate}`,
        subtitleAr: `${plan.positionTitle} · التاريخ المستهدف ${plan.targetCompletionDate}`,
        employeeId: plan.employeeId,
        employeeName: emp?.fullName,
        departmentId: plan.departmentId,
        departmentName: deptName,
        priority: 'medium',
        dueDate: plan.targetCompletionDate,
        isOverdue: overdue,
        workflowStatus: 'awaiting_acknowledgment',
        targetModule: 'development-training',
        permittedActions: ['approve', 'open_module'],
        requiresFullScoringInModule: false,
        sourceCollection: 'developmentPlans',
        isDemo: plan.isDemo,
      });
    }
  });

  // 3. Training certificates awaiting verification
  enrollments.forEach((enr) => {
    if (enr.verificationStatus !== 'pending_verification') return;
    if (!canManageRecord(enr)) return;
    const emp = empMap.get(enr.employeeId);
    const deptName = deptMap.get(enr.departmentId)?.name || '';
    items.push({
      id: `inbox_cert_${enr.id}`,
      itemType: 'certificate_verification',
      entityType: 'trainingEnrollment',
      entityId: enr.id,
      title: `Verify Certificate: ${enr.courseTitle}`,
      titleAr: `التحقق من شهادة التدريب: ${enr.courseTitleAr || enr.courseTitle}`,
      subtitle: `${emp?.fullName || enr.employeeId} · ${enr.certificateFileName || 'Certificate attached'}`,
      subtitleAr: `${emp?.fullNameAr || emp?.fullName || enr.employeeId} · ${enr.certificateFileName || 'شهادة مرفقة'}`,
      employeeId: enr.employeeId,
      employeeName: emp?.fullName,
      departmentId: enr.departmentId,
      departmentName: deptName,
      priority: checkOverdue(enr.dueDate) ? 'high' : 'medium',
      dueDate: enr.dueDate,
      isOverdue: checkOverdue(enr.dueDate),
      workflowStatus: enr.verificationStatus,
      targetModule: 'development-training',
      permittedActions: ['approve', 'reject', 'open_module'],
      requiresFullScoringInModule: false,
      sourceCollection: 'trainingEnrollments',
      isDemo: enr.isDemo,
    });
  });

  // 4. Objective Task completion approvals
  tasks.forEach((task) => {
    if (task.completionApprovalStatus !== 'pending') return;
    if (!canManageRecord(task)) return;
    const emp = empMap.get(task.employeeId);
    const deptName = task.departmentId ? deptMap.get(task.departmentId)?.name || '' : '';
    const overdue = checkOverdue(task.dueDate);
    items.push({
      id: `inbox_task_${task.id}`,
      itemType: 'task_completion_approval',
      entityType: 'objectiveTask',
      entityId: task.id,
      title: `Task Completion Approval: ${task.title}`,
      titleAr: `اعتماد إنجاز المهمة: ${task.titleAr || task.title}`,
      subtitle: `${emp?.fullName || task.employeeId} · ${task.completionPercent}% complete`,
      subtitleAr: `${emp?.fullNameAr || emp?.fullName || task.employeeId} · إنجاز ${task.completionPercent}%`,
      employeeId: task.employeeId,
      employeeName: emp?.fullName,
      departmentId: task.departmentId,
      departmentName: deptName,
      priority: overdue ? 'urgent' : 'high',
      dueDate: task.dueDate,
      isOverdue: overdue,
      workflowStatus: 'pending_approval',
      targetModule: 'kpis-objectives',
      permittedActions: ['approve', 'return', 'open_module'],
      requiresFullScoringInModule: false,
      sourceCollection: 'objectiveTasks',
      isDemo: task.isDemo,
    });
  });

  // 5. KPI measurements pending review
  kpis.forEach((kpi) => {
    if (kpi.status !== 'pending_review') return;
    if (!canManageRecord(kpi)) return;
    const emp = empMap.get(kpi.employeeId);
    const deptName = deptMap.get(kpi.departmentId)?.name || '';
    items.push({
      id: `inbox_kpi_${kpi.id}`,
      itemType: 'kpi_review',
      entityType: 'kpiMeasurement',
      entityId: kpi.id,
      title: `KPI Verification: ${kpi.kpiName}`,
      titleAr: `مراجعة قياس المؤشر: ${kpi.kpiNameAr || kpi.kpiName}`,
      subtitle: `${emp?.fullName || kpi.employeeId} · Actual ${kpi.actualValue ?? '—'} / Target ${kpi.targetValue} ${kpi.unit}`,
      subtitleAr: `${emp?.fullNameAr || emp?.fullName || kpi.employeeId} · الفعلي ${kpi.actualValue ?? '—'} / المستهدف ${kpi.targetValue} ${kpi.unit}`,
      employeeId: kpi.employeeId,
      employeeName: emp?.fullName,
      departmentId: kpi.departmentId,
      departmentName: deptName,
      priority: checkOverdue(kpi.periodEndDate) ? 'high' : 'medium',
      dueDate: kpi.periodEndDate,
      isOverdue: checkOverdue(kpi.periodEndDate),
      workflowStatus: kpi.status,
      targetModule: 'kpis-objectives',
      permittedActions: ['approve', 'reject', 'open_module'],
      requiresFullScoringInModule: false,
      sourceCollection: 'kpiMeasurements',
      isDemo: kpi.isDemo,
    });
  });

  // 6. Check-in employee acknowledgments
  checkIns.forEach((ci) => {
    if (ci.status === 'completed' && !ci.acknowledgedAt && ci.linkedEmployeeUserId === uid) {
      const deptName = deptMap.get(ci.departmentId)?.name || '';
      items.push({
        id: `inbox_ci_${ci.id}`,
        itemType: 'employee_acknowledgment',
        entityType: 'checkIn',
        entityId: ci.id,
        title: `Acknowledge Check-in (${ci.scheduledDate})`,
        titleAr: `تأكيد جلسة المتابعة (${ci.scheduledDate})`,
        subtitle: `${ci.managerName || 'Manager'} · ${deptName}`,
        subtitleAr: `${ci.managerName || 'المدير'} · ${deptName}`,
        employeeId: ci.employeeId,
        departmentId: ci.departmentId,
        departmentName: deptName,
        priority: 'medium',
        dueDate: ci.scheduledDate,
        isOverdue: false,
        workflowStatus: 'awaiting_acknowledgment',
        targetModule: 'kpis-objectives',
        permittedActions: ['approve', 'open_module'],
        requiresFullScoringInModule: false,
        sourceCollection: 'checkIns',
        isDemo: ci.isDemo,
      });
    }
  });

  // 7. Nine-Box Talent approvals (HR / Owner / Super Admin ONLY)
  if (isAdminOrHr) {
    talentAssessments
      .filter((a) => a.approvalStatus === 'pending_hr_approval')
      .forEach((a) => {
        const deptName = deptMap.get(a.departmentId)?.name || a.evidenceSnapshot.departmentName;
        items.push({
          id: `inbox_ninebox_${a.id}`,
          itemType: 'nine_box_approval',
          entityType: 'talentAssessment',
          entityId: a.id,
          title: `Nine-Box Classification Approval: ${a.evidenceSnapshot.employeeName}`,
          titleAr: `اعتماد تصنيف الموهبة: ${a.evidenceSnapshot.employeeNameAr || a.evidenceSnapshot.employeeName}`,
          subtitle: `${a.periodLabel} · ${a.finalBoxKey.replace(/_/g, ' ')}`,
          subtitleAr: `${a.periodLabel} · ${a.finalBoxKey.replace(/_/g, ' ')}`,
          employeeId: a.employeeId,
          employeeName: a.evidenceSnapshot.employeeName,
          departmentId: a.departmentId,
          departmentName: deptName,
          priority: 'medium',
          isOverdue: false,
          workflowStatus: a.approvalStatus,
          targetModule: 'talent-intelligence',
          permittedActions: ['approve', 'reject', 'open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'talentAssessments',
          isDemo: a.isDemo,
        });
      });
  }

  // 8. Succession plan reviews (HR / Owner / Super Admin / scoped Dept Manager ONLY)
  if (isAdminOrHr || isDeptMgr) {
    successionPlans
      .filter((sp) => {
        if (isDeptMgr && managedDeptIds.size > 0 && !managedDeptIds.has(sp.departmentId)) {
          return false;
        }
        const daysSince = sp.lastReviewedAt
          ? Math.abs(diffDaysFromToday(sp.lastReviewedAt.slice(0, 10), today) || 0)
          : 999;
        return sp.coverageStatus === 'no_identified_successor' || daysSince >= 90;
      })
      .forEach((sp) => {
        const deptName = deptMap.get(sp.departmentId)?.name || '';
        items.push({
          id: `inbox_succ_${sp.id}`,
          itemType: 'succession_review',
          entityType: 'successionPlan',
          entityId: sp.id,
          title:
            sp.coverageStatus === 'no_identified_successor'
              ? `Succession Gap Review: ${sp.positionTitle}`
              : `Scheduled Succession Review: ${sp.positionTitle}`,
          titleAr:
            sp.coverageStatus === 'no_identified_successor'
              ? `مراجعة فجوة تعاقب وظيفي: ${sp.positionTitleAr || sp.positionTitle}`
              : `مراجعة دورية للتعاقب الوظيفي: ${sp.positionTitleAr || sp.positionTitle}`,
          subtitle: `${deptName} · ${sp.successors.length} successor candidate(s)`,
          subtitleAr: `${deptName} · ${sp.successors.length} مرشح تعاقب`,
          departmentId: sp.departmentId,
          departmentName: deptName,
          priority: sp.coverageStatus === 'no_identified_successor' ? 'urgent' : 'medium',
          isOverdue: sp.coverageStatus === 'no_identified_successor',
          workflowStatus: sp.coverageStatus,
          targetModule: 'talent-intelligence',
          permittedActions: ['approve', 'open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'successionPlans',
          isDemo: sp.isDemo,
        });
      });
  }

  return items.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
  });
}

/**
 * Computes exact factual metrics for Daily, Weekly, Monthly, or Quarterly Management Briefings.
 * AI never alters these computed numbers.
 */
export function computeManagementBriefingMetrics(params: {
  cadence: BriefingCadence;
  periodStart: string;
  periodEnd: string;
  departmentId?: string;
  todayIso?: string;
  locale: Locale;
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  idps: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  enrollments: TrainingEnrollment[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  inboxItems: ApprovalInboxItem[];
}): {
  snapshot: ManagementBriefingMetricsSnapshot;
  dataSourcesUsed: string[];
  defaultTitle: string;
  defaultTitleAr: string;
  defaultNarrative: string;
  defaultNarrativeAr: string;
} {
  const today = (params.todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const deptFilter = params.departmentId && params.departmentId !== 'all' ? params.departmentId : '';
  const matchDept = (dId?: string) => !deptFilter || dId === deptFilter;

  const scopedDepts = params.departments.filter((d) => matchDept(d.id));
  const scopedEmps = params.employees.filter((e) => matchDept(e.departmentId));
  const scopedPos = params.positions.filter((p) => matchDept(p.departmentId));
  const scopedEvals = params.evaluations.filter((e) => matchDept(e.departmentId));
  const scopedObjs = params.objectives.filter((o) => !o.departmentId || matchDept(o.departmentId));
  const scopedTasks = params.tasks.filter((t) => !t.departmentId || matchDept(t.departmentId));
  const scopedIdps = params.idps.filter((p) => matchDept(p.departmentId));
  const scopedEnrollments = params.enrollments.filter((e) => matchDept(e.departmentId));
  const scopedSuccession = params.successionPlans.filter((sp) => matchDept(sp.departmentId));
  const scopedRetention = params.retentionRecords.filter((r) => matchDept(r.departmentId));
  const scopedInbox = params.inboxItems.filter((i) => !i.departmentId || matchDept(i.departmentId));

  const completedEvaluationsCount = scopedEvals.filter((e) =>
    ['approved', 'closed'].includes(e.status),
  ).length;
  const overdueEvaluationsCount = scopedEvals.filter((e) => {
    if (['approved', 'closed'].includes(e.status)) return false;
    const d = diffDaysFromToday(e.dueDate, today);
    return d !== null && d < 0;
  }).length;

  const activeObjs = scopedObjs.filter((o) => o.status !== 'cancelled');
  const avgObjectiveProgressPercent =
    activeObjs.length > 0
      ? Math.round(activeObjs.reduce((s, o) => s + (o.progressPercent || 0), 0) / activeObjs.length)
      : 0;
  const overdueObjectivesCount = activeObjs.filter((o) => {
    if (o.status === 'completed') return false;
    const d = diffDaysFromToday(o.dueDate, today);
    return d !== null && d < 0;
  }).length;

  const completedTasksCount = scopedTasks.filter((t) => t.status === 'completed').length;
  const overdueTasksCount = scopedTasks.filter((t) => {
    if (t.status === 'completed' || t.status === 'cancelled') return false;
    const d = diffDaysFromToday(t.dueDate, today);
    return d !== null && d < 0;
  }).length;

  const avgIdpProgressPercent =
    scopedIdps.length > 0
      ? Math.round(scopedIdps.reduce((s, p) => s + (p.progressPercent || 0), 0) / scopedIdps.length)
      : 0;

  const activeEnrollments = scopedEnrollments.filter((e) => e.status !== 'cancelled');
  const completedEnrollments = activeEnrollments.filter((e) => e.status === 'completed').length;
  const trainingCompletionRatePercent =
    activeEnrollments.length > 0 ? Math.round((completedEnrollments / activeEnrollments.length) * 100) : 0;
  const pendingCertificatesCount = scopedEnrollments.filter(
    (e) => e.verificationStatus === 'pending_verification',
  ).length;

  const capMap = computeWorkforceCapabilityMap({
    employees: scopedEmps,
    departments: scopedDepts,
    positions: scopedPos,
    trainingCatalog: params.trainingCatalog,
    locale: params.locale,
  });

  const retSummary = computeRetentionIntelligence({
    employees: scopedEmps,
    departments: scopedDepts,
    retentionRecords: scopedRetention,
    successionPlans: scopedSuccession,
    enrollments: scopedEnrollments,
    idps: scopedIdps,
    locale: params.locale,
  });

  const criticalPositionsTotal = scopedSuccession.length;
  const criticalPositionsWithoutSuccessor = scopedSuccession.filter(
    (sp) => sp.coverageStatus === 'no_identified_successor',
  ).length;

  const attentionAreas: ManagementBriefingMetricsSnapshot['attentionAreas'] = [];
  if (overdueEvaluationsCount > 0) {
    attentionAreas.push({
      title: `${overdueEvaluationsCount} Overdue Evaluation(s)`,
      titleAr: `${overdueEvaluationsCount} تقييم متأخر`,
      severity: 'high',
      detail: 'Follow up with assigned employees and evaluators to prevent cycle delay.',
      detailAr: 'يرجى متابعة الموظفين والمقيمين لتفادي تأخير دورة التقييم.',
      targetModule: 'performance-evaluations',
    });
  }
  if (scopedInbox.length > 0) {
    attentionAreas.push({
      title: `${scopedInbox.length} Pending Approval & Inbox Action(s)`,
      titleAr: `${scopedInbox.length} إجراء واعتماد معلق في الصندوق`,
      severity: scopedInbox.some((i) => i.isOverdue) ? 'high' : 'moderate',
      detail: 'Pending evaluations, IDPs, task completions, or certificate verifications await review.',
      detailAr: 'توجد تقييمات أو خطط تطوير أو شهادات أو مهام بانتظار الاعتماد.',
      targetModule: 'approval-inbox',
    });
  }
  if (overdueTasksCount > 0 || overdueObjectivesCount > 0) {
    attentionAreas.push({
      title: `${overdueObjectivesCount} Overdue Objective(s) · ${overdueTasksCount} Delayed Task(s)`,
      titleAr: `${overdueObjectivesCount} هدف متأخر · ${overdueTasksCount} مهمة متأخرة`,
      severity: 'high',
      detail: 'Conduct manager check-ins on blocked or delayed milestones.',
      detailAr: 'يوصى بعقد جلسات متابعة لمعالجة العوائق في الأهداف والمهام المتأخرة.',
      targetModule: 'kpis-objectives',
    });
  }
  if (criticalPositionsWithoutSuccessor > 0) {
    attentionAreas.push({
      title: `${criticalPositionsWithoutSuccessor} Critical Role(s) Without Successor`,
      titleAr: `${criticalPositionsWithoutSuccessor} وظيفة حرجة بدون خليفة`,
      severity: 'high',
      detail: 'Identify development candidates and link Individual Development Plans.',
      detailAr: 'يرجى ترشيح كفاءات وربطها بخطط تطوير فردية لتغطية المناصب الحرجة.',
      targetModule: 'talent-intelligence',
    });
  }

  const snapshot: ManagementBriefingMetricsSnapshot = {
    completedEvaluationsCount,
    overdueEvaluationsCount,
    pendingApprovalsCount: scopedInbox.length,
    objectivesTotal: activeObjs.length,
    avgObjectiveProgressPercent,
    overdueObjectivesCount,
    completedTasksCount,
    overdueTasksCount,
    idpsTotal: scopedIdps.length,
    avgIdpProgressPercent,
    trainingCompletionRatePercent,
    pendingCertificatesCount,
    competencyCoveragePercent: capMap.overallCompetencyCoveragePercent,
    topCapabilityShortages: capMap.criticalShortages.slice(0, 5).map((s) => s.skill),
    organizationTurnoverRate: retSummary.organizationTurnoverRate,
    retentionSuppressedDepartmentsCount: retSummary.departmentStats.filter((d) => d.suppressedForPrivacy).length,
    criticalPositionsTotal,
    criticalPositionsWithoutSuccessor,
    attentionAreas,
  };

  const deptLabel = deptFilter
    ? params.departments.find((d) => d.id === deptFilter)?.name || deptFilter
    : 'All Authorized Departments';
  const deptLabelAr = deptFilter
    ? params.departments.find((d) => d.id === deptFilter)?.nameAr || deptLabel
    : 'جميع الإدارات المصرح بها';

  const cadenceEn: Record<BriefingCadence, string> = {
    daily: 'Daily HR Operations Summary',
    weekly: 'Weekly HR & Performance Summary',
    monthly: 'Monthly Workforce Performance Summary',
    quarterly: 'Quarterly Talent & Development Briefing',
  };
  const cadenceAr: Record<BriefingCadence, string> = {
    daily: 'الموجز اليومي لعمليات الموارد البشرية',
    weekly: 'الموجز الأسبوعي للموارد البشرية والأداء',
    monthly: 'الملخص الشهري لأداء القوى العاملة',
    quarterly: 'الموجز الربع سنوي للمواهب والتطوير',
  };

  const defaultTitle = `${cadenceEn[params.cadence]} — ${deptLabel}`;
  const defaultTitleAr = `${cadenceAr[params.cadence]} — ${deptLabelAr}`;

  const defaultNarrative = [
    `Reporting Window: ${params.periodStart} to ${params.periodEnd} (${deptLabel}).`,
    `• Operations & Approvals: ${completedEvaluationsCount} completed evaluation(s), ${overdueEvaluationsCount} overdue evaluation(s), and ${scopedInbox.length} pending approval/inbox item(s).`,
    `• Objectives & Execution: ${activeObjs.length} active objective(s) averaging ${avgObjectiveProgressPercent}% progress (${overdueObjectivesCount} overdue); ${completedTasksCount} completed task(s) and ${overdueTasksCount} delayed task(s).`,
    `• Learning & Capability: ${scopedIdps.length} IDP(s) averaging ${avgIdpProgressPercent}% progress, ${trainingCompletionRatePercent}% training completion, ${pendingCertificatesCount} certificate(s) awaiting verification, and ${capMap.overallCompetencyCoveragePercent}% competency coverage.`,
    `• Succession & Retention: ${criticalPositionsTotal} critical position(s) tracked (${criticalPositionsWithoutSuccessor} without an identified successor); organization turnover rate is ${retSummary.organizationTurnoverRate !== null ? `${retSummary.organizationTurnoverRate}%` : 'suppressed or insufficient data'}.`,
  ].join('\n');

  const defaultNarrativeAr = [
    `فترة التقرير: ${params.periodStart} إلى ${params.periodEnd} (${deptLabelAr}).`,
    `• العمليات والاعتمادات: ${completedEvaluationsCount} تقييم مكتمل، ${overdueEvaluationsCount} تقييم متأخر، و${scopedInbox.length} عنصر بانتظار المراجعة والاعتماد.`,
    `• الأهداف والتنفيذ: ${activeObjs.length} هدف نشط بمتوسط إنجاز ${avgObjectiveProgressPercent}% (${overdueObjectivesCount} متأخر)، و${completedTasksCount} مهمة مكتملة مقابل ${overdueTasksCount} مهمة متأخرة.`,
    `• التعلم والقدرات: ${scopedIdps.length} خطة تطوير فردية بمتوسط إنجاز ${avgIdpProgressPercent}%، ونسبة إتمام تدريب ${trainingCompletionRatePercent}%، و${pendingCertificatesCount} شهادة بانتظار التحقق، وتغطية كفاءات ${capMap.overallCompetencyCoveragePercent}%.`,
    `• التعاقب والاحتفاظ: ${criticalPositionsTotal} وظيفة حرجة (${criticalPositionsWithoutSuccessor} بدون خليفة محدد)، ومعدل الدوران المؤسسي ${retSummary.organizationTurnoverRate !== null ? `${retSummary.organizationTurnoverRate}%` : 'محجوب للخصوصية أو لعدم كفاية البيانات'}.`,
  ].join('\n');

  const dataSourcesUsed = [
    'Evaluations & Cycles',
    'Objectives, Tasks & KPIs',
    'IDPs & Training Enrollments',
    'Position Competency Map',
    'Succession Plans & Retention Aggregations (Cohort >= 3)',
  ];

  return {
    snapshot,
    dataSourcesUsed,
    defaultTitle,
    defaultTitleAr,
    defaultNarrative,
    defaultNarrativeAr,
  };
}

/**
 * Generates strictly isolated fictional Demo Mode records for Phase 3.5.
 * Never written to Firestore.
 */
export function buildDemoPhase35Data(params: {
  companyId: string;
  uid: string;
  role: Role;
  departments: Department[];
  employees: Employee[];
}): {
  notifications: CompanyNotification[];
  inboxItems: ApprovalInboxItem[];
  workflowEvents: WorkflowEventRecord[];
  briefings: ManagementBriefing[];
} {
  const today = new Date().toISOString().slice(0, 10);
  const dept = params.departments[0];
  const deptId = dept?.id || 'demo_dept_ops';
  const deptName = dept?.name || 'Operations';
  const emp = params.employees[0];
  const empName = emp?.fullName || 'Layla Al-Mansoor';
  const empNameAr = emp?.fullNameAr || 'ليلى المنصور';

  const notifications: CompanyNotification[] = [
    {
      id: 'demo_notif_eval_overdue',
      companyId: params.companyId,
      recipientUid: params.uid,
      title: `Overdue Evaluation Reminder: ${empName}`,
      titleAr: `تذكير تقييم متأخر: ${empNameAr}`,
      body: 'Q4 Annual Evaluation manager review passed its scheduled deadline. Open the Approval Inbox to review.',
      bodyAr: 'تجاوزت مراجعة المدير للتقييم السنوي الموعد المحدد. افتح صندوق الاعتمادات للمتابعة.',
      category: 'evaluations',
      priority: 'urgent',
      relatedEntityType: 'evaluation',
      relatedEntityId: 'demo_eval_1',
      targetModule: 'approval-inbox',
      read: false,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
    {
      id: 'demo_notif_idp_pending',
      companyId: params.companyId,
      recipientUid: params.uid,
      title: 'IDP Awaiting Approval: Cloud Architecture Readiness',
      titleAr: 'خطة تطوير بانتظار الاعتماد: جاهزية هندسة السحابة',
      body: 'Individual Development Plan submitted with 3 structured skill-closing activities.',
      bodyAr: 'تم رفع خطة تطوير فردية تتضمن 3 أنشطة تدريبية لمعالجة فجوات المهارات.',
      category: 'learning_development',
      priority: 'high',
      relatedEntityType: 'developmentPlan',
      relatedEntityId: 'demo_idp_1',
      targetModule: 'approval-inbox',
      read: false,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
    {
      id: 'demo_notif_training_due',
      companyId: params.companyId,
      recipientUid: params.uid,
      title: 'Training Deadline Approaching: ISO Safety Compliance',
      titleAr: 'اقتراب موعد إنهاء التدريب: الامتثال للسلامة ISO',
      body: 'Scheduled completion is due in 3 days (70% complete).',
      bodyAr: 'الموعد المحدد للإتمام خلال 3 أيام (الإنجاز الحالي 70%).',
      category: 'learning_development',
      priority: 'medium',
      relatedEntityType: 'trainingEnrollment',
      relatedEntityId: 'demo_enr_1',
      targetModule: 'development-training',
      read: true,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
  ];

  const isEmployee = params.role === 'employee';
  const isAdminHr = ['super_admin', 'company_owner', 'hr_manager'].includes(params.role);

  const inboxItems: ApprovalInboxItem[] = isEmployee
    ? [
        {
          id: 'demo_inbox_emp_ack',
          itemType: 'employee_acknowledgment',
          entityType: 'developmentPlan',
          entityId: 'demo_idp_self',
          title: 'Acknowledge Your Approved Q4 Development Plan',
          titleAr: 'تأكيد الاطلاع على خطة التطوير المعتمدة',
          subtitle: `${deptName} · 3 assigned learning activities`,
          subtitleAr: `${deptName} · 3 أنشطة تطويرية مسندة`,
          departmentId: deptId,
          departmentName: deptName,
          priority: 'high',
          dueDate: today,
          isOverdue: false,
          workflowStatus: 'awaiting_acknowledgment',
          targetModule: 'development-training',
          permittedActions: ['open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'developmentPlans',
          isDemo: true,
        },
      ]
    : [
        ...(isAdminHr
          ? [
              {
                id: 'demo_inbox_hr_eval',
                itemType: 'evaluation_hr_approval' as const,
                entityType: 'evaluation',
                entityId: 'demo_eval_hr_1',
                title: `HR Calibration & Approval: ${empName}`,
                titleAr: `اعتماد الموارد البشرية للتقييم: ${empNameAr}`,
                subtitle: `Q4 2026 · Score 91 (Exceeds Expectations)`,
                subtitleAr: `الربع الرابع 2026 · الدرجة 91 (يتجاوز التوقعات)`,
                departmentId: deptId,
                departmentName: deptName,
                priority: 'urgent' as const,
                dueDate: today,
                isOverdue: true,
                workflowStatus: 'manager_submitted',
                targetModule: 'performance-evaluations' as const,
                permittedActions: ['open_module' as const],
                requiresFullScoringInModule: false,
                sourceCollection: 'evaluations',
                isDemo: true,
              },
            ]
          : []),
        {
          id: 'demo_inbox_idp_1',
          itemType: 'idp_approval',
          entityType: 'developmentPlan',
          entityId: 'demo_idp_1',
          title: `IDP Approval: ${empName} — Leadership Readiness`,
          titleAr: `اعتماد خطة تطوير: ${empNameAr} — الجاهزية القيادية`,
          subtitle: `${deptName} · 3 structured activities`,
          subtitleAr: `${deptName} · 3 أنشطة تطويرية`,
          departmentId: deptId,
          departmentName: deptName,
          priority: 'high',
          dueDate: today,
          isOverdue: false,
          workflowStatus: 'pending_approval',
          targetModule: 'development-training',
          permittedActions: ['open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'developmentPlans',
          isDemo: true,
        },
        {
          id: 'demo_inbox_task_1',
          itemType: 'task_completion_approval',
          entityType: 'objectiveTask',
          entityId: 'demo_task_1',
          title: 'Milestone Approval: Quarterly Quality Audit Pack',
          titleAr: 'اعتماد إنجاز معلم: حزمة تدقيق الجودة الربع سنوي',
          subtitle: `${deptName} · 100% submitted with evidence`,
          subtitleAr: `${deptName} · مكتمل 100% مع مستند الإثبات`,
          departmentId: deptId,
          departmentName: deptName,
          priority: 'high',
          dueDate: today,
          isOverdue: true,
          workflowStatus: 'pending_approval',
          targetModule: 'kpis-objectives',
          permittedActions: ['open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'objectiveTasks',
          isDemo: true,
        },
        {
          id: 'demo_inbox_cert_1',
          itemType: 'certificate_verification',
          entityType: 'trainingEnrollment',
          entityId: 'demo_cert_1',
          title: 'Verify Certificate: Project Management Professional',
          titleAr: 'التحقق من شهادة: إدارة المشاريع الاحترافية',
          subtitle: `${empName} · Certificate PDF attached`,
          subtitleAr: `${empNameAr} · شهادة PDF مرفقة`,
          departmentId: deptId,
          departmentName: deptName,
          priority: 'medium',
          dueDate: today,
          isOverdue: false,
          workflowStatus: 'pending_verification',
          targetModule: 'development-training',
          permittedActions: ['open_module'],
          requiresFullScoringInModule: false,
          sourceCollection: 'trainingEnrollments',
          isDemo: true,
        },
      ];

  const workflowEvents: WorkflowEventRecord[] = [
    {
      id: 'demo_wf_1',
      companyId: params.companyId,
      eventKey: `evaluation_overdue__demo__${today}`,
      eventType: 'evaluation_overdue',
      category: 'evaluations',
      priority: 'urgent',
      status: 'notified',
      title: `Evaluation Overdue: ${empName}`,
      titleAr: `تقييم متأخر: ${empNameAr}`,
      summary: 'Pending manager review beyond deadline.',
      summaryAr: 'بانتظار مراجعة المدير بعد الموعد النهائي.',
      entityType: 'evaluation',
      entityId: 'demo_eval_1',
      departmentId: deptId,
      recipientUids: [params.uid],
      targetModule: 'approval-inbox',
      dueDate: today,
      triggerDate: today,
      triggeredByUid: params.uid,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
    {
      id: 'demo_wf_2',
      companyId: params.companyId,
      eventKey: `critical_position_no_successor__demo__${today}`,
      eventType: 'critical_position_no_successor',
      category: 'talent_succession',
      priority: 'urgent',
      status: 'triggered',
      title: 'Critical Position Gap: Plant Operations Director',
      titleAr: 'وظيفة حرجة بدون خليفة: مدير عمليات المصنع',
      summary: 'Mission-critical role currently has 0 identified succession candidates.',
      summaryAr: 'الوظيفة الحرجة لا تضم مرشحين محددين للتعاقب حالياً.',
      entityType: 'successionPlan',
      entityId: 'demo_succ_1',
      departmentId: deptId,
      recipientUids: [params.uid],
      targetModule: 'talent-intelligence',
      triggerDate: today,
      triggeredByUid: params.uid,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
  ];

  const briefings: ManagementBriefing[] = [
    {
      id: 'demo_briefing_weekly',
      companyId: params.companyId,
      cadence: 'weekly',
      periodLabel: `Week of ${today} (DEMO)`,
      periodStart: today,
      periodEnd: today,
      title: 'Weekly HR & Operations Summary — All Departments (DEMO)',
      titleAr: 'الموجز الأسبوعي للموارد البشرية والعمليات — جميع الإدارات (تجريبي)',
      executiveNarrative:
        'DEMO Summary: 14 evaluations approved, 2 evaluations overdue requiring manager action, 4 pending approvals in the Management Inbox, 78% average objective completion, and 1 critical role requiring succession candidate assignment.',
      executiveNarrativeAr:
        'ملخص تجريبي: 14 تقييماً معتمداً، تقييمان متأخران يتطلبان متابعة المدير، 4 اعتمادات معلقة في الصندوق الموحد، 78% متوسط إنجاز الأهداف، ووظيفة حرجة واحدة تتطلب تحديد مرشح تعاقب.',
      metricsSnapshot: {
        completedEvaluationsCount: 14,
        overdueEvaluationsCount: 2,
        pendingApprovalsCount: 4,
        objectivesTotal: 18,
        avgObjectiveProgressPercent: 78,
        overdueObjectivesCount: 1,
        completedTasksCount: 34,
        overdueTasksCount: 3,
        idpsTotal: 11,
        avgIdpProgressPercent: 64,
        trainingCompletionRatePercent: 81,
        pendingCertificatesCount: 2,
        competencyCoveragePercent: 79,
        topCapabilityShortages: ['Data Governance', 'Six Sigma', 'Executive Coaching'],
        organizationTurnoverRate: 6.4,
        retentionSuppressedDepartmentsCount: 1,
        criticalPositionsTotal: 5,
        criticalPositionsWithoutSuccessor: 1,
        attentionAreas: [
          {
            title: '2 Overdue Evaluation(s)',
            titleAr: 'تقييمان متأخران',
            severity: 'high',
            detail: 'Follow up on manager reviews past target deadline.',
            detailAr: 'متابعة تقييمات المدير المتجاوزة للموعد النهائي.',
            targetModule: 'performance-evaluations',
          },
          {
            title: '1 Critical Role Without Successor',
            titleAr: 'وظيفة حرجة بدون خليفة',
            severity: 'high',
            detail: 'Assign successor candidate and link IDP.',
            detailAr: 'ترشيح خليفة وربطه بخطة تطوير فردية.',
            targetModule: 'talent-intelligence',
          },
        ],
      },
      dataSourcesUsed: ['Demo Evaluation Records', 'Demo Objectives & Tasks', 'Demo L&D & Succession'],
      status: 'approved',
      aiAssisted: true,
      modelUsed: 'demo-grounded',
      generatedBy: params.uid,
      generatedByName: 'Demo HR Director',
      approvedBy: params.uid,
      approvedByName: 'Demo HR Director',
      approvedAt: today,
      isDemo: true,
      createdAt: today,
      updatedAt: today,
    },
  ];

  return { notifications, inboxItems, workflowEvents, briefings };
}
