import type {
  AggregatedWorkforceCostMetrics,
  Branch,
  Company,
  DemoEnterpriseProfileKey,
  Department,
  DepartmentCostAllocation,
  DepartmentForecastProjection,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  ErpPayrollConfig,
  ExecutiveWorkforceAnalytics,
  ForecastConfidenceLevel,
  ForecastHorizonYears,
  FutureSkillForecastItem,
  FutureSkillsIntelligenceReport,
  IndividualDevelopmentPlan,
  JobLevel,
  KpiMeasurementRecord,
  Position,
  RetentionObservationRecord,
  SalaryBandRecord,
  ScenarioArchetype,
  ScenarioImpactResult,
  ScenarioParameters,
  SkillsGapAnalysis,
  StrategicAnalyticsFilters,
  StrategicDemoDatasetBundle,
  SuccessionPlan,
  TalentAssessment,
  TenureBucket,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkforceCostPlan,
  WorkforceCostSummary,
  WorkforceForecastAssumptions,
  WorkforceForecastResult,
  WorkforceForecastYearPoint,
  WorkforceScenario,
} from '../types/domain';
import { computeWorkforceCapabilityMap } from './talentIntelligence';

export const DEFAULT_STRATEGIC_FILTERS: StrategicAnalyticsFilters = {
  branchId: 'all',
  departmentId: 'all',
  jobFamily: 'all',
  positionId: 'all',
  jobLevel: 'all',
  reportingPeriod: 'all',
};

export const DEFAULT_FORECAST_ASSUMPTIONS: WorkforceForecastAssumptions = {
  annualGrowthRatePercent: 6,
  expectedAnnualAttritionPercent: null,
  useHistoricalAttritionWhenAvailable: true,
  internalPromotionFillRatePercent: 25,
  recruitmentLeadTimeDays: 45,
  trainingReskillingCapacityPercent: 30,
  plannedNewDepartmentsCount: 0,
  plannedNewDepartmentHeadcountEach: 0,
  automationEfficiencyPercent: 0,
  recruitmentCostPerHire: null,
  trainingBudgetPerEmployeeAnnual: null,
  averageAnnualEmploymentCost: null,
  currency: 'USD',
  assumptionNotes: 'Baseline planning assumptions; editable by authorized HR & Finance leadership.',
};

export const SCENARIO_ARCHETYPE_CATALOG: Array<{
  archetype: ScenarioArchetype;
  labelEn: string;
  labelAr: string;
  descEn: string;
  descAr: string;
  defaultParams: Partial<ScenarioParameters>;
}> = [
  {
    archetype: 'company_expansion',
    labelEn: 'Company Expansion',
    labelAr: 'توسع الشركة العام',
    descEn: 'Scale organization-wide headcount across core operational and support units.',
    descAr: 'توسيع القوى العاملة عبر الإدارات التشغيلية والمساندة.',
    defaultParams: {
      targetHeadcountDeltaPercent: 18,
      newRolesCount: 15,
      newBranchOrDeptCount: 1,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.15,
      outsourcingSharePercent: 0,
      horizonYears: 3,
      requiredFutureSkills: ['Strategic Leadership', 'Data Analytics', 'Change Management'],
    },
  },
  {
    archetype: 'new_department',
    labelEn: 'New Department Launch',
    labelAr: 'إطلاق إدارة جديدة',
    descEn: 'Model staffing, leadership pipeline, and skills needs for a new organizational unit.',
    descAr: 'نمذجة التوظيف والقيادات والمهارات اللازمة لإطلاق إدارة جديدة.',
    defaultParams: {
      targetHeadcountDeltaPercent: 10,
      newRolesCount: 12,
      newBranchOrDeptCount: 1,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.2,
      outsourcingSharePercent: 0,
      horizonYears: 1,
      requiredFutureSkills: ['Department Governance', 'Digital Operations', 'Project Delivery'],
    },
  },
  {
    archetype: 'new_hospital_branch',
    labelEn: 'New Hospital Branch',
    labelAr: 'افتتاح فرع مستشفى جديد',
    descEn: 'Clinical & administrative workforce staffing for a new specialist hospital facility.',
    descAr: 'تخطيط الكوادر الطبية والتمريضية والإدارية لفرع مستشفى تخصصي جديد.',
    defaultParams: {
      targetHeadcountDeltaPercent: 28,
      newRolesCount: 35,
      newBranchOrDeptCount: 1,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.3,
      outsourcingSharePercent: 5,
      horizonYears: 3,
      requiredFutureSkills: ['ICU Clinical Care', 'JCI Patient Safety', 'Clinical Pharmacy', 'Healthcare Informatics'],
    },
  },
  {
    archetype: 'factory_production_expansion',
    labelEn: 'Factory Production Expansion',
    labelAr: 'توسع خطوط الإنتاج الصناعي',
    descEn: 'Add shifts, technicians, quality engineers, and maintenance capacity for production scaling.',
    descAr: 'إضافة ورديات وفنيي إنتاج ومهندسي جودة وصيانة لرفع الطاقة الإنتاجية.',
    defaultParams: {
      targetHeadcountDeltaPercent: 22,
      newRolesCount: 28,
      newBranchOrDeptCount: 1,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 5,
      reskillingBudgetMultiplier: 1.25,
      outsourcingSharePercent: 0,
      horizonYears: 3,
      requiredFutureSkills: ['CNC & PLC Automation', 'ISO 9001 Quality Assurance', 'Preventive Maintenance', 'Lean Six Sigma'],
    },
  },
  {
    archetype: 'recruitment_freeze',
    labelEn: 'Recruitment Freeze',
    labelAr: 'تجميد التوظيف الخارجي',
    descEn: 'Assess vacancy backlog, internal mobility, and critical-role risks when external hiring stops.',
    descAr: 'قياس أثر وقف التوظيف الخارجي على الشواغر والحراك الداخلي والوظائف الحرجة.',
    defaultParams: {
      targetHeadcountDeltaPercent: 0,
      newRolesCount: 0,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: true,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.35,
      outsourcingSharePercent: 0,
      horizonYears: 1,
      requiredFutureSkills: ['Cross-Functional Agility', 'Internal Mobility Readiness'],
    },
  },
  {
    archetype: 'restructuring',
    labelEn: 'Organizational Restructuring',
    labelAr: 'إعادة الهيكلة التنظيمية',
    descEn: 'Evaluate consolidation, redeployment pools, and leadership succession continuity.',
    descAr: 'تقييم دمج الوحدات وإعادة التوزيع الداخلي واستمرارية خطط التعاقب القيادية.',
    defaultParams: {
      targetHeadcountDeltaPercent: -8,
      newRolesCount: 4,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 10,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.4,
      outsourcingSharePercent: 0,
      horizonYears: 3,
      requiredFutureSkills: ['Process Consolidation', 'Cross-Skilling', 'Change Leadership'],
    },
  },
  {
    archetype: 'automation',
    labelEn: 'Automation & AI Enablement',
    labelAr: 'الأتمتة والتحول الرقمي',
    descEn: 'Model role transformation, reskilling priorities, and efficiency gains from automation.',
    descAr: 'نمذجة تحول المهام وأولويات إعادة التأهيل وكفاءة الأتمتة.',
    defaultParams: {
      targetHeadcountDeltaPercent: -5,
      newRolesCount: 6,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 15,
      reskillingBudgetMultiplier: 1.5,
      outsourcingSharePercent: 0,
      horizonYears: 3,
      requiredFutureSkills: ['Process Automation', 'AI Operations Governance', 'Data Engineering'],
    },
  },
  {
    archetype: 'increased_training',
    labelEn: 'Accelerated Reskilling & Training',
    labelAr: 'برنامج التدريب وإعادة التأهيل المكثف',
    descEn: 'Increase training investment to raise internal succession readiness and close skill gaps.',
    descAr: 'رفع الاستثمار التدريبي لتسريع جاهزية التعاقب وسد فجوات المهارات.',
    defaultParams: {
      targetHeadcountDeltaPercent: 4,
      newRolesCount: 3,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.8,
      outsourcingSharePercent: 0,
      horizonYears: 1,
      requiredFutureSkills: ['Technical Mastery', 'Leadership Pipeline', 'Professional Certifications'],
    },
  },
  {
    archetype: 'outsourcing',
    labelEn: 'Selective Function Outsourcing',
    labelAr: 'الإسناد الخارجي لوظائف مساندة',
    descEn: 'Shift non-core workloads to external partners while retaining critical internal governance.',
    descAr: 'نقل مهام غير أساسية لشركاء خارجيين مع الحفاظ على الحوكمة والوظائف الحرجة داخلياً.',
    defaultParams: {
      targetHeadcountDeltaPercent: -6,
      newRolesCount: 2,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.1,
      outsourcingSharePercent: 20,
      horizonYears: 3,
      requiredFutureSkills: ['Vendor SLA Governance', 'Contract Compliance'],
    },
  },
];

