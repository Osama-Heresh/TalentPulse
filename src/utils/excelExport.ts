import ExcelJS from 'exceljs';
import { authorizeTenantExport } from '@/src/services/saasService';
import type {
  AggregatedWorkforceCostMetrics,
  BillingInvoice,
  Branch,
  Company,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  ExecutiveWorkforceAnalytics,
  FutureSkillsIntelligenceReport,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ManagerCheckIn,
  ObjectiveTask,
  PaymentRecord,
  PlatformExecutiveMetrics,
  Position,
  RetentionIntelligenceSummary,
  SkillsGapAnalysis,
  StrategicReportType,
  SuccessionPlan,
  TalentAssessment,
  TalentDashboardMetrics,
  TalentMatrixConfig,
  TenantSubscription,
  TrainingCatalogCourse,
  TrainingEffectivenessComparison,
  TrainingEnrollment,
  WorkforceCapabilityMapSummary,
  WorkforceForecastResult,
  WorkforceScenario,
} from '@/src/types/domain';

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE & formula execution)
 * by prefixing leading =, +, -, @, tab, or carriage-return characters with a single quote.
 */
export function sanitizeSpreadsheetCell<T>(value: T): T {
  if (typeof value !== 'string') return value;
  const trimmedStart = value.replace(/^[\u0000-\u0008\u000B\u000C\u000E-\u001F]+/, '');
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    return (`'${trimmedStart}`) as unknown as T;
  }
  return value;
}

function sanitizeWorkbookCells(workbook: ExcelJS.Workbook): void {
  workbook.eachSheet((sheet) => {
    sheet.eachRow({ includeEmpty: false }, (row) => {
      row.eachCell({ includeEmpty: false }, (cell) => {
        if (typeof cell.value === 'string') {
          cell.value = sanitizeSpreadsheetCell(cell.value);
        }
      });
    });
  });
}

async function authorizeCompanyExport(
  companyId: string | undefined,
  exportName: string,
): Promise<void> {
  if (!companyId) return;
  await authorizeTenantExport(companyId, exportName);
}

function triggerDownload(buffer: ArrayBuffer, fileName: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF102B46' },
  };
  row.alignment = { vertical: 'middle' };
  row.height = 24;
}

export async function exportOrganizationToExcel(
  companyName: string,
  branches: Branch[],
  departments: Department[],
  employees: Employee[],
  companyId?: string,
): Promise<void> {
  await authorizeCompanyExport(companyId, 'organization_structure');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const branchSheet = workbook.addWorksheet('Branches');
  branchSheet.columns = [
    { header: 'Code', key: 'code', width: 16 },
    { header: 'Branch Name (EN)', key: 'name', width: 28 },
    { header: 'Branch Name (AR)', key: 'nameAr', width: 28 },
    { header: 'Country', key: 'country', width: 20 },
    { header: 'City', key: 'city', width: 20 },
    { header: 'HQ', key: 'hq', width: 10 },
    { header: 'Status', key: 'status', width: 14 },
  ];
  styleHeaderRow(branchSheet.getRow(1));
  branches.forEach((b) => {
    branchSheet.addRow({
      code: b.code,
      name: b.name,
      nameAr: b.nameAr || '',
      country: b.country,
      city: b.city,
      hq: b.isHeadquarters ? 'Yes' : 'No',
      status: b.status,
    });
  });

  const deptSheet = workbook.addWorksheet('Organization Units');
  deptSheet.columns = [
    { header: 'Code', key: 'code', width: 16 },
    { header: 'Name (EN)', key: 'name', width: 30 },
    { header: 'Name (AR)', key: 'nameAr', width: 30 },
    { header: 'Unit Type', key: 'unitType', width: 18 },
    { header: 'Parent Unit', key: 'parent', width: 24 },
    { header: 'Branch', key: 'branch', width: 22 },
    { header: 'Manager', key: 'manager', width: 24 },
    { header: 'Approved Headcount', key: 'approved', width: 18 },
    { header: 'Current Headcount', key: 'current', width: 18 },
    { header: 'Status', key: 'status', width: 14 },
  ];
  styleHeaderRow(deptSheet.getRow(1));

  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));

  departments.forEach((d) => {
    const activeInDept = employees.filter(
      (e) => e.departmentId === d.id && e.status === 'active',
    ).length;
    deptSheet.addRow({
      code: d.code,
      name: d.name,
      nameAr: d.nameAr || '',
      unitType: d.unitType || 'department',
      parent: d.parentDepartmentId ? deptMap.get(d.parentDepartmentId)?.name || '' : 'Root',
      branch: d.branchId ? branchMap.get(d.branchId)?.name || '' : '',
      manager: d.managerName || '',
      approved: d.headcountTarget,
      current: Math.max(d.currentHeadcount ?? 0, activeInDept),
      status: d.status,
    });
  });

  sanitizeWorkbookCells(workbook);
  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Organization_Structure.xlsx`);
}

export async function exportEmployeesToExcel(
  companyName: string,
  employees: Employee[],
  departments: Department[],
  positions: Position[],
  branches: Branch[],
  companyId?: string,
): Promise<void> {
  await authorizeCompanyExport(companyId, 'employees_workforce');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Employees Directory');
  sheet.columns = [
    { header: 'Employee #', key: 'employeeNumber', width: 16 },
    { header: 'Full Name (EN)', key: 'fullName', width: 28 },
    { header: 'Full Name (AR)', key: 'fullNameAr', width: 28 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Department', key: 'department', width: 26 },
    { header: 'Position', key: 'position', width: 26 },
    { header: 'Branch', key: 'branch', width: 22 },
    { header: 'Direct Manager', key: 'manager', width: 24 },
    { header: 'Hire Date', key: 'hireDate', width: 16 },
    { header: 'Skills', key: 'skills', width: 34 },
    { header: 'Certifications', key: 'certifications', width: 30 },
  ];
  styleHeaderRow(sheet.getRow(1));

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const posMap = new Map(positions.map((p) => [p.id, p.title]));
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));

  employees.forEach((e) => {
    sheet.addRow({
      employeeNumber: e.employeeNumber,
      fullName: e.fullName,
      fullNameAr: e.fullNameAr || '',
      status: e.status,
      department: deptMap.get(e.departmentId) || '',
      position: e.positionId ? posMap.get(e.positionId) || '' : '',
      branch: e.branchId ? branchMap.get(e.branchId) || '' : '',
      manager: e.managerEmployeeId ? empMap.get(e.managerEmployeeId) || '' : '',
      hireDate: e.hireDate || '',
      skills: (e.skills || []).join(', '),
      certifications: (e.certifications || []).join(', '),
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Employees_Workforce.xlsx`);
}

