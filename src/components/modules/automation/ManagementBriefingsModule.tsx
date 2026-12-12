import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Bot,
  CheckCircle2,
  Download,
  ExternalLink,
  FileBarChart2,
  Info,
  Lock,
  Play,
  Printer,
  RefreshCw,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  approveManagementBriefing,
  createManagementBriefingDraft,
  generateManagementBriefingNarrativeServer,
  runWorkflowEngineServer,
  saveReminderConfig,
  updateManagementBriefingDraft,
} from '@/src/services/automationService';
import { exportManagementBriefingToExcel } from '@/src/utils/excelExport';
import {
  buildApprovalInboxItems,
  buildDemoPhase35Data,
  computeManagementBriefingMetrics,
  createDefaultReminderRules,
} from '@/src/utils/workflowEngine';
import type {
  BriefingCadence,
  CompanyReminderConfig,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ManagementBriefing,
  ManagerCheckIn,
  NavModuleId,
  NotificationPriority,
  ObjectiveTask,
  Position,
  ReminderRuleSetting,
  RetentionObservationRecord,
  SuccessionPlan,
  TalentAssessment,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WorkflowEventRecord,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';

interface ManagementBriefingsModuleProps {
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  workflowEvents: WorkflowEventRecord[];
  reminderConfigs: CompanyReminderConfig[];
  managementBriefings: ManagementBriefing[];
  initialDraft?: { cadence: BriefingCadence; title: string; narrative: string } | null;
  onClearInitialDraft?: () => void;
  onNavigateToModule: (moduleId: NavModuleId) => void;
  onRefresh: () => void | Promise<void>;
}

function getDefaultWindowForCadence(cadence: BriefingCadence): {
  start: string;
  end: string;
  label: string;
} {
  const end = new Date();
  const start = new Date(end);
  if (cadence === 'daily') start.setDate(end.getDate());
  else if (cadence === 'weekly') start.setDate(end.getDate() - 6);
  else if (cadence === 'monthly') start.setDate(1);
  else start.setMonth(end.getMonth() - 3);

  const sIso = start.toISOString().slice(0, 10);
  const eIso = end.toISOString().slice(0, 10);
  const label =
    cadence === 'daily'
      ? `Daily ${eIso}`
      : cadence === 'weekly'
        ? `Weekly ${sIso} – ${eIso}`
        : cadence === 'monthly'
          ? `Monthly ${eIso.slice(0, 7)}`
          : `Quarterly ${sIso.slice(0, 7)} – ${eIso.slice(0, 7)}`;
  return { start: sIso, end: eIso, label };
}

export function ManagementBriefingsModule({
  departments,
  positions,
  employees,
  evaluations,
  objectives,
  tasks,
  kpis,
  checkIns,
  developmentPlans,
  trainingCatalog,
  trainingEnrollments,
  talentAssessments,
  successionPlans,
  retentionRecords,
  workflowEvents,
  reminderConfigs,
  managementBriefings,
  initialDraft,
  onClearInitialDraft,
  onNavigateToModule,
  onRefresh,
}: ManagementBriefingsModuleProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { locale, t } = useLocale();
  const isAr = locale === 'ar';

  const isAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const isDeptMgr = effectiveRole === 'dept_manager';

  const activeDepts = useMemo(() => {
    const list = departments.filter((d) => d.status === 'active');
    if (isDeptMgr && activeMember?.departmentId) {
      return list.filter((d) => d.id === activeMember.departmentId);
    }
    return list;
  }, [departments, isDeptMgr, activeMember]);

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'briefings' | 'reminders'>('briefings');

  // Briefing generator state
  const initWin = getDefaultWindowForCadence('weekly');
  const [cadence, setCadence] = useState<BriefingCadence>('weekly');
  const [periodLabel, setPeriodLabel] = useState(initWin.label);
  const [periodStart, setPeriodStart] = useState(initWin.start);
  const [periodEnd, setPeriodEnd] = useState(initWin.end);
  const [deptId, setDeptId] = useState<string>(
    isDeptMgr && activeMember?.departmentId ? activeMember.departmentId : 'all',
  );

  const [selectedBriefingId, setSelectedBriefingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNarrative, setDraftNarrative] = useState('');
  const [aiAssisted, setAiAssisted] = useState(false);
  const [modelUsed, setModelUsed] = useState<string | undefined>(undefined);
  const [draftingAi, setDraftingAi] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Reminder rules state
  const [remScope, setRemScope] = useState<'company_default' | 'department_override'>(
    isAdmin ? 'company_default' : 'department_override',
  );
  const [remDeptId, setRemDeptId] = useState<string>(
    activeMember?.departmentId || activeDepts[0]?.id || '',
  );
  const [remEnabled, setRemEnabled] = useState(true);
  const [remRules, setRemRules] = useState<ReminderRuleSetting[]>(createDefaultReminderRules);
  const [savingRem, setSavingRem] = useState(false);
  const [runningWorkflow, setRunningWorkflow] = useState(false);
  const [lastRunSummary, setLastRunSummary] = useState<string>('');

  const demoData = useMemo(() => {
    if (!activeCompany || !firebaseUser) return null;
    return buildDemoPhase35Data({
      companyId: activeCompany.id,
      uid: firebaseUser.uid,
      role: effectiveRole,
      departments,
      employees,
    });
  }, [activeCompany, firebaseUser, effectiveRole, departments, employees]);

  const liveInboxItems = useMemo(() => {
    if (!firebaseUser) return [];
    return buildApprovalInboxItems({
      role: effectiveRole,
      uid: firebaseUser.uid,
      memberDepartmentId: activeMember?.departmentId,
      departments,
      employees,
      evaluations,
      tasks,
      kpis,
      checkIns,
      idps: developmentPlans,
      enrollments: trainingEnrollments,
      talentAssessments,
      successionPlans,
    });
  }, [
    firebaseUser,
    effectiveRole,
    activeMember,
    departments,
    employees,
    evaluations,
    tasks,
    kpis,
    checkIns,
    developmentPlans,
    trainingEnrollments,
    talentAssessments,
    successionPlans,
  ]);

  const computed = useMemo(() => {
    return computeManagementBriefingMetrics({
      cadence,
      periodStart,
      periodEnd,
      departmentId: deptId,
      locale,
      departments,
      positions,
      employees,
      evaluations,
      objectives,
      tasks,
      idps: developmentPlans,
      trainingCatalog,
      enrollments: trainingEnrollments,
      talentAssessments,
      successionPlans,
      retentionRecords,
      inboxItems: liveInboxItems,
    });
  }, [
    cadence,
    periodStart,
    periodEnd,
    deptId,
    locale,
    departments,
    positions,
    employees,
    evaluations,
    objectives,
    tasks,
    developmentPlans,
    trainingCatalog,
    trainingEnrollments,
    talentAssessments,
    successionPlans,
    retentionRecords,
    liveInboxItems,
  ]);

  const displayedBriefings = isDemoMode ? demoData?.briefings || [] : managementBriefings;
  const displayedEvents = isDemoMode ? demoData?.workflowEvents || [] : workflowEvents;

  const selectedExisting = displayedBriefings.find((b) => b.id === selectedBriefingId) || null;
  const isLockedApproved = selectedExisting?.status === 'approved';
  const activeSnapshot = selectedExisting ? selectedExisting.metricsSnapshot : computed.snapshot;

  // Initialize draft fields cleanly when metrics or initialDraft update
  useEffect(() => {
    if (initialDraft) {
      setCadence(initialDraft.cadence);
      setSelectedBriefingId(null);
      setDraftTitle(initialDraft.title);
      setDraftNarrative(initialDraft.narrative);
      setAiAssisted(true);
      onClearInitialDraft?.();
      return;
    }
    if (!selectedExisting) {
      setDraftTitle(isAr ? computed.defaultTitleAr : computed.defaultTitle);
      setDraftNarrative(isAr ? computed.defaultNarrativeAr : computed.defaultNarrative);
      setAiAssisted(false);
      setModelUsed(undefined);
    }
  }, [initialDraft, selectedExisting, isAr, computed, onClearInitialDraft]);

  // Load matching reminder config into state when scope or department changes
  useEffect(() => {
    const cfg =
      remScope === 'company_default'
        ? reminderConfigs.find((c) => c.scope === 'company_default')
        : reminderConfigs.find(
            (c) => c.scope === 'department_override' && c.departmentId === remDeptId,
          );
    if (cfg) {
      setRemEnabled(cfg.enabled);
      setRemRules(cfg.rules.length > 0 ? cfg.rules : createDefaultReminderRules());
    } else {
      setRemEnabled(true);
      setRemRules(createDefaultReminderRules());
    }
  }, [remScope, remDeptId, reminderConfigs]);

  const handleCadenceChange = (next: BriefingCadence) => {
    setCadence(next);
    setSelectedBriefingId(null);
    const win = getDefaultWindowForCadence(next);
    setPeriodLabel(win.label);
    setPeriodStart(win.start);
    setPeriodEnd(win.end);
  };

  const handleDraftWithAi = async () => {
    if (!activeCompany || isDemoMode || isLockedApproved) return;
    setDraftingAi(true);
    try {
      const deptName =
        deptId === 'all'
          ? 'All Authorized Departments'
          : activeDepts.find((d) => d.id === deptId)?.name || deptId;
      const res = await generateManagementBriefingNarrativeServer({
        companyId: activeCompany.id,
        cadence,
        periodLabel,
        periodStart,
        periodEnd,
        departmentName: deptName,
        metricsSnapshot: activeSnapshot,
        language: locale,
      });
      setDraftNarrative(res.narrative);
      setAiAssisted(true);
      setModelUsed(res.model);
      toast.success(t.briefings.aiDraftedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate AI narrative.');
    } finally {
      setDraftingAi(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!activeCompany || !firebaseUser || isDemoMode || isLockedApproved) return;
    setSavingDraft(true);
    const actor = {
      uid: firebaseUser.uid,
      actorName: activeMember?.displayName || firebaseUser.email || 'Manager',
      actorRole: effectiveRole,
    };
    const deptName =
      deptId === 'all' ? undefined : activeDepts.find((d) => d.id === deptId)?.name;

    try {
      if (selectedExisting && selectedExisting.status === 'draft') {
        await updateManagementBriefingDraft(
          activeCompany.id,
          selectedExisting.id,
          {
            title: draftTitle,
            titleAr: isAr ? draftTitle : undefined,
            executiveNarrative: draftNarrative,
            executiveNarrativeAr: isAr ? draftNarrative : undefined,
          },
          actor,
        );
      } else {
        const newId = await createManagementBriefingDraft(
          activeCompany.id,
          {
            cadence,
            periodLabel,
            periodStart,
            periodEnd,
            departmentId: deptId === 'all' ? undefined : deptId,
            departmentName: deptName,
            title: draftTitle,
            titleAr: isAr ? draftTitle : undefined,
            executiveNarrative: draftNarrative,
            executiveNarrativeAr: isAr ? draftNarrative : undefined,
            metricsSnapshot: activeSnapshot,
            dataSourcesUsed: computed.dataSourcesUsed,
            aiAssisted,
            modelUsed,
          },
          actor,
        );
        setSelectedBriefingId(newId);
      }
      toast.success(t.briefings.draftSavedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save briefing draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleApproveAndLock = async (briefing: ManagementBriefing) => {
    if (!activeCompany || !firebaseUser || isDemoMode || !isAdmin) return;
    setApprovingId(briefing.id);
    try {
      await approveManagementBriefing(activeCompany.id, briefing, {
        uid: firebaseUser.uid,
        actorName: activeMember?.displayName || firebaseUser.email || 'HR Admin',
        actorRole: effectiveRole,
      });
      toast.success(t.briefings.approvedLockedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve briefing.');
    } finally {
      setApprovingId(null);
    }
  };

  const handleExportExcel = async () => {
    if (!activeCompany) return;
    const exportObj: ManagementBriefing = selectedExisting || {
      id: 'preview',
      companyId: activeCompany.id,
      cadence,
      periodLabel,
      periodStart,
      periodEnd,
      departmentId: deptId === 'all' ? undefined : deptId,
      departmentName:
        deptId === 'all' ? 'All Authorized Departments' : activeDepts.find((d) => d.id === deptId)?.name,
      title: draftTitle,
      executiveNarrative: draftNarrative,
      metricsSnapshot: activeSnapshot,
      dataSourcesUsed: computed.dataSourcesUsed,
      status: 'draft',
      aiAssisted,
      generatedBy: firebaseUser?.uid || '',
      generatedByName: activeMember?.displayName || 'Manager',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await exportManagementBriefingToExcel(activeCompany.name, exportObj, activeCompany.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export blocked by subscription policy.');
    }
  };

  const handleSaveReminderRules = async () => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    if (remScope === 'department_override' && !remDeptId) return;
    setSavingRem(true);
    try {
      const deptName = activeDepts.find((d) => d.id === remDeptId)?.name;
      await saveReminderConfig(
        activeCompany.id,
        {
          scope: remScope,
          departmentId: remScope === 'department_override' ? remDeptId : undefined,
          departmentName: remScope === 'department_override' ? deptName : undefined,
          enabled: remEnabled,
          rules: remRules,
        },
        {
          uid: firebaseUser.uid,
          actorName: activeMember?.displayName || firebaseUser.email || 'Admin',
          actorRole: effectiveRole,
        },
      );
      toast.success(t.briefings.reminders.savedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save reminder rules.');
    } finally {
      setSavingRem(false);
    }
  };

  const handleRunWorkflowCycle = async () => {
    if (!activeCompany || isDemoMode) return;
    setRunningWorkflow(true);
    try {
      const res = await runWorkflowEngineServer({ companyId: activeCompany.id });
      const msg = `${t.briefings.reminders.runCompleteToast} (${res.createdEventsCount} new events, ${res.notificationsDispatchedCount} alerts dispatched, ${res.deduplicatedSkippedCount} deduplicated)`;
      setLastRunSummary(`${msg} — ${res.schedulerNotice}`);
      toast.success(msg);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Workflow execution failed.');
    } finally {
      setRunningWorkflow(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.briefings.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.briefings.subtitle}</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setIsDemoMode(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              !isDemoMode ? 'bg-white text-[#102B46] shadow-sm' : 'text-slate-600 hover:text-[#102B46]'
            }`}
          >
            {t.common.liveTag}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsDemoMode(true);
              setSelectedBriefingId(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDemoMode ? 'bg-white text-[#102B46] shadow-sm' : 'text-slate-600 hover:text-[#102B46]'
            }`}
          >
            {t.common.demoTag}
          </button>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'briefings' | 'reminders')}
      >
        <TabsList className="no-print">
          <TabsTrigger value="briefings">
            <FileBarChart2 className="h-3.5 w-3.5 me-1.5" />
            {t.briefings.tabBriefings}
          </TabsTrigger>
          <TabsTrigger value="reminders">
            <BellRing className="h-3.5 w-3.5 me-1.5" />
            {t.briefings.tabReminders}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MANAGEMENT BRIEFINGS */}
        <TabsContent value="briefings" className="space-y-6">
          {/* Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 md:grid-cols-5 gap-3 no-print">
            <div>
              <Label className="text-xs">{t.briefings.cadenceLabel}</Label>
              <select
                value={cadence}
                onChange={(e) => handleCadenceChange(e.target.value as BriefingCadence)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
              >
                {(['daily', 'weekly', 'monthly', 'quarterly'] as BriefingCadence[]).map((c) => (
                  <option key={c} value={c}>
                    {t.briefings.cadences[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs">{t.briefings.periodLabelField}</Label>
              <Input
                value={periodLabel}
                onChange={(e) => {
                  setSelectedBriefingId(null);
                  setPeriodLabel(e.target.value);
                }}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs">{t.briefings.startDateField}</Label>
              <Input
                type="date"
                value={periodStart}
                onChange={(e) => {
                  setSelectedBriefingId(null);
                  setPeriodStart(e.target.value);
                }}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs">{t.briefings.endDateField}</Label>
              <Input
                type="date"
                value={periodEnd}
                onChange={(e) => {
                  setSelectedBriefingId(null);
                  setPeriodEnd(e.target.value);
                }}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs">{t.briefings.departmentScopeField}</Label>
              <select
                value={deptId}
                onChange={(e) => {
                  setSelectedBriefingId(null);
                  setDeptId(e.target.value);
                }}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
              >
                {!isDeptMgr && <option value="all">{t.copilot.allDepartmentsOption}</option>}
                {activeDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {isAr && d.nameAr ? d.nameAr : d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Printable Briefing Sheet */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 print-report-sheet">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">
                  {activeCompany?.name} ·{' '}
                  {selectedExisting ? selectedExisting.periodLabel : periodLabel}
                </p>
                <h2 className="text-lg font-bold text-[#102B46] mt-0.5">
                  {selectedExisting
                    ? isAr && selectedExisting.titleAr
                      ? selectedExisting.titleAr
                      : selectedExisting.title
                    : draftTitle}
                </h2>
                {isLockedApproved && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#168B74] mt-1">
                    <Lock className="h-3.5 w-3.5" />
                    {t.briefings.lockedImmutableBadge} ({selectedExisting?.approvedByName})
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                {selectedExisting && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedBriefingId(null)}
                    className="whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {t.briefings.computeMetricsBtn}
                  </Button>
                )}
                {!isDemoMode && !isLockedApproved && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={draftingAi}
                    onClick={() => void handleDraftWithAi()}
                    className="whitespace-nowrap shrink-0"
                  >
                    <Bot className="h-3.5 w-3.5 text-[#168B74]" />
                    {draftingAi ? t.briefings.draftingAi : t.briefings.draftAiNarrativeBtn}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="whitespace-nowrap shrink-0"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t.briefings.printPdfBtn}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleExportExcel()}
                  className="whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.briefings.exportExcelBtn}
                </Button>
              </div>
            </div>

            {/* Factual Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.briefings.metrics.completedEvals}</p>
                <p className="text-xl font-bold text-[#102B46] tabular-nums mt-0.5">
                  {activeSnapshot.completedEvaluationsCount}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.briefings.metrics.overdueEvals}</p>
                <p className="text-xl font-bold text-red-700 tabular-nums mt-0.5">
                  {activeSnapshot.overdueEvaluationsCount}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.briefings.metrics.pendingInbox}</p>
                <p className="text-xl font-bold text-[#102B46] tabular-nums mt-0.5">
                  {activeSnapshot.pendingApprovalsCount}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">
                  {t.briefings.metrics.objectiveProgress}
                </p>
                <p className="text-xl font-bold text-[#168B74] tabular-nums mt-0.5">
                  {activeSnapshot.avgObjectiveProgressPercent}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">
                  {t.briefings.metrics.trainingCompletion}
                </p>
                <p className="text-xl font-bold text-[#102B46] tabular-nums mt-0.5">
                  {activeSnapshot.trainingCompletionRatePercent}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">
                  {t.briefings.metrics.competencyCoverage}
                </p>
                <p className="text-xl font-bold text-[#168B74] tabular-nums mt-0.5">
                  {activeSnapshot.competencyCoveragePercent}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.briefings.metrics.turnoverRate}</p>
                <p className="text-xl font-bold text-[#102B46] tabular-nums mt-0.5">
                  {activeSnapshot.organizationTurnoverRate !== null
                    ? `${activeSnapshot.organizationTurnoverRate}%`
                    : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.briefings.metrics.criticalGaps}</p>
                <p className="text-xl font-bold text-amber-700 tabular-nums mt-0.5">
                  {activeSnapshot.criticalPositionsWithoutSuccessor} /{' '}
                  {activeSnapshot.criticalPositionsTotal}
                </p>
              </div>
            </div>

            {/* Editable Narrative & Approval Controls */}
            {isLockedApproved && selectedExisting ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                {isAr && selectedExisting.executiveNarrativeAr
                  ? selectedExisting.executiveNarrativeAr
                  : selectedExisting.executiveNarrative}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="no-print">
                  <Label className="text-xs">{t.briefings.briefingTitleField}</Label>
                  <Input
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    disabled={isDemoMode}
                    className="mt-1 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs no-print">{t.briefings.narrativeField}</Label>
                  <textarea
                    value={draftNarrative}
                    onChange={(e) => setDraftNarrative(e.target.value)}
                    disabled={isDemoMode}
                    rows={7}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  />
                </div>

                {!isDemoMode && (
                  <div className="flex flex-wrap items-center justify-end gap-2 no-print">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={savingDraft}
                      onClick={() => void handleSaveDraft()}
                      className="whitespace-nowrap shrink-0"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingDraft ? t.common.saving : t.briefings.saveDraftBtn}
                    </Button>

                    {selectedExisting && selectedExisting.status === 'draft' && isAdmin && (
                      <Button
                        variant="accent"
                        size="sm"
                        disabled={approvingId === selectedExisting.id}
                        onClick={() => void handleApproveAndLock(selectedExisting)}
                        className="whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.briefings.approveLockBtn}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Attention Areas */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-[#102B46]">
                {t.briefings.attentionAreasTitle}
              </p>
              {activeSnapshot.attentionAreas.length === 0 ? (
                <p className="text-xs text-slate-500">{t.briefings.noAttentionAreas}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeSnapshot.attentionAreas.map((area, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 p-3 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#102B46]">
                          {isAr ? area.titleAr : area.title}
                        </p>
                        <p className="text-slate-600">{isAr ? area.detailAr : area.detail}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onNavigateToModule(area.targetModule)}
                        className="h-7 px-2 text-[11px] no-print whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {t.notifications.openRecord}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Saved Briefings Archive */}
          <Card className="no-print">
            <CardContent className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#102B46]">{t.briefings.historyTitle}</h3>
              {displayedBriefings.length === 0 ? (
                <p className="text-xs text-slate-500">{t.briefings.historyEmpty}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {displayedBriefings.map((b) => (
                    <div
                      key={b.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-[#102B46]">
                            {t.briefings.cadences[b.cadence]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{b.periodLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              b.status === 'approved'
                                ? 'text-[#168B74] font-semibold'
                                : 'text-amber-700 font-medium'
                            }
                          >
                            {b.status === 'approved' ? t.common.approved : t.common.draft}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#102B46]">
                          {isAr && b.titleAr ? b.titleAr : b.title}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedBriefingId(b.id);
                            setDraftTitle(isAr && b.titleAr ? b.titleAr : b.title);
                            setDraftNarrative(
                              isAr && b.executiveNarrativeAr
                                ? b.executiveNarrativeAr
                                : b.executiveNarrative,
                            );
                          }}
                          className="whitespace-nowrap shrink-0"
                        >
                          {t.common.view}
                        </Button>
                        {b.status === 'draft' && isAdmin && !b.isDemo && (
                          <Button
                            variant="accent"
                            size="sm"
                            disabled={approvingId === b.id}
                            onClick={() => void handleApproveAndLock(b)}
                            className="whitespace-nowrap shrink-0"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            {t.briefings.approveLockBtn}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: AUTOMATED REMINDERS & WORKFLOW ENGINE LOGS */}
        <TabsContent value="reminders" className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-[#102B46] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-slate-600">
              <p className="font-semibold text-[#102B46]">
                {t.briefings.reminders.schedulerHonestNoticeTitle}
              </p>
              <p>{t.briefings.reminders.schedulerHonestNoticeBody}</p>
              {lastRunSummary && (
                <p className="text-[#168B74] font-medium pt-1">{lastRunSummary}</p>
              )}
            </div>
          </div>

          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#102B46]">
                    {t.briefings.reminders.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.briefings.reminders.subtitle}
                  </p>
                </div>

                {!isDemoMode && (
                  <Button
                    variant="accent"
                    size="sm"
                    disabled={runningWorkflow}
                    onClick={() => void handleRunWorkflowCycle()}
                    className="whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {runningWorkflow
                      ? t.briefings.reminders.runningBtn
                      : t.briefings.reminders.runNowBtn}
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <div>
                  <Label className="text-xs">{t.briefings.reminders.scopeLabel}</Label>
                  <select
                    value={remScope}
                    onChange={(e) =>
                      setRemScope(e.target.value as 'company_default' | 'department_override')
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {isAdmin && (
                      <option value="company_default">
                        {t.briefings.reminders.companyDefaultScope}
                      </option>
                    )}
                    <option value="department_override">
                      {t.briefings.reminders.departmentOverrideScope}
                    </option>
                  </select>
                </div>

                {remScope === 'department_override' && (
                  <div>
                    <Label className="text-xs">{t.briefings.departmentScopeField}</Label>
                    <select
                      value={remDeptId}
                      onChange={(e) => setRemDeptId(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      {activeDepts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {isAr && d.nameAr ? d.nameAr : d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 self-end">
                  <span className="text-xs font-medium text-[#102B46]">
                    {t.briefings.reminders.masterToggleLabel}
                  </span>
                  <Switch checked={remEnabled} onCheckedChange={setRemEnabled} />
                </div>
              </div>

              <div className="divide-y divide-slate-100 border rounded-xl border-slate-200">
                {remRules.map((rule, idx) => (
                  <div
                    key={rule.category}
                    className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(checked) => {
                          setRemRules((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, enabled: checked } : r)),
                          );
                        }}
                      />
                      <span className="font-medium text-[#102B46]">
                        {t.briefings.reminders.categories[rule.category]}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500">{t.briefings.reminders.leadDaysLabel}:</span>
                        <Input
                          type="number"
                          min={0}
                          max={365}
                          value={rule.leadDays}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(365, Number(e.target.value) || 0));
                            setRemRules((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, leadDays: val } : r)),
                            );
                          }}
                          className="h-8 w-20 text-xs tabular-nums"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500">{t.briefings.reminders.priorityLabel}:</span>
                        <select
                          value={rule.priority}
                          onChange={(e) => {
                            const p = e.target.value as NotificationPriority;
                            setRemRules((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, priority: p } : r)),
                            );
                          }}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                        >
                          {(['low', 'medium', 'high', 'urgent'] as NotificationPriority[]).map(
                            (p) => (
                              <option key={p} value={p}>
                                {t.notifications.priorities[p]}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!isDemoMode && (
                <div className="flex justify-end">
                  <Button
                    variant="accent"
                    size="sm"
                    disabled={savingRem}
                    onClick={() => void handleSaveReminderRules()}
                    className="whitespace-nowrap shrink-0"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingRem ? t.common.saving : t.briefings.reminders.saveConfigBtn}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Workflow Events Log */}
          <Card>
            <CardContent className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#102B46]">
                {t.briefings.reminders.workflowLogTitle}
              </h3>
              {displayedEvents.length === 0 ? (
                <p className="text-xs text-slate-500">{t.briefings.reminders.workflowLogEmpty}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {displayedEvents.slice(0, 40).map((evt) => (
                    <div
                      key={evt.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-slate-500">
                          <span className="font-mono">{evt.eventType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{t.notifications.priorities[evt.priority]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{evt.triggerDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#168B74] font-medium">{evt.status}</span>
                        </div>
                        <p className="font-semibold text-[#102B46]">
                          {isAr && evt.titleAr ? evt.titleAr : evt.title}
                        </p>
                        <p className="text-slate-600">
                          {isAr && evt.summaryAr ? evt.summaryAr : evt.summary}
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onNavigateToModule(evt.targetModule)}
                        className="whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {t.notifications.openRecord}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
