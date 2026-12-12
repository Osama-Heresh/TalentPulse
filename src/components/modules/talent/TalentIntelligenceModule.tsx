import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  buildDemoTalentData,
  computeRetentionIntelligence,
  computeTalentDashboardMetrics,
  computeWorkforceCapabilityMap,
  createDefaultTalentMatrixConfig,
} from '@/src/utils/talentIntelligence';
import type {
  Branch,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ObjectiveTask,
  Position,
  RetentionObservationRecord,
  SkillsGapAnalysis,
  SuccessionPlan,
  TalentAssessment,
  TalentMatrixConfig,
  TrainingCatalogCourse,
  TrainingEnrollment,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { AiTalentAdvisorTab } from './AiTalentAdvisorTab';
import { CapabilityMapTab } from './CapabilityMapTab';
import { NineBoxMatrixTab } from './NineBoxMatrixTab';
import { RetentionIntelligenceTab } from './RetentionIntelligenceTab';
import { SuccessionPlanningTab } from './SuccessionPlanningTab';
import { TalentDashboardTab } from './TalentDashboardTab';
import { TalentReportsTab } from './TalentReportsTab';

interface TalentIntelligenceModuleProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  skillsGaps: SkillsGapAnalysis[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  talentMatrixConfigs: TalentMatrixConfig[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function TalentIntelligenceModule({
  branches,
  departments,
  positions,
  employees,
  evaluations,
  objectives,
  tasks,
  kpis,
  skillsGaps,
  developmentPlans,
  trainingCatalog,
  trainingEnrollments,
  talentMatrixConfigs,
  talentAssessments,
  successionPlans,
  retentionRecords,
  loading,
  onRefresh,
}: TalentIntelligenceModuleProps) {
  const { activeCompany, activeMember, firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const isEmployee = effectiveRole === 'employee';
  const isSupervisor = effectiveRole === 'supervisor';
  const isDeptManager = effectiveRole === 'dept_manager';
  const isHrOrOwner = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const canViewSuccession = isHrOrOwner || isDeptManager;
  const canViewRetention = isHrOrOwner || isDeptManager;
  const canUseAdvisor = !isEmployee;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Global 7-dimension filter state
  const [branchId, setBranchId] = useState('all');
  const [departmentId, setDepartmentId] = useState('all');
  const [positionId, setPositionId] = useState('all');
  const [jobFamily, setJobFamily] = useState('all');
  const [jobLevel, setJobLevel] = useState('all');
  const [periodLabel, setPeriodLabel] = useState('all');
  const [employmentStatus, setEmploymentStatus] = useState('all');

  const matrixConfig = useMemo(() => {
    const found = talentMatrixConfigs.find((c) => c.id === 'default') || talentMatrixConfigs[0];
    return found || createDefaultTalentMatrixConfig(activeCompany?.id || '', 'system');
  }, [talentMatrixConfigs, activeCompany?.id]);

  // Demo bundle (strictly isolated, never writes to Firestore)
  const demoBundle = useMemo(() => {
    if (!isDemoMode || !activeCompany) return null;
    return buildDemoTalentData({
      companyId: activeCompany.id,
      departments,
      positions,
      employees,
      locale,
    });
  }, [isDemoMode, activeCompany, departments, positions, employees, locale]);

  // Base live or demo datasets
  const rawDepartments = isDemoMode && demoBundle ? demoBundle.demoDepartments : departments;
  const rawPositions = isDemoMode && demoBundle ? demoBundle.demoPositions : positions;
  const rawEmployees = isDemoMode && demoBundle ? demoBundle.demoEmployees : employees;
  const rawEvaluations = isDemoMode && demoBundle ? demoBundle.demoEvaluations : evaluations;
  const rawIdps = isDemoMode && demoBundle ? demoBundle.demoIdps : developmentPlans;
  const rawEnrollments = isDemoMode && demoBundle ? demoBundle.demoEnrollments : trainingEnrollments;
  const rawAssessments = isDemoMode && demoBundle ? demoBundle.demoAssessments : talentAssessments;
  const rawSuccessionPlans =
    isDemoMode && demoBundle ? demoBundle.demoSuccessionPlans : successionPlans;
  const rawRetentionRecords =
    isDemoMode && demoBundle ? demoBundle.demoRetentionRecords : retentionRecords;

  // Enforce RBAC Scoping in Live mode
  const myEmployee = useMemo(
    () => rawEmployees.find((e) => e.linkedUserId && e.linkedUserId === firebaseUser?.uid),
    [rawEmployees, firebaseUser?.uid],
  );

  const authorizedDeptIds = useMemo(() => {
    if (isHrOrOwner || isDemoMode) return null; // Org-wide
    if (isDeptManager) {
      const ids = new Set<string>();
      if (activeMember?.departmentId) ids.add(activeMember.departmentId);
      rawDepartments.forEach((d) => {
        if (myEmployee && d.managerEmployeeId === myEmployee.id) {
          ids.add(d.id);
        }
      });
      return ids;
    }
    return null;
  }, [isHrOrOwner, isDemoMode, isDeptManager, activeMember?.departmentId, rawDepartments, myEmployee]);

  const rbacEmployees = useMemo(() => {
    if (isEmployee) {
      return rawEmployees.filter((e) => e.linkedUserId === firebaseUser?.uid);
    }
    if (isSupervisor && !isDemoMode) {
      return rawEmployees.filter(
        (e) =>
          (myEmployee && e.managerEmployeeId === myEmployee.id) ||
          e.linkedUserId === firebaseUser?.uid,
      );
    }
    if (authorizedDeptIds) {
      return rawEmployees.filter((e) => authorizedDeptIds.has(e.departmentId));
    }
    return rawEmployees;
  }, [isEmployee, isSupervisor, isDemoMode, rawEmployees, firebaseUser?.uid, myEmployee, authorizedDeptIds]);

  const rbacEmployeeIdSet = useMemo(() => new Set(rbacEmployees.map((e) => e.id)), [rbacEmployees]);

  // Available filter options derived from RBAC-scoped records
  const jobFamilies = useMemo(
    () => Array.from(new Set(rawPositions.map((p) => p.jobFamily).filter(Boolean))),
    [rawPositions],
  );
  const periodsList = useMemo(
    () => Array.from(new Set(rawAssessments.map((a) => a.periodLabel).filter(Boolean))),
    [rawAssessments],
  );

  // Apply 7 global UI filters
  const filteredEmployees = useMemo(() => {
    const posMap = new Map(rawPositions.map((p) => [p.id, p]));
    return rbacEmployees.filter((emp) => {
      if (branchId !== 'all' && emp.branchId !== branchId) return false;
      if (departmentId !== 'all' && emp.departmentId !== departmentId) return false;
      if (positionId !== 'all' && emp.positionId !== positionId) return false;
      const pos = emp.positionId ? posMap.get(emp.positionId) : undefined;
      if (jobFamily !== 'all' && pos?.jobFamily !== jobFamily) return false;
      if (jobLevel !== 'all' && pos?.jobLevel !== jobLevel) return false;
      if (employmentStatus !== 'all' && emp.status !== employmentStatus) return false;
      return true;
    });
  }, [
    rbacEmployees,
    rawPositions,
    branchId,
    departmentId,
    positionId,
    jobFamily,
    jobLevel,
    employmentStatus,
  ]);

  const filteredAssessments = useMemo(() => {
    return rawAssessments.filter((a) => {
      if (!rbacEmployeeIdSet.has(a.employeeId) && !isHrOrOwner && !isDemoMode) return false;
      if (authorizedDeptIds && !authorizedDeptIds.has(a.departmentId)) return false;
      if (branchId !== 'all' && a.branchId !== branchId) return false;
      if (departmentId !== 'all' && a.departmentId !== departmentId) return false;
      if (positionId !== 'all' && a.positionId !== positionId) return false;
      if (jobFamily !== 'all' && a.jobFamily !== jobFamily) return false;
      if (jobLevel !== 'all' && a.jobLevel !== jobLevel) return false;
      if (periodLabel !== 'all' && a.periodLabel !== periodLabel) return false;
      if (employmentStatus !== 'all' && a.employmentStatus !== employmentStatus) return false;
      return true;
    });
  }, [
    rawAssessments,
    rbacEmployeeIdSet,
    isHrOrOwner,
    isDemoMode,
    authorizedDeptIds,
    branchId,
    departmentId,
    positionId,
    jobFamily,
    jobLevel,
    periodLabel,
    employmentStatus,
  ]);

  const filteredDepartments = useMemo(() => {
    return rawDepartments.filter((d) => {
      if (authorizedDeptIds && !authorizedDeptIds.has(d.id)) return false;
      if (departmentId !== 'all' && d.id !== departmentId) return false;
      return true;
    });
  }, [rawDepartments, authorizedDeptIds, departmentId]);

  const filteredPositions = useMemo(() => {
    return rawPositions.filter((p) => {
      if (authorizedDeptIds && !authorizedDeptIds.has(p.departmentId)) return false;
      if (departmentId !== 'all' && p.departmentId !== departmentId) return false;
      if (positionId !== 'all' && p.id !== positionId) return false;
      if (jobFamily !== 'all' && p.jobFamily !== jobFamily) return false;
      if (jobLevel !== 'all' && p.jobLevel !== jobLevel) return false;
      return true;
    });
  }, [rawPositions, authorizedDeptIds, departmentId, positionId, jobFamily, jobLevel]);

  const filteredSuccessionPlans = useMemo(() => {
    if (!canViewSuccession) return [];
    return rawSuccessionPlans.filter((sp) => {
      if (authorizedDeptIds && !authorizedDeptIds.has(sp.departmentId)) return false;
      if (departmentId !== 'all' && sp.departmentId !== departmentId) return false;
      if (positionId !== 'all' && sp.positionId !== positionId) return false;
      if (jobFamily !== 'all' && sp.jobFamily !== jobFamily) return false;
      if (jobLevel !== 'all' && sp.jobLevel !== jobLevel) return false;
      return true;
    });
  }, [
    canViewSuccession,
    rawSuccessionPlans,
    authorizedDeptIds,
    departmentId,
    positionId,
    jobFamily,
    jobLevel,
  ]);

  const filteredRetentionRecords = useMemo(() => {
    if (!canViewRetention) return [];
    return rawRetentionRecords.filter((r) => {
      if (authorizedDeptIds && !authorizedDeptIds.has(r.departmentId)) return false;
      if (branchId !== 'all' && r.branchId !== branchId) return false;
      if (departmentId !== 'all' && r.departmentId !== departmentId) return false;
      return true;
    });
  }, [canViewRetention, rawRetentionRecords, authorizedDeptIds, branchId, departmentId]);

  const filteredIdps = useMemo(
    () =>
      rawIdps.filter((idp) => {
        if (authorizedDeptIds && !authorizedDeptIds.has(idp.departmentId)) return false;
        if (departmentId !== 'all' && idp.departmentId !== departmentId) return false;
        return true;
      }),
    [rawIdps, authorizedDeptIds, departmentId],
  );

  // Computed Analytics Summaries
  const capabilityMap = useMemo(
    () =>
      computeWorkforceCapabilityMap({
        employees: filteredEmployees,
        departments: filteredDepartments,
        positions: filteredPositions,
        trainingCatalog,
        locale,
      }),
    [filteredEmployees, filteredDepartments, filteredPositions, trainingCatalog, locale],
  );

  const retentionSummary = useMemo(
    () =>
      computeRetentionIntelligence({
        employees: filteredEmployees,
        departments: filteredDepartments,
        retentionRecords: filteredRetentionRecords,
        successionPlans: filteredSuccessionPlans,
        enrollments: rawEnrollments,
        idps: filteredIdps,
        locale,
      }),
    [
      filteredEmployees,
      filteredDepartments,
      filteredRetentionRecords,
      filteredSuccessionPlans,
      rawEnrollments,
      filteredIdps,
      locale,
    ],
  );

  const dashboardMetrics = useMemo(
    () =>
      computeTalentDashboardMetrics({
        employees: filteredEmployees,
        departments: filteredDepartments,
        assessments: filteredAssessments,
        successionPlans: filteredSuccessionPlans,
        capabilityMap,
        idps: filteredIdps,
      }),
    [
      filteredEmployees,
      filteredDepartments,
      filteredAssessments,
      filteredSuccessionPlans,
      capabilityMap,
      filteredIdps,
    ],
  );

  const resetFilters = () => {
    setBranchId('all');
    setDepartmentId('all');
    setPositionId('all');
    setJobFamily('all');
    setJobLevel('all');
    setPeriodLabel('all');
    setEmploymentStatus('all');
  };

  // =========================================================
  // Employee Personal View (Strictly Private HR-Approved Summary Only)
  // =========================================================
  if (isEmployee) {
    const myApproved = talentAssessments.filter(
      (a) => a.linkedEmployeeUserId === firebaseUser?.uid && a.approvalStatus === 'hr_approved',
    );
    const catMap = new Map(matrixConfig.categories.map((c) => [c.key, c]));

    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#102B46] text-white flex items-center justify-center shrink-0">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#102B46]">
              {t.talentIntel.employeePersonalTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{t.talentIntel.employeePersonalDesc}</p>
          </div>
        </div>

        {myApproved.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            {t.talentIntel.employeePersonalEmpty}
          </div>
        ) : (
          <div className="space-y-4">
            {myApproved.map((item) => {
              const cat =
                item.finalBoxKey !== 'insufficient_evidence'
                  ? catMap.get(item.finalBoxKey)
                  : undefined;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#102B46]">
                      {item.periodLabel} ·{' '}
                      {cat
                        ? isAr
                          ? cat.labelAr
                          : cat.label
                        : t.talentIntel.nineBox.insufficientTitle}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#168B74]">
                      <CheckCircle2 className="h-4 w-4" />
                      {t.talentIntel.nineBox.approvalStatuses.hr_approved}
                    </span>
                  </div>
                  {cat && (
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {isAr ? cat.developmentRecommendationAr : cat.developmentRecommendation}
                    </p>
                  )}
                  <div className="text-xs text-slate-500">
                    {t.talentIntel.succession.readinessLabel}:{' '}
                    <strong className="text-[#102B46]">
                      {t.talentIntel.nineBox.readinessStatuses[item.promotionReadiness]}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#102B46] text-white flex items-center justify-center shrink-0">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#102B46]">{t.talentIntel.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{t.talentIntel.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={isDemoMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setIsDemoMode((v) => !v)}
            className={
              isDemoMode
                ? 'bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-xs whitespace-nowrap shrink-0'
                : 'gap-1.5 text-xs bg-white whitespace-nowrap shrink-0'
            }
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {isDemoMode ? t.talentIntel.demoMode : t.talentIntel.liveMode}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="gap-1.5 text-xs bg-white whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.common.refresh}
          </Button>
        </div>
      </div>

      {/* Banners */}
      {isDemoMode && (
        <div className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          {t.talentIntel.demoBanner}
        </div>
      )}

      <div className="no-print rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-700">
        <ShieldCheck className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
        <span>{t.talentIntel.governanceBanner}</span>
      </div>

      {/* Global 7-Dimension Filter Bar */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center gap-2.5">
        <select
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allBranches}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {isAr && b.nameAr ? b.nameAr : b.name}
            </option>
          ))}
        </select>

        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allDepartments}</option>
          {rawDepartments
            .filter((d) => !authorizedDeptIds || authorizedDeptIds.has(d.id))
            .map((d) => (
              <option key={d.id} value={d.id}>
                {isAr && d.nameAr ? d.nameAr : d.name}
              </option>
            ))}
        </select>

        <select
          value={positionId}
          onChange={(e) => setPositionId(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allPositions}</option>
          {rawPositions
            .filter((p) => !authorizedDeptIds || authorizedDeptIds.has(p.departmentId))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {isAr && p.titleAr ? p.titleAr : p.title}
              </option>
            ))}
        </select>

        <select
          value={jobFamily}
          onChange={(e) => setJobFamily(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allJobFamilies}</option>
          {jobFamilies.map((jf) => (
            <option key={jf} value={jf}>
              {jf}
            </option>
          ))}
        </select>

        <select
          value={jobLevel}
          onChange={(e) => setJobLevel(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allJobLevels}</option>
          {(['entry', 'specialist', 'senior', 'lead', 'manager', 'director', 'executive'] as const).map(
            (lvl) => (
              <option key={lvl} value={lvl}>
                {t.jobLevels[lvl]}
              </option>
            ),
          )}
        </select>

        <select
          value={periodLabel}
          onChange={(e) => setPeriodLabel(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allPeriods}</option>
          {periodsList.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={employmentStatus}
          onChange={(e) => setEmploymentStatus(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
        >
          <option value="all">{t.talentIntel.filters.allStatuses}</option>
          {(['active', 'on_leave', 'resigned', 'retired'] as const).map((st) => (
            <option key={st} value={st}>
              {t.employeeStatuses[st]}
            </option>
          ))}
        </select>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={resetFilters}
          className="h-8 text-xs gap-1 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3 w-3" />
          {t.talentIntel.filters.reset}
        </Button>
      </div>

      {/* Main 7-Tab Module Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="no-print flex flex-wrap h-auto gap-1 bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="dashboard">{t.talentIntel.tabs.dashboard}</TabsTrigger>
          <TabsTrigger value="nine-box">{t.talentIntel.tabs.nineBox}</TabsTrigger>
          {canViewSuccession && (
            <TabsTrigger value="succession">{t.talentIntel.tabs.succession}</TabsTrigger>
          )}
          {canViewRetention && (
            <TabsTrigger value="retention">{t.talentIntel.tabs.retention}</TabsTrigger>
          )}
          <TabsTrigger value="capabilities">{t.talentIntel.tabs.capabilities}</TabsTrigger>
          {canUseAdvisor && (
            <TabsTrigger value="advisor">{t.talentIntel.tabs.advisor}</TabsTrigger>
          )}
          <TabsTrigger value="reports">{t.talentIntel.tabs.reports}</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <TalentDashboardTab
            metrics={dashboardMetrics}
            matrixConfig={matrixConfig}
            capabilityMap={capabilityMap}
            showSuccessionCounts={canViewSuccession}
          />
        </TabsContent>

        <TabsContent value="nine-box">
          <NineBoxMatrixTab
            assessments={filteredAssessments}
            matrixConfig={matrixConfig}
            employees={filteredEmployees}
            departments={filteredDepartments}
            positions={filteredPositions}
            evaluations={rawEvaluations}
            objectives={objectives}
            tasks={tasks}
            kpis={kpis}
            skillsGaps={skillsGaps}
            idps={filteredIdps}
            enrollments={rawEnrollments}
            isDemoMode={isDemoMode}
            canComputeSnapshots={isHrOrOwner || isDeptManager}
            canConfigureMatrix={isHrOrOwner}
            canOverride={isHrOrOwner || isDeptManager || isSupervisor}
            canApproveHr={isHrOrOwner}
            onRefresh={onRefresh}
          />
        </TabsContent>

        {canViewSuccession && (
          <TabsContent value="succession">
            <SuccessionPlanningTab
              successionPlans={filteredSuccessionPlans}
              positions={filteredPositions}
              employees={filteredEmployees}
              departments={filteredDepartments}
              developmentPlans={filteredIdps}
              isDemoMode={isDemoMode}
              canEdit={isHrOrOwner || isDeptManager}
              onRefresh={onRefresh}
            />
          </TabsContent>
        )}

        {canViewRetention && (
          <TabsContent value="retention">
            <RetentionIntelligenceTab
              retentionSummary={retentionSummary}
              departments={filteredDepartments}
              isDemoMode={isDemoMode}
              canRecord={isHrOrOwner || isDeptManager}
              onRefresh={onRefresh}
            />
          </TabsContent>
        )}

        <TabsContent value="capabilities">
          <CapabilityMapTab capabilityMap={capabilityMap} />
        </TabsContent>

        {canUseAdvisor && (
          <TabsContent value="advisor">
            <AiTalentAdvisorTab
              departments={filteredDepartments}
              selectedDepartmentId={departmentId}
              selectedPeriodLabel={periodLabel}
              isDemoMode={isDemoMode}
            />
          </TabsContent>
        )}

        <TabsContent value="reports">
          <TalentReportsTab
            dashboardMetrics={dashboardMetrics}
            assessments={filteredAssessments}
            matrixConfig={matrixConfig}
            successionPlans={filteredSuccessionPlans}
            retentionSummary={retentionSummary}
            capabilityMap={capabilityMap}
            departments={filteredDepartments}
            canExportSuccession={canViewSuccession}
            canExportRetention={canViewRetention}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
