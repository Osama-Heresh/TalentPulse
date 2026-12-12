import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  History,
  Lock,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  approveEvaluation,
  deleteEvaluationEvidence,
  getManagerAssessment,
  getSelfAssessment,
  listEvaluationEvidence,
  listEvaluationHistory,
  returnEvaluationForRevision,
  saveManagerAssessmentDraft,
  saveOrSubmitSelfAssessment,
  submitManagerAssessment,
  uploadEvaluationEvidenceFile,
} from '@/src/services/evaluationService';
import {
  attachContinuousEvidenceToEvaluation,
  retrieveContinuousEvidenceForEvaluation,
} from '@/src/services/continuousPerformanceService';
import { downloadProtectedStorageFile } from '@/src/services/workforceService';
import { calculateEvaluationScorePreview, getStatusToneClasses } from '@/src/utils/evaluationScoring';
import type {
  ContinuousEvidenceBundle,
  EmployeeEvaluation,
  EvaluationEvidenceItem,
  EvaluationHistoryEntry,
  ManagerAssessmentItem,
  SelfAssessmentItem,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';

interface EvaluationWorkspaceDialogProps {
  evaluation: EmployeeEvaluation | null;
  open: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

const parseList = (raw: string) =>
  raw
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);

export function EvaluationWorkspaceDialog({
  evaluation,
  open,
  onClose,
  onUpdated,
}: EvaluationWorkspaceDialogProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('self');

  // Self-Assessment state
  const [selfItems, setSelfItems] = useState<SelfAssessmentItem[]>([]);
  const [selfOverallComments, setSelfOverallComments] = useState('');
  const [selfStatus, setSelfStatus] = useState<'draft' | 'submitted' | 'returned'>('draft');

  // Manager Assessment state
  const [managerItems, setManagerItems] = useState<ManagerAssessmentItem[]>([]);
  const [strengthsText, setStrengthsText] = useState('');
  const [weaknessesText, setWeaknessesText] = useState('');
  const [trainingText, setTrainingText] = useState('');
  const [managerOverallComments, setManagerOverallComments] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [showReturnBox, setShowReturnBox] = useState(false);

  // Evidence & History state
  const [evidenceList, setEvidenceList] = useState<EvaluationEvidenceItem[]>([]);
  const [historyList, setHistoryList] = useState<EvaluationHistoryEntry[]>([]);
  const [evCriterionId, setEvCriterionId] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evFile, setEvFile] = useState<File | null>(null);
  const [uploadingEv, setUploadingEv] = useState(false);

  // Phase 3.2 Continuous Performance Evidence state
  const [continuousBundle, setContinuousBundle] = useState<ContinuousEvidenceBundle | null>(null);
  const [loadingContinuous, setLoadingContinuous] = useState(false);
  const [selectedSourceKeys, setSelectedSourceKeys] = useState<string[]>([]);
  const [attachCriterionId, setAttachCriterionId] = useState('');
  const [attachingContinuous, setAttachingContinuous] = useState(false);

  const isAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const isLeadership = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );
  const isLinkedEmployee = Boolean(
    evaluation?.linkedEmployeeUserId &&
      firebaseUser?.uid &&
      evaluation.linkedEmployeeUserId === firebaseUser.uid,
  );

  const canEditSelf = Boolean(
    evaluation &&
      !evaluation.isDemo &&
      isLinkedEmployee &&
      ['not_started', 'in_progress', 'returned_for_revision'].includes(evaluation.status) &&
      selfStatus !== 'submitted',
  );

  const canEvaluateManager = Boolean(
    evaluation &&
      !evaluation.isDemo &&
      isLeadership &&
      (!isLinkedEmployee || isAdmin) &&
      !['approved', 'closed'].includes(evaluation.status),
  );

  const canApproveFinal = Boolean(
    evaluation &&
      !evaluation.isDemo &&
      evaluation.status === 'manager_submitted' &&
      (!isLinkedEmployee || isAdmin) &&
      (isAdmin ||
        (evaluation.snapshot.approvalWorkflow === 'manager_only' &&
          ['dept_manager', 'hr_manager', 'company_owner', 'super_admin'].includes(effectiveRole))),
  );

  useEffect(() => {
    if (!open || !evaluation || !activeCompany) return;

    const criteria = evaluation.snapshot.criteria || [];
    setEvCriterionId(criteria[0]?.id || '');
    setAttachCriterionId(criteria[0]?.id || '');
    setContinuousBundle(null);
    setSelectedSourceKeys([]);
    setShowReturnBox(false);
    setReturnReason('');

    if (evaluation.isDemo) {
      setSelfItems([]);
      setManagerItems([]);
      setEvidenceList([]);
      setHistoryList([]);
      setActiveTab('self');
      return;
    }

    setActiveTab(isLeadership && !isLinkedEmployee ? 'manager' : 'self');
    setLoadingDetails(true);

    const loadAll = async () => {
      try {
        const [selfDoc, evList, histList] = await Promise.all([
          getSelfAssessment(activeCompany.id, evaluation.id),
          listEvaluationEvidence(activeCompany.id, evaluation.id),
          listEvaluationHistory(activeCompany.id, evaluation.id),
        ]);

        let mgrDoc = null;
        if (
          isLeadership ||
          ['returned_for_revision', 'manager_submitted', 'approved', 'closed'].includes(evaluation.status)
        ) {
          mgrDoc = await getManagerAssessment(activeCompany.id, evaluation.id).catch(() => null);
        }

        const initialSelf: SelfAssessmentItem[] = criteria.map((c) => {
          const existing = selfDoc?.items?.find((i) => i.criterionId === c.id);
          return (
            existing || {
              criterionId: c.id,
              achievementSummary: '',
              completionPercent: 0,
              employeeComment: '',
            }
          );
        });
        setSelfItems(initialSelf);
        setSelfOverallComments(selfDoc?.overallComments || '');
        setSelfStatus(selfDoc?.status || 'draft');

        const initialMgr: ManagerAssessmentItem[] = criteria.map((c) => {
          const existing = mgrDoc?.items?.find((i) => i.criterionId === c.id);
          return (
            existing || {
              criterionId: c.id,
              score: null,
              managerComment: '',
              evidenceSummary: '',
            }
          );
        });
        setManagerItems(initialMgr);
        setStrengthsText((mgrDoc?.strengths || []).join(', '));
        setWeaknessesText((mgrDoc?.weaknesses || []).join(', '));
        setTrainingText((mgrDoc?.trainingRecommendations || []).join(', '));
        setManagerOverallComments(mgrDoc?.overallComments || '');
        setEvidenceList(evList);
        setHistoryList(histList);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to load evaluation details.');
      } finally {
        setLoadingDetails(false);
      }
    };

    void loadAll();
  }, [open, evaluation, activeCompany, isLeadership, isLinkedEmployee]);

  const liveScorePreview = useMemo(() => {
    if (!evaluation) return null;
    return calculateEvaluationScorePreview(evaluation.snapshot, managerItems, evidenceList);
  }, [evaluation, managerItems, evidenceList]);

  if (!evaluation) return null;

  const actorName = activeMember?.displayName || firebaseUser?.displayName || 'User';

  const handleSelfAction = async (submitFinal: boolean) => {
    if (!activeCompany || !firebaseUser || evaluation.isDemo) return;
    setSubmitting(true);
    try {
      await saveOrSubmitSelfAssessment(
        activeCompany.id,
        evaluation,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        selfItems,
        selfOverallComments,
        submitFinal,
      );
      toast.success(submitFinal ? t.evaluations.submitSelfBtn : t.evaluations.saveDraft);
      if (submitFinal) setSelfStatus('submitted');
      await onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save self-assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManagerDraft = async () => {
    if (!activeCompany || !firebaseUser || evaluation.isDemo) return;
    setSubmitting(true);
    try {
      await saveManagerAssessmentDraft(
        activeCompany.id,
        evaluation,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          items: managerItems,
          strengths: parseList(strengthsText),
          weaknesses: parseList(weaknessesText),
          trainingRecommendations: parseList(trainingText),
          overallComments: managerOverallComments,
        },
      );
      toast.success(t.evaluations.saveDraft);
      const hist = await listEvaluationHistory(activeCompany.id, evaluation.id);
      setHistoryList(hist);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManagerSubmit = async () => {
    if (!activeCompany || !firebaseUser || evaluation.isDemo) return;
    setSubmitting(true);
    try {
      const scoreRes = await submitManagerAssessment(
        activeCompany.id,
        evaluation,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          items: managerItems,
          strengths: parseList(strengthsText),
          weaknesses: parseList(weaknessesText),
          trainingRecommendations: parseList(trainingText),
          overallComments: managerOverallComments,
        },
      );
      toast.success(`Evaluation submitted (${scoreRes.calculatedScore} — ${scoreRes.gradeLabel || ''})`);
      await onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot submit manager evaluation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnRevision = async () => {
    if (!activeCompany || !firebaseUser || evaluation.isDemo) return;
    setSubmitting(true);
    try {
      await returnEvaluationForRevision(
        activeCompany.id,
        evaluation,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        returnReason,
        managerItems,
      );
      toast.success(t.evaluations.returnRevisionBtn);
      await onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to return evaluation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveFinal = async () => {
    if (!activeCompany || !firebaseUser || evaluation.isDemo) return;
    setSubmitting(true);
    try {
      await approveEvaluation(
        activeCompany.id,
        evaluation,
        firebaseUser.uid,
        actorName,
        effectiveRole,
      );
      toast.success(t.evaluations.approveEvalBtn);
      await onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval blocked.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !evFile || !evCriterionId || evaluation.isDemo) return;
    if (evFile.size > 8 * 1024 * 1024) {
      toast.error(t.employees.docSizeError);
      return;
    }
    setUploadingEv(true);
    try {
      const roleTag = isAdmin ? 'hr' : isLeadership ? 'manager' : 'employee';
      const item = await uploadEvaluationEvidenceFile(
        activeCompany.id,
        evaluation.id,
        evCriterionId,
        evTitle || evFile.name,
        evNotes,
        evFile,
        roleTag,
        actorName,
        effectiveRole,
      );
      setEvidenceList((prev) => [item, ...prev]);
      setEvTitle('');
      setEvNotes('');
      setEvFile(null);
      toast.success(t.employees.docUploadedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Evidence upload failed.');
    } finally {
      setUploadingEv(false);
    }
  };

  const isHistoricalReadOnly = Boolean(
    evaluation.isDemo || ['manager_submitted', 'approved', 'closed'].includes(evaluation.status),
  );

  const handleLoadContinuousEvidence = async () => {
    if (!activeCompany || evaluation.isDemo) return;
    setLoadingContinuous(true);
    try {
      const bundle = await retrieveContinuousEvidenceForEvaluation(activeCompany.id, evaluation.id);
      setContinuousBundle(bundle);
      setSelectedSourceKeys([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to retrieve continuous evidence.');
    } finally {
      setLoadingContinuous(false);
    }
  };

  const handleAttachSelectedContinuous = async () => {
    if (!activeCompany || !continuousBundle || !attachCriterionId || isHistoricalReadOnly) return;
    const selectedCandidates = continuousBundle.candidates.filter((c) =>
      selectedSourceKeys.includes(`${c.sourceKind}:${c.sourceEntityId}`),
    );
    if (selectedCandidates.length === 0) return;

    setAttachingContinuous(true);
    try {
      const added = await attachContinuousEvidenceToEvaluation(
        activeCompany.id,
        evaluation,
        attachCriterionId,
        selectedCandidates,
        evidenceList,
        actorName,
        effectiveRole,
      );
      if (added.length > 0) {
        setEvidenceList((prev) => [...added, ...prev]);
        const addedSet = new Set(added.map((a) => `${a.sourceKind}:${a.sourceEntityId}`));
        setContinuousBundle((prev) =>
          prev
            ? {
                ...prev,
                candidates: prev.candidates.map((c) =>
                  addedSet.has(`${c.sourceKind}:${c.sourceEntityId}`)
                    ? { ...c, alreadyLinked: true }
                    : c,
                ),
              }
            : null,
        );
        setSelectedSourceKeys([]);
        toast.success(`Attached ${added.length} continuous performance record(s).`);
      } else {
        toast.info('Selected items were already linked to this evaluation.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to attach continuous evidence.');
    } finally {
      setAttachingContinuous(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-[#102B46] text-lg">
                {isAr ? evaluation.snapshot.employeeNameAr || evaluation.snapshot.employeeName : evaluation.snapshot.employeeName}
              </DialogTitle>
              <DialogDescription className="mt-1">
                {evaluation.snapshot.employeeNumber} · {evaluation.snapshot.departmentName} ·{' '}
                {isAr ? evaluation.snapshot.positionTitleAr || evaluation.snapshot.positionTitle : evaluation.snapshot.positionTitle} ·{' '}
                {evaluation.periodLabel}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded border ${getStatusToneClasses(evaluation.status)}`}>
                {t.evaluations.statuses[evaluation.status]}
              </span>
              {typeof evaluation.calculatedScore === 'number' && (
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded text-white tabular-nums"
                  style={{ backgroundColor: evaluation.gradeColor || '#102B46' }}
                >
                  {evaluation.calculatedScore} ({isAr ? evaluation.gradeLabelAr || evaluation.gradeLabel : evaluation.gradeLabel})
                </span>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#168B74] shrink-0" />
          <span>{t.evaluations.snapshotNotice}</span>
        </div>

        {evaluation.returnedReason && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 flex items-start gap-2">
            <RotateCcw className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Returned for Revision:</span> {evaluation.returnedReason}
            </div>
          </div>
        )}

        {loadingDetails ? (
          <div className="py-12 text-center text-sm text-slate-500">{t.common.loading}</div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="self">{t.evaluations.selfAssessmentTab}</TabsTrigger>
              <TabsTrigger value="manager">{t.evaluations.managerReviewTab}</TabsTrigger>
              <TabsTrigger value="evidence">
                {t.evaluations.evidenceTab} ({evidenceList.length})
              </TabsTrigger>
              <TabsTrigger value="history">{t.evaluations.historyTab}</TabsTrigger>
            </TabsList>

            {/* SELF ASSESSMENT TAB */}
            <TabsContent value="self" className="space-y-4">
              {!canEditSelf && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  <span>{t.evaluations.lockedSelfNotice}</span>
                </div>
              )}

              {(evaluation.snapshot.categoryWeights || []).map((cat) => {
                const catCriteria = (evaluation.snapshot.criteria || []).filter(
                  (c) => c.categoryKey === cat.categoryKey,
                );
                if (catCriteria.length === 0) return null;
                return (
                  <div key={cat.categoryKey} className="border border-slate-200 rounded-lg p-3.5 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h4 className="text-xs font-bold text-[#102B46]">
                        {isAr ? cat.categoryNameAr || cat.categoryName : cat.categoryName}
                      </h4>
                      <span className="text-xs font-bold text-[#168B74] tabular-nums">{cat.weight}%</span>
                    </div>
                    {catCriteria.map((crit) => {
                      const itemIdx = selfItems.findIndex((i) => i.criterionId === crit.id);
                      const currentItem = selfItems[itemIdx] || {
                        criterionId: crit.id,
                        achievementSummary: '',
                        completionPercent: 0,
                        employeeComment: '',
                      };
                      const updateSelfItem = (patch: Partial<SelfAssessmentItem>) => {
                        setSelfItems((prev) =>
                          prev.map((it) =>
                            it.criterionId === crit.id ? { ...it, ...patch } : it,
                          ),
                        );
                      };

                      return (
                        <div key={crit.id} className="rounded border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[#102B46]">{crit.title}</p>
                              {crit.target && (
                                <p className="text-[11px] text-slate-500">Target: {crit.target}</p>
                              )}
                            </div>
                            {crit.requiredEvidence && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                {t.evaluations.requiredEvidenceLabel}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                            <div className="md:col-span-6">
                              <Label className="text-[11px]">{t.evaluations.achievementLabel}</Label>
                              <Input
                                disabled={!canEditSelf}
                                value={currentItem.achievementSummary}
                                onChange={(e) => updateSelfItem({ achievementSummary: e.target.value })}
                                className="mt-1 text-xs bg-white"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <Label className="text-[11px]">{t.evaluations.completionPercent}</Label>
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                disabled={!canEditSelf}
                                value={currentItem.completionPercent}
                                onChange={(e) =>
                                  updateSelfItem({ completionPercent: Number(e.target.value) })
                                }
                                className="mt-1 text-xs bg-white tabular-nums"
                              />
                            </div>
                            <div className="md:col-span-4">
                              <Label className="text-[11px]">{t.evaluations.employeeComment}</Label>
                              <Input
                                disabled={!canEditSelf}
                                value={currentItem.employeeComment}
                                onChange={(e) => updateSelfItem({ employeeComment: e.target.value })}
                                className="mt-1 text-xs bg-white"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              <div>
                <Label className="text-xs">{t.evaluations.overallEmployeeComments}</Label>
                <textarea
                  rows={3}
                  disabled={!canEditSelf}
                  value={selfOverallComments}
                  onChange={(e) => setSelfOverallComments(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {canEditSelf && (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => void handleSelfAction(false)}
                  >
                    {t.evaluations.saveDraft}
                  </Button>
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSelfAction(true)}
                    className="bg-[#168B74] hover:bg-[#168B74]/90 text-white"
                  >
                    {t.evaluations.submitSelfBtn}
                  </Button>
                </div>
              )}
            </TabsContent>

            {/* MANAGER REVIEW TAB */}
            <TabsContent value="manager" className="space-y-4">
              {!isLeadership &&
              !['returned_for_revision', 'manager_submitted', 'approved', 'closed'].includes(
                evaluation.status,
              ) ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Manager assessment becomes visible once manager review is submitted or returned for revision.
                </div>
              ) : (
                <>
                  {liveScorePreview && !liveScorePreview.canCalculate && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1.5 text-xs text-amber-900">
                      <div className="flex items-center gap-2 font-bold">
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                        <span>{t.evaluations.missingDataTitle}</span>
                      </div>
                      <p className="text-[11px]">{t.evaluations.missingDataDesc}</p>
                      {liveScorePreview.missingCriteriaTitles.length > 0 && (
                        <p className="text-[11px]">
                          <strong>Missing Scores:</strong>{' '}
                          {liveScorePreview.missingCriteriaTitles.join(', ')}
                        </p>
                      )}
                      {liveScorePreview.missingEvidenceTitles.length > 0 && (
                        <p className="text-[11px]">
                          <strong>Missing Evidence:</strong>{' '}
                          {liveScorePreview.missingEvidenceTitles.join(', ')}
                        </p>
                      )}
                    </div>
                  )}

                  {liveScorePreview && liveScorePreview.canCalculate && (
                    <div className="rounded-lg border border-[#168B74]/30 bg-[#168B74]/5 p-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#102B46]">
                          Weighted Score Preview: {liveScorePreview.calculatedScore} /{' '}
                          {evaluation.snapshot.scaleMax}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Grade:{' '}
                          <strong style={{ color: liveScorePreview.gradeColor || '#102B46' }}>
                            {isAr
                              ? liveScorePreview.gradeLabelAr || liveScorePreview.gradeLabel
                              : liveScorePreview.gradeLabel}
                          </strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {liveScorePreview.categoryScores.map((cs) => (
                          <span
                            key={cs.categoryKey}
                            className="text-[11px] px-2 py-1 rounded bg-white border border-slate-200 tabular-nums"
                          >
                            {isAr ? cs.categoryNameAr || cs.categoryName : cs.categoryName}:{' '}
                            <strong>{cs.score ?? '—'}</strong> ({cs.weight}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {!evaluation.isDemo && isLeadership && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#102B46]">
                          {t.continuousPerf.evalIntegration.panelTitle}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {evaluation.measurementCutoffDate
                            ? `${t.continuousPerf.evalIntegration.cutoffDateLabel}: ${evaluation.measurementCutoffDate}`
                            : t.continuousPerf.evalIntegration.panelDesc}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loadingContinuous}
                        onClick={() => {
                          setActiveTab('evidence');
                          void handleLoadContinuousEvidence();
                        }}
                        className="text-xs bg-white"
                      >
                        {loadingContinuous
                          ? t.common.loading
                          : t.continuousPerf.evalIntegration.loadEvidenceBtn}
                      </Button>
                    </div>
                  )}

                  {(evaluation.snapshot.categoryWeights || []).map((cat) => {
                    const catCriteria = (evaluation.snapshot.criteria || []).filter(
                      (c) => c.categoryKey === cat.categoryKey,
                    );
                    if (catCriteria.length === 0) return null;
                    return (
                      <div key={cat.categoryKey} className="border border-slate-200 rounded-lg p-3.5 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <h4 className="text-xs font-bold text-[#102B46]">
                            {isAr ? cat.categoryNameAr || cat.categoryName : cat.categoryName}
                          </h4>
                          <span className="text-xs font-bold text-[#168B74] tabular-nums">{cat.weight}%</span>
                        </div>
                        {catCriteria.map((crit) => {
                          const selfIt = selfItems.find((i) => i.criterionId === crit.id);
                          const mgrIt = managerItems.find((i) => i.criterionId === crit.id) || {
                            criterionId: crit.id,
                            score: null,
                            managerComment: '',
                            evidenceSummary: '',
                          };
                          const hasEv = evidenceList.some((e) => e.criterionId === crit.id);
                          const updateMgrItem = (patch: Partial<ManagerAssessmentItem>) => {
                            setManagerItems((prev) =>
                              prev.map((it) =>
                                it.criterionId === crit.id ? { ...it, ...patch } : it,
                              ),
                            );
                          };

                          return (
                            <div key={crit.id} className="rounded border border-slate-200 bg-white p-3 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-xs font-semibold text-[#102B46]">{crit.title}</p>
                                  {selfIt?.achievementSummary && (
                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                      <strong>Self ({selfIt.completionPercent}%):</strong>{' '}
                                      {selfIt.achievementSummary}
                                    </p>
                                  )}
                                </div>
                                {crit.requiredEvidence && (
                                  <span
                                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                      hasEv
                                        ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                                        : 'bg-red-50 text-red-700 border-red-200'
                                    }`}
                                  >
                                    {hasEv ? 'Evidence Attached' : 'Evidence Missing'}
                                  </span>
                                )}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                                <div className="md:col-span-2">
                                  <Label className="text-[11px]">
                                    {t.evaluations.managerScoreLabel} ({evaluation.snapshot.scaleMin}–
                                    {evaluation.snapshot.scaleMax})
                                  </Label>
                                  <Input
                                    type="number"
                                    min={evaluation.snapshot.scaleMin}
                                    max={evaluation.snapshot.scaleMax}
                                    disabled={!canEvaluateManager}
                                    value={mgrIt.score === null ? '' : mgrIt.score}
                                    placeholder="—"
                                    onChange={(e) => {
                                      const raw = e.target.value.trim();
                                      updateMgrItem({
                                        score: raw === '' ? null : Number(raw),
                                      });
                                    }}
                                    className="mt-1 text-xs tabular-nums"
                                  />
                                </div>
                                <div className="md:col-span-5">
                                  <Label className="text-[11px]">{t.evaluations.managerCommentLabel}</Label>
                                  <Input
                                    disabled={!canEvaluateManager}
                                    value={mgrIt.managerComment}
                                    onChange={(e) => updateMgrItem({ managerComment: e.target.value })}
                                    className="mt-1 text-xs"
                                  />
                                </div>
                                <div className="md:col-span-5">
                                  <Label className="text-[11px]">{t.evaluations.evidenceNoteLabel}</Label>
                                  <Input
                                    disabled={!canEvaluateManager}
                                    value={mgrIt.evidenceSummary}
                                    onChange={(e) => updateMgrItem({ evidenceSummary: e.target.value })}
                                    className="mt-1 text-xs"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs">{t.evaluations.strengthsLabel}</Label>
                      <textarea
                        rows={2}
                        disabled={!canEvaluateManager}
                        value={strengthsText}
                        onChange={(e) => setStrengthsText(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">{t.evaluations.weaknessesLabel}</Label>
                      <textarea
                        rows={2}
                        disabled={!canEvaluateManager}
                        value={weaknessesText}
                        onChange={(e) => setWeaknessesText(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">{t.evaluations.trainingRecsLabel}</Label>
                      <textarea
                        rows={2}
                        disabled={!canEvaluateManager}
                        value={trainingText}
                        onChange={(e) => setTrainingText(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs">{t.evaluations.overallManagerComments}</Label>
                    <textarea
                      rows={3}
                      disabled={!canEvaluateManager}
                      value={managerOverallComments}
                      onChange={(e) => setManagerOverallComments(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>

                  {showReturnBox && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                      <Label className="text-xs font-bold text-amber-900">
                        {t.evaluations.returnReasonPrompt}
                      </Label>
                      <Input
                        value={returnReason}
                        onChange={(e) => setReturnReason(e.target.value)}
                        className="bg-white text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowReturnBox(false)}
                        >
                          {t.common.cancel}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={submitting}
                          onClick={() => void handleReturnRevision()}
                          className="bg-amber-700 hover:bg-amber-800 text-white"
                        >
                          {t.evaluations.returnRevisionBtn}
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {canEvaluateManager && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={submitting}
                          onClick={() => setShowReturnBox((v) => !v)}
                          className="gap-1.5 text-amber-800 border-amber-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t.evaluations.returnRevisionBtn}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={submitting}
                          onClick={() => void handleManagerDraft()}
                        >
                          {t.evaluations.saveDraft}
                        </Button>
                        <Button
                          type="button"
                          disabled={submitting || !liveScorePreview?.canCalculate}
                          onClick={() => void handleManagerSubmit()}
                          className="bg-[#102B46] hover:bg-[#102B46]/90 text-white"
                        >
                          {t.evaluations.submitManagerBtn}
                        </Button>
                      </>
                    )}
                    {canApproveFinal && (
                      <Button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleApproveFinal()}
                        className="bg-[#168B74] hover:bg-[#168B74]/90 text-white gap-1.5"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {t.evaluations.approveEvalBtn}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </TabsContent>

            {/* EVIDENCE TAB */}
            <TabsContent value="evidence" className="space-y-4">
              {!evaluation.isDemo && (canEditSelf || canEvaluateManager) && (
                <form
                  onSubmit={handleUploadEvidence}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
                >
                  <p className="text-xs font-bold text-[#102B46]">
                    {t.evaluations.uploadEvidenceTitle}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <Label className="text-[11px]">{t.evaluations.evidenceCriterion}</Label>
                      <Select value={evCriterionId} onValueChange={setEvCriterionId}>
                        <SelectTrigger className="mt-1 bg-white text-xs h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(evaluation.snapshot.criteria || []).map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-[11px]">{t.evaluations.evidenceTitle}</Label>
                      <Input
                        value={evTitle}
                        onChange={(e) => setEvTitle(e.target.value)}
                        placeholder="Q4 KPI Report"
                        className="mt-1 bg-white text-xs h-9"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">{t.evaluations.chooseFile}</Label>
                      <Input
                        type="file"
                        accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => setEvFile(e.target.files?.[0] || null)}
                        className="mt-1 bg-white text-xs h-9"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <Input
                      value={evNotes}
                      onChange={(e) => setEvNotes(e.target.value)}
                      placeholder={t.evaluations.evidenceNotes}
                      className="bg-white text-xs h-9 flex-1"
                    />
                    <Button
                      type="submit"
                      disabled={uploadingEv || !evFile}
                      className="bg-[#168B74] hover:bg-[#168B74]/90 text-white gap-1.5 shrink-0"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      {uploadingEv ? t.common.saving : t.evaluations.uploadEvidenceBtn}
                    </Button>
                  </div>
                </form>
              )}

              {!evaluation.isDemo && isLeadership && (
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-[#102B46]">
                        {t.continuousPerf.evalIntegration.panelTitle}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {t.continuousPerf.evalIntegration.panelDesc}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loadingContinuous}
                      onClick={() => void handleLoadContinuousEvidence()}
                      className="text-xs"
                    >
                      {loadingContinuous
                        ? t.common.loading
                        : t.continuousPerf.evalIntegration.loadEvidenceBtn}
                    </Button>
                  </div>

                  {isHistoricalReadOnly && (
                    <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.continuousPerf.evalIntegration.immutableNotice}</span>
                    </div>
                  )}

                  {continuousBundle && (
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded border border-slate-200 px-2.5 py-2">
                          <span className="text-[10px] text-slate-500 block">Cutoff</span>
                          <strong className="text-[#102B46] tabular-nums">
                            {continuousBundle.cutoffDate}
                          </strong>
                        </div>
                        <div className="rounded border border-slate-200 px-2.5 py-2">
                          <span className="text-[10px] text-slate-500 block">
                            {t.continuousPerf.metrics.objectiveCompletion}
                          </span>
                          <strong className="text-[#168B74] tabular-nums">
                            {continuousBundle.objectiveCompletionRate !== null
                              ? `${continuousBundle.objectiveCompletionRate}%`
                              : '—'}{' '}
                            ({continuousBundle.objectiveCount})
                          </strong>
                        </div>
                        <div className="rounded border border-slate-200 px-2.5 py-2">
                          <span className="text-[10px] text-slate-500 block">
                            {t.continuousPerf.metrics.kpiAchievement}
                          </span>
                          <strong className="text-[#102B46] tabular-nums">
                            {continuousBundle.kpiAchievementAvg !== null
                              ? `${continuousBundle.kpiAchievementAvg}%`
                              : '—'}{' '}
                            ({continuousBundle.kpiCount})
                          </strong>
                        </div>
                        <div className="rounded border border-slate-200 px-2.5 py-2">
                          <span className="text-[10px] text-slate-500 block">
                            {t.continuousPerf.tabs.checkIns}
                          </span>
                          <strong className="text-[#102B46] tabular-nums">
                            {continuousBundle.checkInCount}
                          </strong>
                        </div>
                      </div>

                      {continuousBundle.candidates.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">
                          {t.continuousPerf.evalIntegration.noCandidates}
                        </p>
                      ) : (
                        <>
                          <div className="max-h-52 overflow-y-auto space-y-1.5">
                            {continuousBundle.candidates.map((cand) => {
                              const key = `${cand.sourceKind}:${cand.sourceEntityId}`;
                              const linked =
                                cand.alreadyLinked ||
                                evidenceList.some(
                                  (e) =>
                                    e.sourceKind === cand.sourceKind &&
                                    e.sourceEntityId === cand.sourceEntityId,
                                );
                              return (
                                <label
                                  key={key}
                                  className={`flex items-start justify-between gap-2 p-2.5 rounded border text-xs ${
                                    linked || isHistoricalReadOnly
                                      ? 'bg-slate-50 border-slate-200 opacity-70'
                                      : 'bg-white border-slate-200 hover:border-[#168B74] cursor-pointer'
                                  }`}
                                >
                                  <span className="flex items-start gap-2">
                                    <input
                                      type="checkbox"
                                      disabled={linked || isHistoricalReadOnly}
                                      checked={selectedSourceKeys.includes(key)}
                                      onChange={() =>
                                        setSelectedSourceKeys((prev) =>
                                          prev.includes(key)
                                            ? prev.filter((x) => x !== key)
                                            : [...prev, key],
                                        )
                                      }
                                      className="mt-0.5"
                                    />
                                    <span>
                                      <span className="font-semibold text-[#102B46] block">
                                        [{cand.sourceKind.toUpperCase()}] {cand.title}
                                      </span>
                                      <span className="text-[11px] text-slate-500 block">
                                        {cand.summary} · {cand.activityDate}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="text-[10px] font-semibold shrink-0 tabular-nums text-[#168B74]">
                                    {linked
                                      ? t.continuousPerf.evalIntegration.alreadyLinked
                                      : cand.metricValueLabel || ''}
                                  </span>
                                </label>
                              );
                            })}
                          </div>

                          {!isHistoricalReadOnly && canEvaluateManager && (
                            <div className="flex flex-wrap items-end justify-between gap-2 pt-2">
                              <div className="min-w-[220px] flex-1">
                                <Label className="text-[11px]">
                                  {t.continuousPerf.evalIntegration.targetCriterionLabel}
                                </Label>
                                <Select
                                  value={attachCriterionId}
                                  onValueChange={setAttachCriterionId}
                                >
                                  <SelectTrigger className="mt-1 h-8 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(evaluation.snapshot.criteria || []).map((c) => (
                                      <SelectItem key={c.id} value={c.id}>
                                        {c.title}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                disabled={attachingContinuous || selectedSourceKeys.length === 0}
                                onClick={() => void handleAttachSelectedContinuous()}
                                className="bg-[#102B46] hover:bg-[#102B46]/90 text-white text-xs"
                              >
                                {attachingContinuous
                                  ? t.common.saving
                                  : t.continuousPerf.evalIntegration.attachSelectedBtn}
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                {evidenceList.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No supporting evidence uploaded yet.
                  </p>
                ) : (
                  evidenceList.map((ev) => {
                    const critTitle =
                      evaluation.snapshot.criteria.find((c) => c.id === ev.criterionId)?.title ||
                      ev.criterionId;
                    return (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 bg-white text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#102B46]">{ev.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {critTitle} · {ev.fileName} · {ev.uploadedByName} ({ev.submittedByRole})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void downloadProtectedStorageFile(
                                activeCompany!.id,
                                ev.storagePath,
                                ev.fileName,
                              )
                            }
                            className="gap-1.5 text-xs"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {t.employees.downloadDocument}
                          </Button>
                          {(isAdmin || (ev.uploadedByUid === firebaseUser?.uid && canEditSelf)) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                await deleteEvaluationEvidence(activeCompany!.id, evaluation.id, ev.id);
                                setEvidenceList((prev) => prev.filter((x) => x.id !== ev.id));
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </TabsContent>

            {/* HISTORY TAB */}
            <TabsContent value="history" className="space-y-2">
              {historyList.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  No evaluation history events recorded yet.
                </p>
              ) : (
                historyList.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-white text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <History className="h-4 w-4 text-[#102B46] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#102B46]">{entry.summary}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {entry.actorName} ({entry.actorRole || 'member'}) · {entry.eventType}
                        </p>
                      </div>
                    </div>
                    {typeof entry.scoreSnapshot === 'number' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#168B74]/10 text-[#168B74] tabular-nums">
                        {entry.scoreSnapshot} ({entry.gradeSnapshot || ''})
                      </span>
                    )}
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