export async function exportEvaluationsToExcel(
  companyName: string,
  evaluations: EmployeeEvaluation[],
  companyId?: string,
): Promise<void> {
  await authorizeCompanyExport(companyId, 'performance_evaluations');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Performance Evaluations');
  sheet.columns = [
    { header: 'Employee #', key: 'employeeNumber', width: 16 },
    { header: 'Employee Name', key: 'employeeName', width: 28 },
    { header: 'Department', key: 'department', width: 24 },
    { header: 'Position', key: 'position', width: 24 },
    { header: 'Period', key: 'period', width: 16 },
    { header: 'Evaluator', key: 'evaluator', width: 24 },
    { header: 'Status', key: 'status', width: 20 },
    { header: 'Due Date', key: 'dueDate', width: 16 },
    { header: 'Score', key: 'score', width: 12 },
    { header: 'Grade', key: 'grade', width: 22 },
  ];
  styleHeaderRow(sheet.getRow(1));

  evaluations.forEach((ev) => {
    sheet.addRow({
      employeeNumber: ev.snapshot.employeeNumber,
      employeeName: ev.snapshot.employeeName,
      department: ev.snapshot.departmentName,
      position: ev.snapshot.positionTitle,
      period: ev.periodLabel,
      evaluator: ev.evaluatorName || '',
      status: ev.status,
      dueDate: ev.dueDate,
      score: typeof ev.calculatedScore === 'number' ? ev.calculatedScore : 'Pending',
      grade: ev.gradeLabel || '',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Performance_Evaluations.xlsx`);
}

export async function exportContinuousPerformanceToExcel(
  companyName: string,
  objectives: EmployeeObjective[],
  tasks: ObjectiveTask[],
  kpis: KpiMeasurementRecord[],
  checkIns: ManagerCheckIn[],
  departments: Department[],
  employees: Employee[],
  companyId?: string,
): Promise<void> {
  await authorizeCompanyExport(companyId, 'continuous_performance');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));
  const objMap = new Map(objectives.map((o) => [o.id, o.title]));

  const objSheet = workbook.addWorksheet('Objectives');
  objSheet.columns = [
    { header: 'Title', key: 'title', width: 32 },
    { header: 'Type', key: 'type', width: 16 },
    { header: 'Scope', key: 'scope', width: 14 },
    { header: 'Department', key: 'department', width: 22 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Manager', key: 'manager', width: 22 },
    { header: 'Start Date', key: 'startDate', width: 14 },
    { header: 'Due Date', key: 'dueDate', width: 14 },
    { header: 'Target', key: 'target', width: 16 },
    { header: 'Weight (%)', key: 'weight', width: 12 },
    { header: 'Progress (%)', key: 'progress', width: 14 },
    { header: 'Status', key: 'status', width: 16 },
  ];
  styleHeaderRow(objSheet.getRow(1));
  objectives.forEach((o) => {
    objSheet.addRow({
      title: o.title,
      type: o.objectiveType,
      scope: o.scope,
      department: o.departmentId ? deptMap.get(o.departmentId) || '' : '',
      employee: o.employeeId ? empMap.get(o.employeeId) || '' : '',
      manager: o.managerName || '',
      startDate: o.startDate,
      dueDate: o.dueDate,
      target: `${o.targetValue ?? ''} ${o.measurementUnit || ''}`.trim(),
      weight: o.weight,
      progress: o.progressPercent,
      status: o.status,
    });
  });

  const taskSheet = workbook.addWorksheet('Tasks & Milestones');
  taskSheet.columns = [
    { header: 'Task Title', key: 'title', width: 32 },
    { header: 'Objective', key: 'objective', width: 28 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Milestone', key: 'milestone', width: 12 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Start Date', key: 'startDate', width: 14 },
    { header: 'Due Date', key: 'dueDate', width: 14 },
    { header: 'Completion (%)', key: 'completion', width: 15 },
    { header: 'Status', key: 'status', width: 16 },
    { header: 'Manager Approval', key: 'approval', width: 18 },
  ];
  styleHeaderRow(taskSheet.getRow(1));
  tasks.forEach((t) => {
    taskSheet.addRow({
      title: t.title,
      objective: objMap.get(t.objectiveId) || '',
      employee: empMap.get(t.employeeId) || '',
      milestone: t.isMilestone ? 'Yes' : 'No',
      priority: t.priority,
      startDate: t.startDate,
      dueDate: t.dueDate,
      completion: t.completionPercent,
      status: t.status,
      approval: t.completionApprovalStatus || 'not_required',
    });
  });

  const kpiSheet = workbook.addWorksheet('KPI Measurements');
  kpiSheet.columns = [
    { header: 'KPI Name', key: 'name', width: 30 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Period', key: 'period', width: 16 },
    { header: 'Period End', key: 'periodEnd', width: 14 },
    { header: 'Metric Type', key: 'metricType', width: 18 },
    { header: 'Direction', key: 'direction', width: 18 },
    { header: 'Target', key: 'target', width: 14 },
    { header: 'Actual', key: 'actual', width: 14 },
    { header: 'Achievement (%)', key: 'achievement', width: 16 },
    { header: 'Status', key: 'status', width: 18 },
  ];
  styleHeaderRow(kpiSheet.getRow(1));
  kpis.forEach((k) => {
    kpiSheet.addRow({
      name: k.kpiName,
      employee: empMap.get(k.employeeId) || '',
      period: k.measurementPeriod,
      periodEnd: k.periodEndDate,
      metricType: k.metricType,
      direction: k.direction,
      target: `${k.targetValue} ${k.unit}`.trim(),
      actual: typeof k.actualValue === 'number' ? k.actualValue : 'Pending',
      achievement: typeof k.achievementPercent === 'number' ? k.achievementPercent : 'Excluded',
      status: k.status,
    });
  });

  const checkInSheet = workbook.addWorksheet('Manager Check-ins');
  checkInSheet.columns = [
    { header: 'Scheduled Date', key: 'date', width: 14 },
    { header: 'Conducted Date', key: 'conducted', width: 14 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Manager', key: 'manager', width: 22 },
    { header: 'Frequency', key: 'frequency', width: 14 },
    { header: 'Status', key: 'status', width: 20 },
    { header: 'Progress Summary', key: 'summary', width: 38 },
    { header: 'Manager Feedback', key: 'feedback', width: 38 },
    { header: 'Next Follow-up', key: 'followUp', width: 16 },
    { header: 'Acknowledged At', key: 'ack', width: 22 },
  ];
  styleHeaderRow(checkInSheet.getRow(1));
  checkIns.forEach((c) => {
    checkInSheet.addRow({
      date: c.scheduledDate,
      conducted: c.conductedDate || '',
      employee: empMap.get(c.employeeId) || '',
      manager: c.managerName || '',
      frequency: c.frequency,
      status: c.status,
      summary: c.progressSummary || '',
      feedback: c.managerFeedback || '',
      followUp: c.nextFollowUpDate || '',
      ack: c.acknowledgedAt || '',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Continuous_Performance.xlsx`);
}

export async function exportLearningDevelopmentToExcel(params: {
  companyId?: string;
  companyName: string;
  employees: Employee[];
  departments: Department[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  catalogCourses: TrainingCatalogCourse[];
  enrollments: TrainingEnrollment[];
  effectiveness: TrainingEffectivenessComparison[];
}): Promise<void> {
  const {
    companyId,
    companyName,
    employees,
    departments,
    skillsGaps,
    idps,
    catalogCourses,
    enrollments,
    effectiveness,
  } = params;

  await authorizeCompanyExport(companyId, 'learning_development');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse AI Workforce Intelligence';
  workbook.created = new Date();

  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));

  const gapSheet = workbook.addWorksheet('Skills Gap Analyses');
  gapSheet.columns = [
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Department', key: 'department', width: 22 },
    { header: 'Position', key: 'position', width: 24 },
    { header: 'Confirmed Gaps', key: 'confirmed', width: 16 },
    { header: 'Insufficient Evidence', key: 'insufficient', width: 20 },
    { header: 'Top Priorities', key: 'priorities', width: 42 },
    { header: 'Model', key: 'model', width: 20 },
  ];
  styleHeaderRow(gapSheet.getRow(1));
  skillsGaps.forEach((g) => {
    gapSheet.addRow({
      employee: empMap.get(g.employeeId) || g.employeeId,
      department: deptMap.get(g.departmentId) || g.departmentId,
      position: g.positionTitle,
      confirmed: (g.findings || []).filter((f) => f.gapStatus === 'confirmed_gap').length,
      insufficient: (g.findings || []).filter((f) => f.gapStatus === 'insufficient_evidence').length,
      priorities: (g.developmentPriorities || []).join('; '),
      model: g.modelUsed,
    });
  });

  const idpSheet = workbook.addWorksheet('Development Plans (IDPs)');
  idpSheet.columns = [
    { header: 'Plan Title', key: 'title', width: 32 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Department', key: 'department', width: 22 },
    { header: 'Approval Status', key: 'status', width: 18 },
    { header: 'Progress (%)', key: 'progress', width: 14 },
    { header: 'Target Date', key: 'dueDate', width: 14 },
    { header: 'Acknowledged At', key: 'ack', width: 20 },
  ];
  styleHeaderRow(idpSheet.getRow(1));
  idps.forEach((p) => {
    idpSheet.addRow({
      title: p.title,
      employee: empMap.get(p.employeeId) || p.employeeId,
      department: deptMap.get(p.departmentId) || p.departmentId,
      status: p.approvalStatus,
      progress: p.progressPercent,
      dueDate: p.targetCompletionDate,
      ack: p.acknowledgedAt || 'Pending',
    });
  });

  const catSheet = workbook.addWorksheet('Training Catalogue');
  catSheet.columns = [
    { header: 'Course Title', key: 'title', width: 32 },
    { header: 'Provider', key: 'provider', width: 24 },
    { header: 'Category', key: 'category', width: 20 },
    { header: 'Method', key: 'method', width: 18 },
    { header: 'Duration', key: 'duration', width: 16 },
    { header: 'Cost', key: 'cost', width: 14 },
    { header: 'Certificate', key: 'cert', width: 12 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  styleHeaderRow(catSheet.getRow(1));
  catalogCourses.forEach((c) => {
    catSheet.addRow({
      title: c.title,
      provider: c.provider,
      category: c.category,
      method: c.deliveryMethod,
      duration: c.durationLabel,
      cost: typeof c.costAmount === 'number' ? `${c.costAmount} ${c.costCurrency || 'USD'}` : 'Internal / N/A',
      cert: c.certificationAvailable ? 'Yes' : 'No',
      status: c.status,
    });
  });

  const enrSheet = workbook.addWorksheet('Enrollments & Certificates');
  enrSheet.columns = [
    { header: 'Course', key: 'course', width: 30 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Department', key: 'department', width: 22 },
    { header: 'Status', key: 'status', width: 16 },
    { header: 'Progress (%)', key: 'progress', width: 14 },
    { header: 'Due Date', key: 'dueDate', width: 14 },
    { header: 'Completed At', key: 'completedAt', width: 14 },
    { header: 'Certificate Verification', key: 'verification', width: 22 },
  ];
  styleHeaderRow(enrSheet.getRow(1));
  enrollments.forEach((e) => {
    enrSheet.addRow({
      course: e.courseTitle,
      employee: empMap.get(e.employeeId) || e.employeeId,
      department: deptMap.get(e.departmentId) || e.departmentId,
      status: e.status,
      progress: e.progressPercent,
      dueDate: e.dueDate,
      completedAt: e.completedAt || '',
      verification: e.verificationStatus,
    });
  });

  const effSheet = workbook.addWorksheet('Training Effectiveness');
  effSheet.columns = [
    { header: 'Course', key: 'course', width: 30 },
    { header: 'Employee', key: 'employee', width: 24 },
    { header: 'Completed Date', key: 'completedDate', width: 14 },
    { header: 'Pre KPI %', key: 'preKpi', width: 12 },
    { header: 'Post KPI %', key: 'postKpi', width: 12 },
    { header: 'KPI Delta', key: 'kpiDelta', width: 12 },
    { header: 'Pre Task %', key: 'preTask', width: 12 },
    { header: 'Post Task %', key: 'postTask', width: 12 },
    { header: 'Eval Delta', key: 'evalDelta', width: 12 },
    { header: 'Evidence Adequacy', key: 'adequacy', width: 22 },
    { header: 'Observation (Correlation ≠ Causation)', key: 'conclusion', width: 45 },
  ];
  styleHeaderRow(effSheet.getRow(1));
  effectiveness.forEach((eff) => {
    effSheet.addRow({
      course: eff.courseTitle,
      employee: eff.employeeName,
      completedDate: eff.completedDate,
      preKpi: eff.preKpiAvg ?? 'N/A',
      postKpi: eff.postKpiAvg ?? 'N/A',
      kpiDelta: eff.kpiDelta ?? 'N/A',
      preTask: eff.preTaskCompletionRate ?? 'N/A',
      postTask: eff.postTaskCompletionRate ?? 'N/A',
      evalDelta: eff.evaluationDelta ?? 'N/A',
      adequacy: eff.evidenceAdequacy,
      conclusion: eff.assessmentConclusion,
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Learning_Development.xlsx`);
}

export async function exportTalentIntelligenceToExcel(params: {
  companyId?: string;
  companyName: string;
  dashboardMetrics: TalentDashboardMetrics;
  assessments: TalentAssessment[];
  matrixConfig: TalentMatrixConfig;
  successionPlans: SuccessionPlan[];
  retentionSummary: RetentionIntelligenceSummary;
  capabilityMap: WorkforceCapabilityMapSummary;
  departments: Department[];
  canExportSuccession: boolean;
  canExportRetention: boolean;
}): Promise<void> {
  const {
    companyId,
    companyName,
    dashboardMetrics,
    assessments,
    matrixConfig,
    successionPlans,
    retentionSummary,
    capabilityMap,
    departments,
    canExportSuccession,
    canExportRetention,
  } = params;

  await authorizeCompanyExport(companyId, 'talent_retention_intelligence');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const boxLabelMap = new Map<string, string>(
    matrixConfig.categories.map((c) => [c.key, c.label]),
  );
  boxLabelMap.set('insufficient_evidence', 'Insufficient Evidence');

  // 1. Talent Distribution Report
  const distSheet = workbook.addWorksheet('Talent Distribution');
  distSheet.columns = [
    { header: 'Department', key: 'dept', width: 28 },
    { header: 'Employees In Scope', key: 'employees', width: 18 },
    { header: 'Assessed', key: 'assessed', width: 14 },
    { header: 'High Performance', key: 'highPerf', width: 18 },
    { header: 'High Potential', key: 'highPot', width: 16 },
    { header: 'Needs Development', key: 'needsDev', width: 18 },
    { header: 'Avg IDP Progress (%)', key: 'idp', width: 18 },
  ];
  styleHeaderRow(distSheet.getRow(1));
  dashboardMetrics.departmentDistribution.forEach((d) => {
    distSheet.addRow({
      dept: d.departmentName,
      employees: d.employeesCount,
      assessed: d.assessedCount,
      highPerf: d.highPerfCount,
      highPot: d.highPotCount,
      needsDev: d.needsDevCount,
      idp: d.avgIdpProgress,
    });
  });

  // 2. Nine-Box Talent Report
  const boxSheet = workbook.addWorksheet('Nine-Box Talent Matrix');
  boxSheet.columns = [
    { header: 'Employee #', key: 'empNum', width: 14 },
    { header: 'Employee Name', key: 'name', width: 26 },
    { header: 'Department', key: 'dept', width: 22 },
    { header: 'Position', key: 'pos', width: 24 },
    { header: 'Period', key: 'period', width: 14 },
    { header: 'Performance (%)', key: 'perf', width: 16 },
    { header: 'Potential (%)', key: 'pot', width: 15 },
    { header: 'Nine-Box Category', key: 'box', width: 32 },
    { header: 'Promotion Readiness', key: 'promo', width: 24 },
    { header: 'HR Approval Status', key: 'approval', width: 20 },
    { header: 'Manual Override Reason', key: 'override', width: 32 },
  ];
  styleHeaderRow(boxSheet.getRow(1));
  assessments.forEach((a) => {
    boxSheet.addRow({
      empNum: a.evidenceSnapshot.employeeNumber,
      name: a.evidenceSnapshot.employeeName,
      dept: deptMap.get(a.departmentId) || a.evidenceSnapshot.departmentName,
      pos: a.evidenceSnapshot.positionTitle,
      period: a.periodLabel,
      perf: a.performanceScore ?? 'Insufficient Evidence',
      pot: a.potentialScore ?? 'Insufficient Evidence',
      box: boxLabelMap.get(a.finalBoxKey) || a.finalBoxKey,
      promo: a.promotionReadiness,
      approval: a.approvalStatus,
      override: a.manualOverrideApplied ? a.overrideReason || '' : 'Computed',
    });
  });

  // 3 & 4. Succession & Critical Position Coverage Reports (Role-gated)
  if (canExportSuccession) {
    const covSheet = workbook.addWorksheet('Critical Position Coverage');
    covSheet.columns = [
      { header: 'Position', key: 'pos', width: 28 },
      { header: 'Department', key: 'dept', width: 22 },
      { header: 'Criticality', key: 'crit', width: 18 },
      { header: 'Importance Score', key: 'imp', width: 16 },
      { header: 'Coverage Status', key: 'cov', width: 24 },
      { header: 'Identified Successors', key: 'count', width: 20 },
      { header: 'Advisory Governance Notice', key: 'notice', width: 42 },
    ];
    styleHeaderRow(covSheet.getRow(1));
    successionPlans.forEach((sp) => {
      covSheet.addRow({
        pos: sp.positionTitle,
        dept: deptMap.get(sp.departmentId) || sp.departmentId,
        crit: sp.criticality,
        imp: sp.importanceScore,
        cov: sp.coverageStatus,
        count: sp.successors.length,
        notice: sp.advisoryNotice,
      });
    });

    const succSheet = workbook.addWorksheet('Succession Planning');
    succSheet.columns = [
      { header: 'Critical Position', key: 'pos', width: 28 },
      { header: 'Candidate', key: 'cand', width: 24 },
      { header: 'Current Role', key: 'curr', width: 24 },
      { header: 'Readiness Level', key: 'ready', width: 20 },
      { header: 'Missing Competencies', key: 'gaps', width: 32 },
      { header: 'Linked IDP IDs', key: 'idps', width: 24 },
      { header: 'Development Progress (%)', key: 'prog', width: 22 },
    ];
    styleHeaderRow(succSheet.getRow(1));
    successionPlans.forEach((sp) => {
      if (sp.successors.length === 0) {
        succSheet.addRow({
          pos: sp.positionTitle,
          cand: 'No Identified Successor',
          curr: '—',
          ready: 'no_identified_successor',
          gaps: 'Needs talent pipeline assignment',
          idps: '—',
          prog: 0,
        });
      } else {
        sp.successors.forEach((c) => {
          succSheet.addRow({
            pos: sp.positionTitle,
            cand: c.employeeName,
            curr: c.currentPositionTitle,
            ready: c.readinessLevel,
            gaps: c.missingCompetencies.join('; '),
            idps: c.linkedIdpIds.join(', ') || 'None linked',
            prog: c.progressPercent,
          });
        });
      }
    });
  }

  // 5. Workforce Retention Report (Role-gated + minimum aggregation enforced)
  if (canExportRetention) {
    const retSheet = workbook.addWorksheet('Workforce Retention');
    retSheet.columns = [
      { header: 'Department', key: 'dept', width: 28 },
      { header: 'Active Headcount', key: 'active', width: 18 },
      { header: 'Historical Exits', key: 'exits', width: 16 },
      { header: 'Turnover Rate (%)', key: 'turn', width: 18 },
      { header: 'Stability Rate (%)', key: 'stab', width: 18 },
      { header: 'Internal Transfers', key: 'trans', width: 18 },
      { header: 'Trend Direction', key: 'trend', width: 18 },
      { header: 'Privacy Threshold Note', key: 'priv', width: 40 },
    ];
    styleHeaderRow(retSheet.getRow(1));
    retentionSummary.departmentStats.forEach((d) => {
      retSheet.addRow({
        dept: d.departmentName,
        active: d.activeCount,
        exits: d.suppressedForPrivacy ? 'Suppressed (<3)' : d.exitedCount,
        turn: d.suppressedForPrivacy ? 'Suppressed (<3)' : d.turnoverRatePercent ?? 'N/A',
        stab: d.suppressedForPrivacy ? 'Suppressed (<3)' : d.stabilityRatePercent ?? 'N/A',
        trans: d.suppressedForPrivacy ? 'Suppressed (<3)' : d.internalTransfersCount,
        trend: d.trendDirection,
        priv: d.suppressionReason || 'Meets minimum aggregation threshold',
      });
    });
  }

  // 6. Skills & Competency Coverage Report
  const capSheet = workbook.addWorksheet('Skills & Competency Coverage');
  capSheet.columns = [
    { header: 'Department', key: 'dept', width: 28 },
    { header: 'Employees', key: 'emps', width: 14 },
    { header: 'Competency Coverage (%)', key: 'cov', width: 22 },
    { header: 'Certification Coverage (%)', key: 'cert', width: 24 },
    { header: 'Critical Shortages Count', key: 'short', width: 22 },
    { header: 'Top Missing Skills', key: 'miss', width: 38 },
  ];
  styleHeaderRow(capSheet.getRow(1));
  capabilityMap.departmentCoverage.forEach((dc) => {
    capSheet.addRow({
      dept: dc.departmentName,
      emps: dc.employeeCount,
      cov: dc.competencyCoveragePercent,
      cert: dc.certificationCoveragePercent,
      short: dc.criticalShortagesCount,
      miss: dc.topMissingSkills.join('; '),
    });
  });

  // 7. Organizational Development Priorities
  const priSheet = workbook.addWorksheet('Org Development Priorities');
  priSheet.columns = [
    { header: 'Critical Skill / Competency', key: 'skill', width: 32 },
    { header: 'Positions Requiring', key: 'pos', width: 20 },
    { header: 'Employees Demonstrating', key: 'emps', width: 24 },
    { header: 'Shortage Gap', key: 'gap', width: 16 },
    { header: 'Recommended Catalog Training', key: 'train', width: 40 },
  ];
  styleHeaderRow(priSheet.getRow(1));
  capabilityMap.criticalShortages.forEach((cs) => {
    priSheet.addRow({
      skill: cs.skill,
      pos: cs.positionsRequiring,
      emps: cs.employeesWithSkill,
      gap: cs.shortageGap,
      train: cs.recommendedTraining.join('; ') || 'Needs new training course curation',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_Talent_Retention_Intelligence.xlsx`);
}

export async function exportManagementBriefingToExcel(
  companyName: string,
  briefing: import('@/src/types/domain').ManagementBriefing,
  companyId?: string,
): Promise<void> {
  await authorizeCompanyExport(companyId, `management_briefing_${briefing.cadence}`);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — AI Workforce Intelligence';
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet('Management Briefing');
  summarySheet.columns = [
    { header: 'Field', key: 'field', width: 32 },
    { header: 'Value', key: 'value', width: 64 },
  ];
  styleHeaderRow(summarySheet.getRow(1));

  const m = briefing.metricsSnapshot;
  const rows: Array<[string, string | number]> = [
    ['Title', briefing.title],
    ['Cadence', briefing.cadence.toUpperCase()],
    ['Period', `${briefing.periodLabel} (${briefing.periodStart} to ${briefing.periodEnd})`],
    ['Department Scope', briefing.departmentName || 'All Authorized Departments'],
    ['Workflow Status', briefing.status.toUpperCase()],
    ['Generated By', briefing.generatedByName],
    ['Approved By', briefing.approvedByName || 'Pending Approval'],
    ['Completed Evaluations', m.completedEvaluationsCount],
    ['Overdue Evaluations', m.overdueEvaluationsCount],
    ['Pending Approvals in Inbox', m.pendingApprovalsCount],
    ['Active Objectives', m.objectivesTotal],
    ['Avg Objective Progress (%)', m.avgObjectiveProgressPercent],
    ['Overdue Objectives', m.overdueObjectivesCount],
    ['Completed Tasks', m.completedTasksCount],
    ['Delayed Tasks', m.overdueTasksCount],
    ['Active IDPs', m.idpsTotal],
    ['Avg IDP Progress (%)', m.avgIdpProgressPercent],
    ['Training Completion Rate (%)', m.trainingCompletionRatePercent],
    ['Certificates Awaiting Verification', m.pendingCertificatesCount],
    ['Competency Coverage (%)', m.competencyCoveragePercent],
    ['Top Capability Shortages', m.topCapabilityShortages.join(', ') || 'None documented'],
    ['Organization Turnover Rate (%)', m.organizationTurnoverRate ?? 'Suppressed / Insufficient Data'],
    ['Critical Positions Tracked', m.criticalPositionsTotal],
    ['Critical Positions Without Successor', m.criticalPositionsWithoutSuccessor],
    ['Executive Narrative', briefing.executiveNarrative],
  ];
  rows.forEach(([field, value]) => summarySheet.addRow({ field, value }));

  const attnSheet = workbook.addWorksheet('Attention Areas');
  attnSheet.columns = [
    { header: 'Area', key: 'title', width: 36 },
    { header: 'Severity', key: 'severity', width: 14 },
    { header: 'Recommended Action', key: 'detail', width: 56 },
    { header: 'Target Module', key: 'module', width: 24 },
  ];
  styleHeaderRow(attnSheet.getRow(1));
  (m.attentionAreas || []).forEach((a) => {
    attnSheet.addRow({
      title: a.title,
      severity: a.severity,
      detail: a.detail,
      module: a.targetModule,
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeSlug = companyName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'TalentPulse';
  triggerDownload(buffer as ArrayBuffer, `${safeSlug}_${briefing.cadence}_Briefing.xlsx`);
}

export async function exportSaasFinancialReportToExcel(params: {
  mode: 'live' | 'demo';
  metrics: PlatformExecutiveMetrics;
  companies: Company[];
  subscriptions: TenantSubscription[];
  invoices: BillingInvoice[];
  payments: PaymentRecord[];
}): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse Platform Owner Administration';
  workbook.created = new Date();

  const summarySheet = workbook.addWorksheet('Executive Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 42 },
    { header: 'Value', key: 'value', width: 44 },
  ];
  styleHeaderRow(summarySheet.getRow(1));

  const formatMap = (m: Record<string, number>) =>
    Object.entries(m)
      .map(([c, v]) => `${v.toFixed(2)} ${c}`)
      .join(' | ') || '0.00';

  const summaryRows: Array<[string, string | number]> = [
    ['Dataset Mode', params.mode === 'demo' ? 'ISOLATED DEMO DATA' : 'LIVE PLATFORM DATA'],
    ['Total Companies', params.metrics.totalCompanies],
    ['Active Paid Subscriptions', params.metrics.activeSubscriptions],
    ['Trial Companies', params.metrics.trialCompanies],
    ['Past Due (Grace Period)', params.metrics.pastDueCompanies],
    ['Suspended Companies', params.metrics.suspendedCompanies],
    ['Expired Companies', params.metrics.expiredCompanies],
    ['Pending Activation', params.metrics.pendingActivationCompanies],
    ['Cancelled Companies', params.metrics.cancelledCompanies],
    ['Approaching Renewals (<= 14d)', params.metrics.approachingRenewalCount],
    ['Verified Live + Manual MRR (by Currency)', formatMap(params.metrics.verifiedLiveAndManualMrrByCurrency)],
    ['Verified Live Gateway MRR', formatMap(params.metrics.verifiedLiveMrrByCurrency)],
    ['Manual Confirmed MRR', formatMap(params.metrics.manualMrrByCurrency)],
    ['Estimated ARR (MRR * 12)', formatMap(params.metrics.estimatedArrByCurrency)],
    ['Outstanding Invoices', formatMap(params.metrics.outstandingInvoiceAmountByCurrency)],
    ['Overdue Invoices Count', params.metrics.overdueInvoicesCount],
    ['Failed Payments Count', params.metrics.failedPaymentsCount],
    ['Pending Tenant Requests', params.metrics.pendingRequestsCount],
    ['Active Employees Cross-Tenant', params.metrics.totalActiveEmployeesCrossTenant],
    ['Total Employees Cross-Tenant', params.metrics.totalEmployeesCrossTenant],
    ['Cross-Tenant AI Requests (This Month)', params.metrics.crossTenantAiRequestsThisMonth],
    ['Cross-Tenant Storage Used (MB)', params.metrics.crossTenantStorageUsedMb],
  ];
  summaryRows.forEach(([metric, value]) => summarySheet.addRow({ metric, value }));

  const subSheet = workbook.addWorksheet('Subscriptions');
  subSheet.columns = [
    { header: 'Company', key: 'company', width: 28 },
    { header: 'Plan', key: 'plan', width: 18 },
    { header: 'Status', key: 'status', width: 18 },
    { header: 'Interval', key: 'interval', width: 14 },
    { header: 'Price', key: 'price', width: 16 },
    { header: 'Payment Mode', key: 'mode', width: 16 },
    { header: 'Period End', key: 'periodEnd', width: 16 },
  ];
  styleHeaderRow(subSheet.getRow(1));
  const compMap = new Map(params.companies.map((c) => [c.id, c.name]));
  params.subscriptions.forEach((s) => {
    subSheet.addRow({
      company: compMap.get(s.companyId) || s.companyId,
      plan: `${s.planName} (${s.planCode})`,
      status: s.status,
      interval: s.billingInterval,
      price: `${s.customAgreementPrice ?? s.unitPrice} ${s.currency}`,
      mode: s.paymentMode,
      periodEnd: String(s.currentPeriodEnd || '').slice(0, 10),
    });
  });

  const invSheet = workbook.addWorksheet('Invoices & Credit Notes');
  invSheet.columns = [
    { header: 'Document #', key: 'num', width: 18 },
    { header: 'Type', key: 'type', width: 14 },
    { header: 'Company', key: 'company', width: 28 },
    { header: 'Plan', key: 'plan', width: 18 },
    { header: 'Issue Date', key: 'issue', width: 14 },
    { header: 'Due Date', key: 'due', width: 14 },
    { header: 'Subtotal', key: 'subtotal', width: 14 },
    { header: 'Tax', key: 'tax', width: 12 },
    { header: 'Total', key: 'total', width: 16 },
    { header: 'Status', key: 'status', width: 18 },
    { header: 'Mode', key: 'mode', width: 14 },
  ];
  styleHeaderRow(invSheet.getRow(1));
  params.invoices.forEach((inv) => {
    invSheet.addRow({
      num: inv.invoiceNumber,
      type: inv.documentType,
      company: inv.companyName,
      plan: inv.planName,
      issue: inv.issueDate,
      due: inv.dueDate,
      subtotal: inv.subtotal,
      tax: inv.taxAmount,
      total: `${inv.totalAmount} ${inv.currency}`,
      status: inv.status,
      mode: inv.paymentMode,
    });
  });

  const paySheet = workbook.addWorksheet('Payments');
  paySheet.columns = [
    { header: 'Company', key: 'company', width: 28 },
    { header: 'Invoice #', key: 'invoice', width: 18 },
    { header: 'Amount', key: 'amount', width: 16 },
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Method', key: 'method', width: 16 },
    { header: 'Provider', key: 'provider', width: 16 },
    { header: 'Reference #', key: 'ref', width: 24 },
    { header: 'Status', key: 'status', width: 20 },
  ];
  styleHeaderRow(paySheet.getRow(1));
  params.payments.forEach((p) => {
    paySheet.addRow({
      company: p.companyName,
      invoice: p.invoiceNumber,
      amount: `${p.amount} ${p.currency}`,
      date: p.paymentDate,
      method: p.paymentMethod,
      provider: p.provider,
      ref: p.referenceNumber,
      status: p.status,
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(
    buffer as ArrayBuffer,
    `TalentPulse_SaaS_Financial_Report_${params.mode.toUpperCase()}.xlsx`,
  );
}

export async function exportStrategicWorkforceReportToExcel(params: {
  companyId?: string;
  companyName: string;
  reportType: StrategicReportType;
  locale: 'en' | 'ar';
  isDemo: boolean;
  canAccessCost: boolean;
  analytics: ExecutiveWorkforceAnalytics;
  forecast1Y: WorkforceForecastResult;
  forecast3Y: WorkforceForecastResult;
  forecast5Y: WorkforceForecastResult;
  costMetrics: AggregatedWorkforceCostMetrics | null;
  scenarios: WorkforceScenario[];
  skillsReport: FutureSkillsIntelligenceReport;
}): Promise<void> {
  if (!params.isDemo) {
    await authorizeCompanyExport(params.companyId, `strategic_${params.reportType}`);
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TalentPulse — Strategic Workforce Intelligence';
  workbook.created = new Date();
  const isAr = params.locale === 'ar';

  const summarySheet = workbook.addWorksheet(isAr ? 'الملخص التنفيذي' : 'Executive Summary');
  summarySheet.columns = [
    { header: isAr ? 'البند' : 'Metric / Dimension', key: 'metric', width: 40 },
    { header: isAr ? 'القيمة' : 'Value', key: 'value', width: 28 },
    { header: isAr ? 'المصدر / التصنيف' : 'Classification / Basis', key: 'basis', width: 34 },
  ];
  styleHeaderRow(summarySheet.getRow(1));

  summarySheet.addRow({
    metric: isAr ? 'الشركة / المؤسسة' : 'Organization',
    value: `${params.companyName}${params.isDemo ? ' [DEMO]' : ''}`,
    basis: params.isDemo ? 'Isolated Fictional Demo' : 'Authorized Live Tenant',
  });
  summarySheet.addRow({
    metric: isAr ? 'نوع التقرير' : 'Report Type',
    value: params.reportType,
    basis: params.analytics.asOfDate,
  });
  summarySheet.addRow({
    metric: isAr ? 'إجمالي القوى العاملة الحالية' : 'Current Headcount',
    value: params.analytics.currentHeadcount,
    basis: isAr ? 'حقائق تاريخية وحالية' : 'Historical/Current Fact',
  });
  summarySheet.addRow({
    metric: isAr ? 'الموظفون النشطون' : 'Active Headcount',
    value: params.analytics.activeHeadcount,
    basis: isAr ? 'حقائق حالية' : 'Current Fact',
  });
  summarySheet.addRow({
    metric: isAr ? 'العدد المعتمد المستهدف' : 'Approved Headcount Target',
    value: params.analytics.approvedHeadcountTarget,
    basis: isAr ? 'الهيكل المعتمد' : 'Approved Org Plan',
  });
  summarySheet.addRow({
    metric: isAr ? 'الشواغر المفتوحة (%)' : 'Open Vacancies (%)',
    value: `${params.analytics.openVacanciesCount} (${params.analytics.vacancyRatePercent}%)`,
    basis: isAr ? 'حقائق حالية' : 'Current Fact',
  });
  summarySheet.addRow({
    metric: isAr ? 'تغطية المهارات والكفاءات' : 'Competency Coverage',
    value: `${params.analytics.skillsCompetencyCoverage.overallCompetencyCoveragePercent}%`,
    basis: 'Phase 3.3 / Org Baseline',
  });
  summarySheet.addRow({
    metric: isAr ? 'تغطية التعاقب الوظيفي' : 'Succession Coverage',
    value: `${params.analytics.successionCoverage.coveragePercent}% (${params.analytics.successionCoverage.coveredReadyNowCount} ready now)`,
    basis: 'Phase 3.4 Succession Plans',
  });
  summarySheet.addRow({
    metric: isAr ? 'متوسط التقدم في خطط التطوير' : 'Avg IDP Progress',
    value: `${params.analytics.developmentProgress.avgIdpProgressPercent}%`,
    basis: 'Phase 3.3 Development Plans',
  });

  // Department Staffing sheet
  if (
    [
      'annual_workforce_planning',
      'department_staffing_report',
      'executive_workforce_briefing',
      'three_year_strategy',
      'five_year_outlook',
    ].includes(params.reportType)
  ) {
    const deptSheet = workbook.addWorksheet(isAr ? 'التوظيف حسب الإدارة' : 'Department Staffing');
    deptSheet.columns = [
      { header: isAr ? 'الإدارة' : 'Department', key: 'dept', width: 32 },
      { header: isAr ? 'المستهدف المعتمد' : 'Approved Target', key: 'target', width: 16 },
      { header: isAr ? 'الفعلي النشط' : 'Active Headcount', key: 'active', width: 16 },
      { header: isAr ? 'الشواغر' : 'Open Vacancies', key: 'vacancies', width: 16 },
      { header: isAr ? 'نسبة الإشغال %' : 'Utilization %', key: 'util', width: 16 },
    ];
    styleHeaderRow(deptSheet.getRow(1));
    params.analytics.headcountByDepartment.forEach((d) => {
      deptSheet.addRow({
        dept: isAr && d.departmentNameAr ? d.departmentNameAr : d.departmentName,
        target: d.approvedTarget,
        active: d.currentHeadcount,
        vacancies: d.openVacancies,
        util: d.utilizationPercent,
      });
    });
  }

  // Forecast sheets (1Y / 3Y / 5Y)
  const activeForecast =
    params.reportType === 'five_year_outlook'
      ? params.forecast5Y
      : params.reportType === 'three_year_strategy'
        ? params.forecast3Y
        : params.forecast1Y;

  if (
    [
      'annual_workforce_planning',
      'three_year_strategy',
      'five_year_outlook',
      'executive_workforce_briefing',
      'department_staffing_report',
    ].includes(params.reportType)
  ) {
    const fcSheet = workbook.addWorksheet(
      `${activeForecast.horizonYears}Y Forecast`,
    );
    fcSheet.columns = [
      { header: 'Year', key: 'year', width: 12 },
      { header: 'Confidence', key: 'conf', width: 20 },
      { header: 'Projected Headcount', key: 'headcount', width: 20 },
      { header: 'Expected Attritions', key: 'attrition', width: 18 },
      { header: 'Expansion Demand', key: 'expansion', width: 18 },
      { header: 'Total Vacancies', key: 'vacancies', width: 16 },
      { header: 'Internal Succession Fills', key: 'internal', width: 22 },
      { header: 'External Hiring Needed', key: 'external', width: 22 },
      ...(params.canAccessCost
        ? [{ header: 'Est. Employment Cost', key: 'cost', width: 22 }]
        : []),
    ];
    styleHeaderRow(fcSheet.getRow(1));
    activeForecast.yearlyProjections.forEach((pt) => {
      fcSheet.addRow({
        year: pt.yearLabel,
        conf: activeForecast.confidenceLevel,
        headcount: pt.projectedHeadcount,
        attrition: pt.expectedAttritions,
        expansion: pt.expansionDemand,
        vacancies: pt.vacanciesToFill,
        internal: pt.internalSuccessionFills,
        external: pt.externalRecruitmentNeeded,
        ...(params.canAccessCost
          ? { cost: pt.estimatedEmploymentCost ?? 'Not supplied' }
          : {}),
      });
    });
  }

  // Cost report sheet (strict RBAC gated!)
  if (
    params.canAccessCost &&
    params.costMetrics &&
    ['workforce_cost_report', 'executive_workforce_briefing', 'annual_workforce_planning'].includes(
      params.reportType,
    )
  ) {
    const costSheet = workbook.addWorksheet(isAr ? 'التكلفة المجمعة' : 'Aggregated Cost Plan');
    costSheet.columns = [
      { header: 'Department', key: 'dept', width: 30 },
      { header: 'Cost Center', key: 'cc', width: 16 },
      { header: 'Headcount', key: 'hc', width: 14 },
      { header: `Monthly Payroll (${params.costMetrics.currency})`, key: 'payroll', width: 20 },
      { header: `Monthly Overhead (${params.costMetrics.currency})`, key: 'overhead', width: 20 },
      { header: 'Recruitment Cost', key: 'rec', width: 18 },
      { header: 'Training Budget', key: 'trn', width: 18 },
      { header: 'Allocated Annual Budget', key: 'budget', width: 22 },
      { header: 'Variance %', key: 'var', width: 14 },
    ];
    styleHeaderRow(costSheet.getRow(1));
    params.costMetrics.departmentCosts.forEach((dc) => {
      costSheet.addRow({
        dept: isAr && dc.departmentNameAr ? dc.departmentNameAr : dc.departmentName,
        cc: dc.costCenterCode || '',
        hc: dc.headcount,
        payroll: dc.payrollTotalMonthly,
        overhead: dc.employmentOverheadMonthly,
        rec: dc.recruitmentCostPeriod,
        trn: dc.trainingBudgetPeriod,
        budget: dc.allocatedBudgetPeriod,
        var: dc.variancePercent,
      });
    });
  }

  // Skills Gap Forecast sheet
  if (
    ['skills_gap_forecast', 'executive_workforce_briefing', 'three_year_strategy'].includes(
      params.reportType,
    )
  ) {
    const skSheet = workbook.addWorksheet(isAr ? 'توقعات فجوات المهارات' : 'Future Skills Gaps');
    skSheet.columns = [
      { header: 'Skill / Competency', key: 'skill', width: 32 },
      { header: 'Current Supply', key: 'supply', width: 16 },
      { header: 'Projected Demand', key: 'demand', width: 18 },
      { header: 'Shortage Gap', key: 'gap', width: 16 },
      { header: 'Severity', key: 'sev', width: 14 },
      { header: 'Linked Succession Roles', key: 'succ', width: 22 },
      { header: 'Active IDPs', key: 'idps', width: 14 },
      { header: 'Recommended Action', key: 'act', width: 42 },
    ];
    styleHeaderRow(skSheet.getRow(1));
    params.skillsReport.items.forEach((item) => {
      skSheet.addRow({
        skill: item.skill,
        supply: item.currentEmployeesWithSkill,
        demand: item.projectedFutureDemandCount,
        gap: item.shortageGap,
        sev: item.severity,
        succ: item.linkedSuccessionCriticalRolesCount,
        idps: item.existingActiveIdpsAddressing,
        act: isAr ? item.recommendedActionAr : item.recommendedAction,
      });
    });
  }

  // Scenario Comparison sheet
  if (
    ['scenario_comparison_report', 'executive_workforce_briefing', 'five_year_outlook'].includes(
      params.reportType,
    )
  ) {
    const scSheet = workbook.addWorksheet(isAr ? 'مقارنة السيناريوهات' : 'Scenario Comparison');
    scSheet.columns = [
      { header: 'Scenario', key: 'name', width: 34 },
      { header: 'Archetype', key: 'arch', width: 24 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Version', key: 'ver', width: 10 },
      { header: 'Baseline', key: 'base', width: 12 },
      { header: 'Required Headcount', key: 'req', width: 18 },
      { header: 'Net Delta', key: 'delta', width: 12 },
      { header: 'Staffing Gaps', key: 'gaps', width: 14 },
      { header: 'Recruitment Needs', key: 'rec', width: 18 },
      { header: 'Training Needs', key: 'trn', width: 16 },
      ...(params.canAccessCost
        ? [{ header: 'Est. Incremental Cost', key: 'cost', width: 22 }]
        : []),
    ];
    styleHeaderRow(scSheet.getRow(1));
    params.scenarios.forEach((sc) => {
      scSheet.addRow({
        name: isAr && sc.nameAr ? sc.nameAr : sc.name,
        arch: sc.archetype,
        status: sc.status,
        ver: sc.versionNumber,
        base: sc.computedImpact.baselineHeadcount,
        req: sc.computedImpact.requiredHeadcount,
        delta: sc.computedImpact.netHeadcountChange,
        gaps: sc.computedImpact.staffingGapsCount,
        rec: sc.computedImpact.recruitmentNeedsCount,
        trn: sc.computedImpact.trainingNeedsCount,
        ...(params.canAccessCost
          ? { cost: sc.computedImpact.estimatedIncrementalCost ?? 'Not supplied' }
          : {}),
      });
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const safeName = params.companyName.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerDownload(
    buffer as ArrayBuffer,
    `TalentPulse_${safeName}_${params.reportType}.xlsx`,
  );
}





