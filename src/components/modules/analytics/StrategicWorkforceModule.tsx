import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Briefcase,
  Check,
  Database,
  DollarSign,
  FileSpreadsheet,
  GitCompare,
  GraduationCap,
  Layers,
  Lock,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  askStrategicAdvisor,
  createStrategicSnapshot,
  fetchStrategicWorkspace,
  saveForecastModel,
  saveWorkforceCostPlan,
  saveWorkforceScenario,
  type StrategicWorkspacePayload,
} from '@/src/services/strategicPlanningService';
import type {
  Branch,
  DemoEnterpriseProfileKey,
  Department,
  DepartmentCostAllocation,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  ForecastHorizonYears,
  IndividualDevelopmentPlan,
  JobLevel,
  KpiMeasurementRecord,
  NavModuleId,
  Position,
  RetentionObservationRecord,
  ScenarioArchetype,
  ScenarioParameters,
  SkillsGapAnalysis,
  StrategicAdvisorResponse,
  StrategicAnalyticsFilters,
  StrategicReportType,
  SuccessionPlan,
  TalentAssessment,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkforceForecastAssumptions,
  WorkforceScenario,
} from '@/src/types/domain';
import { exportStrategicWorkforceReportToExcel } from '@/src/utils/excelExport';
import {
  DEFAULT_FORECAST_ASSUMPTIONS,
  DEFAULT_STRATEGIC_FILTERS,
  SCENARIO_ARCHETYPE_CATALOG,
  buildStrategicDemoBundle,
  computeExecutiveWorkforceAnalytics,
  computeFutureSkillsIntelligence,
  computeScenarioImpact,
  computeWorkforceForecast,
} from '@/src/utils/workforceAnalyticsEngine';

interface StrategicWorkforceModuleProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  kpis: KpiMeasurementRecord[];
  skillsGaps: SkillsGapAnalysis[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  loading?: boolean;
  onNavigate: (moduleId: NavModuleId) => void;
  onRefresh: () => void;
}

type StrategicTabKey =
  | 'executiveAnalytics'
  | 'forecasting'
  | 'costIntelligence'
  | 'scenarios'
  | 'futureSkills'
  | 'advisor'
  | 'reports';

const DEMO_PROFILES: DemoEnterpriseProfileKey[] = [
  'demo_hospital_group',
  'demo_manufacturing_co',
  'demo_university',
];

const REPORT_TYPES: StrategicReportType[] = [
  'annual_workforce_planning',
  'three_year_strategy',
  'five_year_outlook',
  'workforce_cost_report',
  'department_staffing_report',
  'skills_gap_forecast',
  'scenario_comparison_report',
  'executive_workforce_briefing',
];

const JOB_LEVELS: JobLevel[] = [
  'entry',
  'specialist',
  'senior',
  'lead',
  'manager',
  'director',
  'executive',
];

function formatNum(value: number | null | undefined, locale: 'en' | 'ar'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US').format(Math.round(value));
}

function formatMoney(
  value: number | null | undefined,
  currency: string,
  locale: 'en' | 'ar',
  fallbackLabel: string,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return fallbackLabel;
  return `${new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US').format(Math.round(value))} ${currency}`;
}