function computeTenureBuckets(employees: Employee[], refDate = new Date()): TenureBucket[] {
  const counts: Record<TenureBucket['key'], number> = {
    under_1y: 0,
    '1_to_3y': 0,
    '3_to_5y': 0,
    over_5y: 0,
    unknown: 0,
  };
  const activeEmps = employees.filter((e) => e.status === 'active');
  for (const emp of activeEmps) {
    if (!emp.hireDate) {
      counts.unknown += 1;
      continue;
    }
    const d = new Date(emp.hireDate);
    if (Number.isNaN(d.getTime())) {
      counts.unknown += 1;
      continue;
    }
    const years = (refDate.getTime() - d.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    if (years < 1) counts.under_1y += 1;
    else if (years < 3) counts['1_to_3y'] += 1;
    else if (years < 5) counts['3_to_5y'] += 1;
    else counts.over_5y += 1;
  }
  const total = Math.max(1, activeEmps.length);
  return [
    {
      key: 'under_1y',
      label: '< 1 Year',
      labelAr: 'أقل من سنة',
      count: counts.under_1y,
      sharePercent: Number(((counts.under_1y / total) * 100).toFixed(1)),
    },
    {
      key: '1_to_3y',
      label: '1 – 3 Years',
      labelAr: '1 – 3 سنوات',
      count: counts['1_to_3y'],
      sharePercent: Number(((counts['1_to_3y'] / total) * 100).toFixed(1)),
    },
    {
      key: '3_to_5y',
      label: '3 – 5 Years',
      labelAr: '3 – 5 سنوات',
      count: counts['3_to_5y'],
      sharePercent: Number(((counts['3_to_5y'] / total) * 100).toFixed(1)),
    },
    {
      key: 'over_5y',
      label: '> 5 Years',
      labelAr: 'أكثر من 5 سنوات',
      count: counts.over_5y,
      sharePercent: Number(((counts.over_5y / total) * 100).toFixed(1)),
    },
    ...(counts.unknown > 0
      ? [
          {
            key: 'unknown' as const,
            label: 'Hire Date Missing',
            labelAr: 'تاريخ التعيين غير مسجل',
            count: counts.unknown,
            sharePercent: Number(((counts.unknown / total) * 100).toFixed(1)),
          },
        ]
      : []),
  ];
}

export function filterWorkforceSlice(params: {
  filters: StrategicAnalyticsFilters;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingEnrollments: TrainingEnrollment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
}) {
  const { filters } = params;
  const activeDepts = params.departments.filter((d) => d.status !== 'archived');
  const activePositions = params.positions.filter((p) => p.approvalStatus !== 'archived');

  const deptBranchMap = new Map(activeDepts.map((d) => [d.id, d.branchId]));
  const posMap = new Map(activePositions.map((p) => [p.id, p]));

  const filteredDepartments = activeDepts.filter((d) => {
    if (filters.branchId !== 'all' && d.branchId !== filters.branchId) return false;
    if (filters.departmentId !== 'all' && d.id !== filters.departmentId) return false;
    return true;
  });
  const allowedDeptSet = new Set(filteredDepartments.map((d) => d.id));

  const filteredPositions = activePositions.filter((p) => {
    if (!allowedDeptSet.has(p.departmentId)) return false;
    if (filters.positionId !== 'all' && p.id !== filters.positionId) return false;
    if (filters.jobFamily !== 'all' && p.jobFamily !== filters.jobFamily) return false;
    if (filters.jobLevel !== 'all' && p.jobLevel !== filters.jobLevel) return false;
    return true;
  });
  const allowedPosSet = new Set(filteredPositions.map((p) => p.id));

  const hasPositionAttributeFilter =
    filters.positionId !== 'all' || filters.jobFamily !== 'all' || filters.jobLevel !== 'all';

  const filteredEmployees = params.employees.filter((e) => {
    const empBranch = e.branchId || deptBranchMap.get(e.departmentId);
    if (filters.branchId !== 'all' && empBranch !== filters.branchId) return false;
    if (filters.departmentId !== 'all' && e.departmentId !== filters.departmentId) return false;
    if (hasPositionAttributeFilter) {
      if (!e.positionId || !allowedPosSet.has(e.positionId)) return false;
    }
    return true;
  });
  const empIdSet = new Set(filteredEmployees.map((e) => e.id));

  const matchesPeriod = (periodLabel?: string, dateStr?: string) => {
    if (filters.reportingPeriod === 'all') return true;
    const p = filters.reportingPeriod.toLowerCase();
    if (periodLabel && periodLabel.toLowerCase().includes(p)) return true;
    if (dateStr && dateStr.toLowerCase().includes(p)) return true;
    return false;
  };

  const filteredEvaluations = params.evaluations.filter((ev) => {
    if (!empIdSet.has(ev.employeeId)) return false;
    if (filters.reportingPeriod !== 'all' && !matchesPeriod(ev.periodLabel, ev.dueDate)) return false;
    return true;
  });

  const filteredIdps = params.developmentPlans.filter((idp) => {
    if (!empIdSet.has(idp.employeeId)) return false;
    return true;
  });

  const filteredEnrollments = params.trainingEnrollments.filter((enr) => {
    if (!empIdSet.has(enr.employeeId)) return false;
    if (
      filters.reportingPeriod !== 'all' &&
      !matchesPeriod(undefined, enr.startedAt || enr.completedAt || enr.dueDate)
    ) {
      return false;
    }
    return true;
  });

  const filteredSuccessionPlans = params.successionPlans.filter((sp) => {
    if (!allowedDeptSet.has(sp.departmentId)) return false;
    if (filters.positionId !== 'all' && sp.positionId !== filters.positionId) return false;
    if (filters.jobFamily !== 'all' && sp.jobFamily !== filters.jobFamily) return false;
    if (filters.jobLevel !== 'all' && sp.jobLevel !== filters.jobLevel) return false;
    return true;
  });

  const filteredRetentionRecords = params.retentionRecords.filter((r) => {
    if (!allowedDeptSet.has(r.departmentId)) return false;
    if (filters.branchId !== 'all' && r.branchId && r.branchId !== filters.branchId) return false;
    if (filters.reportingPeriod !== 'all' && !matchesPeriod(r.periodLabel)) return false;
    return true;
  });

  return {
    filteredBranches:
      filters.branchId === 'all'
        ? params.branches.filter((b) => b.status === 'active')
        : params.branches.filter((b) => b.id === filters.branchId),
    filteredDepartments,
    filteredPositions,
    filteredEmployees,
    filteredEvaluations,
    filteredIdps,
    filteredEnrollments,
    filteredSuccessionPlans,
    filteredRetentionRecords,
    posMap,
  };
}

/**
 * Computes strictly aggregated Workforce Cost Intelligence metrics.
 * Returns null if caller lacks financial authorization.
 * Never estimates individual employee salaries from job titles.
 */
export function computeWorkforceCostMetrics(params: {
  canAccessFinancials: boolean;
  filters: StrategicAnalyticsFilters;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  costPlan: WorkforceCostPlan | null;
  erpConfig?: ErpPayrollConfig | null;
  erpCostSummary?: WorkforceCostSummary | null;
}): AggregatedWorkforceCostMetrics | null {
  if (!params.canAccessFinancials) return null;

  const { filteredBranches, filteredDepartments, filteredEmployees, filteredPositions } =
    filterWorkforceSlice({
      filters: params.filters,
      branches: params.branches,
      departments: params.departments,
      positions: params.positions,
      employees: params.employees,
      evaluations: [],
      developmentPlans: [],
      trainingEnrollments: [],
      successionPlans: [],
      retentionRecords: [],
    });

  const deptSet = new Set(filteredDepartments.map((d) => d.id));
  const branchMap = new Map(filteredBranches.map((b) => [b.id, b.name]));
  const posLevelFilter = params.filters.jobLevel;
  const posCodeFilterSet = new Set(filteredPositions.map((p) => p.code));

  if (params.costPlan) {
    const plan = params.costPlan;
    const deptAllocs = plan.departmentAllocations.filter((a) => {
      if (!deptSet.has(a.departmentId)) return false;
      if (params.filters.branchId !== 'all' && a.branchId && a.branchId !== params.filters.branchId) {
        return false;
      }
      return true;
    });

    const totalMonthlyPayroll = Number(
      deptAllocs.reduce((s, d) => s + Number(d.payrollTotalMonthly || 0), 0).toFixed(2),
    );
    const totalMonthlyEmploymentCost = Number(
      deptAllocs
        .reduce(
          (s, d) => s + Number(d.payrollTotalMonthly || 0) + Number(d.employmentOverheadMonthly || 0),
          0,
        )
        .toFixed(2),
    );
    const totalRecruitmentCost = Number(
      deptAllocs.reduce((s, d) => s + Number(d.recruitmentCostPeriod || 0), 0).toFixed(2),
    );
    const totalTrainingBudget = Number(
      deptAllocs.reduce((s, d) => s + Number(d.trainingBudgetPeriod || 0), 0).toFixed(2),
    );
    const suppliedOvertimeEntries = deptAllocs.filter(
      (d) => typeof d.overtimeCostPeriod === 'number' && d.overtimeCostPeriod !== null,
    );
    const totalOvertimeCost =
      suppliedOvertimeEntries.length > 0
        ? Number(
            suppliedOvertimeEntries
              .reduce((s, d) => s + Number(d.overtimeCostPeriod || 0), 0)
              .toFixed(2),
          )
        : null;
    const totalWorkforceBudget = Number(
      deptAllocs.reduce((s, d) => s + Number(d.allocatedBudgetPeriod || 0), 0).toFixed(2),
    );
    const annualizedPayrollTotal = Number((totalMonthlyEmploymentCost * 12).toFixed(2));
    const totalHeadcountCovered = deptAllocs.reduce((s, d) => s + Number(d.headcount || 0), 0);
    const budgetVariancePercent =
      totalWorkforceBudget > 0
        ? Number(
            (((annualizedPayrollTotal - totalWorkforceBudget) / totalWorkforceBudget) * 100).toFixed(
              1,
            ),
          )
        : 0;

    // Aggregate by branch
    const branchAcc = new Map<
      string,
      { branchId: string; branchName: string; headcount: number; monthlyPayroll: number; annualBudget: number }
    >();
    for (const d of deptAllocs) {
      const bId = d.branchId || 'unassigned';
      const cur = branchAcc.get(bId) || {
        branchId: bId,
        branchName: branchMap.get(bId) || (bId === 'unassigned' ? 'Headquarters / Shared' : bId),
        headcount: 0,
        monthlyPayroll: 0,
        annualBudget: 0,
      };
      cur.headcount += d.headcount;
      cur.monthlyPayroll = Number((cur.monthlyPayroll + d.payrollTotalMonthly).toFixed(2));
      cur.annualBudget = Number((cur.annualBudget + d.allocatedBudgetPeriod).toFixed(2));
      branchAcc.set(bId, cur);
    }

    const salaryBands: SalaryBandRecord[] = plan.positionCostBenchmarks
      .filter((pb) => {
        if (posLevelFilter !== 'all' && pb.jobLevel !== posLevelFilter) return false;
        if (params.filters.positionId !== 'all' && pb.positionId && pb.positionId !== params.filters.positionId) {
          return false;
        }
        return true;
      })
      .map((pb) => ({
        positionCode: pb.positionCode,
        positionTitle: pb.positionTitle,
        jobLevel: String(pb.jobLevel),
        currency: plan.currency,
        minMonthly: pb.bandMinMonthly,
        midMonthly: pb.bandMidMonthly,
        maxMonthly: pb.bandMaxMonthly,
        payrollPeriod: plan.reportingPeriod,
      }));

    return {
      reportingPeriod:
        params.filters.reportingPeriod !== 'all'
          ? params.filters.reportingPeriod
          : plan.reportingPeriod,
      currency: plan.currency,
      sourceLabel: plan.erpSourceProvider
        ? `Workforce Cost Plan + ${plan.erpSourceProvider}`
        : 'Authorized Workforce Cost Plan',
      totalHeadcountCovered,
      totalMonthlyPayroll,
      totalMonthlyEmploymentCost,
      annualizedPayrollTotal,
      totalRecruitmentCost,
      totalTrainingBudget,
      totalOvertimeCost,
      totalWorkforceBudget,
      budgetVariancePercent,
      departmentCosts: deptAllocs,
      branchCosts: Array.from(branchAcc.values()),
      salaryBands,
      individualSalaryNotice:
        'Aggregated department, branch, and position-band figures only. Individual employee compensation is never disclosed or estimated from job titles.',
      individualSalaryNoticeAr:
        'أرقام مجمعة على مستوى الإدارة والفرع والنطاق الوظيفي فقط. لا يتم عرض أو تقدير رواتب الأفراد من المسميات الوظيفية إطلاقاً.',
    };
  }

  // Fallback: read from Phase 4.1 authorized ERP config or summary if available
  if (params.erpConfig) {
    const activeEmps = filteredEmployees.filter((e) => e.status === 'active');
    const bandMidValues = params.erpConfig.salaryBands
      .map((b) => Number(b.midMonthly || 0))
      .filter((n) => n > 0);
    const avgBandMid =
      bandMidValues.length > 0
        ? bandMidValues.reduce((s, n) => s + n, 0) / bandMidValues.length
        : 0;

    const deptCosts: DepartmentCostAllocation[] = params.erpConfig.costCenterMappings
      .filter((cc) => !cc.departmentId || deptSet.has(cc.departmentId))
      .map((cc) => {
        const dept = filteredDepartments.find((d) => d.id === cc.departmentId);
        const hc = cc.departmentId
          ? activeEmps.filter((e) => e.departmentId === cc.departmentId).length
          : 0;
        const monthlyBudget = Number((Number(cc.annualBudget || 0) / 12).toFixed(2));
        const monthlyPayroll =
          avgBandMid > 0 && hc > 0 ? Number((hc * avgBandMid).toFixed(2)) : monthlyBudget;
        const variancePercent =
          monthlyBudget > 0
            ? Number((((monthlyPayroll - monthlyBudget) / monthlyBudget) * 100).toFixed(1))
            : 0;
        return {
          departmentId: cc.departmentId || cc.code,
          departmentName: dept?.name || cc.name,
          departmentNameAr: dept?.nameAr || cc.nameAr,
          branchId: dept?.branchId,
          costCenterCode: cc.code,
          headcount: hc,
          payrollTotalMonthly: monthlyPayroll,
          employmentOverheadMonthly: 0,
          recruitmentCostPeriod: 0,
          trainingBudgetPeriod: 0,
          overtimeCostPeriod: null,
          allocatedBudgetPeriod: Number(cc.annualBudget || 0),
          variancePercent,
        };
      });

    const totalMonthlyPayroll = Number(
      deptCosts.reduce((s, d) => s + d.payrollTotalMonthly, 0).toFixed(2),
    );
    const totalWorkforceBudget = Number(
      deptCosts.reduce((s, d) => s + d.allocatedBudgetPeriod, 0).toFixed(2),
    );
    const bands = params.erpConfig.salaryBands.filter((b) => {
      if (posLevelFilter !== 'all' && b.jobLevel !== posLevelFilter) return false;
      if (params.filters.positionId !== 'all' && !posCodeFilterSet.has(b.positionCode)) return false;
      return true;
    });

    return {
      reportingPeriod: params.erpCostSummary?.payrollPeriod || 'Current Period',
      currency: params.erpConfig.defaultCurrency || 'USD',
      sourceLabel: `Phase 4.1 ERP Bridge (${params.erpConfig.providerName})`,
      totalHeadcountCovered: activeEmps.length,
      totalMonthlyPayroll,
      totalMonthlyEmploymentCost: totalMonthlyPayroll,
      annualizedPayrollTotal: Number((totalMonthlyPayroll * 12).toFixed(2)),
      totalRecruitmentCost: 0,
      totalTrainingBudget: 0,
      totalOvertimeCost: null,
      totalWorkforceBudget,
      budgetVariancePercent:
        totalWorkforceBudget > 0
          ? Number(
              (((totalMonthlyPayroll * 12 - totalWorkforceBudget) / totalWorkforceBudget) * 100).toFixed(
                1,
              ),
            )
          : 0,
      departmentCosts: deptCosts,
      branchCosts: [],
      salaryBands: bands,
      individualSalaryNotice:
        'Aggregated ERP cost centers and approved pay bands only. Individual employee compensation is protected.',
      individualSalaryNoticeAr:
        'مراكز تكلفة ERP ونطاقات الرواتب المعتمدة بشكل مجمع فقط. الرواتب الفردية محمية.',
    };
  }

  return null;
}

export function computeExecutiveWorkforceAnalytics(params: {
  companyName: string;
  filters: StrategicAnalyticsFilters;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  canAccessCost: boolean;
  costPlan: WorkforceCostPlan | null;
  erpConfig?: ErpPayrollConfig | null;
  erpCostSummary?: WorkforceCostSummary | null;
}): ExecutiveWorkforceAnalytics {
  const {
    filteredDepartments,
    filteredPositions,
    filteredEmployees,
    filteredEvaluations,
    filteredIdps,
    filteredEnrollments,
    filteredSuccessionPlans,
    filteredRetentionRecords,
  } = filterWorkforceSlice({
    filters: params.filters,
    branches: params.branches,
    departments: params.departments,
    positions: params.positions,
    employees: params.employees,
    evaluations: params.evaluations,
    developmentPlans: params.developmentPlans,
    trainingEnrollments: params.trainingEnrollments,
    successionPlans: params.successionPlans,
    retentionRecords: params.retentionRecords,
  });

  const activeEmps = filteredEmployees.filter((e) => e.status === 'active');
  const inactiveEmps = filteredEmployees.filter((e) => e.status !== 'active');

  const deptMap = new Map(filteredDepartments.map((d) => [d.id, d]));

  const headcountByDepartment = filteredDepartments.map((dept) => {
    const activeCount = activeEmps.filter((e) => e.departmentId === dept.id).length;
    const currentCount = Math.max(activeCount, Number(dept.currentHeadcount || 0));
    const target = Number(dept.headcountTarget || 0);
    const openVacancies = Math.max(0, target - currentCount);
    const utilizationPercent = target > 0 ? Number(((currentCount / target) * 100).toFixed(1)) : 0;
    return {
      departmentId: dept.id,
      departmentName: dept.name,
      departmentNameAr: dept.nameAr,
      branchId: dept.branchId,
      approvedTarget: target,
      currentHeadcount: currentCount,
      openVacancies,
      utilizationPercent,
    };
  });

  const headcountByPosition = filteredPositions.map((pos) => {
    const occupied = Math.max(
      activeEmps.filter((e) => e.positionId === pos.id).length,
      Number(pos.occupiedCount || 0),
    );
    const approved = Number(pos.approvedCount || 0);
    return {
      positionId: pos.id,
      positionTitle: pos.title,
      positionTitleAr: pos.titleAr,
      departmentId: pos.departmentId,
      departmentName: deptMap.get(pos.departmentId)?.name || pos.departmentId,
      jobFamily: pos.jobFamily,
      jobLevel: pos.jobLevel,
      approvedCount: approved,
      occupiedCount: occupied,
      vacancies: Math.max(0, approved - occupied),
    };
  });

  const approvedHeadcountTarget = headcountByDepartment.reduce((s, d) => s + d.approvedTarget, 0);
  const openVacanciesCount = headcountByDepartment.reduce((s, d) => s + d.openVacancies, 0);
  const vacancyRatePercent =
    approvedHeadcountTarget > 0
      ? Number(((openVacanciesCount / approvedHeadcountTarget) * 100).toFixed(1))
      : 0;

  // Hiring & departure trend (from documented hire dates + retention exit records)
  const trendMap = new Map<string, { period: string; hires: number; departures: number }>();
  for (const emp of filteredEmployees) {
    if (!emp.hireDate) continue;
    const yr = String(emp.hireDate).slice(0, 4);
    if (!/^\d{4}$/.test(yr)) continue;
    const row = trendMap.get(yr) || { period: yr, hires: 0, departures: 0 };
    row.hires += 1;
    trendMap.set(yr, row);
  }
  for (const ret of filteredRetentionRecords) {
    const yrMatch = String(ret.periodLabel || '').match(/\d{4}/);
    const periodKey = yrMatch ? yrMatch[0] : ret.periodLabel || 'Historical';
    const row = trendMap.get(periodKey) || { period: periodKey, hires: 0, departures: 0 };
    row.departures +=
      Number(ret.voluntaryExits || 0) +
      Number(ret.involuntaryExits || 0) +
      Number(ret.retirements || 0);
    trendMap.set(periodKey, row);
  }
  const hiringTrend = Array.from(trendMap.values())
    .sort((a, b) => a.period.localeCompare(b.period))
    .slice(-6)
    .map((r) => ({ ...r, netChange: r.hires - r.departures }));

  // Tenure distribution
  const tenureDistribution = computeTenureBuckets(filteredEmployees);

  // Performance distribution from approved evaluations
  const approvedEvals = filteredEvaluations.filter(
    (ev) => ev.status === 'approved' || ev.status === 'closed',
  );
  const latestScoreByEmp = new Map<string, number>();
  for (const ev of approvedEvals) {
    if (typeof ev.calculatedScore === 'number') {
      latestScoreByEmp.set(ev.employeeId, ev.calculatedScore);
    }
  }
  let exceedsCount = 0;
  let meetsCount = 0;
  let developingCount = 0;
  for (const emp of activeEmps) {
    const sc = latestScoreByEmp.get(emp.id);
    if (sc === undefined) continue;
    if (sc >= 85) exceedsCount += 1;
    else if (sc >= 65) meetsCount += 1;
    else developingCount += 1;
  }
  const unratedCount = Math.max(0, activeEmps.length - (exceedsCount + meetsCount + developingCount));
  const perfDenom = Math.max(1, activeEmps.length);
  const performanceDistribution: ExecutiveWorkforceAnalytics['performanceDistribution'] = [
    {
      bandKey: 'exceeds',
      label: 'High / Exceeds Expectations (>=85%)',
      labelAr: 'أداء متميز (>=85%)',
      count: exceedsCount,
      sharePercent: Number(((exceedsCount / perfDenom) * 100).toFixed(1)),
    },
    {
      bandKey: 'meets',
      label: 'Solid / Meets Expectations (65–84%)',
      labelAr: 'أداء يفي بالتوقعات (65–84%)',
      count: meetsCount,
      sharePercent: Number(((meetsCount / perfDenom) * 100).toFixed(1)),
    },
    {
      bandKey: 'developing',
      label: 'Needs Development (<65%)',
      labelAr: 'يحتاج إلى تطوير (<65%)',
      count: developingCount,
      sharePercent: Number(((developingCount / perfDenom) * 100).toFixed(1)),
    },
    {
      bandKey: 'unrated',
      label: 'No Approved Evaluation in Scope',
      labelAr: 'دون تقييم معتمد ضمن النطاق',
      count: unratedCount,
      sharePercent: Number(((unratedCount / perfDenom) * 100).toFixed(1)),
    },
  ];

  // Skills & capability coverage
  const capabilityMap = computeWorkforceCapabilityMap({
    departments: filteredDepartments,
    positions: filteredPositions,
    employees: activeEmps,
    trainingCatalog: params.trainingCatalog,
    locale: 'en',
  });

  // Succession coverage
  const criticalPositionsTotal = filteredSuccessionPlans.length;
  const coveredReadyNowCount = filteredSuccessionPlans.filter(
    (s) => s.coverageStatus === 'covered_ready_now',
  ).length;
  const pipelineInProgressCount = filteredSuccessionPlans.filter(
    (s) => s.coverageStatus === 'pipeline_in_progress',
  ).length;
  const uncoveredCriticalCount = filteredSuccessionPlans.filter(
    (s) => s.coverageStatus === 'no_identified_successor',
  ).length;
  const coveragePercent =
    criticalPositionsTotal > 0
      ? Number(
          (((coveredReadyNowCount + pipelineInProgressCount) / criticalPositionsTotal) * 100).toFixed(
            1,
          ),
        )
      : 0;

  // Training & Development
  const completedEnrollments = filteredEnrollments.filter((e) => e.status === 'completed').length;
  const verifiedCertificates = filteredEnrollments.filter(
    (e) => e.verificationStatus === 'verified',
  ).length;
  const enrolledEmpSet = new Set(filteredEnrollments.map((e) => e.employeeId));
  const participationRatePercent =
    activeEmps.length > 0
      ? Number(((enrolledEmpSet.size / activeEmps.length) * 100).toFixed(1))
      : 0;
  const courseCostMap = new Map(
    params.trainingCatalog.map((c) => [c.id, Number(c.costAmount || 0)]),
  );
  const catalogSpendSum = filteredEnrollments.reduce(
    (sum, enr) =>
      sum +
      (enr.courseId ? courseCostMap.get(enr.courseId) || 0 : Number(enr.costAmount || 0)),
    0,
  );

  const approvedIdps = filteredIdps.filter((p) => p.approvalStatus === 'approved').length;
  const avgIdpProgressPercent =
    filteredIdps.length > 0
      ? Number(
          (
            filteredIdps.reduce((s, p) => s + Number(p.progressPercent || 0), 0) /
            filteredIdps.length
          ).toFixed(1),
        )
      : 0;
  const idpEmpSet = new Set(filteredIdps.map((p) => p.employeeId));
  const employeesWithActiveIdpPercent =
    activeEmps.length > 0
      ? Number(((idpEmpSet.size / activeEmps.length) * 100).toFixed(1))
      : 0;

  const costSummary = computeWorkforceCostMetrics({
    canAccessFinancials: params.canAccessCost,
    filters: params.filters,
    branches: params.branches,
    departments: params.departments,
    positions: params.positions,
    employees: params.employees,
    costPlan: params.costPlan,
    erpConfig: params.erpConfig,
    erpCostSummary: params.erpCostSummary,
  });

  const dataQualityNotes: string[] = [];
  const dataQualityNotesAr: string[] = [];
  if (activeEmps.length === 0) {
    dataQualityNotes.push('No active employees match the current filters.');
    dataQualityNotesAr.push('لا يوجد موظفون نشطون ضمن عوامل التصفية المحددة.');
  }
  if (approvedEvals.length === 0) {
    dataQualityNotes.push('No approved evaluations found in scope; performance bands show unrated counts.');
    dataQualityNotesAr.push('لا توجد تقييمات معتمدة ضمن النطاق؛ يظهر الموظفون كـ "دون تقييم معتمد".');
  }
  if (filteredRetentionRecords.length === 0) {
    dataQualityNotes.push('No historical retention/departure records logged in this scope.');
    dataQualityNotesAr.push('لم تُسجل بيانات دوران أو مغادرة تاريخية في هذا النطاق.');
  }
  if (!params.canAccessCost) {
    dataQualityNotes.push('Workforce cost metrics are restricted by role-based financial permissions.');
    dataQualityNotesAr.push('بيانات التكلفة والرواتب محجوبة وفق صلاحيات الوصول المالي.');
  }

  return {
    asOfDate: new Date().toISOString().slice(0, 10),
    companyName: params.companyName,
    currentHeadcount: filteredEmployees.length,
    activeHeadcount: activeEmps.length,
    inactiveHeadcount: inactiveEmps.length,
    approvedHeadcountTarget,
    openVacanciesCount,
    vacancyRatePercent,
    hiringTrend,
    headcountByDepartment,
    headcountByPosition,
    tenureDistribution,
    performanceDistribution,
    skillsCompetencyCoverage: {
      overallCompetencyCoveragePercent: capabilityMap.overallCompetencyCoveragePercent,
      certificationCoveragePercent: capabilityMap.certificationCoveragePercent,
      criticalShortagesCount: capabilityMap.criticalShortages.length,
      topMissingSkills: capabilityMap.criticalShortages.slice(0, 6).map((s) => s.skill),
    },
    successionCoverage: {
      criticalPositionsTotal,
      coveredReadyNowCount,
      pipelineInProgressCount,
      uncoveredCriticalCount,
      coveragePercent,
    },
    trainingInvestmentAndParticipation: {
      totalCatalogCourses: params.trainingCatalog.filter((c) => c.status === 'active').length,
      totalEnrollments: filteredEnrollments.length,
      completedEnrollments,
      verifiedCertificates,
      participationRatePercent,
      estimatedCatalogSpend:
        params.canAccessCost && catalogSpendSum > 0 ? Number(catalogSpendSum.toFixed(2)) : null,
      currency: costSummary?.currency || 'USD',
    },
    developmentProgress: {
      totalIdps: filteredIdps.length,
      approvedIdps,
      avgIdpProgressPercent,
      employeesWithActiveIdpPercent,
    },
    workforceCostSummary: costSummary,
    costAccessAuthorized: params.canAccessCost,
    dataQualityNotes,
    dataQualityNotesAr,
  };
}

/**
 * Deterministic 1Y / 3Y / 5Y Workforce Forecasting Engine.
 * Clearly separates baseline facts, user assumptions, and projections,
 * and refuses to fabricate forecasts when baseline or historical data is missing.
 */
export function computeWorkforceForecast(params: {
  horizonYears: ForecastHorizonYears;
  assumptions: WorkforceForecastAssumptions;
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  skillsGaps: SkillsGapAnalysis[];
  canAccessCost: boolean;
  costMetrics: AggregatedWorkforceCostMetrics | null;
}): WorkforceForecastResult {
  const activeDepts = params.departments.filter((d) => d.status !== 'archived');
  const activeEmps = params.employees.filter((e) => e.status === 'active');
  const startingHeadcount = activeEmps.length;

  const distinctPeriods = Array.from(
    new Set(params.retentionRecords.map((r) => String(r.periodLabel || '')).filter(Boolean)),
  );
  const historicalPeriodsAvailable = distinctPeriods.length;

  // Derive historical attrition rate if records exist
  let historicalAttritionPercent: number | null = null;
  if (params.retentionRecords.length > 0) {
    const totalAvgHeadcount = params.retentionRecords.reduce(
      (s, r) => s + (Number(r.headcountStart || 0) + Number(r.headcountEnd || 0)) / 2,
      0,
    );
    const totalExits = params.retentionRecords.reduce(
      (s, r) =>
        s +
        Number(r.voluntaryExits || 0) +
        Number(r.involuntaryExits || 0) +
        Number(r.retirements || 0),
      0,
    );
    if (totalAvgHeadcount > 0) {
      historicalAttritionPercent = Number(
        Math.min(60, Math.max(0, (totalExits / totalAvgHeadcount) * 100)).toFixed(1),
      );
    }
  }

  const effectiveAttritionPercentUsed =
    params.assumptions.useHistoricalAttritionWhenAvailable && historicalAttritionPercent !== null
      ? historicalAttritionPercent
      : params.assumptions.expectedAnnualAttritionPercent !== null
        ? Number(params.assumptions.expectedAnnualAttritionPercent)
        : historicalAttritionPercent;

  const insufficientDataReasons: string[] = [];
  const insufficientDataReasonsAr: string[] = [];

  if (startingHeadcount === 0) {
    insufficientDataReasons.push(
      'Active employee baseline is zero; cannot project reliable workforce growth or attrition without active headcount.',
    );
    insufficientDataReasonsAr.push(
      'عدد الموظفين النشطين يساوي صفراً؛ لا يمكن احتساب توقعات موثوقة بدون قاعدة موظفين فعلية.',
    );
  }
  if (historicalPeriodsAvailable < 2) {
    insufficientDataReasons.push(
      `Only ${historicalPeriodsAvailable} historical retention period(s) documented; projections rely heavily on management-defined assumptions.`,
    );
    insufficientDataReasonsAr.push(
      `يتوفر ${historicalPeriodsAvailable} فترة/فترات تاريخية للدوران الوظيفي فقط؛ تعتمد التوقعات بشكل رئيسي على افتراضات الإدارة المدخلة.`,
    );
  }
  if (effectiveAttritionPercentUsed === null) {
    insufficientDataReasons.push(
      'No historical turnover rate or explicit management attrition assumption supplied; attrition is not fabricated and defaults to 0%.',
    );
    insufficientDataReasonsAr.push(
      'لم يتوفر معدل دوران تاريخي أو افتراض صريح من الإدارة؛ لن يتم افتراض دوران وهمي (يُحتسب كـ 0% لحين التزويد).',
    );
  }

  let confidenceLevel: ForecastConfidenceLevel = 'high';
  if (startingHeadcount === 0 || (historicalPeriodsAvailable === 0 && params.assumptions.expectedAnnualAttritionPercent === null)) {
    confidenceLevel = 'insufficient_history';
  } else if (historicalPeriodsAvailable < 2) {
    confidenceLevel = 'low';
  } else if (historicalPeriodsAvailable < 3) {
    confidenceLevel = 'moderate';
  }

  const insufficientHistoricalData = confidenceLevel === 'insufficient_history';

  // Succession readiness pool counts
  const readyCandidatesCount = params.successionPlans.reduce((sum, sp) => {
    const ready = (sp.successors || []).filter(
      (c) => c.readinessLevel === 'ready_now' || c.readinessLevel === 'ready_1_2_years',
    ).length;
    return sum + ready;
  }, 0);

  const totalCurrentApprovedTarget = activeDepts.reduce(
    (s, d) => s + Math.max(Number(d.headcountTarget || 0), activeEmps.filter((e) => e.departmentId === d.id).length),
    0,
  );
  const currentOpenVacancies = Math.max(0, totalCurrentApprovedTarget - startingHeadcount);

  const avgAnnualEmploymentCost =
    params.canAccessCost
      ? params.assumptions.averageAnnualEmploymentCost ??
        (params.costMetrics && params.costMetrics.totalHeadcountCovered > 0
          ? Number(
              (
                params.costMetrics.annualizedPayrollTotal / params.costMetrics.totalHeadcountCovered
              ).toFixed(2),
            )
          : null)
      : null;

  const baseYear = new Date().getUTCFullYear();
  const yearlyProjections: WorkforceForecastYearPoint[] = [];

  let runningHeadcount = startingHeadcount;
  let remainingSuccessionPool = readyCandidatesCount;
  let cumulativeExpectedVacancies = 0;
  let cumulativeRecruitmentRequirements = 0;
  let cumulativeInternalSuccessionFills = 0;
  let totalCostAccumulator = 0;
  let anyCostCalculated = false;

  const attritionRate = (effectiveAttritionPercentUsed ?? 0) / 100;
  const growthRate = Number(params.assumptions.annualGrowthRatePercent || 0) / 100;
  const automationEff = Math.min(0.4, Math.max(0, Number(params.assumptions.automationEfficiencyPercent || 0) / 100));
  const internalFillPct = Math.min(1, Math.max(0, Number(params.assumptions.internalPromotionFillRatePercent || 0) / 100));

  for (let yr = 1; yr <= params.horizonYears; yr += 1) {
    const yearLabel = String(baseYear + yr);
    if (startingHeadcount === 0) {
      yearlyProjections.push({
        yearIndex: yr,
        yearLabel,
        projectedHeadcount: 0,
        baselineActiveBeforeChanges: 0,
        expectedAttritions: 0,
        expansionDemand: 0,
        vacanciesToFill: 0,
        internalSuccessionFills: 0,
        externalRecruitmentNeeded: 0,
        projectedSurplusOrShortage: 0,
        estimatedEmploymentCost: null,
        estimatedRecruitmentCost: null,
        estimatedTrainingCost: null,
      });
      continue;
    }

    const baselineBefore = runningHeadcount;
    const expectedAttritions = Math.round(baselineBefore * attritionRate);
    const newDeptHeadcount =
      yr === 1
        ? Math.max(0, Math.round(params.assumptions.plannedNewDepartmentsCount)) *
          Math.max(0, Math.round(params.assumptions.plannedNewDepartmentHeadcountEach))
        : 0;
    const rawExpansion = Math.round(baselineBefore * growthRate) + newDeptHeadcount;
    const automationSavings = Math.round(baselineBefore * (automationEff / params.horizonYears));
    const netExpansionDemand = rawExpansion - automationSavings;

    const backlogVacancy = yr === 1 ? currentOpenVacancies : 0;
    const vacanciesToFill = Math.max(0, expectedAttritions + netExpansionDemand + backlogVacancy);

    const desiredInternalFills = Math.round(vacanciesToFill * internalFillPct);
    const internalSuccessionFills = Math.min(
      vacanciesToFill,
      Math.max(desiredInternalFills, Math.min(remainingSuccessionPool, desiredInternalFills)),
    );
    remainingSuccessionPool = Math.max(0, remainingSuccessionPool - internalSuccessionFills);

    const externalRecruitmentNeeded = Math.max(0, vacanciesToFill - internalSuccessionFills);
    const targetHeadcountEnd = Math.max(0, baselineBefore + netExpansionDemand + backlogVacancy);
    const projectedEnd = Math.max(
      0,
      baselineBefore - expectedAttritions + internalSuccessionFills + externalRecruitmentNeeded,
    );
    const surplusOrShortage = projectedEnd - targetHeadcountEnd;

    let empCost: number | null = null;
    let recCost: number | null = null;
    let trnCost: number | null = null;
    if (params.canAccessCost) {
      if (avgAnnualEmploymentCost !== null) {
        empCost = Number((projectedEnd * avgAnnualEmploymentCost).toFixed(2));
        totalCostAccumulator += empCost;
        anyCostCalculated = true;
      }
      if (params.assumptions.recruitmentCostPerHire !== null) {
        recCost = Number(
          (externalRecruitmentNeeded * params.assumptions.recruitmentCostPerHire).toFixed(2),
        );
        totalCostAccumulator += recCost;
        anyCostCalculated = true;
      }
      if (params.assumptions.trainingBudgetPerEmployeeAnnual !== null) {
        trnCost = Number(
          (projectedEnd * params.assumptions.trainingBudgetPerEmployeeAnnual).toFixed(2),
        );
        totalCostAccumulator += trnCost;
        anyCostCalculated = true;
      }
    }

    cumulativeExpectedVacancies += vacanciesToFill;
    cumulativeRecruitmentRequirements += externalRecruitmentNeeded;
    cumulativeInternalSuccessionFills += internalSuccessionFills;
    runningHeadcount = projectedEnd;

    yearlyProjections.push({
      yearIndex: yr,
      yearLabel,
      projectedHeadcount: projectedEnd,
      baselineActiveBeforeChanges: baselineBefore,
      expectedAttritions,
      expansionDemand: netExpansionDemand,
      vacanciesToFill,
      internalSuccessionFills,
      externalRecruitmentNeeded,
      projectedSurplusOrShortage: surplusOrShortage,
      estimatedEmploymentCost: empCost,
      estimatedRecruitmentCost: recCost,
      estimatedTrainingCost: trnCost,
    });
  }

  // Department-level projections
  const departmentProjections: DepartmentForecastProjection[] = activeDepts.map((dept) => {
    const deptActive = activeEmps.filter((e) => e.departmentId === dept.id).length;
    const deptTarget = Math.max(deptActive, Number(dept.headcountTarget || 0));
    const openVac = Math.max(0, deptTarget - deptActive);
    const deptSuccession = params.successionPlans.filter((sp) => sp.departmentId === dept.id);
    const critCount = deptSuccession.length;
    const critCovered = deptSuccession.filter(
      (sp) => sp.coverageStatus !== 'no_identified_successor',
    ).length;

    const compoundGrowthFactor = Math.pow(1 + growthRate - automationEff / params.horizonYears, params.horizonYears);
    const projectedEnd =
      deptActive > 0 ? Math.max(0, Math.round(deptTarget * compoundGrowthFactor)) : deptTarget;
    const annualAttritionsTotal = Math.round(deptActive * attritionRate * params.horizonYears);
    const totalHiringNeeded = Math.max(0, projectedEnd - deptActive + annualAttritionsTotal);
    const deptGap = deptActive === 0 && deptTarget === 0 ? 0 : deptActive - projectedEnd;

    const deptPosSkills = Array.from(
      new Set(
        params.positions
          .filter((p) => p.departmentId === dept.id)
          .flatMap((p) => [...(p.technicalCompetencies || []), ...(p.requiredSkills || [])]),
      ),
    ).slice(0, 4);

    return {
      departmentId: dept.id,
      departmentName: dept.name,
      departmentNameAr: dept.nameAr,
      currentActive: deptActive,
      approvedTarget: deptTarget,
      openVacancies: openVac,
      projectedEndHeadcount: projectedEnd,
      totalExternalHiringNeeded: totalHiringNeeded,
      projectedGapEnd: deptGap,
      criticalRolesCount: critCount,
      criticalRolesCoveredCount: critCovered,
      criticalCoverageForecastPercent:
        critCount > 0 ? Number(((critCovered / critCount) * 100).toFixed(1)) : 100,
      topSkillsNeeded: deptPosSkills,
    };
  });

  const criticalRolesAtRiskCount = params.successionPlans.filter(
    (sp) => sp.coverageStatus === 'no_identified_successor',
  ).length;

  return {
    horizonYears: params.horizonYears,
    confidenceLevel,
    historicalPeriodsAvailable,
    insufficientHistoricalData,
    insufficientDataReasons,
    insufficientDataReasonsAr,
    effectiveAttritionPercentUsed,
    assumptionsApplied: params.assumptions,
    yearlyProjections,
    departmentProjections,
    summary: {
      startingHeadcount,
      endingProjectedHeadcount:
        yearlyProjections.length > 0
          ? yearlyProjections[yearlyProjections.length - 1].projectedHeadcount
          : startingHeadcount,
      cumulativeExpectedVacancies,
      cumulativeRecruitmentRequirements,
      cumulativeInternalSuccessionFills,
      endingNetStaffingDelta:
        (yearlyProjections.length > 0
          ? yearlyProjections[yearlyProjections.length - 1].projectedHeadcount
          : startingHeadcount) - startingHeadcount,
      criticalRolesAtRiskCount,
      projectedTotalCostHorizon: anyCostCalculated
        ? Number(totalCostAccumulator.toFixed(2))
        : null,
    },
    limitationsDisclaimer:
      'Forecast outputs are planning models derived from documented baseline records and explicit management assumptions — never guaranteed operational outcomes.',
    limitationsDisclaimerAr:
      'مخرجات التنبؤ هي نماذج تخطيطية مستندة إلى السجلات الحالية وافتراضات الإدارة المعلنة، وليست نتائج مستقبلية مضمونة.',
  };
}

/**
 * Pure non-mutating Scenario Simulator.
 * Calculates headcount, staffing gap, recruitment, training, succession & cost impact
 * without altering any LIVE employee, department, or position record.
 */
export function computeScenarioImpact(params: {
  archetype: ScenarioArchetype;
  parameters: ScenarioParameters;
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  successionPlans: SuccessionPlan[];
  canAccessCost: boolean;
  currency: string;
}): ScenarioImpactResult {
  const { parameters } = params;
  const targetDepts =
    parameters.targetDepartmentIds.length > 0
      ? new Set(parameters.targetDepartmentIds)
      : null;

  const scopedEmployees = params.employees.filter(
    (e) => e.status === 'active' && (!targetDepts || targetDepts.has(e.departmentId)),
  );
  const baselineHeadcount = scopedEmployees.length;

  const scopedSuccession = params.successionPlans.filter(
    (sp) => !targetDepts || targetDepts.has(sp.departmentId),
  );

  const deltaFromPct = Math.round(
    baselineHeadcount * (Number(parameters.targetHeadcountDeltaPercent || 0) / 100),
  );
  const restructuringImpact = -Math.round(
    baselineHeadcount * (Math.max(0, Number(parameters.restructuringReductionPercent || 0)) / 100),
  );
  const automationDisplaced = Math.round(
    baselineHeadcount * (Math.max(0, Number(parameters.automationDisplacementPercent || 0)) / 100),
  );
  const outsourcedCount = Math.round(
    baselineHeadcount * (Math.max(0, Number(parameters.outsourcingSharePercent || 0)) / 100),
  );

  const requiredHeadcount = Math.max(
    0,
    baselineHeadcount +
      deltaFromPct +
      Math.max(0, Math.round(parameters.newRolesCount || 0)) +
      restructuringImpact -
      Math.round(automationDisplaced * 0.5) -
      outsourcedCount,
  );

  const netHeadcountChange = requiredHeadcount - baselineHeadcount;
  const openPosVacancies = params.positions
    .filter((p) => p.approvalStatus !== 'archived' && (!targetDepts || targetDepts.has(p.departmentId)))
    .reduce((sum, p) => sum + Math.max(0, (p.approvedCount || 0) - (p.occupiedCount || 0)), 0);

  const rawGrowthDemand = Math.max(0, netHeadcountChange) + openPosVacancies;
  const redeployableCount = Math.min(
    baselineHeadcount,
    Math.max(0, automationDisplaced + Math.abs(restructuringImpact)),
  );
  const recruitmentNeedsCount = parameters.recruitmentFreezeActive
    ? 0
    : Math.max(0, rawGrowthDemand - Math.round(redeployableCount * 0.4));

  const staffingGapsCount = parameters.recruitmentFreezeActive
    ? rawGrowthDemand
    : Math.max(0, requiredHeadcount - baselineHeadcount - recruitmentNeedsCount);

  const trainingNeedsCount = Math.max(
    Math.round(
      baselineHeadcount *
        Math.min(0.65, Math.max(0.1, (Number(parameters.reskillingBudgetMultiplier || 1) - 1) * 0.6 + 0.15)),
    ),
    automationDisplaced + Math.max(0, netHeadcountChange),
  );

  // Skills analysis
  const existingSkillSet = new Set(
    scopedEmployees.flatMap((e) => (e.skills || []).map((s) => s.trim().toLowerCase())),
  );
  const requiredSkills = Array.from(
    new Set(
      (parameters.requiredFutureSkills || [])
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
  const unmetSkillsCount = requiredSkills.filter(
    (sk) => !existingSkillSet.has(sk.toLowerCase()),
  ).length;

  const criticalRolesTotal = scopedSuccession.length;
  const baseCovered = scopedSuccession.filter(
    (s) => s.coverageStatus !== 'no_identified_successor',
  ).length;
  const criticalRolesCoveredAfterScenario = parameters.recruitmentFreezeActive
    ? baseCovered
    : Math.min(
        criticalRolesTotal,
        baseCovered + (parameters.reskillingBudgetMultiplier >= 1.25 ? 1 : 0),
      );

  const successionImpactSummary = parameters.recruitmentFreezeActive
    ? `Recruitment freeze increases reliance on internal succession (${baseCovered}/${criticalRolesTotal} critical roles have identified candidates).`
    : parameters.reskillingBudgetMultiplier >= 1.25
      ? `Expanded training investment accelerates internal pipeline coverage (${criticalRolesCoveredAfterScenario}/${criticalRolesTotal} critical roles covered).`
      : `Scenario requires ${recruitmentNeedsCount} external hires while maintaining ${baseCovered}/${criticalRolesTotal} covered critical positions.`;

  const successionImpactSummaryAr = parameters.recruitmentFreezeActive
    ? `تجميد التوظيف يزيد الاعتماد على التعاقب الداخلي (${baseCovered} من ${criticalRolesTotal} وظائف حرجة لديها مرشحون).`
    : parameters.reskillingBudgetMultiplier >= 1.25
      ? `رفع الاستثمار التدريبي يسرّع تغطية مسار التعاقب (${criticalRolesCoveredAfterScenario} من ${criticalRolesTotal} وظائف حرجة مغطاة).`
      : `يتطلب السيناريو ${recruitmentNeedsCount} توظيفاً خارجياً مع تغطية ${baseCovered} من ${criticalRolesTotal} وظائف حرجة.`;

  let estimatedIncrementalCost: number | null = null;
  let estimatedTotalAnnualizedCost: number | null = null;
  if (params.canAccessCost) {
    const roleCost = parameters.assumedCostPerAddedRoleAnnual;
    const recCost = parameters.assumedRecruitmentCostPerHire;
    const trnCost = parameters.assumedTrainingProgramCost;
    if (roleCost !== null || recCost !== null || trnCost !== null) {
      const payrollDelta = roleCost !== null ? netHeadcountChange * roleCost : 0;
      const hiringCost = recCost !== null ? recruitmentNeedsCount * recCost : 0;
      const trainingCost = trnCost !== null ? trnCost * Number(parameters.reskillingBudgetMultiplier || 1) : 0;
      estimatedIncrementalCost = Number((payrollDelta + hiringCost + trainingCost).toFixed(2));
      if (roleCost !== null) {
        estimatedTotalAnnualizedCost = Number(
          (requiredHeadcount * roleCost + hiringCost + trainingCost).toFixed(2),
        );
      }
    }
  }

  return {
    requiredHeadcount,
    baselineHeadcount,
    netHeadcountChange,
    staffingGapsCount,
    recruitmentNeedsCount,
    trainingNeedsCount,
    redeployableCount,
    successionImpactSummary,
    successionImpactSummaryAr,
    criticalRolesCoveredAfterScenario,
    criticalRolesTotal,
    estimatedIncrementalCost,
    estimatedTotalAnnualizedCost,
    currency: params.currency,
    skillsRequirements: requiredSkills,
    unmetSkillsCount,
    liveIsolationNotice:
      'Simulation only — LIVE employee, department, evaluation, and succession records are untouched.',
  };
}

/**
 * Future Skills Intelligence linking current shortages, strategic scenarios,
 * succession pipelines, and Phase 3.3 Training Catalog & IDPs.
 */
export function computeFutureSkillsIntelligence(params: {
  positions: Position[];
  employees: Employee[];
  skillsGaps: SkillsGapAnalysis[];
  trainingCatalog: TrainingCatalogCourse[];
  developmentPlans: IndividualDevelopmentPlan[];
  successionPlans: SuccessionPlan[];
  scenarios: WorkforceScenario[];
  forecastGrowthRatePercent: number;
}): FutureSkillsIntelligenceReport {
  const activeEmps = params.employees.filter((e) => e.status === 'active');
  const activePositions = params.positions.filter((p) => p.approvalStatus !== 'archived');
  const activeCourses = params.trainingCatalog.filter((c) => c.status === 'active');

  const demandMap = new Map<
    string,
    {
      display: string;
      posRequiring: number;
      scenarioBoost: number;
      succCriticalRoles: number;
    }
  >();

  const ensureEntry = (rawSkill: string) => {
    const clean = rawSkill.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    let entry = demandMap.get(key);
    if (!entry) {
      entry = {
        display: clean,
        posRequiring: 0,
        scenarioBoost: 0,
        succCriticalRoles: 0,
      };
      demandMap.set(key, entry);
    }
    return entry;
  };

  for (const pos of activePositions) {
    const reqs = new Set([
      ...(pos.technicalCompetencies || []),
      ...(pos.behavioralCompetencies || []),
      ...(pos.requiredSkills || []),
      ...(pos.certifications || []),
    ]);
    const headcountWeight = Math.max(1, Number(pos.approvedCount || 1));
    for (const sk of reqs) {
      const entry = ensureEntry(sk);
      if (entry) entry.posRequiring += headcountWeight;
    }
  }

  for (const gap of params.skillsGaps) {
    for (const sk of [...(gap.missingCompetencies || []), ...(gap.improvementSkills || [])]) {
      const entry = ensureEntry(sk);
      if (entry && entry.posRequiring === 0) entry.posRequiring += 1;
    }
  }

  for (const sc of params.scenarios.filter((s) => s.status !== 'archived')) {
    for (const sk of sc.parameters.requiredFutureSkills || []) {
      const entry = ensureEntry(sk);
      if (entry) {
        entry.scenarioBoost += Math.max(2, Math.round(Math.max(1, sc.parameters.newRolesCount) * 0.4));
      }
    }
  }

  for (const sp of params.successionPlans) {
    const missingInSucc = new Set(
      (sp.successors || []).flatMap((c) => c.missingCompetencies || []),
    );
    for (const sk of missingInSucc) {
      const entry = ensureEntry(sk);
      if (entry) entry.succCriticalRoles += 1;
    }
  }

  const growthFactor = 1 + Math.max(0, Number(params.forecastGrowthRatePercent || 0)) / 100;

  const items: FutureSkillForecastItem[] = Array.from(demandMap.entries())
    .map(([key, info]) => {
      const currentEmpsWithSkill = activeEmps.filter((e) => {
        const empTokens = [...(e.skills || []), ...(e.certifications || [])].map((t) =>
          t.trim().toLowerCase(),
        );
        return empTokens.some((t) => t === key || t.includes(key) || key.includes(t));
      }).length;

      const projectedDemand = Math.max(
        info.posRequiring,
        Math.round(info.posRequiring * growthFactor) + info.scenarioBoost,
      );
      const shortageGap = Math.max(0, projectedDemand - currentEmpsWithSkill);

      const matchingCatalogCourses = activeCourses
        .filter((c) => {
          const targets = (c.skillsAddressed || []).map((s) => s.trim().toLowerCase());
          return targets.some((t) => t === key || t.includes(key) || key.includes(t)) ||
            c.title.toLowerCase().includes(key);
        })
        .slice(0, 3)
        .map((c) => ({
          id: c.id,
          title: c.title,
          provider: c.provider,
          durationLabel: c.durationLabel,
        }));

      const existingActiveIdpsAddressing = params.developmentPlans.filter((idp) =>
        (idp.identifiedSkillGaps || []).some((g) => g.trim().toLowerCase() === key),
      ).length;

      let severity: FutureSkillForecastItem['severity'] = 'covered';
      if (shortageGap >= 5 || (shortageGap > 0 && info.succCriticalRoles > 0)) {
        severity = 'critical';
      } else if (shortageGap >= 3) {
        severity = 'high';
      } else if (shortageGap > 0) {
        severity = 'moderate';
      }

      const recommendedAction =
        shortageGap === 0
          ? 'Current workforce coverage meets projected demand; sustain periodic refresher training.'
          : matchingCatalogCourses.length > 0
            ? `Enroll target staff via Phase 3.3 Training Catalog (${matchingCatalogCourses[0].title}) and link to active IDPs.`
            : 'Curate external training program or certification track in Phase 3.3 Catalog and integrate into IDPs.';

      const recommendedActionAr =
        shortageGap === 0
          ? 'التغطية الحالية تلبي الطلب المتوقع؛ استمر في برامج التنشيط الدورية.'
          : matchingCatalogCourses.length > 0
            ? `تسجيل الموظفين المستهدفين في برنامج (${matchingCatalogCourses[0].title}) وربطه بخطط التطوير الفردية.`
            : 'إضافة مسار تدريبي أو شهادة مهنية جديدة في دليل التدريب (المرحلة 3.3) وربطها بخطط التطوير.';

      return {
        skill: info.display,
        currentEmployeesWithSkill: currentEmpsWithSkill,
        currentPositionsRequiring: info.posRequiring,
        projectedFutureDemandCount: projectedDemand,
        shortageGap,
        severity,
        linkedSuccessionCriticalRolesCount: info.succCriticalRoles,
        matchingCatalogCourses,
        existingActiveIdpsAddressing,
        recommendedAction,
        recommendedActionAr,
      };
    })
    .sort((a, b) => b.shortageGap - a.shortageGap || b.projectedFutureDemandCount - a.projectedFutureDemandCount)
    .slice(0, 24);

  const itemsWithCatalog = items.filter((i) => i.matchingCatalogCourses.length > 0).length;
  const criticalFutureGapsCount = items.filter(
    (i) => i.severity === 'critical' || i.severity === 'high',
  ).length;
  const certRiskCount = items.filter((i) => i.shortageGap > 0 && /cert|iso|jci|pmp|cfa|license/i.test(i.skill)).length;

  const learningPriorities = items
    .filter((i) => i.shortageGap > 0)
    .slice(0, 8)
    .map((item, idx) => ({
      priorityRank: idx + 1,
      skill: item.skill,
      targetCohortsCount: item.shortageGap,
      recommendedDelivery:
        item.matchingCatalogCourses.length > 0
          ? item.matchingCatalogCourses[0].title
          : 'Targeted Workshop / External Certification',
      linkedToPhase33Catalog: item.matchingCatalogCourses.length > 0,
    }));

  return {
    totalDistinctRequiredSkills: items.length,
    criticalFutureGapsCount,
    trainingCatalogCoveragePercent:
      items.length > 0 ? Number(((itemsWithCatalog / items.length) * 100).toFixed(1)) : 0,
    activeIdpAlignmentCount: items.reduce((s, i) => s + i.existingActiveIdpsAddressing, 0),
    certificationRiskCount: certRiskCount,
    items,
    learningPriorities,
  };
}

// =========================================================
// Isolated DEMO Datasets (Hospital Group, Manufacturing Company, University)
// Strictly isDemo: true — NEVER touches LIVE tenant records or metering
// =========================================================
export function buildStrategicDemoBundle(
  profileKey: DemoEnterpriseProfileKey,
): StrategicDemoDatasetBundle {
  const nowIso = '2026-06-15T09:00:00.000Z';

  if (profileKey === 'demo_hospital_group') {
    const companyId = 'demo_hospital_group';
    const company: Company = {
      id: companyId,
      name: 'Al-Shifa Specialist Hospital Group (DEMO)',
      nameAr: 'مجموعة مستشفيات الشفاء التخصصية (بيانات تجريبية)',
      emailDomain: 'shifa-demo.example',
      country: 'Saudi Arabia',
      industry: 'healthcare',
      size: '501-1000',
      subscriptionTier: 'enterprise',
      ownerId: 'demo_owner_hosp',
      status: 'active',
      onboardingCompleted: true,
      isDemo: true,
      createdAt: '2023-01-10T00:00:00Z',
      updatedAt: nowIso,
    };
    const branches: Branch[] = [
      { id: 'br_h1', companyId, name: 'Riyadh Medical City HQ', nameAr: 'المدينة الطبية - الرياض', code: 'RUH-MED', country: 'Saudi Arabia', city: 'Riyadh', isHeadquarters: true, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'br_h2', companyId, name: 'Jeddah Cardiac Center', nameAr: 'مركز القلب - جدة', code: 'JED-CRD', country: 'Saudi Arabia', city: 'Jeddah', isHeadquarters: false, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const departments: Department[] = [
      { id: 'dep_h_nur', companyId, branchId: 'br_h1', name: 'Critical Care & Nursing', nameAr: 'العناية المركزة والتمريض', code: 'NUR-ICU', headcountTarget: 12, currentHeadcount: 9, managerName: 'Dr. Huda Al-Harbi', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'dep_h_med', companyId, branchId: 'br_h1', name: 'Clinical Medicine & Surgery', nameAr: 'الطب السريري والجراحة', code: 'MED-SRG', headcountTarget: 8, currentHeadcount: 6, managerName: 'Dr. Tariq Al-Zahrani', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'dep_h_phr', companyId, branchId: 'br_h2', name: 'Clinical Pharmacy & Diagnostics', nameAr: 'الصيدلة السريرية والتشخيص', code: 'PHR-DX', headcountTarget: 6, currentHeadcount: 5, managerName: 'Salma Al-Dosari', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'dep_h_ops', companyId, branchId: 'br_h2', name: 'Healthcare Quality & Operations', nameAr: 'الجودة الطبية والعمليات', code: 'HQM-OPS', headcountTarget: 6, currentHeadcount: 5, managerName: 'Faisal Al-Otaibi', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const positions: Position[] = [
      {
        id: 'pos_h1', companyId, departmentId: 'dep_h_nur', title: 'ICU Senior Charge Nurse', titleAr: 'رئيس تمريض العناية المركزة', code: 'NUR-01', jobFamily: 'Nursing', jobLevel: 'lead', approvedCount: 6, occupiedCount: 5, jobPurpose: 'Lead critical care nursing shifts and JCI safety protocols.', responsibilities: ['Shift oversight', 'Ventilator care compliance'], dailyDuties: ['Rounds'], requiredQualifications: ['BSN', 'SCFHS License'], requiredExperienceYears: 6,
        technicalCompetencies: ['ICU Clinical Care', 'JCI Patient Safety', 'Electronic Health Records'], behavioralCompetencies: ['Crisis Leadership', 'Clinical Empathy'], certifications: ['ACLS', 'CCRN'], requiredSkills: ['ICU Clinical Care', 'JCI Patient Safety'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'pos_h2', companyId, departmentId: 'dep_h_med', title: 'Attending Consultant Physician', titleAr: 'طبيب استشاري', code: 'MED-01', jobFamily: 'Medical', jobLevel: 'director', approvedCount: 6, occupiedCount: 5, jobPurpose: 'Deliver specialist clinical care and mentor medical residents.', responsibilities: ['Patient treatment', 'Clinical governance'], dailyDuties: ['Rounds'], requiredQualifications: ['Board Certification'], requiredExperienceYears: 8,
        technicalCompetencies: ['Clinical Governance', 'Surgical Risk Audit', 'Healthcare Informatics'], behavioralCompetencies: ['Decision Making'], certifications: ['Medical Board'], requiredSkills: ['Clinical Governance', 'Healthcare Informatics'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'pos_h3', companyId, departmentId: 'dep_h_phr', title: 'Clinical Pharmacist', titleAr: 'صيدلي سريري', code: 'PHR-01', jobFamily: 'Pharmacy', jobLevel: 'senior', approvedCount: 5, occupiedCount: 4, jobPurpose: 'Manage ICU medication reconciliation and antimicrobial stewardship.', responsibilities: ['Dosage audit'], dailyDuties: ['Ward rounds'], requiredQualifications: ['PharmD'], requiredExperienceYears: 4,
        technicalCompetencies: ['Clinical Pharmacy', 'Pharmacovigilance', 'JCI Patient Safety'], behavioralCompetencies: ['Attention to Detail'], certifications: ['BCPS'], requiredSkills: ['Clinical Pharmacy', 'Pharmacovigilance'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'pos_h4', companyId, departmentId: 'dep_h_ops', title: 'Healthcare Quality & Accreditation Specialist', titleAr: 'أخصائي جودة واعتماد صحي', code: 'HQM-01', jobFamily: 'Quality', jobLevel: 'specialist', approvedCount: 5, occupiedCount: 4, jobPurpose: 'Coordinate JCI & CBAHI hospital accreditation audits.', responsibilities: ['Audit tracking'], dailyDuties: ['Metrics review'], requiredQualifications: ['BSc Healthcare Admin'], requiredExperienceYears: 3,
        technicalCompetencies: ['JCI Patient Safety', 'Healthcare Informatics', 'Root Cause Analysis'], behavioralCompetencies: ['Stakeholder Alignment'], certifications: ['CPHQ'], requiredSkills: ['JCI Patient Safety', 'Healthcare Informatics'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];

    const empSpecs: Array<[string, string, string, string, string, string, string[], string[]]> = [
      ['eh_1', 'Huda Al-Harbi', 'هدى الحربي', 'dep_h_nur', 'br_h1', 'pos_h1', ['ICU Clinical Care', 'JCI Patient Safety'], ['ACLS', 'CCRN']],
      ['eh_2', 'Noura Al-Qahtani', 'نورة القحطاني', 'dep_h_nur', 'br_h1', 'pos_h1', ['ICU Clinical Care'], ['ACLS']],
      ['eh_3', 'Maha Al-Ghamdi', 'مها الغامدي', 'dep_h_nur', 'br_h1', 'pos_h1', ['ICU Clinical Care', 'JCI Patient Safety'], ['ACLS']],
      ['eh_4', 'Sami Al-Mutairi', 'سامي المطيري', 'dep_h_nur', 'br_h1', 'pos_h1', ['Electronic Health Records'], []],
      ['eh_5', 'Reem Al-Shammari', 'ريم الشمري', 'dep_h_nur', 'br_h2', 'pos_h1', ['ICU Clinical Care'], ['ACLS']],
      ['eh_6', 'Dr. Tariq Al-Zahrani', 'د. طارق الزهراني', 'dep_h_med', 'br_h1', 'pos_h2', ['Clinical Governance', 'Healthcare Informatics'], ['Medical Board']],
      ['eh_7', 'Dr. Omar Al-Sharif', 'د. عمر الشريف', 'dep_h_med', 'br_h1', 'pos_h2', ['Clinical Governance'], ['Medical Board']],
      ['eh_8', 'Dr. Layla Mansour', 'د. ليلى منصور', 'dep_h_med', 'br_h2', 'pos_h2', ['Surgical Risk Audit', 'Clinical Governance'], ['Medical Board']],
      ['eh_9', 'Salma Al-Dosari', 'سلمى الدوسري', 'dep_h_phr', 'br_h2', 'pos_h3', ['Clinical Pharmacy', 'JCI Patient Safety'], ['BCPS']],
      ['eh_10', 'Waleed Al-Subaie', 'وليد السبيعي', 'dep_h_phr', 'br_h2', 'pos_h3', ['Clinical Pharmacy'], []],
      ['eh_11', 'Yara Al-Anazi', 'يارا العنزي', 'dep_h_phr', 'br_h1', 'pos_h3', ['Pharmacovigilance'], []],
      ['eh_12', 'Faisal Al-Otaibi', 'فيصل العتيبي', 'dep_h_ops', 'br_h2', 'pos_h4', ['JCI Patient Safety', 'Healthcare Informatics'], ['CPHQ']],
      ['eh_13', 'Dana Al-Sulaiman', 'دانة السليمان', 'dep_h_ops', 'br_h1', 'pos_h4', ['Healthcare Informatics', 'Root Cause Analysis'], []],
    ];
    const hireDates = ['2018-04-10', '2020-09-15', '2022-02-01', '2024-05-12', '2025-11-01', '2017-03-01', '2021-07-18', '2023-08-22', '2019-10-05', '2023-01-15', '2025-06-01', '2021-01-12', '2025-03-20'];

    const employees: Employee[] = empSpecs.map((sp, i) => ({
      id: sp[0],
      companyId,
      employeeNumber: `SHF-${1001 + i}`,
      fullName: sp[1],
      fullNameAr: sp[2],
      departmentId: sp[3],
      branchId: sp[4],
      positionId: sp[5],
      hireDate: hireDates[i],
      status: 'active',
      skills: sp[6],
      certifications: sp[7],
      qualifications: ['Healthcare Degree'],
      languages: ['Arabic', 'English'],
      isDemo: true,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    const evaluations: EmployeeEvaluation[] = employees.map((emp, idx) => ({
      id: `ev_h_${idx}`,
      companyId,
      cycleId: 'cyc_h_2026',
      cycleType: 'mid_year',
      templateId: 'tpl_h',
      frameworkId: 'fw_h',
      employeeId: emp.id,
      departmentId: emp.departmentId,
      branchId: emp.branchId,
      positionId: emp.positionId,
      periodLabel: '2026-H1',
      dueDate: '2026-06-01',
      status: 'approved',
      calculatedScore: idx % 3 === 0 ? 91 : idx % 3 === 1 ? 78 : 62,
      gradeLabel: idx % 3 === 0 ? 'Exceeds' : idx % 3 === 1 ? 'Meets' : 'Developing',
      snapshot: {
        employeeName: emp.fullName,
        employeeNameAr: emp.fullNameAr,
        employeeNumber: emp.employeeNumber,
        departmentName: departments.find((d) => d.id === emp.departmentId)?.name || '',
        positionTitle: positions.find((p) => p.id === emp.positionId)?.title || '',
        templateTitle: 'Clinical Performance Evaluation',
        frameworkName: 'Healthcare Balanced Framework',
        approvalWorkflow: 'manager_then_hr',
        categoryWeights: [],
        grades: [],
        criteria: [],
        scaleMin: 1,
        scaleMax: 5,
      },
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    const trainingCatalog: TrainingCatalogCourse[] = [
      {
        id: 'tc_h1', companyId, title: 'Advanced ICU Ventilation & JCI Safety', titleAr: 'العناية التنفسية المتقدمة ومعايير JCI', provider: 'Saudi Heart & Critical Care Academy', category: 'Clinical Safety', deliveryMethod: 'workshop', description: 'Clinical ventilation and JCI patient safety standards workshop.', learningObjectives: ['Ventilator safety', 'JCI compliance'], durationHours: 36, durationLabel: '36 hours', costAmount: 1400, costCurrency: 'SAR', skillsAddressed: ['ICU Clinical Care', 'JCI Patient Safety'], targetJobFamilies: ['Nursing', 'Medical'], prerequisites: [], certificationAvailable: true, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'tc_h2', companyId, title: 'Hospital Digital Informatics & EHR Analytics', titleAr: 'المعلوماتية الصحية وتحليل السجلات الطبية', provider: 'HealthTech Institute', category: 'Digital Health', deliveryMethod: 'online_course', description: 'Applied clinical informatics and EHR workflow mastery.', learningObjectives: ['EHR reporting', 'Clinical data quality'], durationHours: 24, durationLabel: '24 hours', costAmount: 950, costCurrency: 'SAR', skillsAddressed: ['Healthcare Informatics'], targetJobFamilies: ['Medical', 'Quality'], prerequisites: [], certificationAvailable: true, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];

    const trainingEnrollments: TrainingEnrollment[] = employees.slice(0, 8).map((emp, idx) => ({
      id: `enr_h_${idx}`,
      companyId,
      courseId: idx % 2 === 0 ? 'tc_h1' : 'tc_h2',
      courseTitle: idx % 2 === 0 ? trainingCatalog[0].title : trainingCatalog[1].title,
      provider: idx % 2 === 0 ? trainingCatalog[0].provider : trainingCatalog[1].provider,
      category: idx % 2 === 0 ? trainingCatalog[0].category : trainingCatalog[1].category,
      deliveryMethod: idx % 2 === 0 ? trainingCatalog[0].deliveryMethod : trainingCatalog[1].deliveryMethod,
      employeeId: emp.id,
      departmentId: emp.departmentId,
      assignedBy: 'demo',
      assignedByName: 'Demo HR Director',
      assignedAt: '2026-02-10',
      dueDate: '2026-08-30',
      status: idx < 5 ? 'completed' : 'in_progress',
      progressPercent: idx < 5 ? 100 : 55,
      verificationStatus: idx < 4 ? 'verified' : 'pending_verification',
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    const developmentPlans: IndividualDevelopmentPlan[] = employees.slice(0, 6).map((emp, idx) => ({
      id: `idp_h_${idx}`,
      companyId,
      employeeId: emp.id,
      departmentId: emp.departmentId,
      positionTitle: positions.find((p) => p.id === emp.positionId)?.title || 'Specialist',
      title: `2026 Clinical Readiness Plan — ${emp.fullName}`,
      developmentObjectives: ['Close JCI patient safety and informatics readiness gaps'],
      targetCompletionDate: '2026-12-01',
      identifiedSkillGaps: ['JCI Patient Safety', 'Healthcare Informatics'],
      desiredCompetencyLevel: 'Advanced Practitioner',
      activities: [],
      reviewDates: ['2026-09-01'],
      successCriteria: 'Completion of assigned clinical safety certification',
      aiGenerated: false,
      approvalStatus: idx < 5 ? 'approved' : 'pending_approval',
      progressPercent: idx < 3 ? 75 : 40,
      createdBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

    const successionPlans: SuccessionPlan[] = [
      {
        id: 'sp_h1', companyId, positionId: 'pos_h1', positionTitle: 'ICU Senior Charge Nurse', departmentId: 'dep_h_nur', branchId: 'br_h1', jobFamily: 'Nursing', jobLevel: 'lead', criticality: 'mission_critical', importanceScore: 95, vacancyImpactSummary: 'Disrupts 24/7 ICU shift clinical compliance.', coverageStatus: 'covered_ready_now',
        successors: [{ candidateId: 'c1', employeeId: 'eh_3', employeeName: 'Maha Al-Ghamdi', currentPositionTitle: 'ICU Nurse', departmentId: 'dep_h_nur', readinessLevel: 'ready_now', missingCompetencies: ['CCRN'], missingQualifications: [], linkedIdpIds: ['idp_h_2'], assignedDevelopmentActivities: [], progressPercent: 85, progressNotes: 'Ready', lastReviewedAt: nowIso }],
        advisoryNotice: 'Advisory succession tracking', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'sp_h2', companyId, positionId: 'pos_h2', positionTitle: 'Attending Consultant Physician', departmentId: 'dep_h_med', branchId: 'br_h1', jobFamily: 'Medical', jobLevel: 'director', criticality: 'mission_critical', importanceScore: 98, vacancyImpactSummary: 'Delays specialist surgeries and resident supervision.', coverageStatus: 'no_identified_successor',
        successors: [],
        advisoryNotice: 'Critical gap: initiate specialist fellowship pipeline', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];

    const retentionRecords: RetentionObservationRecord[] = [
      { id: 'ret_h_2024', companyId, periodLabel: '2024', departmentId: 'dep_h_nur', branchId: 'br_h1', headcountStart: 10, headcountEnd: 9, voluntaryExits: 1, involuntaryExits: 0, retirements: 0, internalTransfersIn: 1, internalTransfersOut: 0, engagementSurveyScore: 78, documentedConcernThemes: ['Shift Fatigue'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'ret_h_2025', companyId, periodLabel: '2025', departmentId: 'dep_h_nur', branchId: 'br_h1', headcountStart: 9, headcountEnd: 9, voluntaryExits: 1, involuntaryExits: 0, retirements: 0, internalTransfersIn: 1, internalTransfersOut: 0, engagementSurveyScore: 81, documentedConcernThemes: ['ICU Staffing Ratio'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'ret_h_2025_med', companyId, periodLabel: '2025', departmentId: 'dep_h_med', branchId: 'br_h1', headcountStart: 6, headcountEnd: 6, voluntaryExits: 0, involuntaryExits: 0, retirements: 0, internalTransfersIn: 0, internalTransfersOut: 0, engagementSurveyScore: 86, documentedConcernThemes: [], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];

    const costPlan: WorkforceCostPlan = {
      id: 'cp_hosp_2026',
      companyId,
      reportingPeriod: 'FY 2026',
      currency: 'USD',
      erpSourceProvider: 'SAP S/4HANA Healthcare Demo',
      departmentAllocations: [
        { departmentId: 'dep_h_nur', departmentName: 'Critical Care & Nursing', departmentNameAr: 'العناية المركزة والتمريض', branchId: 'br_h1', costCenterCode: 'CC-NUR-01', headcount: 5, payrollTotalMonthly: 42000, employmentOverheadMonthly: 6300, recruitmentCostPeriod: 18500, trainingBudgetPeriod: 14000, overtimeCostPeriod: 11200, allocatedBudgetPeriod: 630000, variancePercent: -1.8 },
        { departmentId: 'dep_h_med', departmentName: 'Clinical Medicine & Surgery', departmentNameAr: 'الطب السريري والجراحة', branchId: 'br_h1', costCenterCode: 'CC-MED-02', headcount: 3, payrollTotalMonthly: 54000, employmentOverheadMonthly: 8100, recruitmentCostPeriod: 24000, trainingBudgetPeriod: 16000, overtimeCostPeriod: 4500, allocatedBudgetPeriod: 780000, variancePercent: -4.5 },
        { departmentId: 'dep_h_phr', departmentName: 'Clinical Pharmacy & Diagnostics', departmentNameAr: 'الصيدلة السريرية والتشخيص', branchId: 'br_h2', costCenterCode: 'CC-PHR-03', headcount: 3, payrollTotalMonthly: 23500, employmentOverheadMonthly: 3525, recruitmentCostPeriod: 7500, trainingBudgetPeriod: 8000, overtimeCostPeriod: 2100, allocatedBudgetPeriod: 345000, variancePercent: -6.0 },
        { departmentId: 'dep_h_ops', departmentName: 'Healthcare Quality & Operations', departmentNameAr: 'الجودة الطبية والعمليات', branchId: 'br_h2', costCenterCode: 'CC-HQM-04', headcount: 2, payrollTotalMonthly: 15000, employmentOverheadMonthly: 2250, recruitmentCostPeriod: 4000, trainingBudgetPeriod: 6500, overtimeCostPeriod: null, allocatedBudgetPeriod: 220000, variancePercent: -5.9 },
      ],
      positionCostBenchmarks: [
        { positionId: 'pos_h1', positionCode: 'NUR-01', positionTitle: 'ICU Senior Charge Nurse', jobLevel: 'lead', bandMinMonthly: 6800, bandMidMonthly: 8400, bandMaxMonthly: 9800, headcount: 5 },
        { positionId: 'pos_h2', positionCode: 'MED-01', positionTitle: 'Attending Consultant Physician', jobLevel: 'director', bandMinMonthly: 15000, bandMidMonthly: 18000, bandMaxMonthly: 22500, headcount: 3 },
        { positionId: 'pos_h3', positionCode: 'PHR-01', positionTitle: 'Clinical Pharmacist', jobLevel: 'senior', bandMinMonthly: 6500, bandMidMonthly: 7800, bandMaxMonthly: 9200, headcount: 3 },
      ],
      totalRecruitmentBudget: 54000,
      totalTrainingBudget: 44500,
      totalOvertimeSupplied: 17800,
      totalWorkforceBudget: 1975000,
      financialDataNotice: 'Aggregated DEMO healthcare cost plan; never discloses individual clinician pay.',
      isDemo: true,
      updatedBy: 'demo',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const forecastAssumptions: WorkforceForecastAssumptions = {
      ...DEFAULT_FORECAST_ASSUMPTIONS,
      annualGrowthRatePercent: 9,
      expectedAnnualAttritionPercent: 7.5,
      internalPromotionFillRatePercent: 30,
      recruitmentLeadTimeDays: 60,
      plannedNewDepartmentsCount: 1,
      plannedNewDepartmentHeadcountEach: 4,
      recruitmentCostPerHire: 6500,
      trainingBudgetPerEmployeeAnnual: 2400,
      averageAnnualEmploymentCost: 118000,
      currency: 'USD',
      assumptionNotes: 'Hospital Group 2026–2030 clinical expansion assumptions including North Campus launch.',
    };

    const s1Params: ScenarioParameters = {
      targetHeadcountDeltaPercent: 30,
      newRolesCount: 8,
      newBranchOrDeptCount: 1,
      recruitmentFreezeActive: false,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.35,
      outsourcingSharePercent: 0,
      horizonYears: 3,
      targetDepartmentIds: ['dep_h_nur', 'dep_h_med', 'dep_h_phr'],
      requiredFutureSkills: ['ICU Clinical Care', 'JCI Patient Safety', 'Healthcare Informatics', 'Tele-ICU Triage'],
      assumedCostPerAddedRoleAnnual: 112000,
      assumedTrainingProgramCost: 48000,
      assumedRecruitmentCostPerHire: 6500,
    };
    const s2Params: ScenarioParameters = {
      targetHeadcountDeltaPercent: 0,
      newRolesCount: 0,
      newBranchOrDeptCount: 0,
      recruitmentFreezeActive: true,
      restructuringReductionPercent: 0,
      automationDisplacementPercent: 0,
      reskillingBudgetMultiplier: 1.5,
      outsourcingSharePercent: 0,
      horizonYears: 1,
      targetDepartmentIds: [],
      requiredFutureSkills: ['ICU Clinical Care', 'Cross-Departmental Float Readiness'],
      assumedCostPerAddedRoleAnnual: 112000,
      assumedTrainingProgramCost: 35000,
      assumedRecruitmentCostPerHire: 0,
    };

    const scenarios: WorkforceScenario[] = [
      {
        id: 'sc_h_branch',
        companyId,
        name: 'New Northern Hospital Branch Expansion',
        nameAr: 'افتتاح فرع مستشفى الشمال التخصصي',
        archetype: 'new_hospital_branch',
        description: 'Staffing a 60-bed ICU & Surgical satellite branch over a 3-year ramp.',
        descriptionAr: 'تجهيز كوادر فرع جديد بسعة 60 سريراً للعناية المركزة والجراحة خلال 3 سنوات.',
        versionNumber: 2,
        status: 'approved',
        parameters: s1Params,
        computedImpact: computeScenarioImpact({
          archetype: 'new_hospital_branch',
          parameters: s1Params,
          departments,
          positions,
          employees,
          successionPlans,
          canAccessCost: true,
          currency: 'USD',
        }),
        isDemo: true,
        createdBy: 'demo',
        updatedBy: 'demo',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sc_h_freeze',
        companyId,
        name: '12-Month External Hiring Freeze + Internal Float Pool',
        nameAr: 'تجميد التوظيف الخارجي 12 شهراً وتفعيل التدوير الداخلي',
        archetype: 'recruitment_freeze',
        description: 'Assess clinical vacancy pressure if external recruitment pauses while cross-training nursing staff.',
        descriptionAr: 'تقييم ضغط الشواغر الطبية عند توقف التوظيف الخارجي وتكثيف تدريب التمريض.',
        versionNumber: 1,
        status: 'draft',
        parameters: s2Params,
        computedImpact: computeScenarioImpact({
          archetype: 'recruitment_freeze',
          parameters: s2Params,
          departments,
          positions,
          employees,
          successionPlans,
          canAccessCost: true,
          currency: 'USD',
        }),
        isDemo: true,
        createdBy: 'demo',
        updatedBy: 'demo',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    return {
      profileKey,
      company,
      branches,
      departments,
      positions,
      employees,
      evaluations,
      objectives: [],
      kpis: [],
      developmentPlans,
      trainingCatalog,
      trainingEnrollments,
      skillsGaps: [],
      talentAssessments: [],
      successionPlans,
      retentionRecords,
      costPlan,
      forecastAssumptions,
      scenarios,
    };
  }

  if (profileKey === 'demo_manufacturing_co') {
    const companyId = 'demo_manufacturing_co';
    const company: Company = {
      id: companyId,
      name: 'Gulf Precision Manufacturing Co. (DEMO)',
      nameAr: 'شركة الخليج للصناعات الدقيقة (بيانات تجريبية)',
      emailDomain: 'gulfmfg-demo.example',
      country: 'UAE',
      industry: 'manufacturing',
      size: '251-500',
      subscriptionTier: 'professional',
      ownerId: 'demo_owner_mfg',
      status: 'active',
      onboardingCompleted: true,
      isDemo: true,
      createdAt: '2022-05-01T00:00:00Z',
      updatedAt: nowIso,
    };
    const branches: Branch[] = [
      { id: 'br_m1', companyId, name: 'Jebel Ali Industrial Plant 1', nameAr: 'مصنع جبل علي رقم 1', code: 'JAFZ-P1', country: 'UAE', city: 'Dubai', isHeadquarters: true, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'br_m2', companyId, name: 'Abu Dhabi Logistics & Assembly Hub', nameAr: 'مركز التجميع واللوجستيات - أبوظبي', code: 'AUH-HUB', country: 'UAE', city: 'Abu Dhabi', isHeadquarters: false, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const departments: Department[] = [
      { id: 'dep_m_prod', companyId, branchId: 'br_m1', name: 'CNC Production & Assembly', nameAr: 'خطوط الإنتاج والتصنيع CNC', code: 'PRD-01', headcountTarget: 10, currentHeadcount: 7, managerName: 'Eng. Khalid Al-Nuaimi', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'dep_m_qa', companyId, branchId: 'br_m1', name: 'Quality Engineering & ISO Compliance', nameAr: 'هندسة الجودة والامتثال ISO', code: 'QA-02', headcountTarget: 5, currentHeadcount: 4, managerName: 'Rania Haddad', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'dep_m_mnt', companyId, branchId: 'br_m2', name: 'Industrial Automation & Maintenance', nameAr: 'الأتمتة الصناعية والصيانة', code: 'MNT-03', headcountTarget: 6, currentHeadcount: 4, managerName: 'Tariq Saeed', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const positions: Position[] = [
      {
        id: 'pos_m1', companyId, departmentId: 'dep_m_prod', title: 'CNC Production Shift Supervisor', titleAr: 'مشرف وردية إنتاج CNC', code: 'PRD-SUP', jobFamily: 'Production', jobLevel: 'lead', approvedCount: 8, occupiedCount: 6, jobPurpose: 'Run high-precision CNC machining output targets safely.', responsibilities: ['Shift OEE tracking'], dailyDuties: ['Line inspection'], requiredQualifications: ['Industrial Diploma / BEng'], requiredExperienceYears: 5,
        technicalCompetencies: ['CNC & PLC Automation', 'Lean Six Sigma', 'HSE Plant Safety'], behavioralCompetencies: ['Shift Leadership'], certifications: ['Six Sigma Green Belt'], requiredSkills: ['CNC & PLC Automation', 'Lean Six Sigma'], kpis: [], evaluationWeights: { kpisWeight: 60, competenciesWeight: 25, behaviorWeight: 15 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'pos_m2', companyId, departmentId: 'dep_m_qa', title: 'ISO Quality Assurance Engineer', titleAr: 'مهندس ضمان الجودة ISO', code: 'QA-ENG', jobFamily: 'Quality', jobLevel: 'senior', approvedCount: 5, occupiedCount: 4, jobPurpose: 'Ensure zero-defect tolerance and ISO 9001 audit readiness.', responsibilities: ['SPC monitoring'], dailyDuties: ['Batch sign-off'], requiredQualifications: ['BEng Mechanical'], requiredExperienceYears: 4,
        technicalCompetencies: ['ISO 9001 Quality Assurance', 'Statistical Process Control', 'Root Cause Analysis'], behavioralCompetencies: ['Analytical Rigor'], certifications: ['ISO 9001 Lead Auditor'], requiredSkills: ['ISO 9001 Quality Assurance', 'Root Cause Analysis'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 35, behaviorWeight: 15 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'pos_m3', companyId, departmentId: 'dep_m_mnt', title: 'Mechatronics & PLC Maintenance Engineer', titleAr: 'مهندس صيانة وأتمتة PLC', code: 'MNT-PLC', jobFamily: 'Engineering', jobLevel: 'senior', approvedCount: 6, occupiedCount: 4, jobPurpose: 'Prevent unplanned line downtime and deploy robotic cell upgrades.', responsibilities: ['PLC tuning'], dailyDuties: ['Predictive maintenance'], requiredQualifications: ['BEng Mechatronics'], requiredExperienceYears: 4,
        technicalCompetencies: ['Preventive Maintenance', 'CNC & PLC Automation', 'Process Automation'], behavioralCompetencies: ['Problem Solving'], certifications: ['Siemens PLC Certified'], requiredSkills: ['Preventive Maintenance', 'CNC & PLC Automation'], kpis: [], evaluationWeights: { kpisWeight: 55, competenciesWeight: 30, behaviorWeight: 15 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];
    const mEmpSpecs: Array<[string, string, string, string, string, string, string[], string[], string]> = [
      ['em_1', 'Khalid Al-Nuaimi', 'خالد النعيمي', 'dep_m_prod', 'br_m1', 'pos_m1', ['CNC & PLC Automation', 'Lean Six Sigma', 'HSE Plant Safety'], ['Six Sigma Green Belt'], '2019-02-14'],
      ['em_2', 'Hassan Mansour', 'حسن منصور', 'dep_m_prod', 'br_m1', 'pos_m1', ['Lean Six Sigma', 'HSE Plant Safety'], [], '2021-06-01'],
      ['em_3', 'Adel Al-Mazrouei', 'عادل المزروعي', 'dep_m_prod', 'br_m1', 'pos_m1', ['CNC & PLC Automation'], [], '2024-03-10'],
      ['em_4', 'Bilal Farhan', 'بلال فرحان', 'dep_m_prod', 'br_m2', 'pos_m1', ['HSE Plant Safety'], [], '2025-07-15'],
      ['em_5', 'Rania Haddad', 'رانيا حداد', 'dep_m_qa', 'br_m1', 'pos_m2', ['ISO 9001 Quality Assurance', 'Root Cause Analysis'], ['ISO 9001 Lead Auditor'], '2020-01-20'],
      ['em_6', 'Nabil Khoury', 'نبيل خوري', 'dep_m_qa', 'br_m1', 'pos_m2', ['ISO 9001 Quality Assurance'], ['ISO 9001 Lead Auditor'], '2022-09-01'],
      ['em_7', 'Mariam Al-Ketbi', 'مريم الكتبي', 'dep_m_qa', 'br_m2', 'pos_m2', ['Statistical Process Control'], [], '2025-02-01'],
      ['em_8', 'Tariq Saeed', 'طارق سعيد', 'dep_m_mnt', 'br_m2', 'pos_m3', ['Preventive Maintenance', 'CNC & PLC Automation', 'Process Automation'], ['Siemens PLC Certified'], '2018-11-05'],
      ['em_9', 'Ziad Al-Suwaidi', 'زياد السويدي', 'dep_m_mnt', 'br_m2', 'pos_m3', ['Preventive Maintenance'], [], '2023-05-12'],
    ];
    const employees: Employee[] = mEmpSpecs.map((sp, i) => ({
      id: sp[0], companyId, employeeNumber: `GPM-${2001 + i}`, fullName: sp[1], fullNameAr: sp[2], departmentId: sp[3], branchId: sp[4], positionId: sp[5], hireDate: sp[8], status: 'active', skills: sp[6], certifications: sp[7], qualifications: ['Engineering / Technical'], languages: ['Arabic', 'English'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    }));
    const evaluations: EmployeeEvaluation[] = employees.map((emp, idx) => ({
      id: `ev_m_${idx}`, companyId, cycleId: 'cyc_m_2026', cycleType: 'quarterly', templateId: 'tpl_m', frameworkId: 'fw_m', employeeId: emp.id, departmentId: emp.departmentId, branchId: emp.branchId, positionId: emp.positionId, periodLabel: '2026-Q2', dueDate: '2026-06-10', status: 'approved', calculatedScore: idx % 2 === 0 ? 87 : 74, gradeLabel: idx % 2 === 0 ? 'Exceeds' : 'Meets',
      snapshot: { employeeName: emp.fullName, employeeNameAr: emp.fullNameAr, employeeNumber: emp.employeeNumber, departmentName: '', positionTitle: '', templateTitle: 'Plant Evaluation', frameworkName: 'Industrial KPI Framework', approvalWorkflow: 'manager_then_hr', categoryWeights: [], grades: [], criteria: [], scaleMin: 1, scaleMax: 5 },
      createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    }));
    const trainingCatalog: TrainingCatalogCourse[] = [
      { id: 'tc_m1', companyId, title: 'Siemens PLC & Robotic Cell Automation', titleAr: 'برمجة PLC وأتمتة الخلايا الروبوتية', provider: 'Industrial Automation Lab', category: 'Automation', deliveryMethod: 'workshop', description: 'Industrial PLC diagnostics and robotic cell programming.', learningObjectives: ['PLC fault recovery', 'Cell cycle optimization'], durationHours: 40, durationLabel: '40 hours', costAmount: 1800, costCurrency: 'USD', skillsAddressed: ['CNC & PLC Automation', 'Process Automation'], targetJobFamilies: ['Production', 'Engineering'], prerequisites: [], certificationAvailable: true, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'tc_m2', companyId, title: 'ISO 9001 & Lean Six Sigma Practitioner', titleAr: 'تطبيقات ISO 9001 والـ Lean Six Sigma', provider: 'Gulf Quality Academy', category: 'Quality', deliveryMethod: 'technical_training', description: 'Statistical process control and ISO 9001 audit readiness.', learningObjectives: ['Reduce line scrap', 'Pass ISO audits'], durationHours: 30, durationLabel: '30 hours', costAmount: 1200, costCurrency: 'USD', skillsAddressed: ['ISO 9001 Quality Assurance', 'Lean Six Sigma'], targetJobFamilies: ['Quality', 'Production'], prerequisites: [], certificationAvailable: true, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const trainingEnrollments: TrainingEnrollment[] = employees.slice(0, 6).map((emp, idx) => ({
      id: `enr_m_${idx}`, companyId, courseId: idx % 2 === 0 ? 'tc_m1' : 'tc_m2', courseTitle: idx % 2 === 0 ? trainingCatalog[0].title : trainingCatalog[1].title, provider: idx % 2 === 0 ? trainingCatalog[0].provider : trainingCatalog[1].provider, category: idx % 2 === 0 ? trainingCatalog[0].category : trainingCatalog[1].category, deliveryMethod: idx % 2 === 0 ? trainingCatalog[0].deliveryMethod : trainingCatalog[1].deliveryMethod, employeeId: emp.id, departmentId: emp.departmentId, assignedBy: 'demo', assignedByName: 'Plant HR Lead', assignedAt: '2026-01-15', dueDate: '2026-07-30', status: idx < 4 ? 'completed' : 'in_progress', progressPercent: idx < 4 ? 100 : 60, verificationStatus: idx < 3 ? 'verified' : 'pending_verification', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    }));
    const developmentPlans: IndividualDevelopmentPlan[] = employees.slice(0, 5).map((emp, idx) => ({
      id: `idp_m_${idx}`, companyId, employeeId: emp.id, departmentId: emp.departmentId, positionTitle: positions.find((p) => p.id === emp.positionId)?.title || 'Engineer', title: `2026 Plant Automation IDP — ${emp.fullName}`, developmentObjectives: ['Qualify for PLC and Line-2 automation workflows'], targetCompletionDate: '2026-11-30', identifiedSkillGaps: ['CNC & PLC Automation', 'Process Automation'], desiredCompetencyLevel: 'Senior Plant Specialist', activities: [], reviewDates: ['2026-08-30'], successCriteria: 'Pass practical PLC & ISO validation', aiGenerated: false, approvalStatus: 'approved', progressPercent: 65, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    }));
    const successionPlans: SuccessionPlan[] = [
      {
        id: 'sp_m1', companyId, positionId: 'pos_m1', positionTitle: 'CNC Production Shift Supervisor', departmentId: 'dep_m_prod', branchId: 'br_m1', jobFamily: 'Production', jobLevel: 'lead', criticality: 'mission_critical', importanceScore: 92, vacancyImpactSummary: 'Halts 2nd shift CNC line output.', coverageStatus: 'pipeline_in_progress',
        successors: [{ candidateId: 'cm1', employeeId: 'em_2', employeeName: 'Hassan Mansour', currentPositionTitle: 'Senior Operator', departmentId: 'dep_m_prod', readinessLevel: 'ready_1_2_years', missingCompetencies: ['CNC & PLC Automation'], missingQualifications: [], linkedIdpIds: ['idp_m_1'], assignedDevelopmentActivities: [], progressPercent: 60, progressNotes: 'In progress', lastReviewedAt: nowIso }],
        advisoryNotice: 'Pipeline developing', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'sp_m2', companyId, positionId: 'pos_m3', positionTitle: 'Mechatronics & PLC Maintenance Engineer', departmentId: 'dep_m_mnt', branchId: 'br_m2', jobFamily: 'Engineering', jobLevel: 'senior', criticality: 'high', importanceScore: 88, vacancyImpactSummary: 'Increases mean time to repair on automated cells.', coverageStatus: 'no_identified_successor',
        successors: [],
        advisoryNotice: 'Needs PLC engineer cross-training', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];
    const retentionRecords: RetentionObservationRecord[] = [
      { id: 'ret_m_2024', companyId, periodLabel: '2024', departmentId: 'dep_m_prod', branchId: 'br_m1', headcountStart: 8, headcountEnd: 7, voluntaryExits: 1, involuntaryExits: 0, retirements: 0, internalTransfersIn: 0, internalTransfersOut: 0, engagementSurveyScore: 76, documentedConcernThemes: ['Overtime Load'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
      { id: 'ret_m_2025', companyId, periodLabel: '2025', departmentId: 'dep_m_prod', branchId: 'br_m1', headcountStart: 7, headcountEnd: 7, voluntaryExits: 1, involuntaryExits: 0, retirements: 0, internalTransfersIn: 1, internalTransfersOut: 0, engagementSurveyScore: 79, documentedConcernThemes: ['Technical Training Needs'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    ];
    const costPlan: WorkforceCostPlan = {
      id: 'cp_mfg_2026', companyId, reportingPeriod: 'FY 2026', currency: 'USD', erpSourceProvider: 'Oracle NetSuite Manufacturing Demo',
      departmentAllocations: [
        { departmentId: 'dep_m_prod', departmentName: 'CNC Production & Assembly', departmentNameAr: 'خطوط الإنتاج والتصنيع CNC', branchId: 'br_m1', costCenterCode: 'MFG-PRD-10', headcount: 4, payrollTotalMonthly: 22400, employmentOverheadMonthly: 3360, recruitmentCostPeriod: 9000, trainingBudgetPeriod: 10500, overtimeCostPeriod: 14200, allocatedBudgetPeriod: 350000, variancePercent: 2.1 },
        { departmentId: 'dep_m_qa', departmentName: 'Quality Engineering & ISO Compliance', departmentNameAr: 'هندسة الجودة والامتثال ISO', branchId: 'br_m1', costCenterCode: 'MFG-QA-20', headcount: 3, payrollTotalMonthly: 19800, employmentOverheadMonthly: 2970, recruitmentCostPeriod: 4500, trainingBudgetPeriod: 7500, overtimeCostPeriod: 1800, allocatedBudgetPeriod: 295000, variancePercent: -3.2 },
        { departmentId: 'dep_m_mnt', departmentName: 'Industrial Automation & Maintenance', departmentNameAr: 'الأتمتة الصناعية والصيانة', branchId: 'br_m2', costCenterCode: 'MFG-MNT-30', headcount: 2, payrollTotalMonthly: 15200, employmentOverheadMonthly: 2280, recruitmentCostPeriod: 6000, trainingBudgetPeriod: 9000, overtimeCostPeriod: 3400, allocatedBudgetPeriod: 235000, variancePercent: -2.9 },
      ],
      positionCostBenchmarks: [
        { positionId: 'pos_m1', positionCode: 'PRD-SUP', positionTitle: 'CNC Production Shift Supervisor', jobLevel: 'lead', bandMinMonthly: 4800, bandMidMonthly: 5600, bandMaxMonthly: 6800, headcount: 4 },
        { positionId: 'pos_m2', positionCode: 'QA-ENG', positionTitle: 'ISO Quality Assurance Engineer', jobLevel: 'senior', bandMinMonthly: 5600, bandMidMonthly: 6600, bandMaxMonthly: 7900, headcount: 3 },
        { positionId: 'pos_m3', positionCode: 'MNT-PLC', positionTitle: 'Mechatronics & PLC Maintenance Engineer', jobLevel: 'senior', bandMinMonthly: 6400, bandMidMonthly: 7600, bandMaxMonthly: 9100, headcount: 2 },
      ],
      totalRecruitmentBudget: 19500, totalTrainingBudget: 27000, totalOvertimeSupplied: 19400, totalWorkforceBudget: 880000,
      financialDataNotice: 'Aggregated DEMO manufacturing plant cost centers & overtime summary.',
      isDemo: true, updatedBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    };
    const forecastAssumptions: WorkforceForecastAssumptions = {
      ...DEFAULT_FORECAST_ASSUMPTIONS,
      annualGrowthRatePercent: 8,
      expectedAnnualAttritionPercent: 10,
      internalPromotionFillRatePercent: 20,
      recruitmentLeadTimeDays: 40,
      automationEfficiencyPercent: 6,
      recruitmentCostPerHire: 4200,
      trainingBudgetPerEmployeeAnnual: 1900,
      averageAnnualEmploymentCost: 79000,
      currency: 'USD',
      assumptionNotes: 'Manufacturing Line 2 scale-up paired with PLC automation productivity offset.',
    };
    const mP1: ScenarioParameters = {
      targetHeadcountDeltaPercent: 25, newRolesCount: 6, newBranchOrDeptCount: 1, recruitmentFreezeActive: false, restructuringReductionPercent: 0, automationDisplacementPercent: 5, reskillingBudgetMultiplier: 1.3, outsourcingSharePercent: 0, horizonYears: 3, targetDepartmentIds: ['dep_m_prod', 'dep_m_mnt'], requiredFutureSkills: ['CNC & PLC Automation', 'Lean Six Sigma', 'Preventive Maintenance'], assumedCostPerAddedRoleAnnual: 76000, assumedTrainingProgramCost: 32000, assumedRecruitmentCostPerHire: 4200,
    };
    const mP2: ScenarioParameters = {
      targetHeadcountDeltaPercent: -10, newRolesCount: 2, newBranchOrDeptCount: 0, recruitmentFreezeActive: false, restructuringReductionPercent: 0, automationDisplacementPercent: 22, reskillingBudgetMultiplier: 1.75, outsourcingSharePercent: 0, horizonYears: 3, targetDepartmentIds: ['dep_m_prod'], requiredFutureSkills: ['Process Automation', 'CNC & PLC Automation'], assumedCostPerAddedRoleAnnual: 76000, assumedTrainingProgramCost: 45000, assumedRecruitmentCostPerHire: 4200,
    };
    const scenarios: WorkforceScenario[] = [
      {
        id: 'sc_m_line2', companyId, name: 'Factory Production Line 2 Expansion', nameAr: 'توسع خط الإنتاج الثاني بالمصنع', archetype: 'factory_production_expansion', description: 'Add 2nd CNC production line with dedicated QA & PLC maintenance shifts.', descriptionAr: 'إضافة خط إنتاج CNC ثانٍ مع كوادر الجودة والصيانة.', versionNumber: 1, status: 'approved', parameters: mP1,
        computedImpact: computeScenarioImpact({ archetype: 'factory_production_expansion', parameters: mP1, departments, positions, employees, successionPlans, canAccessCost: true, currency: 'USD' }),
        isDemo: true, createdBy: 'demo', updatedBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
      {
        id: 'sc_m_auto', companyId, name: 'Robotic Assembly Automation & Technician Reskilling', nameAr: 'أتمتة التجميع الروبوتي وإعادة تأهيل الفنيين', archetype: 'automation', description: 'Automate repetitive assembly tasks while reskilling operators into PLC maintenance roles.', descriptionAr: 'أتمتة مهام التجميع المتكررة مع إعادة تأهيل المشغلين لمهام صيانة PLC.', versionNumber: 1, status: 'under_review', parameters: mP2,
        computedImpact: computeScenarioImpact({ archetype: 'automation', parameters: mP2, departments, positions, employees, successionPlans, canAccessCost: true, currency: 'USD' }),
        isDemo: true, createdBy: 'demo', updatedBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
      },
    ];
    return { profileKey, company, branches, departments, positions, employees, evaluations, objectives: [], kpis: [], developmentPlans, trainingCatalog, trainingEnrollments, skillsGaps: [], talentAssessments: [], successionPlans, retentionRecords, costPlan, forecastAssumptions, scenarios };
  }

  // Default 3rd DEMO profile: University
  const companyId = 'demo_university';
  const company: Company = {
    id: companyId,
    name: 'Horizon National University (DEMO)',
    nameAr: 'جامعة الأفق الوطنية (بيانات تجريبية)',
    emailDomain: 'horizon-uni-demo.example',
    country: 'Jordan',
    industry: 'education',
    size: '501-1000',
    subscriptionTier: 'enterprise',
    ownerId: 'demo_owner_uni',
    status: 'active',
    onboardingCompleted: true,
    isDemo: true,
    createdAt: '2021-09-01T00:00:00Z',
    updatedAt: nowIso,
  };
  const branches: Branch[] = [
    { id: 'br_u1', companyId, name: 'Amman Main Academic Campus', nameAr: 'الحرم الجامعي الرئيسي - عمان', code: 'AMM-CMP', country: 'Jordan', city: 'Amman', isHeadquarters: true, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    { id: 'br_u2', companyId, name: 'Irbid Applied Research Campus', nameAr: 'حرم الأبحاث التطبيقية - إربد', code: 'IRB-RES', country: 'Jordan', city: 'Irbid', isHeadquarters: false, status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
  ];
  const departments: Department[] = [
    { id: 'dep_u_cs', companyId, branchId: 'br_u1', name: 'Faculty of Computing & AI', nameAr: 'كلية الحوسبة والذكاء الاصطناعي', code: 'FAC-CSAI', headcountTarget: 8, currentHeadcount: 6, managerName: 'Prof. Rami Al-Khatib', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    { id: 'dep_u_eng', companyId, branchId: 'br_u2', name: 'Faculty of Engineering & Robotics', nameAr: 'كلية الهندسة والروبوتات', code: 'FAC-ENG', headcountTarget: 7, currentHeadcount: 5, managerName: 'Dr. Lina Nasser', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    { id: 'dep_u_res', companyId, branchId: 'br_u1', name: 'Deanship of Research & Accreditation', nameAr: 'عمادة البحث العلمي والاعتماد الأكاديمي', code: 'RES-QA', headcountTarget: 5, currentHeadcount: 4, managerName: 'Dr. Zaid Al-Momani', status: 'active', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
  ];
  const positions: Position[] = [
    {
      id: 'pos_u1', companyId, departmentId: 'dep_u_cs', title: 'Associate Professor of AI & Data Science', titleAr: 'أستاذ مشارك في الذكاء الاصطناعي وعلوم البيانات', code: 'ACD-AI', jobFamily: 'Academic Faculty', jobLevel: 'director', approvedCount: 6, occupiedCount: 4, jobPurpose: 'Lead AI curriculum, funded research grants, and PhD supervision.', responsibilities: ['Publish Q1 journals', 'Lead AI lab'], dailyDuties: ['Lectures & research'], requiredQualifications: ['PhD Computer Science'], requiredExperienceYears: 6,
      technicalCompetencies: ['AI Curriculum Design', 'Applied Machine Learning', 'Grant Research Leadership'], behavioralCompetencies: ['Academic Mentorship'], certifications: ['ABET Program Evaluator'], requiredSkills: ['Applied Machine Learning', 'AI Curriculum Design'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: 'pos_u2', companyId, departmentId: 'dep_u_eng', title: 'Assistant Professor of Mechatronics', titleAr: 'أستاذ مساعد في هندسة الميكاترونكس', code: 'ACD-MEC', jobFamily: 'Academic Faculty', jobLevel: 'senior', approvedCount: 6, occupiedCount: 4, jobPurpose: 'Deliver robotics engineering labs and capstone industry projects.', responsibilities: ['Lab instruction'], dailyDuties: ['Research supervision'], requiredQualifications: ['PhD Engineering'], requiredExperienceYears: 3,
      technicalCompetencies: ['Robotics Systems', 'ABET Quality Accreditation', 'Lab Simulation'], behavioralCompetencies: ['Collaborative Research'], certifications: [], requiredSkills: ['Robotics Systems', 'ABET Quality Accreditation'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    },
    {
      id: 'pos_u3', companyId, departmentId: 'dep_u_res', title: 'Academic Accreditation & Grants Coordinator', titleAr: 'منسق الاعتماد الأكاديمي والمنح البحثية', code: 'RES-01', jobFamily: 'Administration', jobLevel: 'specialist', approvedCount: 4, occupiedCount: 3, jobPurpose: 'Coordinate ABET/AACSB accreditation and international research grants.', responsibilities: ['Grant compliance'], dailyDuties: ['KPI auditing'], requiredQualifications: ['MSc Research Admin'], requiredExperienceYears: 4,
      technicalCompetencies: ['ABET Quality Accreditation', 'Grant Research Leadership', 'Institutional Analytics'], behavioralCompetencies: ['Stakeholder Coordination'], certifications: ['PMI-PMP'], requiredSkills: ['ABET Quality Accreditation', 'Institutional Analytics'], kpis: [], evaluationWeights: { kpisWeight: 50, competenciesWeight: 30, behaviorWeight: 20 }, aiGenerated: false, approvalStatus: 'approved', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    },
  ];
  const uSpecs: Array<[string, string, string, string, string, string, string[], string[], string]> = [
    ['eu_1', 'Prof. Rami Al-Khatib', 'أ.د. رامي الخطيب', 'dep_u_cs', 'br_u1', 'pos_u1', ['Applied Machine Learning', 'AI Curriculum Design', 'Grant Research Leadership'], ['ABET Program Evaluator'], '2018-09-01'],
    ['eu_2', 'Dr. Farah Al-Masri', 'د. فرح المصري', 'dep_u_cs', 'br_u1', 'pos_u1', ['Applied Machine Learning', 'AI Curriculum Design'], [], '2021-09-01'],
    ['eu_3', 'Dr. Tareq Abu-Zaid', 'د. طارق أبو زيد', 'dep_u_cs', 'br_u1', 'pos_u1', ['AI Curriculum Design'], [], '2024-02-01'],
    ['eu_4', 'Dr. Lina Nasser', 'د. لينا ناصر', 'dep_u_eng', 'br_u2', 'pos_u2', ['Robotics Systems', 'ABET Quality Accreditation'], [], '2019-09-15'],
    ['eu_5', 'Dr. Ahmad Al-Qudah', 'د. أحمد القضاة', 'dep_u_eng', 'br_u2', 'pos_u2', ['Robotics Systems'], [], '2023-09-01'],
    ['eu_6', 'Dr. Zaid Al-Momani', 'د. زيد المومني', 'dep_u_res', 'br_u1', 'pos_u3', ['ABET Quality Accreditation', 'Institutional Analytics'], ['PMI-PMP'], '2020-04-01'],
    ['eu_7', 'Heba Haddadin', 'هبة حدادين', 'dep_u_res', 'br_u1', 'pos_u3', ['Institutional Analytics'], [], '2025-01-15'],
  ];
  const employees: Employee[] = uSpecs.map((sp, i) => ({
    id: sp[0], companyId, employeeNumber: `HNU-${3001 + i}`, fullName: sp[1], fullNameAr: sp[2], departmentId: sp[3], branchId: sp[4], positionId: sp[5], hireDate: sp[8], status: 'active', skills: sp[6], certifications: sp[7], qualifications: ['Graduate / Doctorate'], languages: ['Arabic', 'English'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
  }));
  const evaluations: EmployeeEvaluation[] = employees.map((emp, idx) => ({
    id: `ev_u_${idx}`, companyId, cycleId: 'cyc_u_2026', cycleType: 'annual', templateId: 'tpl_u', frameworkId: 'fw_u', employeeId: emp.id, departmentId: emp.departmentId, branchId: emp.branchId, positionId: emp.positionId, periodLabel: '2025-2026', dueDate: '2026-05-30', status: 'approved', calculatedScore: idx % 2 === 0 ? 89 : 77, gradeLabel: idx % 2 === 0 ? 'Exceeds' : 'Meets',
    snapshot: { employeeName: emp.fullName, employeeNameAr: emp.fullNameAr, employeeNumber: emp.employeeNumber, departmentName: '', positionTitle: '', templateTitle: 'Academic Evaluation', frameworkName: 'Faculty Framework', approvalWorkflow: 'manager_then_hr', categoryWeights: [], grades: [], criteria: [], scaleMin: 1, scaleMax: 5 },
    createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
  }));
  const trainingCatalog: TrainingCatalogCourse[] = [
    { id: 'tc_u1', companyId, title: 'ABET Outcomes Assessment & Accreditation Lab', titleAr: 'تقييم مخرجات التعلم والاعتماد الأكاديمي ABET', provider: 'HigherEd Quality Consortium', category: 'Accreditation', deliveryMethod: 'workshop', description: 'Hands-on ABET outcome mapping and program audit simulation.', learningObjectives: ['ABET outcome mapping', 'Self-study report drafting'], durationHours: 20, durationLabel: '20 hours', costAmount: 750, costCurrency: 'USD', skillsAddressed: ['ABET Quality Accreditation'], targetJobFamilies: ['Academic Faculty', 'Administration'], prerequisites: [], certificationAvailable: true, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    { id: 'tc_u2', companyId, title: 'Generative AI Pedagogy & Research Grant Writing', titleAr: 'توظيف الذكاء الاصطناعي في التعليم وكتابة المنح البحثية', provider: 'Academic Excellence Center', category: 'Faculty Development', deliveryMethod: 'online_course', description: 'AI curriculum integration and competitive international grant proposals.', learningObjectives: ['AI lab rubrics', 'Grant budgeting'], durationHours: 18, durationLabel: '18 hours', costAmount: 600, costCurrency: 'USD', skillsAddressed: ['AI Curriculum Design', 'Grant Research Leadership'], targetJobFamilies: ['Academic Faculty'], prerequisites: [], certificationAvailable: false, status: 'active', isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
  ];
  const trainingEnrollments: TrainingEnrollment[] = employees.slice(0, 5).map((emp, idx) => ({
    id: `enr_u_${idx}`, companyId, courseId: idx % 2 === 0 ? 'tc_u1' : 'tc_u2', courseTitle: idx % 2 === 0 ? trainingCatalog[0].title : trainingCatalog[1].title, provider: idx % 2 === 0 ? trainingCatalog[0].provider : trainingCatalog[1].provider, category: idx % 2 === 0 ? trainingCatalog[0].category : trainingCatalog[1].category, deliveryMethod: idx % 2 === 0 ? trainingCatalog[0].deliveryMethod : trainingCatalog[1].deliveryMethod, employeeId: emp.id, departmentId: emp.departmentId, assignedBy: 'demo', assignedByName: 'Dean of Faculty Affairs', assignedAt: '2026-02-01', dueDate: '2026-08-01', status: idx < 3 ? 'completed' : 'in_progress', progressPercent: idx < 3 ? 100 : 50, verificationStatus: idx < 3 ? 'verified' : 'pending_verification', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
  }));
  const developmentPlans: IndividualDevelopmentPlan[] = employees.slice(0, 4).map((emp, idx) => ({
    id: `idp_u_${idx}`, companyId, employeeId: emp.id, departmentId: emp.departmentId, positionTitle: positions.find((p) => p.id === emp.positionId)?.title || 'Faculty Member', title: `Academic Promotion & Research Plan — ${emp.fullName}`, developmentObjectives: ['Lead accredited AI research grants and ABET review readiness'], targetCompletionDate: '2026-12-15', identifiedSkillGaps: ['Grant Research Leadership', 'ABET Quality Accreditation'], desiredCompetencyLevel: 'Principal Investigator', activities: [], reviewDates: ['2026-09-15'], successCriteria: 'Submit 1 funded grant proposal and complete ABET workshop', aiGenerated: false, approvalStatus: 'approved', progressPercent: 70, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
  }));
  const successionPlans: SuccessionPlan[] = [
    {
      id: 'sp_u1', companyId, positionId: 'pos_u1', positionTitle: 'Associate Professor of AI & Data Science', departmentId: 'dep_u_cs', branchId: 'br_u1', jobFamily: 'Academic Faculty', jobLevel: 'director', criticality: 'mission_critical', importanceScore: 94, vacancyImpactSummary: 'Impacts accredited AI degree teaching & grant KPIs.', coverageStatus: 'pipeline_in_progress',
      successors: [{ candidateId: 'cu1', employeeId: 'eu_2', employeeName: 'Dr. Farah Al-Masri', currentPositionTitle: 'Assistant Professor', departmentId: 'dep_u_cs', readinessLevel: 'ready_1_2_years', missingCompetencies: ['Grant Research Leadership'], missingQualifications: [], linkedIdpIds: ['idp_u_1'], assignedDevelopmentActivities: [], progressPercent: 75, progressNotes: 'Leading 2 grant proposals', lastReviewedAt: nowIso }],
      advisoryNotice: 'Succession readiness progressing', createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    },
  ];
  const retentionRecords: RetentionObservationRecord[] = [
    { id: 'ret_u_2024', companyId, periodLabel: '2024', departmentId: 'dep_u_cs', branchId: 'br_u1', headcountStart: 6, headcountEnd: 6, voluntaryExits: 0, involuntaryExits: 0, retirements: 0, internalTransfersIn: 0, internalTransfersOut: 0, engagementSurveyScore: 84, documentedConcernThemes: [], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ret_u_2025', companyId, periodLabel: '2025', departmentId: 'dep_u_cs', branchId: 'br_u1', headcountStart: 6, headcountEnd: 6, voluntaryExits: 0, involuntaryExits: 0, retirements: 1, internalTransfersIn: 1, internalTransfersOut: 0, engagementSurveyScore: 85, documentedConcernThemes: ['Faculty Sabbatical Coverage'], isDemo: true, createdBy: 'demo', createdAt: nowIso, updatedAt: nowIso },
  ];
  const costPlan: WorkforceCostPlan = {
    id: 'cp_uni_2026', companyId, reportingPeriod: 'AY 2025-2026', currency: 'USD', erpSourceProvider: 'University Banner HR/Payroll Demo',
    departmentAllocations: [
      { departmentId: 'dep_u_cs', departmentName: 'Faculty of Computing & AI', departmentNameAr: 'كلية الحوسبة والذكاء الاصطناعي', branchId: 'br_u1', costCenterCode: 'UNI-CS-01', headcount: 3, payrollTotalMonthly: 18500, employmentOverheadMonthly: 2775, recruitmentCostPeriod: 6000, trainingBudgetPeriod: 9500, overtimeCostPeriod: null, allocatedBudgetPeriod: 280000, variancePercent: -4.1 },
      { departmentId: 'dep_u_eng', departmentName: 'Faculty of Engineering & Robotics', departmentNameAr: 'كلية الهندسة والروبوتات', branchId: 'br_u2', costCenterCode: 'UNI-ENG-02', headcount: 2, payrollTotalMonthly: 12400, employmentOverheadMonthly: 1860, recruitmentCostPeriod: 4500, trainingBudgetPeriod: 8000, overtimeCostPeriod: null, allocatedBudgetPeriod: 195000, variancePercent: -5.8 },
      { departmentId: 'dep_u_res', departmentName: 'Deanship of Research & Accreditation', departmentNameAr: 'عمادة البحث العلمي والاعتماد الأكاديمي', branchId: 'br_u1', costCenterCode: 'UNI-RES-03', headcount: 2, payrollTotalMonthly: 9200, employmentOverheadMonthly: 1380, recruitmentCostPeriod: 2000, trainingBudgetPeriod: 6000, overtimeCostPeriod: null, allocatedBudgetPeriod: 145000, variancePercent: -6.9 },
    ],
    positionCostBenchmarks: [
      { positionId: 'pos_u1', positionCode: 'ACD-AI', positionTitle: 'Associate Professor of AI & Data Science', jobLevel: 'director', bandMinMonthly: 5200, bandMidMonthly: 6200, bandMaxMonthly: 7600, headcount: 3 },
      { positionId: 'pos_u2', positionCode: 'ACD-MEC', positionTitle: 'Assistant Professor of Mechatronics', jobLevel: 'senior', bandMinMonthly: 4400, bandMidMonthly: 5200, bandMaxMonthly: 6400, headcount: 2 },
    ],
    totalRecruitmentBudget: 12500, totalTrainingBudget: 23500, totalOvertimeSupplied: null, totalWorkforceBudget: 620000,
    financialDataNotice: 'Aggregated DEMO academic faculty budgets; individual faculty contracts are never shown.',
    isDemo: true, updatedBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
  };
  const forecastAssumptions: WorkforceForecastAssumptions = {
    ...DEFAULT_FORECAST_ASSUMPTIONS,
    annualGrowthRatePercent: 7,
    expectedAnnualAttritionPercent: 5,
    internalPromotionFillRatePercent: 35,
    recruitmentLeadTimeDays: 75,
    plannedNewDepartmentsCount: 1,
    plannedNewDepartmentHeadcountEach: 3,
    recruitmentCostPerHire: 3800,
    trainingBudgetPerEmployeeAnnual: 2100,
    averageAnnualEmploymentCost: 68000,
    currency: 'USD',
    assumptionNotes: 'University 5-year academic accreditation & research center faculty plan.',
  };
  const uP1: ScenarioParameters = {
    targetHeadcountDeltaPercent: 20, newRolesCount: 5, newBranchOrDeptCount: 1, recruitmentFreezeActive: false, restructuringReductionPercent: 0, automationDisplacementPercent: 0, reskillingBudgetMultiplier: 1.4, outsourcingSharePercent: 0, horizonYears: 5, targetDepartmentIds: ['dep_u_cs', 'dep_u_eng'], requiredFutureSkills: ['Applied Machine Learning', 'Robotics Systems', 'Grant Research Leadership'], assumedCostPerAddedRoleAnnual: 68000, assumedTrainingProgramCost: 28000, assumedRecruitmentCostPerHire: 3800,
  };
  const scenarios: WorkforceScenario[] = [
    {
      id: 'sc_u_new_dept', companyId, name: 'New Center for AI Ethics & Autonomous Robotics', nameAr: 'تأسيس مركز أبحاث الروبوتات وأخلاقيات الذكاء الاصطناعي', archetype: 'new_department', description: '5-year faculty staffing and research grant capability buildout for a new interdisciplinary center.', descriptionAr: 'بناء الكوادر الأكاديمية والبحثية لمركز جديد خلال 5 سنوات.', versionNumber: 1, status: 'approved', parameters: uP1,
      computedImpact: computeScenarioImpact({ archetype: 'new_department', parameters: uP1, departments, positions, employees, successionPlans, canAccessCost: true, currency: 'USD' }),
      isDemo: true, createdBy: 'demo', updatedBy: 'demo', createdAt: nowIso, updatedAt: nowIso,
    },
  ];
  return { profileKey, company, branches, departments, positions, employees, evaluations, objectives: [], kpis: [], developmentPlans, trainingCatalog, trainingEnrollments, skillsGaps: [], talentAssessments: [], successionPlans, retentionRecords, costPlan, forecastAssumptions, scenarios };
}
