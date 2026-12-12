import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Toaster } from 'sonner';
import { NAV_ITEMS } from '@/src/config/navigation';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { LocaleProvider, useLocale } from '@/src/contexts/LocaleContext';
import {
  listCompanyDepartments,
  listCompanyMembers,
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/src/services/tenantService';
import {
  getMyLinkedEmployees,
  listBranches,
  listCvSubmissions,
  listEmployees,
  listPositionMatches,
  listPositions,
} from '@/src/services/workforceService';
import {
  getMyLinkedEvaluations,
  listEvaluationCycles,
  listEvaluationFrameworks,
  listEvaluationTemplates,
  listEvaluations,
} from '@/src/services/evaluationService';
import {
  listKpiMeasurements,
  listManagerCheckIns,
  listObjectives,
  listObjectiveTasks,
  listPerformanceTimeline,
  syncContinuousReminderNotifications,
} from '@/src/services/continuousPerformanceService';
import {
  listDevelopmentPlans,
  listSkillsGapAnalyses,
  listTrainingCatalog,
  listTrainingEnrollments,
} from '@/src/services/learningDevelopmentService';
import {
  listRetentionRecords,
  listSuccessionPlans,
  listTalentAssessments,
  listTalentMatrixConfigs,
} from '@/src/services/talentIntelligenceService';
import {
  filterNotificationsByPreferences,
  listManagementBriefings,
  listNotificationPreferences,
  listReminderConfigs,
  listWorkflowEvents,
  persistWorkflowCandidatesIdempotent,
} from '@/src/services/automationService';
import { evaluateWorkflowTriggers } from '@/src/utils/workflowEngine';
import type {
  Branch,
  BriefingCadence,
  CompanyMember,
  CompanyNotification,
  CompanyReminderConfig,
  CvSubmission,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  EvaluationCycle,
  EvaluationFramework,
  EvaluationTemplate,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ManagementBriefing,
  ManagerCheckIn,
  NavModuleId,
  NotificationPreferenceConfig,
  ObjectiveTask,
  PerformanceTimelineEvent,
  Position,
  PositionMatch,
  RetentionObservationRecord,
  SkillsGapAnalysis,
  SuccessionPlan,
  TalentAssessment,
  TalentMatrixConfig,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkflowEventRecord,
} from '@/src/types/domain';
import { AuthScreens, EmailVerificationGate } from '@/src/components/auth/AuthScreens';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { ExecutiveDashboard } from '@/src/components/dashboard/ExecutiveDashboard';
import { AppShell } from '@/src/components/layout/AppShell';
import { CompanySettingsModule } from '@/src/components/modules/CompanySettingsModule';
import { CvManagementModule } from '@/src/components/modules/CvManagementModule';
import { DepartmentsModule } from '@/src/components/modules/DepartmentsModule';
import { EmployeesModule } from '@/src/components/modules/EmployeesModule';
import { ModuleFoundationView } from '@/src/components/modules/ModuleFoundationView';
import { NotificationsModule } from '@/src/components/modules/NotificationsModule';
import { OrganizationBuilderModule } from '@/src/components/modules/OrganizationBuilderModule';
import { PositionsModule } from '@/src/components/modules/PositionsModule';
import { AiHrCopilotModule } from '@/src/components/modules/automation/AiHrCopilotModule';
import { ApprovalInboxModule } from '@/src/components/modules/automation/ApprovalInboxModule';
import { ManagementBriefingsModule } from '@/src/components/modules/automation/ManagementBriefingsModule';
import { ContinuousPerformanceModule } from '@/src/components/modules/continuous/ContinuousPerformanceModule';
import { DevelopmentTrainingModule } from '@/src/components/modules/development/DevelopmentTrainingModule';
import { PerformanceEvaluationsModule } from '@/src/components/modules/evaluations/PerformanceEvaluationsModule';
import { TalentIntelligenceModule } from '@/src/components/modules/talent/TalentIntelligenceModule';
import { PlatformAdminConsole } from '@/src/components/modules/saas/PlatformAdminConsole';
import { SubscriptionBillingModule } from '@/src/components/modules/saas/SubscriptionBillingModule';
import { IntegrationCenterModule } from '@/src/components/modules/integration/IntegrationCenterModule';
import { StrategicWorkforceModule } from '@/src/components/modules/analytics/StrategicWorkforceModule';
import { CompanyOnboarding } from '@/src/components/onboarding/CompanyOnboarding';
import { PublicDemoPortal } from '@/src/components/demo/PublicDemoPortal';
import { MarketingLandingPage } from '@/src/components/marketing/MarketingLandingPage';

function WorkspaceRouter({ onReturnToMarketing }: { onReturnToMarketing?: () => void }) {
  const {
    authReady,
    firebaseUser,
    activeCompany,
    activeMember,
    isSuperAdmin,
    platformSession,
    memberships,
    effectiveRole,
    loadingTenant,
    refreshTenant,
    switchCompany,
    signOut,
  } = useAuth();
  const { t, locale, dir } = useLocale();

  const isMembershipRestricted = Boolean(
    !loadingTenant &&
      activeCompany &&
      !isSuperAdmin &&
      (activeCompany.status !== 'active' || !activeMember || activeMember.status !== 'active'),
  );

  const [activeModule, setActiveModule] = useState<NavModuleId>('executive-dashboard');
  const [creatingNewCompany, setCreatingNewCompany] = useState(false);
  const [showPlatformConsole, setShowPlatformConsole] = useState(false);

  // Cross-module shortcut state for AI Employee-to-Position matching
  const [posInitialTab, setPosInitialTab] = useState<string>('catalog');
  const [posMatchEmployeeId, setPosMatchEmployeeId] = useState<string>('');

  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [cvSubmissions, setCvSubmissions] = useState<CvSubmission[]>([]);
  const [positionMatches, setPositionMatches] = useState<PositionMatch[]>([]);
  const [evaluationFrameworks, setEvaluationFrameworks] = useState<EvaluationFramework[]>([]);
  const [evaluationTemplates, setEvaluationTemplates] = useState<EvaluationTemplate[]>([]);
  const [evaluationCycles, setEvaluationCycles] = useState<EvaluationCycle[]>([]);
  const [evaluations, setEvaluations] = useState<EmployeeEvaluation[]>([]);
  const [objectives, setObjectives] = useState<EmployeeObjective[]>([]);
  const [objectiveTasks, setObjectiveTasks] = useState<ObjectiveTask[]>([]);
  const [kpiMeasurements, setKpiMeasurements] = useState<KpiMeasurementRecord[]>([]);
  const [checkIns, setCheckIns] = useState<ManagerCheckIn[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<PerformanceTimelineEvent[]>([]);
  const [skillsGaps, setSkillsGaps] = useState<SkillsGapAnalysis[]>([]);
  const [developmentPlans, setDevelopmentPlans] = useState<IndividualDevelopmentPlan[]>([]);
  const [trainingCatalog, setTrainingCatalog] = useState<TrainingCatalogCourse[]>([]);
  const [trainingEnrollments, setTrainingEnrollments] = useState<TrainingEnrollment[]>([]);
  const [talentMatrixConfigs, setTalentMatrixConfigs] = useState<TalentMatrixConfig[]>([]);
  const [talentAssessments, setTalentAssessments] = useState<TalentAssessment[]>([]);
  const [successionPlans, setSuccessionPlans] = useState<SuccessionPlan[]>([]);
  const [retentionRecords, setRetentionRecords] = useState<RetentionObservationRecord[]>([]);
  const [membersList, setMembersList] = useState<CompanyMember[]>([]);
  const [memberCount, setMemberCount] = useState(0);
  const [notifications, setNotifications] = useState<CompanyNotification[]>([]);
  const [workflowEvents, setWorkflowEvents] = useState<WorkflowEventRecord[]>([]);
  const [reminderConfigs, setReminderConfigs] = useState<CompanyReminderConfig[]>([]);
  const [notificationPreferences, setNotificationPreferences] = useState<
    NotificationPreferenceConfig[]
  >([]);
  const [managementBriefings, setManagementBriefings] = useState<ManagementBriefing[]>([]);
  const [copilotBriefingDraft, setCopilotBriefingDraft] = useState<{
    cadence: BriefingCadence;
    title: string;
    narrative: string;
  } | null>(null);
  const [loadingWorkspaceData, setLoadingWorkspaceData] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    if (!activeCompany || !firebaseUser?.emailVerified || isMembershipRestricted) {
      setBranches([]);
      setDepartments([]);
      setPositions([]);
      setEmployees([]);
      setCvSubmissions([]);
      setPositionMatches([]);
      setEvaluationFrameworks([]);
      setEvaluationTemplates([]);
      setEvaluationCycles([]);
      setEvaluations([]);
      setObjectives([]);
      setObjectiveTasks([]);
      setKpiMeasurements([]);
      setCheckIns([]);
      setTimelineEvents([]);
      setSkillsGaps([]);
      setDevelopmentPlans([]);
      setTrainingCatalog([]);
      setTrainingEnrollments([]);
      setTalentMatrixConfigs([]);
      setTalentAssessments([]);
      setSuccessionPlans([]);
      setRetentionRecords([]);
      setMembersList([]);
      setMemberCount(0);
      setNotifications([]);
      setWorkflowEvents([]);
      setReminderConfigs([]);
      setNotificationPreferences([]);
      setManagementBriefings([]);
      return;
    }

    const canListEmployees = [
      'super_admin',
      'company_owner',
      'hr_manager',
      'dept_manager',
      'supervisor',
    ].includes(effectiveRole);
    const canListCvs = [
      'super_admin',
      'company_owner',
      'hr_manager',
      'dept_manager',
    ].includes(effectiveRole);
    const canReadSuccessionRetention = [
      'super_admin',
      'company_owner',
      'hr_manager',
      'dept_manager',
    ].includes(effectiveRole);
    const canManageBriefings = [
      'super_admin',
      'company_owner',
      'hr_manager',
      'dept_manager',
    ].includes(effectiveRole);
    const isCompanyAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
    const employeeOnlyUid = canListEmployees ? undefined : firebaseUser.uid;

    setLoadingWorkspaceData(true);
    try {
      const [
        brList,
        depts,
        posList,
        members,
        notifs,
        empList,
        cvList,
        matchList,
        fwList,
        tplList,
        cycList,
        evalList,
        objList,
        taskList,
        kpiList,
        ciList,
        tlList,
        gapList,
        idpList,
        catalogList,
        enrollList,
        matrixConfigList,
        talentAssessmentList,
        successionPlanList,
        retentionRecordList,
        wfEventList,
        remConfigList,
        notifPrefList,
        briefingsList,
      ] = await Promise.all([
        listBranches(activeCompany.id),
        listCompanyDepartments(activeCompany.id),
        listPositions(activeCompany.id),
        listCompanyMembers(activeCompany.id),
        listUserNotifications(activeCompany.id, firebaseUser.uid),
        canListEmployees
          ? listEmployees(activeCompany.id)
          : getMyLinkedEmployees(activeCompany.id, firebaseUser.uid),
        canListCvs ? listCvSubmissions(activeCompany.id) : Promise.resolve([]),
        canListEmployees ? listPositionMatches(activeCompany.id) : Promise.resolve([]),
        listEvaluationFrameworks(activeCompany.id),
        listEvaluationTemplates(activeCompany.id),
        listEvaluationCycles(activeCompany.id),
        canListEmployees
          ? listEvaluations(activeCompany.id)
          : getMyLinkedEvaluations(activeCompany.id, firebaseUser.uid),
        listObjectives(activeCompany.id, { employeeOnlyUid }),
        listObjectiveTasks(activeCompany.id, { employeeOnlyUid }),
        listKpiMeasurements(activeCompany.id, { employeeOnlyUid }),
        listManagerCheckIns(activeCompany.id, { employeeOnlyUid }),
        listPerformanceTimeline(activeCompany.id, { employeeOnlyUid }),
        listSkillsGapAnalyses(activeCompany.id, { employeeOnlyUid }),
        listDevelopmentPlans(activeCompany.id, { employeeOnlyUid }),
        listTrainingCatalog(activeCompany.id),
        listTrainingEnrollments(activeCompany.id, { employeeOnlyUid }),
        listTalentMatrixConfigs(activeCompany.id),
        listTalentAssessments(activeCompany.id, { employeeOnlyUid }),
        listSuccessionPlans(activeCompany.id, canReadSuccessionRetention),
        listRetentionRecords(activeCompany.id, canReadSuccessionRetention),
        listWorkflowEvents(activeCompany.id, { employeeOnlyUid }),
        listReminderConfigs(activeCompany.id),
        listNotificationPreferences(activeCompany.id, {
          uid: firebaseUser.uid,
          isAdmin: isCompanyAdmin,
        }),
        listManagementBriefings(activeCompany.id, canManageBriefings),
      ]);
      setBranches(brList);
      setDepartments(depts);
      setPositions(posList);
      setMembersList(members);
      setMemberCount(members.length);
      setNotifications(notifs);
      setEmployees(empList);
      setCvSubmissions(cvList);
      setPositionMatches(matchList);
      setEvaluationFrameworks(fwList);
      setEvaluationTemplates(tplList);
      setEvaluationCycles(cycList);
      setEvaluations(evalList);
      setObjectives(objList);
      setObjectiveTasks(taskList);
      setKpiMeasurements(kpiList);
      setCheckIns(ciList);
      setTimelineEvents(tlList);
      setSkillsGaps(gapList);
      setDevelopmentPlans(idpList);
      setTrainingCatalog(catalogList);
      setTrainingEnrollments(enrollList);
      setTalentMatrixConfigs(matrixConfigList);
      setTalentAssessments(talentAssessmentList);
      setSuccessionPlans(successionPlanList);
      setRetentionRecords(retentionRecordList);
      setWorkflowEvents(wfEventList);
      setReminderConfigs(remConfigList);
      setNotificationPreferences(notifPrefList);
      setManagementBriefings(briefingsList);

      void syncContinuousReminderNotifications({
        companyId: activeCompany.id,
        currentUid: firebaseUser.uid,
        tasks: taskList,
        evaluations: evalList,
        kpis: kpiList,
      }).catch(() => undefined);

      if (canListEmployees) {
        const workflowCandidates = evaluateWorkflowTriggers({
          actorUid: firebaseUser.uid,
          members,
          employees: empList,
          cycles: cycList,
          evaluations: evalList,
          objectives: objList,
          tasks: taskList,
          idps: idpList,
          enrollments: enrollList,
          checkIns: ciList,
          successionPlans: successionPlanList,
          reminderConfigs: remConfigList,
        });
        void persistWorkflowCandidatesIdempotent({
          companyId: activeCompany.id,
          actorUid: firebaseUser.uid,
          candidates: workflowCandidates,
          existingEvents: wfEventList,
        }).catch(() => undefined);
      }
    } finally {
      setLoadingWorkspaceData(false);
    }
  }, [activeCompany, firebaseUser, effectiveRole, isMembershipRestricted]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Ensure activeModule stays permitted for the user's current role
  useEffect(() => {
    const allowed = NAV_ITEMS.find((i) => i.id === activeModule)?.allowedRoles.includes(
      effectiveRole,
    );
    if (!allowed) {
      setActiveModule('executive-dashboard');
    }
  }, [activeModule, effectiveRole]);

  const handleSelectModule = (mod: NavModuleId) => {
    if (mod === 'positions-jds') {
      setPosInitialTab('catalog');
    }
    setActiveModule(mod);
  };

  const handleMatchEmployeeShortcut = (employeeId: string) => {
    setPosMatchEmployeeId(employeeId);
    setPosInitialTab('matching');
    setActiveModule('positions-jds');
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    if (!activeCompany) return;
    await markNotificationRead(activeCompany.id, notifId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    );
  };

  const handleMarkAllNotificationsRead = async (ids: string[]) => {
    if (!activeCompany || ids.length === 0) return;
    await markAllNotificationsRead(activeCompany.id, ids);
    const idSet = new Set(ids);
    setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, read: true } : n)));
  };

  const visibleNotifications = useMemo(
    () =>
      filterNotificationsByPreferences(
        notifications,
        notificationPreferences,
        effectiveRole,
        firebaseUser?.uid || '',
      ),
    [notifications, notificationPreferences, effectiveRole, firebaseUser?.uid],
  );

  if (!authReady || (firebaseUser && loadingTenant && !activeCompany)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#102B46] text-white flex items-center justify-center font-bold text-sm">
            TP
          </div>
          <p className="text-sm text-slate-600">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthScreens />;
  }

  if (!firebaseUser.emailVerified) {
    return <EmailVerificationGate />;
  }

  if (
    showPlatformConsole &&
    (platformSession.isPlatformStaff || platformSession.canBootstrapOwner)
  ) {
    return <PlatformAdminConsole onExitConsole={() => setShowPlatformConsole(false)} />;
  }

  if (!activeCompany || creatingNewCompany) {
    return (
      <CompanyOnboarding
        canCancel={Boolean(activeCompany)}
        onCancel={() => setCreatingNewCompany(false)}
        onOpenPlatformConsole={() => setShowPlatformConsole(true)}
      />
    );
  }

  if (isMembershipRestricted) {
    const otherActiveCompanies = memberships.filter(
      (m) => m.companyId !== activeCompany.id && m.status === 'active',
    );
    return (
      <div
        dir={dir}
        className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="h-10 w-10 rounded-lg bg-[#102B46] text-white flex items-center justify-center font-bold text-sm">
            TP
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#102B46]">
              {t.auth.membershipSuspendedTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {t.auth.membershipSuspendedBody}
            </p>
            <p className="text-xs font-mono text-slate-400 mt-2">
              {activeCompany.name} ({activeCompany.id})
            </p>
          </div>
          {otherActiveCompanies.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              {otherActiveCompanies.map((m) => (
                <button
                  key={m.companyId}
                  type="button"
                  onClick={() => void switchCompany(m.companyId)}
                  className="w-full text-start px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#102B46] hover:bg-slate-50 cursor-pointer"
                >
                  {m.companyName}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void refreshTenant()}
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.common.refresh}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-3.5 py-2 rounded-lg bg-[#102B46] text-white text-xs font-medium hover:bg-[#102B46]/90 cursor-pointer"
            >
              {t.common.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'executive-dashboard':
        return (
          <ExecutiveDashboard
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            positionMatches={positionMatches}
            memberCount={memberCount}
            loadingData={loadingWorkspaceData}
            onNavigate={handleSelectModule}
          />
        );
      case 'organization-builder':
        return (
          <OrganizationBuilderModule
            branches={branches}
            departments={departments}
            employees={employees}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'departments':
        return (
          <DepartmentsModule
            departments={departments}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'positions-jds':
        return (
          <PositionsModule
            departments={departments}
            positions={positions}
            employees={employees}
            positionMatches={positionMatches}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
            initialTab={posInitialTab}
            initialMatchEmployeeId={posMatchEmployeeId}
          />
        );
      case 'employees':
        return (
          <EmployeesModule
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
            onMatchEmployee={handleMatchEmployeeShortcut}
          />
        );
      case 'cv-management':
        return (
          <CvManagementModule
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            cvSubmissions={cvSubmissions}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'kpis-objectives':
        return (
          <ContinuousPerformanceModule
            objectives={objectives}
            tasks={objectiveTasks}
            kpis={kpiMeasurements}
            checkIns={checkIns}
            timelineEvents={timelineEvents}
            evaluations={evaluations}
            cycles={evaluationCycles}
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'performance-evaluations':
        return (
          <PerformanceEvaluationsModule
            frameworks={evaluationFrameworks}
            templates={evaluationTemplates}
            cycles={evaluationCycles}
            evaluations={evaluations}
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            members={membersList}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'development-training':
        return (
          <DevelopmentTrainingModule
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            evaluations={evaluations}
            kpis={kpiMeasurements}
            tasks={objectiveTasks}
            skillsGaps={skillsGaps}
            developmentPlans={developmentPlans}
            trainingCatalog={trainingCatalog}
            trainingEnrollments={trainingEnrollments}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'talent-intelligence':
        return (
          <TalentIntelligenceModule
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            evaluations={evaluations}
            objectives={objectives}
            tasks={objectiveTasks}
            kpis={kpiMeasurements}
            skillsGaps={skillsGaps}
            developmentPlans={developmentPlans}
            trainingCatalog={trainingCatalog}
            trainingEnrollments={trainingEnrollments}
            talentMatrixConfigs={talentMatrixConfigs}
            talentAssessments={talentAssessments}
            successionPlans={successionPlans}
            retentionRecords={retentionRecords}
            loading={loadingWorkspaceData}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'ai-copilot':
        return (
          <AiHrCopilotModule
            departments={departments}
            onNavigateToModule={handleSelectModule}
            onOpenBriefingDraft={(draft) => {
              setCopilotBriefingDraft(draft);
              setActiveModule('management-briefings');
            }}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'approval-inbox':
        return (
          <ApprovalInboxModule
            departments={departments}
            employees={employees}
            evaluations={evaluations}
            tasks={objectiveTasks}
            kpis={kpiMeasurements}
            checkIns={checkIns}
            developmentPlans={developmentPlans}
            trainingEnrollments={trainingEnrollments}
            talentAssessments={talentAssessments}
            successionPlans={successionPlans}
            loading={loadingWorkspaceData}
            onNavigateToModule={handleSelectModule}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'management-briefings':
        return (
          <ManagementBriefingsModule
            departments={departments}
            positions={positions}
            employees={employees}
            evaluations={evaluations}
            objectives={objectives}
            tasks={objectiveTasks}
            kpis={kpiMeasurements}
            checkIns={checkIns}
            developmentPlans={developmentPlans}
            trainingCatalog={trainingCatalog}
            trainingEnrollments={trainingEnrollments}
            talentAssessments={talentAssessments}
            successionPlans={successionPlans}
            retentionRecords={retentionRecords}
            workflowEvents={workflowEvents}
            reminderConfigs={reminderConfigs}
            managementBriefings={managementBriefings}
            initialDraft={copilotBriefingDraft}
            onClearInitialDraft={() => setCopilotBriefingDraft(null)}
            onNavigateToModule={handleSelectModule}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'analytics-reports':
        return (
          <StrategicWorkforceModule
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            evaluations={evaluations}
            objectives={objectives}
            kpis={kpiMeasurements}
            skillsGaps={skillsGaps}
            developmentPlans={developmentPlans}
            trainingCatalog={trainingCatalog}
            trainingEnrollments={trainingEnrollments}
            talentAssessments={talentAssessments}
            successionPlans={successionPlans}
            retentionRecords={retentionRecords}
            loading={loadingWorkspaceData}
            onNavigate={handleSelectModule}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'company-settings':
        return (
          <CompanySettingsModule
            onOpenSubscription={() => handleSelectModule('subscription-billing')}
          />
        );
      case 'subscription-billing':
        return <SubscriptionBillingModule />;
      case 'integration-center':
        return (
          <IntegrationCenterModule
            company={activeCompany}
            userRole={effectiveRole}
            locale={locale}
            onRefresh={loadWorkspaceData}
          />
        );
      case 'notifications':
        return (
          <NotificationsModule
            notifications={visibleNotifications}
            preferences={notificationPreferences}
            loading={loadingWorkspaceData}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onNavigateToModule={handleSelectModule}
            onRefresh={loadWorkspaceData}
          />
        );
      default:
        return <ModuleFoundationView moduleId={activeModule} onNavigate={handleSelectModule} />;
    }
  };

  return (
    <AppShell
      activeModule={activeModule}
      onSelectModule={handleSelectModule}
      onStartNewCompany={() => setCreatingNewCompany(true)}
      onOpenPlatformConsole={() => setShowPlatformConsole(true)}
      notifications={visibleNotifications}
      onMarkNotificationRead={handleMarkNotificationRead}
      onReturnHome={onReturnToMarketing}
    >
      <div dir={dir}>{renderModule()}</div>
    </AppShell>
  );
}

type AppRoute = 'marketing' | 'demo' | 'app';

function resolveAppRoute(): AppRoute {
  if (typeof window === 'undefined') return 'marketing';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();

  // Public interactive demo: /demo or #demo
  if (path === '/demo' || path.startsWith('/demo/') || hash === '#demo') {
    return 'demo';
  }

  // Authenticated workspace: /app, /login, /register, /auth, or #app
  if (
    path === '/app' ||
    path.startsWith('/app/') ||
    hash === '#app' ||
    path === '/login' ||
    path === '/register' ||
    path === '/auth'
  ) {
    return 'app';
  }

  // Default: Public marketing homepage at /
  return 'marketing';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(resolveAppRoute);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveAppRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (target: AppRoute, pathUrl: string) => {
    window.history.pushState({}, '', pathUrl);
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'demo') {
    return (
      <LocaleProvider>
        <ErrorBoundary>
          <PublicDemoPortal
            onExitDemo={() => navigateTo('app', '/app')}
            onReturnHome={() => navigateTo('marketing', '/')}
          />
          <Toaster position="top-center" richColors />
        </ErrorBoundary>
      </LocaleProvider>
    );
  }

  if (route === 'marketing') {
    return (
      <LocaleProvider>
        <ErrorBoundary>
          <MarketingLandingPage
            onNavigateToDemo={() => navigateTo('demo', '/demo')}
            onNavigateToApp={() => navigateTo('app', '/app')}
          />
          <Toaster position="top-center" richColors />
        </ErrorBoundary>
      </LocaleProvider>
    );
  }

  return (
    <LocaleProvider>
      <ErrorBoundary>
        <AuthProvider>
          <WorkspaceRouter onReturnToMarketing={() => navigateTo('marketing', '/')} />
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </ErrorBoundary>
    </LocaleProvider>
  );
}