export function StrategicWorkforceModule({
  branches: liveBranches,
  departments: liveDepartments,
  positions: livePositions,
  employees: liveEmployees,
  evaluations: liveEvaluations,
  skillsGaps: liveSkillsGaps,
  developmentPlans: liveDevelopmentPlans,
  trainingCatalog: liveTrainingCatalog,
  trainingEnrollments: liveTrainingEnrollments,
  successionPlans: liveSuccessionPlans,
  retentionRecords: liveRetentionRecords,
  loading: parentLoading,
  onNavigate,
  onRefresh,
}: StrategicWorkforceModuleProps) {
  const { activeCompany, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';
  const sw = t.strategicWorkforce;

  const isAdminRole = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const isLeadershipRole = [
    'super_admin',
    'company_owner',
    'hr_manager',
    'dept_manager',
  ].includes(effectiveRole);

  // Workspace mode & server state
  const [mode, setMode] = useState<'live' | 'demo'>('live');
  const [demoProfile, setDemoProfile] = useState<DemoEnterpriseProfileKey>('demo_hospital_group');
  const [activeTab, setActiveTab] = useState<StrategicTabKey>('executiveAnalytics');
  const [filters, setFilters] = useState<StrategicAnalyticsFilters>(DEFAULT_STRATEGIC_FILTERS);

  const [workspace, setWorkspace] = useState<StrategicWorkspacePayload | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  // Forecasting state
  const [horizonYears, setHorizonYears] = useState<ForecastHorizonYears>(3);
  const [assumptions, setAssumptions] = useState<WorkforceForecastAssumptions>(
    DEFAULT_FORECAST_ASSUMPTIONS,
  );
  const [modelNameEn, setModelNameEn] = useState('Baseline Workforce Forecast');
  const [modelNameAr, setModelNameAr] = useState('نموذج التنبؤ الأساسي للقوى العاملة');
  const [savingForecast, setSavingForecast] = useState(false);
  const [lockingSnapshot, setLockingSnapshot] = useState(false);

  // Cost plan editor state (Admin Live only)
  const [costPeriod, setCostPeriod] = useState('2026-Annual');
  const [costCurrency, setCostCurrency] = useState('USD');
  const [costRecBudget, setCostRecBudget] = useState<number>(0);
  const [costTrnBudget, setCostTrnBudget] = useState<number>(0);
  const [costOvertime, setCostOvertime] = useState<string>('');
  const [costTotalBudget, setCostTotalBudget] = useState<number>(0);
  const [costNotes, setCostNotes] = useState('');
  const [deptAllocDrafts, setDeptAllocDrafts] = useState<DepartmentCostAllocation[]>([]);
  const [savingCostPlan, setSavingCostPlan] = useState(false);

  // Scenario builder state
  const [scenarioArchetype, setScenarioArchetype] =
    useState<ScenarioArchetype>('company_expansion');
  const [scenarioName, setScenarioName] = useState('2026 Expansion Plan');
  const [scenarioNameAr, setScenarioNameAr] = useState('خطة التوسع ٢٠٢٦');
  const [scenarioDescription, setScenarioDescription] = useState('');
  const [scenarioParams, setScenarioParams] = useState<ScenarioParameters>({
    targetHeadcountDeltaPercent: 18,
    newRolesCount: 15,
    newBranchOrDeptCount: 1,
    recruitmentFreezeActive: false,
    restructuringReductionPercent: 0,
    automationDisplacementPercent: 0,
    reskillingBudgetMultiplier: 1.15,
    outsourcingSharePercent: 0,
    horizonYears: 3,
    targetDepartmentIds: [],
    requiredFutureSkills: ['Strategic Leadership', 'Data Analytics', 'Change Management'],
    assumedCostPerAddedRoleAnnual: null,
    assumedTrainingProgramCost: null,
    assumedRecruitmentCostPerHire: null,
  });
  const [skillsInputText, setSkillsInputText] = useState(
    'Strategic Leadership, Data Analytics, Change Management',
  );
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [demoScenarios, setDemoScenarios] = useState<WorkforceScenario[]>([]);
  const [savingScenario, setSavingScenario] = useState(false);

  // AI Strategic Advisor state
  const [advisorQuestion, setAdvisorQuestion] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorResponse, setAdvisorResponse] = useState<StrategicAdvisorResponse | null>(null);
  const [advisorError, setAdvisorError] = useState<string | null>(null);

  // Report & Export state
  const [selectedReport, setSelectedReport] = useState<StrategicReportType>(
    'annual_workforce_planning',
  );
  const [exportingExcel, setExportingExcel] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!activeCompany?.id || !isLeadershipRole || mode !== 'live') return;
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const payload = await fetchStrategicWorkspace(activeCompany.id);
      setWorkspace(payload);

      if (payload.forecastModels.length > 0) {
        const latestModel = payload.forecastModels[0];
        setAssumptions(latestModel.assumptions);
        setHorizonYears(latestModel.horizonYears);
        setModelNameEn(latestModel.name);
        setModelNameAr(latestModel.nameAr || latestModel.name);
      }

      if (payload.costPlans.length > 0) {
        const latestCost = payload.costPlans[0];
        setCostPeriod(latestCost.reportingPeriod || '2026-Annual');
        setCostCurrency(latestCost.currency || 'USD');
        setCostRecBudget(Number(latestCost.totalRecruitmentBudget || 0));
        setCostTrnBudget(Number(latestCost.totalTrainingBudget || 0));
        setCostOvertime(
          latestCost.totalOvertimeSupplied !== null && latestCost.totalOvertimeSupplied !== undefined
            ? String(latestCost.totalOvertimeSupplied)
            : '',
        );
        setCostTotalBudget(Number(latestCost.totalWorkforceBudget || 0));
        setCostNotes(latestCost.notes || '');
        setDeptAllocDrafts(latestCost.departmentAllocations || []);
      }

      if (payload.scenarios.length > 0) {
        setSelectedCompareIds(payload.scenarios.slice(0, 3).map((s) => s.id));
      }
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Unable to load workspace');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [activeCompany?.id, isLeadershipRole, mode]);

  useEffect(() => {
    if (mode === 'live') {
      void loadWorkspace();
    }
  }, [mode, loadWorkspace]);

  // Demo bundle memoized
  const demoBundle = useMemo(() => {
    if (mode !== 'demo') return null;
    return buildStrategicDemoBundle(demoProfile);
  }, [mode, demoProfile]);

  useEffect(() => {
    if (demoBundle) {
      setAssumptions(demoBundle.forecastAssumptions);
      setDemoScenarios(demoBundle.scenarios);
      setSelectedCompareIds(demoBundle.scenarios.slice(0, 3).map((s) => s.id));
      setFilters(DEFAULT_STRATEGIC_FILTERS);
    }
  }, [demoBundle]);

  // Strict financial RBAC: only Super Admin, Company Owner, and HR Manager
  const canAccessCost = useMemo(() => {
    if (!isAdminRole) return false;
    if (mode === 'demo') return true;
    return workspace ? workspace.costAccessAuthorized : true;
  }, [isAdminRole, mode, workspace]);

  // Initialize department cost allocation drafts if live company has no saved cost plan yet
  useEffect(() => {
    if (mode === 'live' && canAccessCost && deptAllocDrafts.length === 0 && liveDepartments.length > 0) {
      const existingPlan = workspace?.costPlans?.[0];
      if (!existingPlan) {
        setDeptAllocDrafts(
          liveDepartments
            .filter((d) => d.status !== 'archived')
            .map((d) => ({
              departmentId: d.id,
              departmentName: d.name,
              departmentNameAr: d.nameAr,
              branchId: d.branchId,
              costCenterCode: `CC-${d.code || d.id.slice(0, 4).toUpperCase()}`,
              headcount: liveEmployees.filter(
                (e) => e.status === 'active' && e.departmentId === d.id,
              ).length,
              payrollTotalMonthly: 0,
              employmentOverheadMonthly: 0,
              recruitmentCostPeriod: 0,
              trainingBudgetPeriod: 0,
              overtimeCostPeriod: null,
              allocatedBudgetPeriod: 0,
              variancePercent: 0,
            })),
        );
      }
    }
  }, [mode, canAccessCost, deptAllocDrafts.length, liveDepartments, liveEmployees, workspace]);

  // Active dataset selector (LIVE vs isolated DEMO)
  const dataset = useMemo(() => {
    if (mode === 'demo' && demoBundle) {
      return {
        companyName: isAr && demoBundle.company.nameAr ? demoBundle.company.nameAr : demoBundle.company.name,
        branches: demoBundle.branches,
        departments: demoBundle.departments,
        positions: demoBundle.positions,
        employees: demoBundle.employees,
        evaluations: demoBundle.evaluations,
        skillsGaps: demoBundle.skillsGaps,
        developmentPlans: demoBundle.developmentPlans,
        trainingCatalog: demoBundle.trainingCatalog,
        trainingEnrollments: demoBundle.trainingEnrollments,
        successionPlans: demoBundle.successionPlans,
        retentionRecords: demoBundle.retentionRecords,
        costPlan: canAccessCost ? demoBundle.costPlan : null,
        erpConfig: null,
        erpCostSummary: null,
        scenarios: demoScenarios,
        scenarioVersions: [],
        snapshots: [],
      };
    }

    const allowedDepts = workspace?.allowedDepartmentIds
      ? new Set(workspace.allowedDepartmentIds)
      : null;

    const scopedDepts = allowedDepts
      ? liveDepartments.filter((d) => allowedDepts.has(d.id))
      : liveDepartments;
    const scopedEmps = allowedDepts
      ? liveEmployees.filter((e) => allowedDepts.has(e.departmentId))
      : liveEmployees;
    const scopedPositions = allowedDepts
      ? livePositions.filter((p) => allowedDepts.has(p.departmentId))
      : livePositions;

    return {
      companyName:
        (isAr && activeCompany?.nameAr ? activeCompany.nameAr : activeCompany?.name) ||
        'Organization',
      branches: liveBranches,
      departments: scopedDepts,
      positions: scopedPositions,
      employees: scopedEmps,
      evaluations: liveEvaluations,
      skillsGaps: liveSkillsGaps,
      developmentPlans: liveDevelopmentPlans,
      trainingCatalog: liveTrainingCatalog,
      trainingEnrollments: liveTrainingEnrollments,
      successionPlans: liveSuccessionPlans,
      retentionRecords: liveRetentionRecords,
      costPlan: canAccessCost ? workspace?.costPlans?.[0] || null : null,
      erpConfig: canAccessCost ? workspace?.erpConfig || null : null,
      erpCostSummary: canAccessCost ? workspace?.erpCostSummary || null : null,
      scenarios: workspace?.scenarios || [],
      scenarioVersions: workspace?.scenarioVersions || [],
      snapshots: workspace?.snapshots || [],
    };
  }, [
    mode,
    demoBundle,
    demoScenarios,
    isAr,
    canAccessCost,
    workspace,
    liveDepartments,
    liveEmployees,
    livePositions,
    liveBranches,
    liveEvaluations,
    liveSkillsGaps,
    liveDevelopmentPlans,
    liveTrainingCatalog,
    liveTrainingEnrollments,
    liveSuccessionPlans,
    liveRetentionRecords,
    activeCompany,
  ]);

  // Filter dropdown options
  const jobFamilyOptions = useMemo(() => {
    return Array.from(
      new Set(dataset.positions.map((p) => p.jobFamily).filter(Boolean)),
    ).sort();
  }, [dataset.positions]);

  const reportingPeriodOptions = useMemo(() => {
    const periods = new Set<string>();
    dataset.retentionRecords.forEach((r) => {
      if (r.periodLabel) periods.add(r.periodLabel);
    });
    dataset.employees.forEach((e) => {
      if (e.hireDate && /^\d{4}/.test(e.hireDate)) periods.add(e.hireDate.slice(0, 4));
    });
    return Array.from(periods).sort().reverse();
  }, [dataset.retentionRecords, dataset.employees]);

  // Core deterministic analytics & forecasts
  const executiveAnalytics = useMemo(() => {
    return computeExecutiveWorkforceAnalytics({
      companyName: dataset.companyName,
      filters,
      branches: dataset.branches,
      departments: dataset.departments,
      positions: dataset.positions,
      employees: dataset.employees,
      evaluations: dataset.evaluations,
      developmentPlans: dataset.developmentPlans,
      trainingCatalog: dataset.trainingCatalog,
      trainingEnrollments: dataset.trainingEnrollments,
      successionPlans: dataset.successionPlans,
      retentionRecords: dataset.retentionRecords,
      canAccessCost,
      costPlan: dataset.costPlan,
      erpConfig: dataset.erpConfig,
      erpCostSummary: dataset.erpCostSummary,
    });
  }, [dataset, filters, canAccessCost]);

  const effectiveAssumptions = useMemo<WorkforceForecastAssumptions>(() => {
    if (canAccessCost) return assumptions;
    return {
      ...assumptions,
      recruitmentCostPerHire: null,
      trainingBudgetPerEmployeeAnnual: null,
      averageAnnualEmploymentCost: null,
    };
  }, [assumptions, canAccessCost]);

  const forecast1Y = useMemo(
    () =>
      computeWorkforceForecast({
        horizonYears: 1,
        assumptions: effectiveAssumptions,
        departments: dataset.departments,
        positions: dataset.positions,
        employees: dataset.employees,
        successionPlans: dataset.successionPlans,
        retentionRecords: dataset.retentionRecords,
        skillsGaps: dataset.skillsGaps,
        canAccessCost,
        costMetrics: executiveAnalytics.workforceCostSummary,
      }),
    [dataset, effectiveAssumptions, canAccessCost, executiveAnalytics.workforceCostSummary],
  );

  const forecast3Y = useMemo(
    () =>
      computeWorkforceForecast({
        horizonYears: 3,
        assumptions: effectiveAssumptions,
        departments: dataset.departments,
        positions: dataset.positions,
        employees: dataset.employees,
        successionPlans: dataset.successionPlans,
        retentionRecords: dataset.retentionRecords,
        skillsGaps: dataset.skillsGaps,
        canAccessCost,
        costMetrics: executiveAnalytics.workforceCostSummary,
      }),
    [dataset, effectiveAssumptions, canAccessCost, executiveAnalytics.workforceCostSummary],
  );

  const forecast5Y = useMemo(
    () =>
      computeWorkforceForecast({
        horizonYears: 5,
        assumptions: effectiveAssumptions,
        departments: dataset.departments,
        positions: dataset.positions,
        employees: dataset.employees,
        successionPlans: dataset.successionPlans,
        retentionRecords: dataset.retentionRecords,
        skillsGaps: dataset.skillsGaps,
        canAccessCost,
        costMetrics: executiveAnalytics.workforceCostSummary,
      }),
    [dataset, effectiveAssumptions, canAccessCost, executiveAnalytics.workforceCostSummary],
  );

  const activeForecast =
    horizonYears === 1 ? forecast1Y : horizonYears === 3 ? forecast3Y : forecast5Y;

  const liveScenarioPreviewImpact = useMemo(() => {
    const parsedSkills = skillsInputText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return computeScenarioImpact({
      archetype: scenarioArchetype,
      parameters: {
        ...scenarioParams,
        requiredFutureSkills: parsedSkills,
      },
      departments: dataset.departments,
      positions: dataset.positions,
      employees: dataset.employees,
      successionPlans: dataset.successionPlans,
      canAccessCost,
      currency:
        executiveAnalytics.workforceCostSummary?.currency ||
        effectiveAssumptions.currency ||
        'USD',
    });
  }, [
    scenarioArchetype,
    scenarioParams,
    skillsInputText,
    dataset,
    canAccessCost,
    executiveAnalytics.workforceCostSummary?.currency,
    effectiveAssumptions.currency,
  ]);

  const futureSkillsReport = useMemo(() => {
    return computeFutureSkillsIntelligence({
      positions: dataset.positions,
      employees: dataset.employees,
      skillsGaps: dataset.skillsGaps,
      trainingCatalog: dataset.trainingCatalog,
      developmentPlans: dataset.developmentPlans,
      successionPlans: dataset.successionPlans,
      scenarios: dataset.scenarios,
      forecastGrowthRatePercent: effectiveAssumptions.annualGrowthRatePercent,
    });
  }, [dataset, effectiveAssumptions.annualGrowthRatePercent]);

  // Handlers
  const handleSelectArchetype = (archetype: ScenarioArchetype) => {
    setScenarioArchetype(archetype);
    const entry = SCENARIO_ARCHETYPE_CATALOG.find((c) => c.archetype === archetype);
    if (entry) {
      setScenarioName(entry.labelEn);
      setScenarioNameAr(entry.labelAr);
      setScenarioDescription(isAr ? entry.descAr : entry.descEn);
      const nextSkills = entry.defaultParams.requiredFutureSkills || [];
      setSkillsInputText(nextSkills.join(', '));
      setScenarioParams((prev) => ({
        ...prev,
        targetHeadcountDeltaPercent: entry.defaultParams.targetHeadcountDeltaPercent ?? 0,
        newRolesCount: entry.defaultParams.newRolesCount ?? 0,
        newBranchOrDeptCount: entry.defaultParams.newBranchOrDeptCount ?? 0,
        recruitmentFreezeActive: Boolean(entry.defaultParams.recruitmentFreezeActive),
        restructuringReductionPercent: entry.defaultParams.restructuringReductionPercent ?? 0,
        automationDisplacementPercent: entry.defaultParams.automationDisplacementPercent ?? 0,
        reskillingBudgetMultiplier: entry.defaultParams.reskillingBudgetMultiplier ?? 1,
        outsourcingSharePercent: entry.defaultParams.outsourcingSharePercent ?? 0,
        horizonYears: (entry.defaultParams.horizonYears as ForecastHorizonYears) || 3,
        requiredFutureSkills: nextSkills,
      }));
    }
  };

  const handleSaveForecastModel = async () => {
    if (mode !== 'live' || !activeCompany?.id) return;
    if (!isAdminRole) {
      toast.error(isAr ? 'مقيد للإدارة العليا والموارد البشرية' : 'Restricted to Admin roles');
      return;
    }
    setSavingForecast(true);
    try {
      await saveForecastModel(activeCompany.id, {
        name: modelNameEn.trim() || 'Strategic Workforce Forecast',
        nameAr: modelNameAr.trim() || modelNameEn.trim(),
        horizonYears,
        assumptions: effectiveAssumptions,
        status: 'draft',
      });
      toast.success(isAr ? 'تم حفظ نموذج التنبؤ بنجاح' : 'Forecast model saved');
      await loadWorkspace();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error saving forecast model');
    } finally {
      setSavingForecast(false);
    }
  };

  const handleLockSnapshot = async () => {
    if (mode !== 'live' || !activeCompany?.id || !isAdminRole) return;
    setLockingSnapshot(true);
    try {
      await createStrategicSnapshot(activeCompany.id, {
        title: `${horizonYears}Y Strategic Snapshot — ${new Date().toISOString().slice(0, 10)}`,
        titleAr: `لقطة خطة استراتيجية (${horizonYears} سنوات) — ${new Date().toISOString().slice(0, 10)}`,
        horizonYears,
        reportingPeriod: filters.reportingPeriod === 'all' ? '2026' : filters.reportingPeriod,
        scenarioIdsIncluded: selectedCompareIds,
        forecastSummary: activeForecast.summary,
        costSummaryRedacted: !canAccessCost,
        totalEstimatedCost: canAccessCost ? activeForecast.summary.projectedTotalCostHorizon : null,
      });
      toast.success(
        isAr ? 'تم قفل اللقطة الاستراتيجية غير القابلة للتعديل' : 'Immutable strategic snapshot locked',
      );
      await loadWorkspace();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to lock snapshot');
    } finally {
      setLockingSnapshot(false);
    }
  };

  const handleSaveCostPlan = async () => {
    if (mode !== 'live' || !activeCompany?.id || !canAccessCost) return;
    setSavingCostPlan(true);
    try {
      const overtimeParsed = costOvertime.trim() === '' ? null : Number(costOvertime);
      await saveWorkforceCostPlan(activeCompany.id, {
        reportingPeriod: costPeriod.trim() || '2026-Annual',
        currency: costCurrency.trim() || 'USD',
        departmentAllocations: deptAllocDrafts,
        totalRecruitmentBudget: Number(costRecBudget || 0),
        totalTrainingBudget: Number(costTrnBudget || 0),
        totalOvertimeSupplied: overtimeParsed,
        totalWorkforceBudget: Number(costTotalBudget || 0),
        notes: costNotes.trim(),
      });
      toast.success(isAr ? 'تم حفظ خطة التكلفة المجمعة بنجاح' : 'Aggregated cost plan saved');
      await loadWorkspace();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save cost plan');
    } finally {
      setSavingCostPlan(false);
    }
  };

  const handleSaveScenario = async (targetStatus: 'draft' | 'approved' = 'draft') => {
    const parsedSkills = skillsInputText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const fullParams: ScenarioParameters = {
      ...scenarioParams,
      requiredFutureSkills: parsedSkills,
    };

    if (mode === 'demo') {
      const newId = `demo_sc_${Date.now()}`;
      const newDemoScenario: WorkforceScenario = {
        id: newId,
        companyId: demoProfile,
        name: scenarioName.trim() || 'Simulated Scenario',
        nameAr: scenarioNameAr.trim() || scenarioName.trim(),
        archetype: scenarioArchetype,
        description: scenarioDescription.trim() || 'Isolated demo simulation',
        versionNumber: 1,
        status: targetStatus,
        parameters: fullParams,
        computedImpact: liveScenarioPreviewImpact,
        isDemo: true,
        createdBy: 'demo_user',
        updatedBy: 'demo_user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setDemoScenarios((prev) => [newDemoScenario, ...prev]);
      setSelectedCompareIds((prev) => [newId, ...prev].slice(0, 4));
      toast.success(
        isAr ? 'تم حفظ السيناريو في بيئة العرض التجريبية فقط' : 'Scenario saved inside DEMO sandbox',
      );
      return;
    }

    if (!activeCompany?.id) return;
    setSavingScenario(true);
    try {
      const saved = await saveWorkforceScenario(activeCompany.id, {
        name: scenarioName.trim() || 'Strategic Scenario',
        nameAr: scenarioNameAr.trim() || scenarioName.trim(),
        archetype: scenarioArchetype,
        description: scenarioDescription.trim(),
        status: targetStatus,
        parameters: fullParams,
        currency:
          executiveAnalytics.workforceCostSummary?.currency ||
          effectiveAssumptions.currency ||
          'USD',
        changeSummary: `Created/updated via Scenario Builder (${scenarioArchetype})`,
      });
      toast.success(
        isAr ? 'تم حفظ إصدار جديد للسيناريو دون تعديل السجلات المباشرة' : 'Scenario version saved',
      );
      await loadWorkspace();
      setSelectedCompareIds((prev) =>
        Array.from(new Set([saved.id, ...prev])).slice(0, 4),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save scenario');
    } finally {
      setSavingScenario(false);
    }
  };

  const handleApproveExistingScenario = async (scenario: WorkforceScenario) => {
    if (mode === 'demo') {
      setDemoScenarios((prev) =>
        prev.map((s) => (s.id === scenario.id ? { ...s, status: 'approved' } : s)),
      );
      return;
    }
    if (!activeCompany?.id || !isAdminRole) return;
    setSavingScenario(true);
    try {
      await saveWorkforceScenario(activeCompany.id, {
        id: scenario.id,
        name: scenario.name,
        nameAr: scenario.nameAr,
        archetype: scenario.archetype,
        description: scenario.description,
        status: 'approved',
        parameters: scenario.parameters,
        currency: scenario.computedImpact.currency,
        changeSummary: 'Approved by authorized leadership',
      });
      toast.success(isAr ? 'تم اعتماد السيناريو' : 'Scenario approved');
      await loadWorkspace();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve scenario');
    } finally {
      setSavingScenario(false);
    }
  };

  const handleAskAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'live' || !activeCompany?.id || advisorQuestion.trim().length < 5) return;
    setAdvisorLoading(true);
    setAdvisorError(null);
    try {
      const result = await askStrategicAdvisor(activeCompany.id, {
        question: advisorQuestion.trim(),
        language: locale,
        horizonYears,
        filters,
        assumptions: effectiveAssumptions,
      });
      setAdvisorResponse(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Advisor request failed';
      setAdvisorError(msg);
      toast.error(msg);
    } finally {
      setAdvisorLoading(false);
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportStrategicWorkforceReportToExcel({
        companyId: mode === 'live' ? activeCompany?.id : undefined,
        companyName: dataset.companyName,
        reportType: selectedReport,
        locale,
        isDemo: mode === 'demo',
        canAccessCost,
        analytics: executiveAnalytics,
        forecast1Y,
        forecast3Y,
        forecast5Y,
        costMetrics: canAccessCost ? executiveAnalytics.workforceCostSummary : null,
        scenarios: dataset.scenarios,
        skillsReport: futureSkillsReport,
      });
      toast.success(isAr ? 'تم تصدير ملف Excel بنجاح' : 'Excel workbook exported');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  const comparedScenarios = useMemo(() => {
    if (selectedCompareIds.length === 0) return dataset.scenarios.slice(0, 3);
    return dataset.scenarios.filter((s) => selectedCompareIds.includes(s.id));
  }, [dataset.scenarios, selectedCompareIds]);

  const toggleCompareScenario = (id: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4),
    );
  };

  if (!isLeadershipRole) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto mt-8 text-center">
        <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 mb-2">
          {isAr ? 'وصول مقيد للإدارة الاستراتيجية' : 'Executive & Management Access Required'}
        </h2>
        <p className="text-sm text-slate-600">
          {isAr
            ? 'تحليلات القوى العاملة والتنبؤ الاستراتيجي متاحة فقط لمالكي الشركات ومديري الموارد البشرية ومديري الإدارات المعتمدين.'
            : 'Strategic workforce analytics, forecasting, and scenario planning are restricted to Company Owners, HR Managers, Super Admins, and authorized Department Managers.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Workspace Mode Switcher */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 text-balance">{sw.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{sw.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'live'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sw.modeLive}
            </button>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'demo'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sw.modeDemo}
            </button>
          </div>

          {mode === 'demo' && (
            <select
              aria-label="Demo Enterprise Profile"
              value={demoProfile}
              onChange={(e) => setDemoProfile(e.target.value as DemoEnterpriseProfileKey)}
              className="px-3 py-2 text-xs font-medium bg-white border border-amber-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {DEMO_PROFILES.map((pk) => (
                <option key={pk} value={pk}>
                  {sw.demoProfiles[pk]}
                </option>
              ))}
            </select>
          )}

          {mode === 'live' && (
            <button
              type="button"
              onClick={() => {
                onRefresh();
                void loadWorkspace();
              }}
              disabled={loadingWorkspace || parentLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingWorkspace ? 'animate-spin' : ''}`}
              />
              {t.common.refresh}
            </button>
          )}
        </div>
      </div>

      {/* Isolated DEMO Warning Banner */}
      {mode === 'demo' && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3">
          <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-semibold">{sw.demoBannerTitle}</p>
            <p className="text-amber-800 mt-0.5">{sw.demoBannerDesc}</p>
          </div>
        </div>
      )}

      {/* Server Error Notice if any */}
      {mode === 'live' && workspaceError && (
        <div className="no-print bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3">
          <span>{workspaceError}</span>
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="px-3 py-1 bg-white border border-red-200 rounded-md font-medium text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {/* Multi-Dimensional Filter Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.branch}
            </label>
            <select
              value={filters.branchId}
              onChange={(e) => setFilters((f) => ({ ...f, branchId: e.target.value }))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {dataset.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {isAr && b.nameAr ? b.nameAr : b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.department}
            </label>
            <select
              value={filters.departmentId}
              onChange={(e) =>
                setFilters((f) => ({ ...f, departmentId: e.target.value, positionId: 'all' }))
              }
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {dataset.departments
                .filter((d) => d.status !== 'archived')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr && d.nameAr ? d.nameAr : d.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.jobFamily}
            </label>
            <select
              value={filters.jobFamily}
              onChange={(e) => setFilters((f) => ({ ...f, jobFamily: e.target.value }))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {jobFamilyOptions.map((jf) => (
                <option key={jf} value={jf}>
                  {jf}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.position}
            </label>
            <select
              value={filters.positionId}
              onChange={(e) => setFilters((f) => ({ ...f, positionId: e.target.value }))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {dataset.positions
                .filter(
                  (p) =>
                    filters.departmentId === 'all' || p.departmentId === filters.departmentId,
                )
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {isAr && p.titleAr ? p.titleAr : p.title}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.jobLevel}
            </label>
            <select
              value={filters.jobLevel}
              onChange={(e) => setFilters((f) => ({ ...f, jobLevel: e.target.value }))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {JOB_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {t.jobLevels[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {sw.filters.period}
            </label>
            <select
              value={filters.reportingPeriod}
              onChange={(e) => setFilters((f) => ({ ...f, reportingPeriod: e.target.value }))}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="all">{sw.filters.all}</option>
              {reportingPeriodOptions.map((rp) => (
                <option key={rp} value={rp}>
                  {rp}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setFilters(DEFAULT_STRATEGIC_FILTERS)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {sw.filters.reset}
          </button>
        </div>
      </div>

      {/* 7 Navigation Tabs */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {(
          [
            { key: 'executiveAnalytics', icon: BarChart3, label: sw.tabs.executiveAnalytics },
            { key: 'forecasting', icon: TrendingUp, label: sw.tabs.forecasting },
            { key: 'costIntelligence', icon: DollarSign, label: sw.tabs.costIntelligence },
            { key: 'scenarios', icon: GitCompare, label: sw.tabs.scenarios },
            { key: 'futureSkills', icon: GraduationCap, label: sw.tabs.futureSkills },
            { key: 'advisor', icon: Bot, label: sw.tabs.advisor },
            { key: 'reports', icon: FileSpreadsheet, label: sw.tabs.reports },
          ] as Array<{ key: StrategicTabKey; icon: React.ComponentType<{ className?: string }>; label: string }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-emerald-600 text-slate-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.key === 'costIntelligence' && !canAccessCost && (
                <Lock className="w-3 h-3 text-slate-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: EXECUTIVE WORKFORCE ANALYTICS                              */}
      {/* ================================================================= */}
      {activeTab === 'executiveAnalytics' && (
        <div className="space-y-6">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">{sw.kpis.currentHeadcount}</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {formatNum(executiveAnalytics.currentHeadcount, locale)}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {isAr ? 'نشط' : 'Active'}: {formatNum(executiveAnalytics.activeHeadcount, locale)}{' '}
                · {isAr ? 'غير نشط' : 'Inactive'}:{' '}
                {formatNum(executiveAnalytics.inactiveHeadcount, locale)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">{sw.kpis.activeVsTarget}</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {formatNum(executiveAnalytics.activeHeadcount, locale)} /{' '}
                {formatNum(executiveAnalytics.approvedHeadcountTarget, locale)}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {sw.kpis.vacancyRate}: {formatNum(executiveAnalytics.openVacanciesCount, locale)} (
                {executiveAnalytics.vacancyRatePercent}%)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">{sw.kpis.competencyCoverage}</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {executiveAnalytics.skillsCompetencyCoverage.overallCompetencyCoveragePercent}%
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {sw.kpis.successionCoverage}: {executiveAnalytics.successionCoverage.coveragePercent}%
                {' · '}
                {executiveAnalytics.successionCoverage.coveredReadyNowCount}/
                {executiveAnalytics.successionCoverage.criticalPositionsTotal}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">
                {canAccessCost ? sw.kpis.monthlyPayroll : sw.kpis.idpProgress}
              </div>
              {canAccessCost ? (
                <>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                    {executiveAnalytics.workforceCostSummary
                      ? formatMoney(
                          executiveAnalytics.workforceCostSummary.totalMonthlyPayroll,
                          executiveAnalytics.workforceCostSummary.currency,
                          locale,
                          sw.cost.notSupplied,
                        )
                      : sw.cost.notSupplied}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    {sw.kpis.trainingParticipation}:{' '}
                    {executiveAnalytics.trainingInvestmentAndParticipation.participationRatePercent}%
                    {' · '}
                    {sw.kpis.idpProgress}:{' '}
                    {executiveAnalytics.developmentProgress.avgIdpProgressPercent}%
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                    {executiveAnalytics.developmentProgress.avgIdpProgressPercent}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    {sw.kpis.trainingParticipation}:{' '}
                    {executiveAnalytics.trainingInvestmentAndParticipation.participationRatePercent}%
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Department Staffing Table & Position Coverage Table */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {sw.analytics.deptHeadcountTitle}
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {executiveAnalytics.headcountByDepartment.length}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-start px-4 py-2.5 font-semibold">{sw.filters.department}</th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'المستهدف' : 'Target'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'الحالي' : 'Current'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'الشواغر' : 'Vacancies'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'نسبة الإشغال' : 'Fill %'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {executiveAnalytics.headcountByDepartment.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          {t.common.noResults}
                        </td>
                      </tr>
                    ) : (
                      executiveAnalytics.headcountByDepartment.map((dept) => (
                        <tr key={dept.departmentId} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {isAr && dept.departmentNameAr
                              ? dept.departmentNameAr
                              : dept.departmentName}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-slate-700">
                            {dept.approvedTarget}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-slate-900 font-medium">
                            {dept.currentHeadcount}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-amber-700 font-medium">
                            {dept.openVacancies}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-slate-700">
                            {dept.utilizationPercent}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {sw.analytics.posHeadcountTitle}
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {executiveAnalytics.headcountByPosition.length}
                </span>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="text-start px-4 py-2.5 font-semibold">{sw.filters.position}</th>
                      <th className="text-start px-4 py-2.5 font-semibold">{sw.filters.jobLevel}</th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'معتمد' : 'Approved'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'مشغول' : 'Occupied'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'شاغر' : 'Open'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {executiveAnalytics.headcountByPosition.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          {t.common.noResults}
                        </td>
                      </tr>
                    ) : (
                      executiveAnalytics.headcountByPosition.map((pos) => (
                        <tr key={pos.positionId} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {isAr && pos.positionTitleAr ? pos.positionTitleAr : pos.positionTitle}
                            <div className="text-[11px] text-slate-500">
                              {pos.departmentName} · {pos.jobFamily}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {t.jobLevels[pos.jobLevel]}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-slate-700">
                            {pos.approvedCount}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-slate-900">
                            {pos.occupiedCount}
                          </td>
                          <td className="px-4 py-2.5 text-end tabular-nums text-amber-700 font-medium">
                            {pos.vacancies}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Hiring Trend, Tenure & Performance Distributions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {sw.analytics.hiringTrendTitle}
              </h3>
              <div className="space-y-2">
                {executiveAnalytics.hiringTrend.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.common.noResults}</p>
                ) : (
                  executiveAnalytics.hiringTrend.map((row) => (
                    <div
                      key={row.period}
                      className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0 text-xs"
                    >
                      <span className="font-medium text-slate-800 tabular-nums">{row.period}</span>
                      <span className="text-slate-600 tabular-nums">
                        +{row.hires} {isAr ? 'تعيين' : 'hires'} · -{row.departures}{' '}
                        {isAr ? 'مغادرة' : 'exits'} ·{' '}
                        <span
                          className={
                            row.netChange >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'
                          }
                        >
                          {row.netChange >= 0 ? `+${row.netChange}` : row.netChange}
                        </span>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {sw.analytics.tenureTitle}
              </h3>
              <div className="space-y-2.5">
                {executiveAnalytics.tenureDistribution.map((bucket) => {
                  const pct =
                    executiveAnalytics.activeHeadcount > 0
                      ? Math.round((bucket.count / executiveAnalytics.activeHeadcount) * 100)
                      : 0;
                  return (
                    <div key={bucket.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700">
                          {isAr ? bucket.labelAr : bucket.label}
                        </span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {bucket.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-800 rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {sw.analytics.perfTitle}
              </h3>
              <div className="space-y-2.5">
                {executiveAnalytics.performanceDistribution.map((band) => (
                  <div key={band.bandKey} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">
                        {isAr ? band.labelAr : band.label}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {band.count} ({band.sharePercent}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.min(100, band.sharePercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Learning, Skills, & Cost Preview / Data Quality Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {sw.analytics.costPreviewTitle}
              </h3>
              {!canAccessCost ? (
                <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{sw.analytics.costRestrictedNotice}</span>
                </div>
              ) : executiveAnalytics.workforceCostSummary ? (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-slate-500">{sw.cost.totalPayrollAnnual}</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatMoney(
                        executiveAnalytics.workforceCostSummary.annualizedPayrollTotal,
                        executiveAnalytics.workforceCostSummary.currency,
                        locale,
                        sw.cost.notSupplied,
                      )}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-slate-500">{sw.cost.budgetVariance}</div>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                      {executiveAnalytics.workforceCostSummary.budgetVariancePercent}%
                    </div>
                  </div>
                  <div className="col-span-2 text-slate-600">
                    {isAr
                      ? executiveAnalytics.workforceCostSummary.individualSalaryNoticeAr
                      : executiveAnalytics.workforceCostSummary.individualSalaryNotice}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {isAr
                    ? 'لم يتم إدخال خطة تكلفة مجمعة أو مزامنة ERP بعد.'
                    : 'No aggregated workforce cost plan or ERP cost summary synced yet.'}
                </p>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900">
                {sw.analytics.dataQualityTitle}
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc ps-4">
                {(isAr
                  ? executiveAnalytics.dataQualityNotesAr
                  : executiveAnalytics.dataQualityNotes
                ).map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
                <li>
                  {isAr
                    ? `تغطية الشهادات: ${executiveAnalytics.skillsCompetencyCoverage.certificationCoveragePercent}% · الكتالوج التدريبي: ${executiveAnalytics.trainingInvestmentAndParticipation.totalCatalogCourses} دورة`
                    : `Certification coverage: ${executiveAnalytics.skillsCompetencyCoverage.certificationCoveragePercent}% · Catalog courses: ${executiveAnalytics.trainingInvestmentAndParticipation.totalCatalogCourses}`}
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: WORKFORCE FORECASTING (1Y / 3Y / 5Y)                       */}
      {/* ================================================================= */}
      {activeTab === 'forecasting' && (
        <div className="space-y-6">
          {/* Horizon Selector & Confidence Banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-2">
              {([1, 3, 5] as ForecastHorizonYears[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonYears(h)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    horizonYears === h
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {h === 1
                    ? sw.forecasting.horizon1Y
                    : h === 3
                      ? sw.forecasting.horizon3Y
                      : sw.forecasting.horizon5Y}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-600">
                {sw.forecasting.confidenceLabel}:{' '}
                <strong className="text-slate-900 uppercase">
                  {activeForecast.confidenceLevel}
                </strong>
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 tabular-nums">
                {isAr ? 'معدل التسرب الفعلي المستخدم' : 'Attrition Rate Applied'}:{' '}
                <strong className="text-slate-900">
                  {activeForecast.effectiveAttritionPercentUsed !== null
                    ? `${activeForecast.effectiveAttritionPercentUsed}%`
                    : '—'}
                </strong>
              </span>
            </div>
          </div>

          {/* Insufficient Historical Data / Limitations Advisory */}
          {(activeForecast.insufficientHistoricalData ||
            activeForecast.insufficientDataReasons.length > 0) && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{sw.forecasting.insufficientWarningTitle}</span>
              </div>
              <ul className="list-disc ps-5 text-xs text-amber-800 space-y-1">
                {(isAr
                  ? activeForecast.insufficientDataReasonsAr
                  : activeForecast.insufficientDataReasons
                ).map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
              <p className="text-xs text-amber-900 font-medium pt-1">
                {isAr
                  ? activeForecast.limitationsDisclaimerAr
                  : activeForecast.limitationsDisclaimer}
              </p>
            </div>
          )}

          {/* Assumptions Panel + Summary */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {sw.forecasting.assumptionsTitle}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">{sw.forecasting.growthRate}</label>
                  <input
                    type="number"
                    min={-50}
                    max={100}
                    value={assumptions.annualGrowthRatePercent}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        annualGrowthRatePercent: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.attritionRate}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    placeholder="Auto"
                    value={assumptions.expectedAnnualAttritionPercent ?? ''}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        expectedAnnualAttritionPercent:
                          e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.internalPromotionFill}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={assumptions.internalPromotionFillRatePercent}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        internalPromotionFillRatePercent: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.leadTimeDays}
                  </label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={assumptions.recruitmentLeadTimeDays}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        recruitmentLeadTimeDays: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.newDeptsCount}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={assumptions.plannedNewDepartmentsCount}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        plannedNewDepartmentsCount: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.newDeptHeadcount}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={assumptions.plannedNewDepartmentHeadcountEach}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        plannedNewDepartmentHeadcountEach: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.forecasting.automationEff}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={assumptions.automationEfficiencyPercent}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        automationEfficiencyPercent: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>

                <label className="flex items-center gap-2 pt-4 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={assumptions.useHistoricalAttritionWhenAvailable}
                    onChange={(e) =>
                      setAssumptions((a) => ({
                        ...a,
                        useHistoricalAttritionWhenAvailable: e.target.checked,
                      }))
                    }
                  />
                  <span>{sw.forecasting.useHistoricalAttrition}</span>
                </label>

                {canAccessCost && (
                  <>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        {sw.forecasting.avgEmpCost}
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder={sw.cost.notSupplied}
                        value={assumptions.averageAnnualEmploymentCost ?? ''}
                        onChange={(e) =>
                          setAssumptions((a) => ({
                            ...a,
                            averageAnnualEmploymentCost:
                              e.target.value === '' ? null : Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">
                        {sw.forecasting.recCostPerHire}
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder={sw.cost.notSupplied}
                        value={assumptions.recruitmentCostPerHire ?? ''}
                        onChange={(e) =>
                          setAssumptions((a) => ({
                            ...a,
                            recruitmentCostPerHire:
                              e.target.value === '' ? null : Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>
                  </>
                )}
              </div>

              {mode === 'live' && isAdminRole && (
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <input
                    type="text"
                    value={isAr ? modelNameAr : modelNameEn}
                    onChange={(e) =>
                      isAr ? setModelNameAr(e.target.value) : setModelNameEn(e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                    placeholder={isAr ? 'اسم نموذج التنبؤ' : 'Forecast Model Name'}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveForecastModel()}
                      disabled={savingForecast}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {sw.forecasting.saveModelBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLockSnapshot()}
                      disabled={lockingSnapshot}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {sw.forecasting.lockSnapshotBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Yearly Projections Table */}
            <div className="xl:col-span-2 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">
                    {isAr ? 'القوى العاملة الحالية' : 'Starting Active'}
                  </div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatNum(activeForecast.summary.startingHeadcount, locale)}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">
                    {isAr ? 'العدد المتوقع نهاية الأفق' : 'Projected End'}
                  </div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                    {formatNum(activeForecast.summary.endingProjectedHeadcount, locale)}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">
                    {isAr ? 'إجمالي التوظيف الخارجي' : 'External Hiring Need'}
                  </div>
                  <div className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                    {formatNum(activeForecast.summary.cumulativeRecruitmentRequirements, locale)}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">
                    {isAr ? 'وظائف حرجة معرضة للخطر' : 'Critical Roles At Risk'}
                  </div>
                  <div className="text-lg font-bold text-amber-700 tabular-nums mt-0.5">
                    {formatNum(activeForecast.summary.criticalRolesAtRiskCount, locale)}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {sw.forecasting.yearlyTableTitle}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="text-start px-4 py-2.5 font-semibold">
                          {isAr ? 'السنة' : 'Year'}
                        </th>
                        <th className="text-end px-4 py-2.5 font-semibold">
                          {isAr ? 'العدد المتوقع' : 'Projected HC'}
                        </th>
                        <th className="text-end px-4 py-2.5 font-semibold">
                          {isAr ? 'التسرب المتوقع' : 'Attritions'}
                        </th>
                        <th className="text-end px-4 py-2.5 font-semibold">
                          {isAr ? 'التوسع' : 'Expansion'}
                        </th>
                        <th className="text-end px-4 py-2.5 font-semibold">
                          {isAr ? 'ترقية داخلية' : 'Internal Fill'}
                        </th>
                        <th className="text-end px-4 py-2.5 font-semibold">
                          {isAr ? 'توظيف خارجي' : 'External Hire'}
                        </th>
                        {canAccessCost && (
                          <th className="text-end px-4 py-2.5 font-semibold">
                            {isAr ? 'التكلفة التقديرية' : 'Est. Cost'}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeForecast.yearlyProjections.map((pt) => (
                        <tr key={pt.yearLabel} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-semibold text-slate-900 tabular-nums">
                            {pt.yearLabel}
                          </td>
                          <td className="px-4 py-2.5 text-end font-semibold text-slate-900 tabular-nums">
                            {pt.projectedHeadcount}
                          </td>
                          <td className="px-4 py-2.5 text-end text-slate-700 tabular-nums">
                            {pt.expectedAttritions}
                          </td>
                          <td className="px-4 py-2.5 text-end text-slate-700 tabular-nums">
                            {pt.expansionDemand}
                          </td>
                          <td className="px-4 py-2.5 text-end text-emerald-700 tabular-nums">
                            {pt.internalSuccessionFills}
                          </td>
                          <td className="px-4 py-2.5 text-end font-semibold text-slate-900 tabular-nums">
                            {pt.externalRecruitmentNeeded}
                          </td>
                          {canAccessCost && (
                            <td className="px-4 py-2.5 text-end text-slate-700 tabular-nums">
                              {formatMoney(
                                pt.estimatedEmploymentCost,
                                effectiveAssumptions.currency,
                                locale,
                                sw.cost.notSupplied,
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Department Forecasts Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                {sw.forecasting.deptProjectionTitle}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-start px-4 py-2.5 font-semibold">{sw.filters.department}</th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'الفعلي' : 'Active'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'المستهدف' : 'Target'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'نهاية الأفق' : 'Projected End'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'إجمالي التعيينات المطلوبة' : 'External Hiring Need'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'تغطية الوظائف الحرجة' : 'Critical Coverage'}
                    </th>
                    <th className="text-start px-4 py-2.5 font-semibold">
                      {isAr ? 'أهم المهارات المطلوبة' : 'Top Skills Needed'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeForecast.departmentProjections.map((dp) => (
                    <tr key={dp.departmentId} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {isAr && dp.departmentNameAr ? dp.departmentNameAr : dp.departmentName}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{dp.currentActive}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums">{dp.approvedTarget}</td>
                      <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                        {dp.projectedEndHeadcount}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums text-emerald-700 font-semibold">
                        {dp.totalExternalHiringNeeded}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums">
                        {dp.criticalCoverageForecastPercent}% ({dp.criticalRolesCoveredCount}/
                        {dp.criticalRolesCount})
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {dp.topSkillsNeeded.join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Immutable Snapshots History */}
          {mode === 'live' && dataset.snapshots.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  {sw.forecasting.snapshotsHistoryTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-start px-4 py-2.5 font-semibold">
                        {isAr ? 'العنوان' : 'Snapshot Title'}
                      </th>
                      <th className="text-start px-4 py-2.5 font-semibold">
                        {isAr ? 'الأفق' : 'Horizon'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'العدد النهائي' : 'Projected End'}
                      </th>
                      <th className="text-end px-4 py-2.5 font-semibold">
                        {isAr ? 'التعيينات المطلوبة' : 'Recruitment Need'}
                      </th>
                      <th className="text-start px-4 py-2.5 font-semibold">
                        {isAr ? 'أنشئ بواسطة' : 'Locked By'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataset.snapshots.map((snap) => (
                      <tr key={snap.id}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {isAr && snap.titleAr ? snap.titleAr : snap.title}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums">{snap.horizonYears}Y</td>
                        <td className="px-4 py-2.5 text-end tabular-nums">
                          {snap.forecastSummary.endingProjectedHeadcount}
                        </td>
                        <td className="px-4 py-2.5 text-end tabular-nums">
                          {snap.forecastSummary.cumulativeRecruitmentRequirements}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{snap.createdByName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: WORKFORCE COST INTELLIGENCE (RBAC GATED)                   */}
      {/* ================================================================= */}
      {activeTab === 'costIntelligence' && (
        <div className="space-y-6">
          {!canAccessCost ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto text-center">
              <Lock className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">
                {sw.cost.accessDeniedTitle}
              </h3>
              <p className="text-xs text-slate-600 mt-1.5">{sw.cost.accessDeniedDesc}</p>
            </div>
          ) : (
            <>
              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{sw.cost.privacyBanner}</span>
              </div>

              {executiveAnalytics.workforceCostSummary ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500">{sw.cost.totalPayrollAnnual}</div>
                      <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                        {formatMoney(
                          executiveAnalytics.workforceCostSummary.annualizedPayrollTotal,
                          executiveAnalytics.workforceCostSummary.currency,
                          locale,
                          sw.cost.notSupplied,
                        )}
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500">{sw.cost.monthlyCost}</div>
                      <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                        {formatMoney(
                          executiveAnalytics.workforceCostSummary.totalMonthlyEmploymentCost,
                          executiveAnalytics.workforceCostSummary.currency,
                          locale,
                          sw.cost.notSupplied,
                        )}
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500">{sw.cost.totalBudget}</div>
                      <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                        {formatMoney(
                          executiveAnalytics.workforceCostSummary.totalWorkforceBudget,
                          executiveAnalytics.workforceCostSummary.currency,
                          locale,
                          sw.cost.notSupplied,
                        )}
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500">{sw.cost.budgetVariance}</div>
                      <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                        {executiveAnalytics.workforceCostSummary.budgetVariancePercent}%
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        {sw.cost.overtimeSupplied}:{' '}
                        {formatMoney(
                          executiveAnalytics.workforceCostSummary.totalOvertimeCost,
                          executiveAnalytics.workforceCostSummary.currency,
                          locale,
                          sw.cost.notSupplied,
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Department Cost Centers */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {sw.cost.deptAllocTitle}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {executiveAnalytics.workforceCostSummary.sourceLabel}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="text-start px-4 py-2.5 font-semibold">
                              {sw.filters.department}
                            </th>
                            <th className="text-start px-4 py-2.5 font-semibold">Cost Center</th>
                            <th className="text-end px-4 py-2.5 font-semibold">HC</th>
                            <th className="text-end px-4 py-2.5 font-semibold">
                              {isAr ? 'الرواتب الشهرية' : 'Monthly Payroll'}
                            </th>
                            <th className="text-end px-4 py-2.5 font-semibold">
                              {isAr ? 'الأعباء الشهرية' : 'Overhead'}
                            </th>
                            <th className="text-end px-4 py-2.5 font-semibold">
                              {sw.cost.trainingBudget}
                            </th>
                            <th className="text-end px-4 py-2.5 font-semibold">
                              {sw.cost.totalBudget}
                            </th>
                            <th className="text-end px-4 py-2.5 font-semibold">Var %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {executiveAnalytics.workforceCostSummary.departmentCosts.map((dc) => (
                            <tr key={dc.departmentId} className="hover:bg-slate-50">
                              <td className="px-4 py-2.5 font-medium text-slate-900">
                                {isAr && dc.departmentNameAr ? dc.departmentNameAr : dc.departmentName}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-600">
                                {dc.costCenterCode || '—'}
                              </td>
                              <td className="px-4 py-2.5 text-end tabular-nums">{dc.headcount}</td>
                              <td className="px-4 py-2.5 text-end tabular-nums">
                                {formatNum(dc.payrollTotalMonthly, locale)}
                              </td>
                              <td className="px-4 py-2.5 text-end tabular-nums">
                                {formatNum(dc.employmentOverheadMonthly, locale)}
                              </td>
                              <td className="px-4 py-2.5 text-end tabular-nums">
                                {formatNum(dc.trainingBudgetPeriod, locale)}
                              </td>
                              <td className="px-4 py-2.5 text-end tabular-nums font-semibold">
                                {formatNum(dc.allocatedBudgetPeriod, locale)}
                              </td>
                              <td className="px-4 py-2.5 text-end tabular-nums">
                                {dc.variancePercent}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-600">
                  {isAr
                    ? 'لا توجد بيانات تكلفة مجمعة محفوظة بعد. يمكنك إدخال ميزانية الإدارات المجمعة أدناه أو مزامنتها من مركز التكامل ERP.'
                    : 'No aggregated cost plan stored yet. Enter aggregated department allocations below or sync via ERP Integration Center.'}
                </div>
              )}

              {/* Live Aggregated Cost Plan Form */}
              {mode === 'live' && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">{sw.cost.editPlanTitle}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1">{sw.filters.period}</label>
                      <input
                        type="text"
                        value={costPeriod}
                        onChange={(e) => setCostPeriod(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Currency</label>
                      <input
                        type="text"
                        value={costCurrency}
                        onChange={(e) => setCostCurrency(e.target.value.toUpperCase())}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        {sw.cost.recruitmentBudget}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={costRecBudget}
                        onChange={(e) => setCostRecBudget(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">{sw.cost.trainingBudget}</label>
                      <input
                        type="number"
                        min={0}
                        value={costTrnBudget}
                        onChange={(e) => setCostTrnBudget(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        {sw.cost.overtimeSupplied}
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder={sw.cost.notSupplied}
                        value={costOvertime}
                        onChange={(e) => setCostOvertime(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        {sw.cost.totalBudget}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={costTotalBudget}
                        onChange={(e) => setCostTotalBudget(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="text-start px-3 py-2">{sw.filters.department}</th>
                          <th className="text-start px-3 py-2">Cost Center</th>
                          <th className="text-end px-3 py-2">
                            {isAr ? 'رواتب شهرية مجمعة' : 'Monthly Payroll'}
                          </th>
                          <th className="text-end px-3 py-2">
                            {isAr ? 'أعباء شهرية' : 'Monthly Overhead'}
                          </th>
                          <th className="text-end px-3 py-2">
                            {isAr ? 'الميزانية السنوية' : 'Annual Budget'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {deptAllocDrafts.map((row, idx) => (
                          <tr key={row.departmentId}>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {isAr && row.departmentNameAr
                                ? row.departmentNameAr
                                : row.departmentName}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={row.costCenterCode || ''}
                                onChange={(e) =>
                                  setDeptAllocDrafts((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, costCenterCode: e.target.value } : item,
                                    ),
                                  )
                                }
                                className="w-28 px-2 py-1 border border-slate-200 rounded text-xs font-mono"
                              />
                            </td>
                            <td className="px-3 py-2 text-end">
                              <input
                                type="number"
                                min={0}
                                value={row.payrollTotalMonthly}
                                onChange={(e) =>
                                  setDeptAllocDrafts((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, payrollTotalMonthly: Number(e.target.value) }
                                        : item,
                                    ),
                                  )
                                }
                                className="w-28 px-2 py-1 border border-slate-200 rounded text-xs text-end tabular-nums"
                              />
                            </td>
                            <td className="px-3 py-2 text-end">
                              <input
                                type="number"
                                min={0}
                                value={row.employmentOverheadMonthly}
                                onChange={(e) =>
                                  setDeptAllocDrafts((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            employmentOverheadMonthly: Number(e.target.value),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                className="w-28 px-2 py-1 border border-slate-200 rounded text-xs text-end tabular-nums"
                              />
                            </td>
                            <td className="px-3 py-2 text-end">
                              <input
                                type="number"
                                min={0}
                                value={row.allocatedBudgetPeriod}
                                onChange={(e) =>
                                  setDeptAllocDrafts((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            allocatedBudgetPeriod: Number(e.target.value),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                className="w-32 px-2 py-1 border border-slate-200 rounded text-xs text-end tabular-nums"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={costNotes}
                      onChange={(e) => setCostNotes(e.target.value)}
                      placeholder={
                        isAr ? 'ملاحظات الميزانية المجمعة' : 'Aggregated budget notes (optional)'
                      }
                      className="flex-1 min-w-56 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveCostPlan()}
                      disabled={savingCostPlan}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {sw.cost.savePlanBtn}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: ORGANIZATIONAL SCENARIO PLANNING                           */}
      {/* ================================================================= */}
      {activeTab === 'scenarios' && (
        <div className="space-y-6">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5">
            <Layers className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>{sw.scenarios.isolationBanner}</span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Scenario Builder Form */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">{sw.scenarios.builderTitle}</h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">{sw.scenarios.archetypeLabel}</label>
                  <select
                    value={scenarioArchetype}
                    onChange={(e) => handleSelectArchetype(e.target.value as ScenarioArchetype)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {SCENARIO_ARCHETYPE_CATALOG.map((item) => (
                      <option key={item.archetype} value={item.archetype}>
                        {sw.scenarios.archetypes[item.archetype]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {isAr ? sw.scenarios.scenarioNameAr : sw.scenarios.scenarioName}
                  </label>
                  <input
                    type="text"
                    value={isAr ? scenarioNameAr : scenarioName}
                    onChange={(e) =>
                      isAr ? setScenarioNameAr(e.target.value) : setScenarioName(e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 mb-1">{sw.scenarios.deltaPct}</label>
                    <input
                      type="number"
                      min={-80}
                      max={200}
                      value={scenarioParams.targetHeadcountDeltaPercent}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          targetHeadcountDeltaPercent: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">{sw.scenarios.newRoles}</label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={scenarioParams.newRolesCount}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          newRolesCount: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">
                      {sw.scenarios.restructuringPct}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={scenarioParams.restructuringReductionPercent}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          restructuringReductionPercent: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">
                      {sw.scenarios.automationPct}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={scenarioParams.automationDisplacementPercent}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          automationDisplacementPercent: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">
                      {sw.scenarios.reskillingMult}
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.5}
                      max={5}
                      value={scenarioParams.reskillingBudgetMultiplier}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          reskillingBudgetMultiplier: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">
                      {sw.scenarios.outsourcingPct}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={scenarioParams.outsourcingSharePercent}
                      onChange={(e) =>
                        setScenarioParams((p) => ({
                          ...p,
                          outsourcingSharePercent: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={scenarioParams.recruitmentFreezeActive}
                    onChange={(e) =>
                      setScenarioParams((p) => ({
                        ...p,
                        recruitmentFreezeActive: e.target.checked,
                      }))
                    }
                  />
                  <span>{sw.scenarios.freezeToggle}</span>
                </label>

                <div>
                  <label className="block text-slate-600 mb-1">
                    {sw.scenarios.requiredSkills}
                  </label>
                  <input
                    type="text"
                    value={skillsInputText}
                    onChange={(e) => setSkillsInputText(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveScenario('draft')}
                    disabled={savingScenario}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {sw.scenarios.saveScenarioBtn}
                  </button>
                  {isAdminRole && (
                    <button
                      type="button"
                      onClick={() => void handleSaveScenario('approved')}
                      disabled={savingScenario}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {sw.scenarios.approveBtn}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live Deterministic Preview & Saved Comparison Matrix */}
            <div className="xl:col-span-2 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {isAr ? 'نتائج المحاكاة المباشرة' : 'Real-Time Simulation Preview'}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {sw.scenarios.archetypes[scenarioArchetype]}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[11px] text-slate-500">
                      {isAr ? 'العدد الأساسي' : 'Baseline'}
                    </div>
                    <div className="text-lg font-bold tabular-nums text-slate-900">
                      {liveScenarioPreviewImpact.baselineHeadcount}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[11px] text-slate-500">
                      {isAr ? 'العدد المطلوب' : 'Required'}
                    </div>
                    <div className="text-lg font-bold tabular-nums text-slate-900">
                      {liveScenarioPreviewImpact.requiredHeadcount}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[11px] text-slate-500">
                      {isAr ? 'صافي التغير' : 'Net Delta'}
                    </div>
                    <div className="text-lg font-bold tabular-nums text-slate-900">
                      {liveScenarioPreviewImpact.netHeadcountChange >= 0
                        ? `+${liveScenarioPreviewImpact.netHeadcountChange}`
                        : liveScenarioPreviewImpact.netHeadcountChange}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[11px] text-slate-500">
                      {isAr ? 'احتياج التوظيف' : 'Recruitment'}
                    </div>
                    <div className="text-lg font-bold tabular-nums text-emerald-700">
                      {liveScenarioPreviewImpact.recruitmentNeedsCount}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="text-[11px] text-slate-500">
                      {isAr ? 'فجوات التوظيف' : 'Staffing Gaps'}
                    </div>
                    <div className="text-lg font-bold tabular-nums text-amber-700">
                      {liveScenarioPreviewImpact.staffingGapsCount}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-700">
                  {isAr
                    ? liveScenarioPreviewImpact.successionImpactSummaryAr
                    : liveScenarioPreviewImpact.successionImpactSummary}
                </p>
              </div>

              {/* Side-by-Side Scenario Comparison Matrix */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {sw.scenarios.comparisonTitle}
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {comparedScenarios.length} / {dataset.scenarios.length}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="text-start px-3 py-2.5 font-semibold">Compare</th>
                        <th className="text-start px-3 py-2.5 font-semibold">
                          {isAr ? 'السيناريو' : 'Scenario'}
                        </th>
                        <th className="text-end px-3 py-2.5 font-semibold">
                          {isAr ? 'المطلوب' : 'Required HC'}
                        </th>
                        <th className="text-end px-3 py-2.5 font-semibold">
                          {isAr ? 'توظيف' : 'Hire Need'}
                        </th>
                        <th className="text-end px-3 py-2.5 font-semibold">
                          {isAr ? 'إعادة تأهيل' : 'Training Need'}
                        </th>
                        {canAccessCost && (
                          <th className="text-end px-3 py-2.5 font-semibold">
                            {isAr ? 'التكلفة الإضافية' : 'Est. Delta Cost'}
                          </th>
                        )}
                        <th className="text-end px-3 py-2.5 font-semibold">{t.common.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dataset.scenarios.length === 0 ? (
                        <tr>
                          <td
                            colSpan={canAccessCost ? 7 : 6}
                            className="px-4 py-8 text-center text-slate-500"
                          >
                            {t.common.noResults}
                          </td>
                        </tr>
                      ) : (
                        dataset.scenarios.map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={selectedCompareIds.includes(sc.id)}
                                onChange={() => toggleCompareScenario(sc.id)}
                              />
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-900">
                              {isAr && sc.nameAr ? sc.nameAr : sc.name}
                              <div className="text-[11px] text-slate-500">
                                {sw.scenarios.archetypes[sc.archetype]} · v{sc.versionNumber}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-end tabular-nums font-semibold">
                              {sc.computedImpact.requiredHeadcount}
                            </td>
                            <td className="px-3 py-2.5 text-end tabular-nums text-emerald-700 font-medium">
                              {sc.computedImpact.recruitmentNeedsCount}
                            </td>
                            <td className="px-3 py-2.5 text-end tabular-nums">
                              {sc.computedImpact.trainingNeedsCount}
                            </td>
                            {canAccessCost && (
                              <td className="px-3 py-2.5 text-end tabular-nums">
                                {formatMoney(
                                  sc.computedImpact.estimatedIncrementalCost,
                                  sc.computedImpact.currency,
                                  locale,
                                  sw.cost.notSupplied,
                                )}
                              </td>
                            )}
                            <td className="px-3 py-2.5 text-end">
                              {sc.status === 'approved' ? (
                                <span className="text-emerald-700 font-semibold">
                                  {t.common.approved}
                                </span>
                              ) : isAdminRole ? (
                                <button
                                  type="button"
                                  onClick={() => void handleApproveExistingScenario(sc)}
                                  className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-emerald-100 text-slate-800 rounded"
                                >
                                  {t.common.approve}
                                </button>
                              ) : (
                                <span className="text-slate-600">{sc.status}</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Immutable Scenario Version History */}
          {mode === 'live' && dataset.scenarioVersions.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  {sw.scenarios.versionsTitle}
                </h3>
              </div>
              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-start px-4 py-2">{isAr ? 'السيناريو' : 'Scenario'}</th>
                      <th className="text-end px-4 py-2">Ver</th>
                      <th className="text-end px-4 py-2">{isAr ? 'المطلوب' : 'Required'}</th>
                      <th className="text-start px-4 py-2">{isAr ? 'الملخص' : 'Summary'}</th>
                      <th className="text-start px-4 py-2">{isAr ? 'بواسطة' : 'Created By'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataset.scenarioVersions.map((ver) => (
                      <tr key={ver.id}>
                        <td className="px-4 py-2 font-medium text-slate-900">{ver.scenarioName}</td>
                        <td className="px-4 py-2 text-end tabular-nums">v{ver.versionNumber}</td>
                        <td className="px-4 py-2 text-end tabular-nums">
                          {ver.computedImpact.requiredHeadcount}
                        </td>
                        <td className="px-4 py-2 text-slate-600">{ver.changeSummary}</td>
                        <td className="px-4 py-2 text-slate-600">{ver.createdByName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: FUTURE SKILLS INTELLIGENCE                                 */}
      {/* ================================================================= */}
      {activeTab === 'futureSkills' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{sw.futureSkills.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{sw.futureSkills.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('development-training')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-3.5 h-3.5" />
              {sw.futureSkills.openTrainingModule}
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{sw.futureSkills.totalSkills}</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {futureSkillsReport.totalDistinctRequiredSkills}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{sw.futureSkills.criticalGaps}</div>
              <div className="text-2xl font-bold text-red-700 tabular-nums mt-1">
                {futureSkillsReport.criticalFutureGapsCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{sw.futureSkills.catalogCoverage}</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {futureSkillsReport.trainingCatalogCoveragePercent}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{sw.futureSkills.activeIdps}</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {futureSkillsReport.activeIdpAlignmentCount}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-start px-4 py-2.5 font-semibold">
                      {isAr ? 'المهارة / الكفاءة' : 'Skill / Competency'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'المتاح حالياً' : 'Current Supply'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'الطلب المستقبلي' : 'Projected Demand'}
                    </th>
                    <th className="text-end px-4 py-2.5 font-semibold">
                      {isAr ? 'العجز' : 'Shortage Gap'}
                    </th>
                    <th className="text-start px-4 py-2.5 font-semibold">
                      {isAr ? 'الأولوية' : 'Severity'}
                    </th>
                    <th className="text-start px-4 py-2.5 font-semibold">
                      {isAr ? 'الدورات المطابقة (3.3)' : 'Matching Catalog Courses'}
                    </th>
                    <th className="text-start px-4 py-2.5 font-semibold">
                      {isAr ? 'التوصية التنفيذية' : 'Recommended Action'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {futureSkillsReport.items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        {t.common.noResults}
                      </td>
                    </tr>
                  ) : (
                    futureSkillsReport.items.map((item) => (
                      <tr key={item.skill} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{item.skill}</td>
                        <td className="px-4 py-2.5 text-end tabular-nums">
                          {item.currentEmployeesWithSkill}
                        </td>
                        <td className="px-4 py-2.5 text-end tabular-nums">
                          {item.projectedFutureDemandCount}
                        </td>
                        <td className="px-4 py-2.5 text-end tabular-nums font-semibold text-red-700">
                          {item.shortageGap}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`font-semibold ${
                              item.severity === 'critical'
                                ? 'text-red-700'
                                : item.severity === 'high'
                                  ? 'text-amber-700'
                                  : item.severity === 'moderate'
                                    ? 'text-slate-700'
                                    : 'text-emerald-700'
                            }`}
                          >
                            {item.severity.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {item.matchingCatalogCourses.length > 0
                            ? item.matchingCatalogCourses.map((c) => c.title).join(' · ')
                            : isAr
                              ? 'لا توجد دورة مطابقة — أضف في 3.3'
                              : 'None mapped — add to Phase 3.3 Catalog'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {isAr ? item.recommendedActionAr : item.recommendedAction}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6: AI STRATEGIC WORKFORCE ADVISOR                             */}
      {/* ================================================================= */}
      {activeTab === 'advisor' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{sw.advisor.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{sw.advisor.subtitle}</p>
            </div>

            {mode === 'demo' ? (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-xs text-amber-900">
                {sw.advisor.demoNotice}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {(isAr
                    ? [
                        'ما حجم التوظيف الخارجي المطلوب خلال 3 سنوات حسب الافتراضات الحالية؟',
                        'أي الإدارات تواجه أعلى مخاطر فجوة المهارات والتعاقب الوظيفي؟',
                        'ما أثر تجميد التوظيف الخارجي مع رفع الاستثمار التدريبي بنسبة 30%؟',
                      ]
                    : [
                        'How many external hires are required over 3 years under current assumptions?',
                        'Which departments carry the highest critical succession and skills shortage risk?',
                        'What is the staffing and capability impact of a 1-year recruitment freeze?',
                      ]
                  ).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setAdvisorQuestion(prompt)}
                      className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-start"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAskAdvisor} className="space-y-3">
                  <textarea
                    rows={3}
                    value={advisorQuestion}
                    onChange={(e) => setAdvisorQuestion(e.target.value)}
                    placeholder={sw.advisor.placeholder}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500">
                      {horizonYears}Y ·{' '}
                      {canAccessCost
                        ? isAr
                          ? 'يشمل ملخصات التكلفة المصرح بها'
                          : 'Authorized aggregated cost context active'
                        : isAr
                          ? 'البيانات المالية محجوبة حسب الصلاحيات'
                          : 'Cost metrics excluded per RBAC'}
                    </span>
                    <button
                      type="submit"
                      disabled={advisorLoading || advisorQuestion.trim().length < 5}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {advisorLoading ? sw.advisor.askingBtn : sw.advisor.askBtn}
                    </button>
                  </div>
                </form>

                {advisorError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
                    {advisorError}
                  </div>
                )}

                {advisorResponse && (
                  <div className="space-y-4 pt-3 border-t border-slate-200">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <p className="text-sm text-slate-900 leading-relaxed">
                        {advisorResponse.answer}
                      </p>
                      <div className="text-[11px] text-slate-500 mt-2">
                        {advisorResponse.governanceNotice}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                        <h4 className="font-semibold text-slate-900">{sw.advisor.secFacts}</h4>
                        <ul className="list-disc ps-4 space-y-1 text-slate-700">
                          {advisorResponse.historicalFacts.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                        <h4 className="font-semibold text-slate-900">
                          {sw.advisor.secAssumptions}
                        </h4>
                        <ul className="list-disc ps-4 space-y-1 text-slate-700">
                          {advisorResponse.assumptionsUsed.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                        <h4 className="font-semibold text-slate-900">
                          {sw.advisor.secProjections}
                        </h4>
                        <ul className="list-disc ps-4 space-y-1 text-slate-700">
                          {advisorResponse.projections.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
                        <h4 className="font-semibold text-amber-900">
                          {sw.advisor.secLimitations}
                        </h4>
                        <ul className="list-disc ps-4 space-y-1 text-amber-900">
                          {advisorResponse.confidenceAndLimitations.map((l, i) => (
                            <li key={i}>{l}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs">
                      <h4 className="font-semibold text-emerald-900">
                        {sw.advisor.secRecommendations}
                      </h4>
                      <ul className="list-disc ps-4 space-y-1 text-emerald-900">
                        {advisorResponse.recommendations.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 7: MANAGEMENT REPORTS & EXPORTS                               */}
      {/* ================================================================= */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{sw.reports.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{sw.reports.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                {sw.reports.printBtn}
              </button>
              <button
                type="button"
                onClick={() => void handleExportExcel()}
                disabled={exportingExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {sw.reports.excelBtn}
              </button>
            </div>
          </div>

          <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {REPORT_TYPES.map((rt) => {
              const disabledCost = rt === 'workforce_cost_report' && !canAccessCost;
              return (
                <button
                  key={rt}
                  type="button"
                  disabled={disabledCost}
                  onClick={() => setSelectedReport(rt)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-start transition-colors flex items-center justify-between gap-2 ${
                    selectedReport === rt
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  } disabled:opacity-45 disabled:cursor-not-allowed`}
                >
                  <span className="truncate">{sw.reports.types[rt]}</span>
                  {disabledCost && <Lock className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Printable Executive Report Sheet */}
          <div className="print-report-sheet bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="border-b border-slate-200 pb-4 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">
                  {dataset.companyName} · {mode === 'demo' ? t.common.demoTag : t.common.liveTag}
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {sw.reports.types[selectedReport]}
                </h2>
              </div>
              <div className="text-xs text-slate-500 text-end tabular-nums">
                {executiveAnalytics.asOfDate}
              </div>
            </div>

            {/* Section A: Historical Facts */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                {sw.advisor.secFacts}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500">{sw.kpis.currentHeadcount}</div>
                  <div className="text-base font-bold tabular-nums">
                    {executiveAnalytics.currentHeadcount}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500">{sw.kpis.vacancyRate}</div>
                  <div className="text-base font-bold tabular-nums">
                    {executiveAnalytics.openVacanciesCount} ({executiveAnalytics.vacancyRatePercent}%)
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500">{sw.kpis.competencyCoverage}</div>
                  <div className="text-base font-bold tabular-nums">
                    {executiveAnalytics.skillsCompetencyCoverage.overallCompetencyCoveragePercent}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="text-slate-500">{sw.kpis.successionCoverage}</div>
                  <div className="text-base font-bold tabular-nums">
                    {executiveAnalytics.successionCoverage.coveragePercent}%
                  </div>
                </div>
              </div>
            </div>

            {/* Section B: Assumptions & Projections */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                {sw.advisor.secAssumptions} & {sw.advisor.secProjections}
              </h4>
              {(() => {
                const fc =
                  selectedReport === 'five_year_outlook'
                    ? forecast5Y
                    : selectedReport === 'three_year_strategy'
                      ? forecast3Y
                      : forecast1Y;
                return (
                  <div className="space-y-3 text-xs">
                    <p className="text-slate-700">
                      {isAr
                        ? `نمو سنوي مفترض: ${fc.assumptionsApplied.annualGrowthRatePercent}% · تسرب مطبق: ${fc.effectiveAttritionPercentUsed ?? '—'}% · تعبئة داخلية: ${fc.assumptionsApplied.internalPromotionFillRatePercent}% · مستوى الثقة: ${fc.confidenceLevel}`
                        : `Annual growth: ${fc.assumptionsApplied.annualGrowthRatePercent}% · Applied attrition: ${fc.effectiveAttritionPercentUsed ?? '—'}% · Internal succession fill: ${fc.assumptionsApplied.internalPromotionFillRatePercent}% · Confidence: ${fc.confidenceLevel}`}
                    </p>
                    <table className="w-full text-xs border border-slate-200">
                      <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                        <tr>
                          <th className="text-start px-3 py-2">Year</th>
                          <th className="text-end px-3 py-2">Projected HC</th>
                          <th className="text-end px-3 py-2">Attritions</th>
                          <th className="text-end px-3 py-2">Internal Fill</th>
                          <th className="text-end px-3 py-2">External Hiring</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {fc.yearlyProjections.map((pt) => (
                          <tr key={pt.yearLabel}>
                            <td className="px-3 py-2 font-medium tabular-nums">{pt.yearLabel}</td>
                            <td className="px-3 py-2 text-end tabular-nums">
                              {pt.projectedHeadcount}
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums">
                              {pt.expectedAttritions}
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums">
                              {pt.internalSuccessionFills}
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums font-semibold">
                              {pt.externalRecruitmentNeeded}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="text-[11px] text-amber-800">
                      {isAr ? fc.limitationsDisclaimerAr : fc.limitationsDisclaimer}
                    </p>
                  </div>
                );
              })()}
            </div>

            {/* Section C: RBAC-Gated Cost Summary if authorized */}
            {canAccessCost &&
              executiveAnalytics.workforceCostSummary &&
              [
                'workforce_cost_report',
                'annual_workforce_planning',
                'executive_workforce_briefing',
              ].includes(selectedReport) && (
                <div className="space-y-2 border-t border-slate-200 pt-4">
                  <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                    {sw.analytics.costPreviewTitle}
                  </h4>
                  <p className="text-xs text-slate-700 tabular-nums">
                    {sw.cost.totalPayrollAnnual}:{' '}
                    {formatMoney(
                      executiveAnalytics.workforceCostSummary.annualizedPayrollTotal,
                      executiveAnalytics.workforceCostSummary.currency,
                      locale,
                      sw.cost.notSupplied,
                    )}{' '}
                    · {sw.cost.totalBudget}:{' '}
                    {formatMoney(
                      executiveAnalytics.workforceCostSummary.totalWorkforceBudget,
                      executiveAnalytics.workforceCostSummary.currency,
                      locale,
                      sw.cost.notSupplied,
                    )}{' '}
                    · {sw.cost.budgetVariance}:{' '}
                    {executiveAnalytics.workforceCostSummary.budgetVariancePercent}%
                  </p>
                </div>
              )}

            {/* Section D: Skills & Scenarios Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-xs">
              <div>
                <h4 className="font-semibold text-slate-900 mb-1.5">
                  {sw.futureSkills.title}
                </h4>
                <ul className="list-disc ps-4 space-y-1 text-slate-700">
                  {futureSkillsReport.items.slice(0, 5).map((item) => (
                    <li key={item.skill}>
                      {item.skill}: {item.shortageGap} gap ({item.severity})
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1.5">
                  {sw.scenarios.comparisonTitle}
                </h4>
                <ul className="list-disc ps-4 space-y-1 text-slate-700">
                  {dataset.scenarios.slice(0, 5).map((sc) => (
                    <li key={sc.id}>
                      {isAr && sc.nameAr ? sc.nameAr : sc.name}:{' '}
                      {sc.computedImpact.requiredHeadcount} HC (Δ{' '}
                      {sc.computedImpact.netHeadcountChange})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
