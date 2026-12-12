import type {
  Branch,
  ContinuousDashboardMetrics,
  Department,
  Employee,
  EmployeeObjective,
  KpiDirection,
  KpiMeasurementRecord,
  KpiMetricType,
  ManagerCheckIn,
  ObjectiveStatus,
  ObjectiveTask,
  PerformanceTimelineEvent,
  TaskPriority,
  TaskStatus,
} from '@/src/types/domain';

export interface KpiAchievementResult {
  valid: boolean;
  achievementPercent: number | null;
  reason?: string;
}

const VALID_METRIC_TYPES = new Set<KpiMetricType>([
  'numeric',
  'percentage',
  'currency',
  'quantity',
  'time',
  'quality_compliance',
  'qualitative',
]);

/**
 * Pure KPI achievement calculation mirroring `/api/kpi/calculate`.
 * NEVER defaults missing or invalid measurements to 0.
 */
export function calculateKpiAchievement(input: {
  metricType: KpiMetricType | string;
  direction: KpiDirection | string;
  targetValue: number | null | undefined;
  actualValue: number | null | undefined;
  status?: string;
}): KpiAchievementResult {
  if (!VALID_METRIC_TYPES.has(input.metricType as KpiMetricType)) {
    return { valid: false, achievementPercent: null, reason: 'Unsupported KPI metric type.' };
  }
  if (input.direction !== 'higher_is_better' && input.direction !== 'lower_is_better') {
    return { valid: false, achievementPercent: null, reason: 'Unsupported KPI target direction.' };
  }
  if (input.status === 'invalid') {
    return {
      valid: false,
      achievementPercent: null,
      reason: 'Measurement marked invalid and excluded from score calculations.',
    };
  }
  if (
    input.actualValue === null ||
    input.actualValue === undefined ||
    typeof input.actualValue !== 'number' ||
    !Number.isFinite(input.actualValue)
  ) {
    return {
      valid: false,
      achievementPercent: null,
      reason: 'Actual KPI measurement has not been recorded yet.',
    };
  }
  if (
    input.targetValue === null ||
    input.targetValue === undefined ||
    typeof input.targetValue !== 'number' ||
    !Number.isFinite(input.targetValue)
  ) {
    return {
      valid: false,
      achievementPercent: null,
      reason: 'KPI target value must be a valid finite number.',
    };
  }
  if (input.actualValue < 0 || input.targetValue < 0) {
    return {
      valid: false,
      achievementPercent: null,
      reason: 'KPI target and actual values cannot be negative.',
    };
  }

  if (input.metricType === 'qualitative') {
    if (input.actualValue > 100 && input.targetValue <= 100) {
      return {
        valid: false,
        achievementPercent: null,
        reason: 'Qualitative KPI rating must fall within 0–100.',
      };
    }
    if (input.direction === 'lower_is_better') {
      if (input.targetValue === 0) {
        return {
          valid: true,
          achievementPercent: Number(Math.max(0, 100 - input.actualValue).toFixed(2)),
        };
      }
      const pct =
        input.actualValue === 0
          ? 150
          : Math.min(150, Math.max(0, (input.targetValue / input.actualValue) * 100));
      return { valid: true, achievementPercent: Number(pct.toFixed(2)) };
    }
    const baseTarget = input.targetValue > 0 ? input.targetValue : 100;
    const pct = Math.min(150, Math.max(0, (input.actualValue / baseTarget) * 100));
    return { valid: true, achievementPercent: Number(pct.toFixed(2)) };
  }

  if (input.direction === 'lower_is_better') {
    if (input.targetValue === 0) {
      return {
        valid: true,
        achievementPercent:
          input.actualValue === 0
            ? 100
            : Number(Math.max(0, 100 - input.actualValue * 10).toFixed(2)),
      };
    }
    const pct =
      input.actualValue === 0
        ? 150
        : Math.min(150, Math.max(0, (input.targetValue / input.actualValue) * 100));
    return { valid: true, achievementPercent: Number(pct.toFixed(2)) };
  }

  if (input.targetValue <= 0) {
    return {
      valid: false,
      achievementPercent: null,
      reason: 'Higher-is-better KPI target must be greater than zero.',
    };
  }
  const pct = Math.min(150, Math.max(0, (input.actualValue / input.targetValue) * 100));
  return { valid: true, achievementPercent: Number(pct.toFixed(2)) };
}

