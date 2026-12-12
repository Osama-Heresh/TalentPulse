import React, { useMemo, useState } from 'react';
import { FlaskConical, GraduationCap, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { exportLearningDevelopmentToExcel } from '@/src/utils/excelExport';
import {
  buildDemoLearningData,
  computeLearningAnalyticsMetrics,
  computeTrainingEffectiveness,
} from '@/src/utils/learningDevelopment';
import type {
  Branch,
  Department,
  Employee,
  EmployeeEvaluation,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ObjectiveTask,
  Position,
  SkillsGapAnalysis,
  TrainingCatalogCourse,
  TrainingDeliveryMethod,
  TrainingEnrollment,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { AiDevelopmentAdvisorTab } from './AiDevelopmentAdvisorTab';
import { DevelopmentPlansTab } from './DevelopmentPlansTab';
import { EnrollmentsCertificatesTab } from './EnrollmentsCertificatesTab';
import { LearningAnalyticsDashboardTab } from './LearningAnalyticsDashboardTab';
import { SkillsGapTab } from './SkillsGapTab';
import { TrainingCatalogTab } from './TrainingCatalogTab';
import { TrainingEffectivenessTab } from './TrainingEffectivenessTab';

interface DevelopmentTrainingModuleProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  kpis: KpiMeasurementRecord[];
  tasks: ObjectiveTask[];
  skillsGaps: SkillsGapAnalysis[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function DevelopmentTrainingModule({
  branches,
  departments,
  positions,
  employees,
  evaluations,
  kpis,
  tasks,
  skillsGaps,
  developmentPlans,
  trainingCatalog,
  trainingEnrollments,
  loading,
  onRefresh,
}: DevelopmentTrainingModuleProps) {
  const { activeCompany, effectiveRole } = useAuth();
  const { t, locale } = useLocale();

  const canManage = [
    'super_admin',
    'company_owner',
    'hr_manager',
    'dept_manager',
    'supervisor',
  ].includes(effectiveRole);
  const canCurateCatalog = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [activeTab, setActiveTab] = useState(canManage ? 'overview' : 'idps');
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [filters, setFilters] = useState({
    departmentId: 'all',
    branchId: 'all',
    jobFamily: 'all',
    positionId: 'all',
    fromDate: '',
    toDate: '',
  });
  const [prefillAssignment, setPrefillAssignment] = useState<{
    courseId?: string;
    courseTitle: string;
    courseTitleAr?: string;
    provider: string;
    category: string;
    deliveryMethod: TrainingDeliveryMethod;
    costAmount?: number;
  } | null>(null);

  const demoBundle = useMemo(() => {
    if (!isDemoMode || !activeCompany) return null;
    return buildDemoLearningData({
      companyId: activeCompany.id,
      departments,
      positions,
      employees,
      locale,
    });
  }, [isDemoMode, activeCompany, departments, positions, employees, locale]);

  const effectiveEmployees = isDemoMode && demoBundle ? demoBundle.demoEmployees : employees;
  const effectiveGaps = isDemoMode && demoBundle ? demoBundle.skillsGaps : skillsGaps;
  const effectiveIdps = isDemoMode && demoBundle ? demoBundle.idps : developmentPlans;
  const effectiveCatalog = isDemoMode && demoBundle ? demoBundle.catalogCourses : trainingCatalog;
  const effectiveEnrollments =
    isDemoMode && demoBundle ? demoBundle.enrollments : trainingEnrollments;
  const effectiveKpis = isDemoMode && demoBundle ? demoBundle.demoKpis : kpis;
  const effectiveTasks = isDemoMode && demoBundle ? demoBundle.demoTasks : tasks;
  const effectiveEvals = isDemoMode && demoBundle ? demoBundle.demoEvaluations : evaluations;

  const effectivenessComparisons = useMemo(
    () =>
      computeTrainingEffectiveness({
        enrollments: effectiveEnrollments,
        evaluations: effectiveEvals,
        kpis: effectiveKpis,
        tasks: effectiveTasks,
        idps: effectiveIdps,
        employees: effectiveEmployees,
        departments,
        locale,
      }),
    [
      effectiveEnrollments,
      effectiveEvals,
      effectiveKpis,
      effectiveTasks,
      effectiveIdps,
      effectiveEmployees,
      departments,
      locale,
    ],
  );

  const metrics = useMemo(
    () =>
      computeLearningAnalyticsMetrics({
        employees: effectiveEmployees,
        departments,
        positions,
        skillsGaps: effectiveGaps,
        idps: effectiveIdps,
        catalogCourses: effectiveCatalog,
        enrollments: effectiveEnrollments,
        effectiveness: effectivenessComparisons,
        locale,
        filters,
      }),
    [
      effectiveEmployees,
      departments,
      positions,
      effectiveGaps,
      effectiveIdps,
      effectiveCatalog,
      effectiveEnrollments,
      effectivenessComparisons,
      locale,
      filters,
    ],
  );

  const handleExportExcel = async () => {
    if (!activeCompany) return;
    try {
      await exportLearningDevelopmentToExcel({
        companyId: activeCompany.id,
        companyName: activeCompany.name,
        employees: effectiveEmployees,
        departments,
        skillsGaps: effectiveGaps,
        idps: effectiveIdps,
        catalogCourses: effectiveCatalog,
        enrollments: effectiveEnrollments,
        effectiveness: effectivenessComparisons,
      });
      toast.success(
        locale === 'ar'
          ? 'تم تصدير ملف التعلم والتطوير بنجاح.'
          : 'Learning & Development workbook exported.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#102B46] text-white flex items-center justify-center shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#102B46]">{t.learningDev.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{t.learningDev.subtitle}</p>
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
                ? 'bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-xs'
                : 'gap-1.5 text-xs bg-white'
            }
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {isDemoMode ? t.learningDev.demoMode : t.learningDev.liveMode}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="gap-1.5 text-xs bg-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.common.refresh}
          </Button>
        </div>
      </div>

      {isDemoMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <span className="font-medium">{t.learningDev.demoBanner}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsDemoMode(false)}
            className="h-7 text-xs bg-white border-amber-300 shrink-0"
          >
            {t.learningDev.liveMode}
          </Button>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-white border border-slate-200 p-1">
          {canManage && (
            <TabsTrigger value="overview" className="text-xs">
              {t.learningDev.tabs.overview}
            </TabsTrigger>
          )}
          <TabsTrigger value="skills-gap" className="text-xs">
            {t.learningDev.tabs.skillsGap} ({effectiveGaps.length})
          </TabsTrigger>
          <TabsTrigger value="idps" className="text-xs">
            {t.learningDev.tabs.idps} ({effectiveIdps.length})
          </TabsTrigger>
          <TabsTrigger value="catalog" className="text-xs">
            {t.learningDev.tabs.catalog} ({effectiveCatalog.length})
          </TabsTrigger>
          <TabsTrigger value="enrollments" className="text-xs">
            {t.learningDev.tabs.enrollments} ({effectiveEnrollments.length})
          </TabsTrigger>
          <TabsTrigger value="effectiveness" className="text-xs">
            {t.learningDev.tabs.effectiveness} ({effectivenessComparisons.length})
          </TabsTrigger>
          <TabsTrigger value="advisor" className="text-xs">
            {t.learningDev.tabs.advisor}
          </TabsTrigger>
        </TabsList>

        {canManage && (
          <TabsContent value="overview">
            <LearningAnalyticsDashboardTab
              metrics={metrics}
              branches={branches}
              departments={departments}
              positions={positions}
              filters={filters}
              onFiltersChange={setFilters}
              onExportExcel={() => void handleExportExcel()}
            />
          </TabsContent>
        )}

        <TabsContent value="skills-gap">
          <SkillsGapTab
            employees={effectiveEmployees}
            departments={departments}
            positions={positions}
            analyses={effectiveGaps}
            canManage={canManage}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
            onCreateIdpFromGap={() => setActiveTab('idps')}
          />
        </TabsContent>

        <TabsContent value="idps">
          <DevelopmentPlansTab
            employees={effectiveEmployees}
            skillsGaps={effectiveGaps}
            plans={effectiveIdps}
            catalogCourses={effectiveCatalog}
            canManage={canManage}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="catalog">
          <TrainingCatalogTab
            courses={effectiveCatalog}
            employees={effectiveEmployees}
            canCurateCatalog={canCurateCatalog}
            canAssignTraining={canManage}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
            onAssignFromCourse={(prefill) => {
              setPrefillAssignment(prefill);
              setActiveTab('enrollments');
            }}
          />
        </TabsContent>

        <TabsContent value="enrollments">
          <EnrollmentsCertificatesTab
            employees={effectiveEmployees}
            courses={effectiveCatalog}
            idps={effectiveIdps}
            enrollments={effectiveEnrollments}
            canManage={canManage}
            isDemoMode={isDemoMode}
            prefillAssignment={prefillAssignment}
            onClearPrefill={() => setPrefillAssignment(null)}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="effectiveness">
          <TrainingEffectivenessTab comparisons={effectivenessComparisons} />
        </TabsContent>

        <TabsContent value="advisor">
          <AiDevelopmentAdvisorTab
            employees={effectiveEmployees}
            canManage={canManage}
            isDemoMode={isDemoMode}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
