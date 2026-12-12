import React, { useState } from 'react';
import { CheckCircle2, ClipboardList, Sparkles, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createDevelopmentPlan,
  generateIdpProposalServer,
  reviewDevelopmentPlan,
  updateDevelopmentPlanProgressEmployee,
} from '@/src/services/learningDevelopmentService';
import type {
  Employee,
  IdpActivityItem,
  IndividualDevelopmentPlan,
  SkillsGapAnalysis,
  TrainingCatalogCourse,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface DevelopmentPlansTabProps {
  employees: Employee[];
  skillsGaps: SkillsGapAnalysis[];
  plans: IndividualDevelopmentPlan[];
  catalogCourses: TrainingCatalogCourse[];
  canManage: boolean;
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
}

export function DevelopmentPlansTab({
  employees,
  skillsGaps,
  plans,
  catalogCourses,
  canManage,
  isDemoMode,
  onRefresh,
}: DevelopmentPlansTabProps) {
  const { activeCompany, firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [selectedGapId, setSelectedGapId] = useState('');
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  );
  const [generating, setGenerating] = useState(false);
  const [managerCommentsMap, setManagerCommentsMap] = useState<Record<string, string>>({});
  const [empAckNoteMap, setEmpAckNoteMap] = useState<Record<string, string>>({});
  const [empEvidenceMap, setEmpEvidenceMap] = useState<Record<string, string>>({});
  const [localActivitiesMap, setLocalActivitiesMap] = useState<Record<string, IdpActivityItem[]>>({});

  const empMap = new Map(employees.map((e) => [e.id, e]));
  const courseMap = new Map(catalogCourses.map((c) => [c.id, c]));

  const empGaps = skillsGaps.filter((g) => g.employeeId === selectedEmpId);

  const handleGenerateAiIdp = async () => {
    if (!activeCompany || !firebaseUser || !selectedEmpId || isDemoMode) return;
    const emp = empMap.get(selectedEmpId);
    if (!emp) return;

    setGenerating(true);
    try {
      const res = await generateIdpProposalServer(activeCompany.id, selectedEmpId, locale, {
        skillsGapId: selectedGapId || undefined,
        targetCompletionDate: targetDate,
      });

      await createDevelopmentPlan(
        activeCompany.id,
        emp,
        {
          positionTitle: res.positionTitle,
          skillsGapId: selectedGapId || undefined,
          title: res.draft.title,
          titleAr: res.draft.titleAr,
          developmentObjectives: res.draft.developmentObjectives,
          identifiedSkillGaps: res.draft.identifiedSkillGaps,
          desiredCompetencyLevel: res.draft.desiredCompetencyLevel,
          activities: res.draft.activities,
          targetCompletionDate: targetDate,
          reviewDates: res.draft.reviewDates,
          successCriteria: res.draft.successCriteria,
          aiGenerated: true,
          managerName: firebaseUser.displayName || 'Manager',
          approvalStatus: 'pending_approval',
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Manager',
          actorRole: effectiveRole,
        },
      );

      toast.success(
        isAr
          ? 'تم إنشاء مسودة خطة التطوير وتقديمها لاعتماد المدير.'
          : 'AI IDP draft created and queued for manager approval.',
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate IDP.');
    } finally {
      setGenerating(false);
    }
  };

  const handleManagerDecision = async (
    plan: IndividualDevelopmentPlan,
    decision: 'approved' | 'changes_requested' | 'completed',
  ) => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    try {
      await reviewDevelopmentPlan(
        activeCompany.id,
        plan,
        decision,
        managerCommentsMap[plan.id] ?? plan.managerComments ?? '',
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Manager',
          actorRole: effectiveRole,
        },
      );
      toast.success(isAr ? 'تم تحديث حالة خطة التطوير.' : 'IDP status updated.');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update IDP status.');
    }
  };

  const handleEmployeeProgressSave = async (
    plan: IndividualDevelopmentPlan,
    acknowledge: boolean,
  ) => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const activities = localActivitiesMap[plan.id] || plan.activities;
    try {
      await updateDevelopmentPlanProgressEmployee(
        activeCompany.id,
        plan,
        {
          activities,
          supportingEvidenceNotes:
            empEvidenceMap[plan.id] ?? plan.supportingEvidenceNotes ?? '',
          acknowledge,
          employeeAcknowledgmentNote:
            empAckNoteMap[plan.id] ?? plan.employeeAcknowledgmentNote ?? '',
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Employee',
          actorRole: effectiveRole,
        },
      );
      toast.success(
        acknowledge
          ? isAr
            ? 'تم تأكيد الاطلاع وحفظ التقدم.'
            : 'Plan acknowledged and progress saved.'
          : isAr
            ? 'تم حفظ تقدم خطة التطوير.'
            : 'IDP progress saved.',
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save progress.');
    }
  };

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#102B46]">
                {t.learningDev.idp.generateAiBtn}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.learningDev.idp.humanReviewNotice}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <select
              value={selectedEmpId}
              onChange={(e) => {
                setSelectedEmpId(e.target.value);
                setSelectedGapId('');
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {isAr && e.fullNameAr ? e.fullNameAr : e.fullName}
                </option>
              ))}
            </select>

            <select
              value={selectedGapId}
              onChange={(e) => setSelectedGapId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
            >
              <option value="">{t.learningDev.idp.linkedGapLabel}</option>
              {empGaps.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.positionTitle} ({(g.improvementSkills || []).slice(0, 2).join(', ')})
                </option>
              ))}
            </select>

            <Input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-9 text-xs"
            />

            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={generating || !selectedEmpId || isDemoMode}
              onClick={() => void handleGenerateAiIdp()}
              className="h-9 text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {generating ? t.learningDev.idp.generating : t.learningDev.idp.generateAiBtn}
            </Button>
          </div>
        </div>
      )}

      {plans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          {t.learningDev.idp.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => {
            const emp = empMap.get(plan.employeeId);
            const isLinkedEmployee = Boolean(
              firebaseUser && plan.linkedEmployeeUserId === firebaseUser.uid,
            );
            const canEmployeeUpdate =
              isLinkedEmployee &&
              (plan.approvalStatus === 'approved' || plan.approvalStatus === 'completed') &&
              !isDemoMode;
            const activities = localActivitiesMap[plan.id] || plan.activities || [];

            return (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-[#168B74]" />
                      <h4 className="text-base font-bold text-[#102B46]">
                        {isAr && plan.titleAr ? plan.titleAr : plan.title}
                      </h4>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[#102B46]">
                        {t.learningDev.idp.statuses[plan.approvalStatus]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {emp
                        ? isAr && emp.fullNameAr
                          ? emp.fullNameAr
                          : emp.fullName
                        : plan.employeeId}{' '}
                      · {plan.positionTitle} · {t.learningDev.idp.targetDateLabel}:{' '}
                      <span className="tabular-nums font-medium">{plan.targetCompletionDate}</span>
                    </p>
                  </div>

                  <div className="text-end">
                    <span className="text-lg font-bold text-[#168B74] tabular-nums">
                      {plan.progressPercent}%
                    </span>
                    {plan.acknowledgedAt && (
                      <div className="flex items-center gap-1 text-[11px] text-emerald-700 mt-0.5">
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{t.learningDev.idp.acknowledgedBadge}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#168B74] transition-all"
                    style={{ width: `${plan.progressPercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 space-y-1">
                    <p className="font-semibold text-[#102B46]">{t.learningDev.idp.objectives}</p>
                    <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                      {plan.developmentObjectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 space-y-1">
                    <p className="font-semibold text-[#102B46]">
                      {t.learningDev.idp.desiredLevel}: {plan.desiredCompetencyLevel}
                    </p>
                    <p className="text-slate-600">
                      <span className="font-medium">{t.learningDev.idp.successCriteria}:</span>{' '}
                      {plan.successCriteria}
                    </p>
                    {plan.identifiedSkillGaps.length > 0 && (
                      <p className="text-slate-600">
                        <span className="font-medium">{t.learningDev.idp.skillGaps}:</span>{' '}
                        {plan.identifiedSkillGaps.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Activities */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#102B46]">
                    {t.learningDev.idp.activities}
                  </p>
                  {activities.map((act, idx) => {
                    const linkedCourse = act.catalogCourseId
                      ? courseMap.get(act.catalogCourseId)
                      : undefined;
                    return (
                      <div
                        key={act.id || idx}
                        className="rounded-lg border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 flex-1 min-w-[220px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#102B46]">{act.title}</span>
                            <span className="text-[11px] text-slate-500">
                              ({t.learningDev.catalog.methods[act.type] || act.type})
                            </span>
                            {act.verifiedCourse && linkedCourse ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                                <CheckCircle2 className="h-3 w-3" />
                                {t.learningDev.idp.verifiedCourseBadge}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500">
                                {t.learningDev.idp.internalCustomBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600">
                            {act.targetSkill} · {act.estimatedDuration} · Due{' '}
                            <span className="tabular-nums">{act.suggestedCompletionDate}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">{act.successMeasurement}</p>
                        </div>

                        {canEmployeeUpdate ? (
                          <select
                            value={act.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as IdpActivityItem['status'];
                              const nextList = activities.map((a, i) =>
                                i === idx ? { ...a, status: nextStatus } : a,
                              );
                              setLocalActivitiesMap((prev) => ({ ...prev, [plan.id]: nextList }));
                            }}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                          >
                            <option value="planned">
                              {t.learningDev.idp.activityStatuses.planned}
                            </option>
                            <option value="in_progress">
                              {t.learningDev.idp.activityStatuses.in_progress}
                            </option>
                            <option value="completed">
                              {t.learningDev.idp.activityStatuses.completed}
                            </option>
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-slate-700">
                            {t.learningDev.idp.activityStatuses[act.status]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Employee Acknowledgment & Progress Controls */}
                {canEmployeeUpdate && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <Input
                        value={empEvidenceMap[plan.id] ?? plan.supportingEvidenceNotes ?? ''}
                        onChange={(e) =>
                          setEmpEvidenceMap((prev) => ({ ...prev, [plan.id]: e.target.value }))
                        }
                        placeholder={t.learningDev.idp.evidenceNotes}
                        className="h-8 text-xs bg-white"
                      />
                      {!plan.acknowledgedAt && (
                        <Input
                          value={empAckNoteMap[plan.id] ?? ''}
                          onChange={(e) =>
                            setEmpAckNoteMap((prev) => ({ ...prev, [plan.id]: e.target.value }))
                          }
                          placeholder={t.learningDev.idp.acknowledgeNote}
                          className="h-8 text-xs bg-white"
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!plan.acknowledgedAt && (
                        <Button
                          type="button"
                          variant="accent"
                          size="sm"
                          onClick={() => void handleEmployeeProgressSave(plan, true)}
                          className="h-8 text-xs"
                        >
                          {t.learningDev.idp.acknowledgeBtn}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleEmployeeProgressSave(plan, false)}
                        className="h-8 text-xs bg-white"
                      >
                        {t.learningDev.idp.updateProgressBtn}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Manager Review & Approval Controls */}
                {canManage && !isDemoMode && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <Input
                      value={managerCommentsMap[plan.id] ?? plan.managerComments ?? ''}
                      onChange={(e) =>
                        setManagerCommentsMap((prev) => ({ ...prev, [plan.id]: e.target.value }))
                      }
                      placeholder={t.learningDev.idp.managerComments}
                      className="h-8 text-xs flex-1 min-w-[200px]"
                    />
                    {plan.approvalStatus !== 'approved' && plan.approvalStatus !== 'completed' && (
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={() => void handleManagerDecision(plan, 'approved')}
                        className="h-8 text-xs"
                      >
                        {t.learningDev.idp.approveBtn}
                      </Button>
                    )}
                    {plan.approvalStatus === 'pending_approval' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleManagerDecision(plan, 'changes_requested')}
                        className="h-8 text-xs"
                      >
                        {t.learningDev.idp.requestChangesBtn}
                      </Button>
                    )}
                    {plan.approvalStatus === 'approved' && (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => void handleManagerDecision(plan, 'completed')}
                        className="h-8 text-xs"
                      >
                        {t.learningDev.idp.markCompleteBtn}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