export function isTaskOverdue(
  task: Pick<ObjectiveTask, 'status' | 'dueDate'>,
  todayIso?: string,
): boolean {
  if (task.status === 'completed' || task.status === 'cancelled') return false;
  if (!task.dueDate) return false;
  const today = todayIso || new Date().toISOString().slice(0, 10);
  return task.dueDate < today;
}

export function isTaskApproachingDeadline(
  task: Pick<ObjectiveTask, 'status' | 'dueDate'>,
  withinDays = 3,
  todayIso?: string,
): boolean {
  if (task.status === 'completed' || task.status === 'cancelled') return false;
  if (!task.dueDate) return false;
  const today = todayIso || new Date().toISOString().slice(0, 10);
  if (task.dueDate < today) return false;
  const diffMs =
    new Date(`${task.dueDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= withinDays;
}

export function computeObjectiveProgressFromTasks(tasks: ObjectiveTask[]): number {
  const activeTasks = tasks.filter((t) => t.status !== 'cancelled');
  if (activeTasks.length === 0) return 0;
  const sum = activeTasks.reduce((acc, t) => acc + (Number(t.completionPercent) || 0), 0);
  return Number((sum / activeTasks.length).toFixed(1));
}

export function computeContinuousDashboardMetrics(params: {
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  departments: Department[];
  branches: Branch[];
  employees: Employee[];
  todayIso?: string;
}): ContinuousDashboardMetrics {
  const today = params.todayIso || new Date().toISOString().slice(0, 10);
  const activeObjectives = params.objectives.filter((o) => o.status !== 'cancelled');
  const completedObjectives = activeObjectives.filter((o) => o.status === 'completed').length;
  const objectiveCompletionRate =
    activeObjectives.length > 0
      ? Number(
          (
            activeObjectives.reduce((acc, o) => acc + (Number(o.progressPercent) || 0), 0) /
            activeObjectives.length
          ).toFixed(1),
        )
      : 0;

  const activeTasks = params.tasks.filter((t) => t.status !== 'cancelled');
  const completedTasks = activeTasks.filter((t) => t.status === 'completed').length;
  const taskCompletionRate =
    activeTasks.length > 0 ? Number(((completedTasks / activeTasks.length) * 100).toFixed(1)) : 0;
  const overdueTasks = activeTasks.filter((t) => isTaskOverdue(t, today)).length;
  const blockedTasks = activeTasks.filter((t) => t.status === 'blocked').length;

  const validKpis = params.kpis.filter(
    (k) =>
      k.calculationValid &&
      k.status !== 'invalid' &&
      k.status !== 'pending_measurement' &&
      typeof k.achievementPercent === 'number' &&
      Number.isFinite(k.achievementPercent),
  );
  const kpiAchievementAvg =
    validKpis.length > 0
      ? Number(
          (
            validKpis.reduce((acc, k) => acc + (k.achievementPercent ?? 0), 0) / validKpis.length
          ).toFixed(1),
        )
      : null;

  const nonCancelledCheckIns = params.checkIns.filter((c) => c.status !== 'cancelled');
  const completedCheckIns = nonCancelledCheckIns.filter(
    (c) => c.status === 'completed' || c.status === 'acknowledged',
  ).length;
  const checkInCompletionRate =
    nonCancelledCheckIns.length > 0
      ? Number(((completedCheckIns / nonCancelledCheckIns.length) * 100).toFixed(1))
      : 0;

  const deptProgress = params.departments
    .filter((d) => d.status !== 'archived')
    .map((dept) => {
      const dObjs = activeObjectives.filter((o) => o.departmentId === dept.id);
      const dTasks = activeTasks.filter((t) => t.departmentId === dept.id);
      const dKpis = validKpis.filter((k) => k.departmentId === dept.id);
      return {
        departmentId: dept.id,
        departmentName: dept.name,
        objectiveCount: dObjs.length,
        avgObjectiveProgress:
          dObjs.length > 0
            ? Number(
                (
                  dObjs.reduce((acc, o) => acc + (Number(o.progressPercent) || 0), 0) / dObjs.length
                ).toFixed(1),
              )
            : 0,
        taskCompletionRate:
          dTasks.length > 0
            ? Number(
                (
                  (dTasks.filter((t) => t.status === 'completed').length / dTasks.length) *
                  100
                ).toFixed(1),
              )
            : 0,
        kpiAvg:
          dKpis.length > 0
            ? Number(
                (
                  dKpis.reduce((acc, k) => acc + (k.achievementPercent ?? 0), 0) / dKpis.length
                ).toFixed(1),
              )
            : null,
        overdueTasks: dTasks.filter((t) => isTaskOverdue(t, today)).length,
      };
    })
    .filter((row) => row.objectiveCount > 0 || row.kpiAvg !== null || row.overdueTasks > 0);

  const branchComparison = params.branches
    .filter((b) => b.status !== 'archived')
    .map((branch) => {
      const bObjs = activeObjectives.filter((o) => o.branchId === branch.id);
      const bKpis = validKpis.filter((k) => k.branchId === branch.id);
      const bCheckIns = nonCancelledCheckIns.filter((c) => c.branchId === branch.id);
      return {
        branchId: branch.id,
        branchName: branch.name,
        objectiveCount: bObjs.length,
        avgObjectiveProgress:
          bObjs.length > 0
            ? Number(
                (
                  bObjs.reduce((acc, o) => acc + (Number(o.progressPercent) || 0), 0) / bObjs.length
                ).toFixed(1),
              )
            : 0,
        kpiAvg:
          bKpis.length > 0
            ? Number(
                (
                  bKpis.reduce((acc, k) => acc + (k.achievementPercent ?? 0), 0) / bKpis.length
                ).toFixed(1),
              )
            : null,
        checkInRate:
          bCheckIns.length > 0
            ? Number(
                (
                  (bCheckIns.filter((c) => c.status === 'completed' || c.status === 'acknowledged')
                    .length /
                    bCheckIns.length) *
                  100
                ).toFixed(1),
              )
            : 0,
      };
    })
    .filter((row) => row.objectiveCount > 0 || row.kpiAvg !== null || row.checkInRate > 0);

  const deptNameMap = new Map(params.departments.map((d) => [d.id, d.name]));
  const empTrends = params.employees
    .filter((e) => e.status === 'active')
    .map((emp) => {
      const eObjs = activeObjectives.filter((o) => o.employeeId === emp.id);
      const eTasks = activeTasks.filter((t) => t.employeeId === emp.id);
      const eKpis = validKpis.filter((k) => k.employeeId === emp.id);
      const eCheckIns = nonCancelledCheckIns.filter(
        (c) => c.employeeId === emp.id && c.status === 'acknowledged',
      );
      return {
        employeeId: emp.id,
        employeeName: emp.fullName,
        departmentName: deptNameMap.get(emp.departmentId) || emp.departmentId,
        objectivesCompleted: eObjs.filter((o) => o.status === 'completed').length,
        totalObjectives: eObjs.length,
        avgObjectiveProgress:
          eObjs.length > 0
            ? Number(
                (
                  eObjs.reduce((acc, o) => acc + (Number(o.progressPercent) || 0), 0) / eObjs.length
                ).toFixed(1),
              )
            : 0,
        kpiAvg:
          eKpis.length > 0
            ? Number(
                (
                  eKpis.reduce((acc, k) => acc + (k.achievementPercent ?? 0), 0) / eKpis.length
                ).toFixed(1),
              )
            : null,
        overdueTasks: eTasks.filter((t) => isTaskOverdue(t, today)).length,
        acknowledgedCheckIns: eCheckIns.length,
      };
    })
    .filter((e) => e.totalObjectives > 0 || e.kpiAvg !== null || e.acknowledgedCheckIns > 0);

  return {
    totalObjectives: activeObjectives.length,
    completedObjectives,
    objectiveCompletionRate,
    totalTasks: activeTasks.length,
    completedTasks,
    taskCompletionRate,
    overdueTasks,
    blockedTasks,
    validKpiCount: validKpis.length,
    kpiAchievementAvg,
    totalCheckIns: nonCancelledCheckIns.length,
    completedCheckIns,
    checkInCompletionRate,
    departmentProgress: deptProgress,
    branchComparison,
    employeeTrends: empTrends,
  };
}

export function getObjectiveStatusTone(status: ObjectiveStatus): string {
  switch (status) {
    case 'completed':
      return 'text-[#168B74] border-[#168B74]/30 bg-[#168B74]/10';
    case 'active':
      return 'text-[#102B46] border-[#102B46]/25 bg-[#102B46]/5';
    case 'at_risk':
      return 'text-amber-800 border-amber-200 bg-amber-50';
    case 'cancelled':
      return 'text-slate-500 border-slate-200 bg-slate-100';
    default:
      return 'text-slate-600 border-slate-200 bg-slate-50';
  }
}

export function getTaskStatusTone(status: TaskStatus): string {
  switch (status) {
    case 'completed':
      return 'text-[#168B74] border-[#168B74]/30 bg-[#168B74]/10';
    case 'in_progress':
      return 'text-[#102B46] border-[#102B46]/25 bg-[#102B46]/5';
    case 'blocked':
      return 'text-red-700 border-red-200 bg-red-50';
    case 'cancelled':
      return 'text-slate-500 border-slate-200 bg-slate-100';
    default:
      return 'text-slate-600 border-slate-200 bg-slate-50';
  }
}

export function getPriorityTone(priority: TaskPriority): string {
  switch (priority) {
    case 'critical':
      return 'text-red-700';
    case 'high':
      return 'text-amber-700';
    case 'medium':
      return 'text-[#102B46]';
    default:
      return 'text-slate-500';
  }
}

export function buildDemoContinuousData(
  companyId: string,
  branches: Branch[],
  departments: Department[],
  employees: Employee[],
): {
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  timeline: PerformanceTimelineEvent[];
} {
  const b0 = branches[0];
  const b1 = branches[1] || b0;
  const d0 = departments[0];
  const d1 = departments[1] || d0;
  const e0 = employees[0];
  const e1 = employees[1] || e0;

  const nowIso = new Date().toISOString();

  const objectives: EmployeeObjective[] = [
    {
      id: 'demo_obj_company_1',
      companyId,
      title: 'Accelerate Enterprise Service Quality & SLA Adherence (DEMO)',
      titleAr: 'تسريع جودة الخدمات المؤسسية والالتزام باتفاقيات الخدمة (تجريبي)',
      description: 'Company-wide strategic goal cascading across operational departments.',
      objectiveType: 'strategic',
      scope: 'company',
      branchId: b0?.id || '',
      managerName: 'Executive Committee',
      startDate: '2026-10-01',
      dueDate: '2026-12-31',
      targetValue: 96,
      targetDisplay: '96% SLA Compliance',
      measurementUnit: '%',
      weight: 40,
      priority: 'critical',
      status: 'active',
      progressPercent: 86,
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_obj_dept_1',
      companyId,
      title: 'Reduce Operational Turnaround Time Across Delivery Units (DEMO)',
      titleAr: 'تقليص زمن الإنجاز التشغيلي عبر وحدات التنفيذ (تجريبي)',
      objectiveType: 'department',
      scope: 'department',
      parentObjectiveId: 'demo_obj_company_1',
      departmentId: d0?.id || 'demo_dept_1',
      branchId: b0?.id || '',
      managerName: d0?.managerName || 'Tariq Al-Harbi',
      startDate: '2026-10-01',
      dueDate: '2026-12-25',
      targetValue: 24,
      targetDisplay: '24 hrs avg turnaround',
      measurementUnit: 'hours',
      weight: 35,
      priority: 'high',
      status: 'active',
      progressPercent: 82,
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_obj_emp_1',
      companyId,
      title: 'Deliver Q4 Client Onboarding Automation Playbook (DEMO)',
      titleAr: 'تسليم دليل أتمتة تأهيل العملاء للربع الرابع (تجريبي)',
      objectiveType: 'individual',
      scope: 'employee',
      parentObjectiveId: 'demo_obj_dept_1',
      departmentId: d0?.id || 'demo_dept_1',
      branchId: b0?.id || '',
      employeeId: e0?.id || 'demo_emp_1',
      managerName: d0?.managerName || 'Tariq Al-Harbi',
      startDate: '2026-10-05',
      dueDate: '2026-12-20',
      targetValue: 100,
      targetDisplay: '100% Playbook Rollout',
      measurementUnit: '%',
      weight: 35,
      priority: 'high',
      positionKpiName: 'Onboarding SLA Completion',
      status: 'completed',
      progressPercent: 100,
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_obj_emp_2',
      companyId,
      title: 'Zero Critical Audit Findings & Incident Escalation Control (DEMO)',
      titleAr: 'صفر ملاحظات تدقيق حرجة وضبط تصعيد الحوادث (تجريبي)',
      objectiveType: 'operational',
      scope: 'employee',
      parentObjectiveId: 'demo_obj_company_1',
      departmentId: d1?.id || 'demo_dept_2',
      branchId: b1?.id || '',
      employeeId: e1?.id || 'demo_emp_2',
      managerName: d1?.managerName || 'Noura Al-Qahtani',
      startDate: '2026-10-01',
      dueDate: '2026-12-28',
      targetValue: 0,
      targetDisplay: '0 Critical Findings',
      measurementUnit: 'incidents',
      weight: 30,
      priority: 'critical',
      status: 'at_risk',
      progressPercent: 68,
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const tasks: ObjectiveTask[] = [
    {
      id: 'demo_task_1',
      companyId,
      objectiveId: 'demo_obj_emp_1',
      title: 'Standardize onboarding checklist & verification SOP (DEMO)',
      employeeId: e0?.id || 'demo_emp_1',
      departmentId: d0?.id || 'demo_dept_1',
      priority: 'high',
      startDate: '2026-10-05',
      dueDate: '2026-11-15',
      expectedDeliverable: 'Signed bilingual SOP published to portal',
      completionPercent: 100,
      status: 'completed',
      isMilestone: true,
      requiresManagerApproval: true,
      completionApprovalStatus: 'approved',
      completedAt: '2026-11-14',
      approvedAt: '2026-11-15',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_task_2',
      companyId,
      objectiveId: 'demo_obj_emp_2',
      title: 'Complete Q4 compliance evidence reconciliation (DEMO)',
      employeeId: e1?.id || 'demo_emp_2',
      departmentId: d1?.id || 'demo_dept_2',
      priority: 'critical',
      startDate: '2026-11-01',
      dueDate: '2026-11-25',
      expectedDeliverable: 'Control log sign-off report',
      completionPercent: 55,
      status: 'blocked',
      isMilestone: false,
      requiresManagerApproval: true,
      completionApprovalStatus: 'changes_requested',
      employeeComments: 'Awaiting external vendor audit certificate.',
      managerComments: 'Escalate vendor certificate by Thursday.',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_task_3',
      companyId,
      objectiveId: 'demo_obj_emp_1',
      title: 'Train regional coordinators on automated SLA dashboard (DEMO)',
      employeeId: e0?.id || 'demo_emp_1',
      departmentId: d0?.id || 'demo_dept_1',
      priority: 'medium',
      startDate: '2026-11-20',
      dueDate: '2026-12-22',
      completionPercent: 75,
      status: 'in_progress',
      isMilestone: false,
      requiresManagerApproval: false,
      completionApprovalStatus: 'not_required',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const kpis: KpiMeasurementRecord[] = [
    {
      id: 'demo_kpi_1',
      companyId,
      employeeId: e0?.id || 'demo_emp_1',
      departmentId: d0?.id || 'demo_dept_1',
      branchId: b0?.id || '',
      objectiveId: 'demo_obj_emp_1',
      kpiName: 'SLA On-Time Delivery Rate (DEMO)',
      metricType: 'percentage',
      direction: 'higher_is_better',
      targetValue: 95,
      actualValue: 97.5,
      unit: '%',
      measurementPeriod: '2026-Q4',
      periodEndDate: '2026-12-15',
      dataSource: 'Service Desk Telemetry',
      achievementPercent: 102.63,
      calculationValid: true,
      status: 'approved',
      lastUpdatedDate: '2026-12-05',
      responsibleEmployeeName: e0?.fullName || 'Sara Al-Mansoor (DEMO)',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_kpi_2',
      companyId,
      employeeId: e1?.id || 'demo_emp_2',
      departmentId: d1?.id || 'demo_dept_2',
      branchId: b1?.id || '',
      objectiveId: 'demo_obj_emp_2',
      kpiName: 'Average Ticket Resolution Time (Lower is Better) (DEMO)',
      metricType: 'time',
      direction: 'lower_is_better',
      targetValue: 4,
      actualValue: 3.2,
      unit: 'hours',
      measurementPeriod: '2026-Q4',
      periodEndDate: '2026-12-15',
      dataSource: 'Incident Operations Log',
      achievementPercent: 125,
      calculationValid: true,
      status: 'pending_review',
      lastUpdatedDate: '2026-12-06',
      responsibleEmployeeName: e1?.fullName || 'Omar Al-Zahrani (DEMO)',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_kpi_3',
      companyId,
      employeeId: e1?.id || 'demo_emp_2',
      departmentId: d1?.id || 'demo_dept_2',
      branchId: b1?.id || '',
      kpiName: 'Quarterly Audit Defect Count (Pending Measurement) (DEMO)',
      metricType: 'quantity',
      direction: 'lower_is_better',
      targetValue: 2,
      actualValue: null,
      unit: 'findings',
      measurementPeriod: '2026-Q4',
      periodEndDate: '2026-12-28',
      achievementPercent: null,
      calculationValid: false,
      validationMessage: 'Actual KPI measurement has not been recorded yet.',
      status: 'pending_measurement',
      lastUpdatedDate: '2026-12-01',
      responsibleEmployeeName: e1?.fullName || 'Omar Al-Zahrani (DEMO)',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const checkIns: ManagerCheckIn[] = [
    {
      id: 'demo_ci_1',
      companyId,
      employeeId: e0?.id || 'demo_emp_1',
      managerUid: 'demo_mgr',
      managerName: d0?.managerName || 'Tariq Al-Harbi',
      departmentId: d0?.id || 'demo_dept_1',
      branchId: b0?.id || '',
      frequency: 'monthly',
      scheduledDate: '2026-11-28',
      conductedDate: '2026-11-28',
      status: 'acknowledged',
      objectiveIds: ['demo_obj_emp_1'],
      progressSummary: 'Onboarding playbook rolled out ahead of schedule.',
      managerFeedback: 'Strong cross-team alignment and documentation rigor.',
      correctiveActions: 'Expand training session to Riyadh branch leads.',
      developmentNeeds: 'Executive stakeholder storytelling workshop.',
      nextFollowUpDate: '2026-12-20',
      acknowledgedAt: '2026-11-29T09:15:00Z',
      employeeAcknowledgmentNote: 'Acknowledged; regional training scheduled.',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_ci_2',
      companyId,
      employeeId: e1?.id || 'demo_emp_2',
      managerUid: 'demo_mgr_2',
      managerName: d1?.managerName || 'Noura Al-Qahtani',
      departmentId: d1?.id || 'demo_dept_2',
      branchId: b1?.id || '',
      frequency: 'weekly',
      scheduledDate: '2026-12-14',
      status: 'scheduled',
      objectiveIds: ['demo_obj_emp_2'],
      progressSummary: 'Review blocked vendor audit certificate.',
      nextFollowUpDate: '2026-12-21',
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const timeline: PerformanceTimelineEvent[] = [
    {
      id: 'demo_tl_1',
      companyId,
      employeeId: e0?.id || 'demo_emp_1',
      departmentId: d0?.id || 'demo_dept_1',
      category: 'milestone',
      eventType: 'task_approved',
      title: 'Milestone Approved: Standardized Onboarding SOP (DEMO)',
      summary: 'Manager approved completion at 100% with verified deliverable.',
      actorUid: 'demo_mgr',
      actorName: d0?.managerName || 'Tariq Al-Harbi',
      eventDate: '2026-11-15',
      visibility: 'employee_and_management',
      isDemo: true,
      createdAt: nowIso,
    },
    {
      id: 'demo_tl_2',
      companyId,
      employeeId: e0?.id || 'demo_emp_1',
      departmentId: d0?.id || 'demo_dept_1',
      category: 'kpi',
      eventType: 'kpi_approved',
      title: 'KPI Approved: SLA On-Time Delivery Rate (102.6%) (DEMO)',
      summary: 'Actual 97.5% exceeded target 95% for 2026-Q4.',
      actorUid: 'demo_mgr',
      actorName: d0?.managerName || 'Tariq Al-Harbi',
      eventDate: '2026-12-05',
      visibility: 'employee_and_management',
      isDemo: true,
      createdAt: nowIso,
    },
    {
      id: 'demo_tl_3',
      companyId,
      employeeId: e1?.id || 'demo_emp_2',
      departmentId: d1?.id || 'demo_dept_2',
      category: 'task',
      eventType: 'task_blocked',
      title: 'Task Flagged Blocked: Q4 Compliance Reconciliation (DEMO)',
      summary: 'Employee flagged vendor dependency; manager requested escalation.',
      actorUid: 'demo_emp_2',
      actorName: e1?.fullName || 'Omar Al-Zahrani (DEMO)',
      eventDate: '2026-11-26',
      visibility: 'employee_and_management',
      isDemo: true,
      createdAt: nowIso,
    },
  ];

  return { objectives, tasks, kpis, checkIns, timeline };
}
