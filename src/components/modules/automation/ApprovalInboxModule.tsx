import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, Inbox, RotateCcw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  acknowledgeDevelopmentPlanEmployee,
  markSuccessionPlanReviewed,
} from '@/src/services/automationService';
import {
  acknowledgeCheckInByEmployee,
  reviewKpiMeasurementByManager,
  reviewTaskByManager,
} from '@/src/services/continuousPerformanceService';
import {
  approveEvaluation,
  getManagerAssessment,
  returnEvaluationForRevision,
} from '@/src/services/evaluationService';
import {
  reviewDevelopmentPlan,
  verifyTrainingCertificate,
} from '@/src/services/learningDevelopmentService';
import { reviewTalentAssessmentHr } from '@/src/services/talentIntelligenceService';
import type {
  ApprovalInboxItem,
  ApprovalInboxItemType,
  Department,
  Employee,
  EmployeeEvaluation,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  ManagerCheckIn,
  NavModuleId,
  NotificationPriority,
  ObjectiveTask,
  SuccessionPlan,
  TalentAssessment,
  TrainingEnrollment,
} from '@/src/types/domain';
import { buildApprovalInboxItems, buildDemoPhase35Data } from '@/src/utils/workflowEngine';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';

interface ApprovalInboxModuleProps {
  departments: Department[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingEnrollments: TrainingEnrollment[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  loading: boolean;
  onNavigateToModule: (moduleId: NavModuleId) => void;
  onRefresh: () => void | Promise<void>;
}

const PRIORITY_CLASS: Record<NotificationPriority, string> = {
  urgent: 'text-red-700 font-semibold',
  high: 'text-amber-700 font-semibold',
  medium: 'text-[#102B46] font-medium',
  low: 'text-slate-500 font-medium',
};

export function ApprovalInboxModule({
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
  loading,
  onNavigateToModule,
  onRefresh,
}: ApprovalInboxModuleProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { locale, t } = useLocale();
  const isAr = locale === 'ar';

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | ApprovalInboxItemType>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | NotificationPriority>('all');
  const [commentsByItem, setCommentsByItem] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const liveItems = useMemo(() => {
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

  const demoItems = useMemo(() => {
    if (!activeCompany || !firebaseUser) return [];
    return buildDemoPhase35Data({
      companyId: activeCompany.id,
      uid: firebaseUser.uid,
      role: effectiveRole,
      departments,
      employees,
    }).inboxItems;
  }, [activeCompany, firebaseUser, effectiveRole, departments, employees]);

  const sourceItems = isDemoMode ? demoItems : liveItems;

  const filteredItems = useMemo(() => {
    return sourceItems.filter((item) => {
      if (typeFilter !== 'all' && item.itemType !== typeFilter) return false;
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
      return true;
    });
  }, [sourceItems, typeFilter, priorityFilter]);

  const overdueCount = sourceItems.filter((i) => i.isOverdue).length;
  const highPriorityCount = sourceItems.filter(
    (i) => i.priority === 'high' || i.priority === 'urgent',
  ).length;

  const handleAction = async (
    item: ApprovalInboxItem,
    decision: 'approve' | 'return' | 'reject',
  ) => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const actorName = activeMember?.displayName || firebaseUser.email || 'User';
    const note = (commentsByItem[item.id] || '').trim();

    setBusyId(item.id);
    try {
      if (item.entityType === 'evaluation' && item.itemType === 'evaluation_hr_approval') {
        const ev = evaluations.find((e) => e.id === item.entityId);
        if (!ev) throw new Error('Evaluation record not found.');
        if (decision === 'approve') {
          await approveEvaluation(activeCompany.id, ev, firebaseUser.uid, actorName, effectiveRole);
          toast.success(t.inbox.approvedToast);
        } else {
          const existingMgr = await getManagerAssessment(activeCompany.id, ev.id);
          await returnEvaluationForRevision(
            activeCompany.id,
            ev,
            firebaseUser.uid,
            actorName,
            effectiveRole,
            note || (isAr ? 'مطلوب مراجعة وتحديث التقييم' : 'Returned via HR Approval Inbox for review.'),
            existingMgr?.items || [],
          );
          toast.success(t.inbox.returnedToast);
        }
      } else if (item.entityType === 'developmentPlan') {
        const plan = developmentPlans.find((p) => p.id === item.entityId);
        if (!plan) throw new Error('Development plan not found.');
        if (item.itemType === 'employee_acknowledgment') {
          await acknowledgeDevelopmentPlanEmployee(activeCompany.id, plan, note, {
            uid: firebaseUser.uid,
            actorName,
            actorRole: effectiveRole,
          });
          toast.success(t.inbox.acknowledgedToast);
        } else {
          await reviewDevelopmentPlan(
            activeCompany.id,
            plan,
            decision === 'approve' ? 'approved' : 'changes_requested',
            note,
            { uid: firebaseUser.uid, actorName, actorRole: effectiveRole },
          );
          toast.success(decision === 'approve' ? t.inbox.approvedToast : t.inbox.returnedToast);
        }
      } else if (item.entityType === 'trainingEnrollment') {
        const enr = trainingEnrollments.find((e) => e.id === item.entityId);
        if (!enr) throw new Error('Training enrollment not found.');
        await verifyTrainingCertificate(
          activeCompany.id,
          enr,
          decision === 'approve' ? 'verified' : 'rejected',
          note,
          { uid: firebaseUser.uid, actorName, actorRole: effectiveRole },
        );
        toast.success(decision === 'approve' ? t.inbox.approvedToast : t.inbox.rejectedToast);
      } else if (item.entityType === 'objectiveTask') {
        const task = tasks.find((tk) => tk.id === item.entityId);
        if (!task) throw new Error('Task not found.');
        await reviewTaskByManager(
          activeCompany.id,
          task,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          decision === 'approve' ? 'approved' : 'changes_requested',
          note,
        );
        toast.success(decision === 'approve' ? t.inbox.approvedToast : t.inbox.returnedToast);
      } else if (item.entityType === 'kpiMeasurement') {
        const kpi = kpis.find((k) => k.id === item.entityId);
        if (!kpi) throw new Error('KPI record not found.');
        await reviewKpiMeasurementByManager(
          activeCompany.id,
          kpi,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          decision === 'approve' ? 'approved' : 'invalid',
          note,
        );
        toast.success(decision === 'approve' ? t.inbox.approvedToast : t.inbox.rejectedToast);
      } else if (item.entityType === 'checkIn') {
        const ci = checkIns.find((c) => c.id === item.entityId);
        if (!ci) throw new Error('Check-in record not found.');
        await acknowledgeCheckInByEmployee(
          activeCompany.id,
          ci,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          note || 'Acknowledged',
        );
        toast.success(t.inbox.acknowledgedToast);
      } else if (item.entityType === 'talentAssessment') {
        const ass = talentAssessments.find((a) => a.id === item.entityId);
        if (!ass) throw new Error('Talent assessment not found.');
        await reviewTalentAssessmentHr(
          activeCompany.id,
          ass,
          decision === 'approve' ? 'hr_approved' : 'rejected',
          note,
          { uid: firebaseUser.uid, actorName, actorRole: effectiveRole },
        );
        toast.success(decision === 'approve' ? t.inbox.approvedToast : t.inbox.rejectedToast);
      } else if (item.entityType === 'successionPlan') {
        const sp = successionPlans.find((s) => s.id === item.entityId);
        if (!sp) throw new Error('Succession plan not found.');
        await markSuccessionPlanReviewed(activeCompany.id, sp, {
          uid: firebaseUser.uid,
          actorName,
          actorRole: effectiveRole,
        });
        toast.success(t.inbox.reviewedToast);
      }

      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Workflow action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.inbox.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.inbox.subtitle}</p>
        </div>

        {/* Live vs Demo Switch */}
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
            onClick={() => setIsDemoMode(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDemoMode ? 'bg-white text-[#102B46] shadow-sm' : 'text-slate-600 hover:text-[#102B46]'
            }`}
          >
            {t.common.demoTag}
          </button>
        </div>
      </div>

      {isDemoMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <strong>{t.common.demoTag}:</strong> {t.inbox.demoReadonlyHint}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">{t.inbox.totalPending}</p>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums mt-1">
              {sourceItems.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">{t.inbox.overdueItems}</p>
            <p className="text-2xl font-bold text-red-700 tabular-nums mt-1">{overdueCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">{t.inbox.highPriorityItems}</p>
            <p className="text-2xl font-bold text-[#168B74] tabular-nums mt-1">
              {highPriorityCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | ApprovalInboxItemType)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
        >
          <option value="all">{t.inbox.allTypesFilter}</option>
          {(Object.keys(t.inbox.types) as ApprovalInboxItemType[]).map((key) => (
            <option key={key} value={key}>
              {t.inbox.types[key]}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | NotificationPriority)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
        >
          <option value="all">{t.inbox.allPrioritiesFilter}</option>
          {(['urgent', 'high', 'medium', 'low'] as NotificationPriority[]).map((p) => (
            <option key={p} value={p}>
              {t.notifications.priorities[p]}
            </option>
          ))}
        </select>

        <span className="ms-auto text-xs text-slate-500 tabular-nums">
          {filteredItems.length} / {sourceItems.length}
        </span>
      </div>

      {/* Action Items List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.common.loading}</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center">
              <div className="h-11 w-11 rounded-lg bg-slate-100 text-[#102B46] flex items-center justify-center mx-auto mb-3">
                <Inbox className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-[#102B46]">{t.inbox.emptyTitle}</h2>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{t.inbox.emptyDesc}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const title = isAr ? item.titleAr : item.title;
                const subtitle = isAr ? item.subtitleAr : item.subtitle;
                const isBusy = busyId === item.id;
                const supportsInlineDecision =
                  !isDemoMode &&
                  (item.permittedActions.includes('approve') ||
                    item.permittedActions.includes('return') ||
                    item.permittedActions.includes('reject'));

                return (
                  <div key={item.id} className="p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-[#102B46]">
                            {t.inbox.types[item.itemType]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_CLASS[item.priority]}>
                            {t.notifications.priorities[item.priority]}
                          </span>
                          {item.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{item.dueDate}</span>
                            </>
                          )}
                          {item.isOverdue && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-red-700 font-semibold">
                                {isAr ? 'متأخر' : 'Overdue'}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[#102B46]">{title}</h3>
                        <p className="text-xs text-slate-600">{subtitle}</p>
                        {item.requiresFullScoringInModule && (
                          <p className="text-[11px] text-slate-500">{t.inbox.fullReviewHint}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onNavigateToModule(item.targetModule)}
                          className="whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t.inbox.openOriginalBtn}
                        </Button>

                        {supportsInlineDecision && item.permittedActions.includes('approve') && (
                          <Button
                            variant="accent"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleAction(item, 'approve')}
                            className="whitespace-nowrap shrink-0"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {item.itemType === 'employee_acknowledgment'
                              ? t.inbox.acknowledgeBtn
                              : item.itemType === 'succession_review'
                                ? t.inbox.markReviewedBtn
                                : t.inbox.approveBtn}
                          </Button>
                        )}

                        {supportsInlineDecision && item.permittedActions.includes('return') && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleAction(item, 'return')}
                            className="whitespace-nowrap shrink-0"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t.inbox.returnBtn}
                          </Button>
                        )}

                        {supportsInlineDecision && item.permittedActions.includes('reject') && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleAction(item, 'reject')}
                            className="text-red-700 hover:text-red-800 whitespace-nowrap shrink-0"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {t.inbox.rejectBtn}
                          </Button>
                        )}
                      </div>
                    </div>

                    {supportsInlineDecision && item.itemType !== 'succession_review' && (
                      <div className="max-w-xl">
                        <Input
                          value={commentsByItem[item.id] || ''}
                          onChange={(e) =>
                            setCommentsByItem((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder={t.inbox.commentPlaceholder}
                          className="h-8 text-xs"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
