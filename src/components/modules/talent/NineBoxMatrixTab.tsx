import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  Settings2,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  applyTalentManualOverride,
  generatePeriodTalentSnapshots,
  reviewTalentAssessmentHr,
  saveTalentMatrixConfig,
} from '@/src/services/talentIntelligenceService';
import type {
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  IndividualDevelopmentPlan,
  KpiMeasurementRecord,
  NineBoxCategoryConfig,
  NineBoxCategoryKey,
  ObjectiveTask,
  Position,
  PromotionReadinessStatus,
  SkillsGapAnalysis,
  TalentAssessment,
  TalentMatrixConfig,
  TrainingEnrollment,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';

interface NineBoxMatrixTabProps {
  assessments: TalentAssessment[];
  matrixConfig: TalentMatrixConfig;
  employees: Employee[];
  departments: Department[];
  positions: Position[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  skillsGaps: SkillsGapAnalysis[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  isDemoMode: boolean;
  canComputeSnapshots: boolean;
  canConfigureMatrix: boolean;
  canOverride: boolean;
  canApproveHr: boolean;
  onRefresh: () => Promise<void>;
}

const POT_ROWS: Array<'high' | 'medium' | 'developing'> = ['high', 'medium', 'developing'];
const PERF_COLS: Array<'developing' | 'medium' | 'high'> = ['developing', 'medium', 'high'];

export function NineBoxMatrixTab({
  assessments,
  matrixConfig,
  employees,
  departments,
  positions,
  evaluations,
  objectives,
  tasks,
  kpis,
  skillsGaps,
  idps,
  enrollments,
  isDemoMode,
  canComputeSnapshots,
  canConfigureMatrix,
  canOverride,
  canApproveHr,
  onRefresh,
}: NineBoxMatrixTabProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [snapshotPeriodLabel, setSnapshotPeriodLabel] = useState('2026 H1');
  const [computing, setComputing] = useState(false);

  // Inspection / Override / HR Approval Dialog
  const [selectedAssessment, setSelectedAssessment] = useState<TalentAssessment | null>(null);
  const [overrideBoxKey, setOverrideBoxKey] = useState<
    NineBoxCategoryKey | 'insufficient_evidence'
  >('med_perf_med_pot');
  const [overrideReadiness, setOverrideReadiness] =
    useState<PromotionReadinessStatus>('developing_readiness');
  const [overrideNeedsDev, setOverrideNeedsDev] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [hrNotes, setHrNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  // Threshold & Category Config Dialog
  const [configOpen, setConfigOpen] = useState(false);
  const [highMin, setHighMin] = useState(matrixConfig.highMinScore);
  const [medMin, setMedMin] = useState(matrixConfig.mediumMinScore);
  const [minSignals, setMinSignals] = useState(matrixConfig.minPotentialSignalsRequired);
  const [editCategories, setEditCategories] = useState<NineBoxCategoryConfig[]>(
    matrixConfig.categories,
  );
  const [savingConfig, setSavingConfig] = useState(false);

  const actor = useMemo(
    () => ({
      uid: firebaseUser?.uid || '',
      actorName: userProfile?.displayName || firebaseUser?.email || 'Manager',
      actorRole: effectiveRole,
    }),
    [firebaseUser, userProfile, effectiveRole],
  );

  const categoryMap = useMemo(() => {
    const m = new Map<NineBoxCategoryKey, NineBoxCategoryConfig>();
    matrixConfig.categories.forEach((c) => m.set(c.key, c));
    return m;
  }, [matrixConfig]);

  const insufficientList = useMemo(
    () => assessments.filter((a) => a.finalBoxKey === 'insufficient_evidence'),
    [assessments],
  );

  const openAssessmentDetail = (item: TalentAssessment) => {
    setSelectedAssessment(item);
    setOverrideBoxKey(item.finalBoxKey);
    setOverrideReadiness(item.promotionReadiness);
    setOverrideNeedsDev(item.requiresAdditionalDevelopment);
    setOverrideReason(item.overrideReason || '');
    setHrNotes(item.hrApprovalNotes || '');
  };

  const handleComputeSnapshots = async () => {
    if (!activeCompany || isDemoMode || !snapshotPeriodLabel.trim()) return;
    setComputing(true);
    try {
      const periodId = snapshotPeriodLabel.trim().replace(/\s+/g, '_').toUpperCase();
      const count = await generatePeriodTalentSnapshots({
        companyId: activeCompany.id,
        periodId,
        periodLabel: snapshotPeriodLabel.trim(),
        employees,
        departments,
        positions,
        evaluations,
        objectives,
        tasks,
        kpis,
        skillsGaps,
        idps,
        enrollments,
        config: matrixConfig,
        existingAssessments: assessments,
        actor,
        locale,
      });
      toast.success(
        isAr
          ? `تم احتساب وتحديث ${count} تقييم موهبة للفترة ${snapshotPeriodLabel}.`
          : `Computed/refreshed ${count} Nine-Box snapshot(s) for ${snapshotPeriodLabel}.`,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to compute Nine-Box snapshots.');
    } finally {
      setComputing(false);
    }
  };

  const handleSaveOverride = async () => {
    if (!activeCompany || !selectedAssessment || isDemoMode) return;
    setSavingReview(true);
    try {
      await applyTalentManualOverride(
        activeCompany.id,
        selectedAssessment,
        {
          finalBoxKey: overrideBoxKey,
          promotionReadiness: overrideReadiness,
          requiresAdditionalDevelopment: overrideNeedsDev,
          overrideReason,
        },
        actor,
      );
      toast.success(
        isAr
          ? 'تم حفظ التعديل الموثق وإرساله لاعتماد الموارد البشرية.'
          : 'Documented adjustment saved and queued for HR approval.',
      );
      setSelectedAssessment(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Adjustment failed.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleHrDecision = async (decision: 'hr_approved' | 'rejected') => {
    if (!activeCompany || !selectedAssessment || isDemoMode) return;
    setSavingReview(true);
    try {
      await reviewTalentAssessmentHr(activeCompany.id, selectedAssessment, decision, hrNotes, actor);
      toast.success(
        decision === 'hr_approved'
          ? isAr
            ? 'تم اعتماد تصنيف مصفوفة المواهب من الموارد البشرية.'
            : 'HR approved Nine-Box classification.'
          : isAr
            ? 'تمت إعادة التصنيف للمراجعة.'
            : 'Classification returned for review.',
      );
      setSelectedAssessment(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'HR review failed.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleOpenConfig = () => {
    setHighMin(matrixConfig.highMinScore);
    setMedMin(matrixConfig.mediumMinScore);
    setMinSignals(matrixConfig.minPotentialSignalsRequired);
    setEditCategories(matrixConfig.categories.map((c) => ({ ...c })));
    setConfigOpen(true);
  };

  const handleSaveConfig = async () => {
    if (!activeCompany || isDemoMode) return;
    setSavingConfig(true);
    try {
      await saveTalentMatrixConfig(
        activeCompany.id,
        {
          highMinScore: highMin,
          mediumMinScore: medMin,
          minPotentialSignalsRequired: minSignals,
          categories: editCategories,
        },
        actor,
      );
      toast.success(
        isAr
          ? 'تم حفظ إعدادات مصفوفة المواهب بنجاح.'
          : 'Nine-Box Matrix thresholds and categories saved.',
      );
      setConfigOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const getCellKey = (
    perf: 'developing' | 'medium' | 'high',
    pot: 'high' | 'medium' | 'developing',
  ): NineBoxCategoryKey => {
    const pPrefix = perf === 'high' ? 'high_perf' : perf === 'medium' ? 'med_perf' : 'dev_perf';
    const tSuffix = pot === 'high' ? 'high_pot' : pot === 'medium' ? 'med_pot' : 'dev_pot';
    return `${pPrefix}_${tSuffix}` as NineBoxCategoryKey;
  };

  const renderApprovalLabel = (status: TalentAssessment['approvalStatus']) => {
    if (status === 'hr_approved') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#168B74]">
          <CheckCircle2 className="h-3 w-3 shrink-0" />
          {t.talentIntel.nineBox.approvalStatuses.hr_approved}
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-700">
          <XCircle className="h-3 w-3 shrink-0" />
          {t.talentIntel.nineBox.approvalStatuses.rejected}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700">
        <ClipboardCheck className="h-3 w-3 shrink-0" />
        {t.talentIntel.nineBox.approvalStatuses[status]}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-[#102B46]">{t.talentIntel.nineBox.title}</h3>
          <p className="text-xs text-slate-500">{t.talentIntel.nineBox.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canComputeSnapshots && (
            <div className="flex items-center gap-2">
              <Input
                value={snapshotPeriodLabel}
                onChange={(e) => setSnapshotPeriodLabel(e.target.value)}
                placeholder="2026 H1"
                className="h-8 w-28 text-xs"
                disabled={isDemoMode}
              />
              <Button
                type="button"
                size="sm"
                variant="accent"
                disabled={computing || isDemoMode || !snapshotPeriodLabel.trim()}
                onClick={() => void handleComputeSnapshots()}
                className="text-xs gap-1.5 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${computing ? 'animate-spin' : ''}`} />
                {computing ? t.talentIntel.nineBox.computing : t.talentIntel.nineBox.computeBtn}
              </Button>
            </div>
          )}

          {canConfigureMatrix && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isDemoMode}
              onClick={handleOpenConfig}
              className="text-xs gap-1.5 whitespace-nowrap shrink-0"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {t.talentIntel.nineBox.configureBtn}
            </Button>
          )}
        </div>
      </div>

      {/* 3x3 Nine-Box Interactive Grid */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 overflow-x-auto">
        <div className="min-w-[780px] space-y-2">
          {/* Column Axis Headers */}
          <div className="grid grid-cols-[120px_repeat(3,minmax(0,1fr))] gap-2.5 text-center">
            <div className="text-[11px] font-medium text-slate-400 flex items-center justify-center">
              {isAr ? 'الإمكانات ↓ / الأداء →' : 'Potential ↓ / Performance →'}
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 py-2 text-xs font-semibold text-slate-700">
              {t.talentIntel.nineBox.perfAxisDev} (&lt;{matrixConfig.mediumMinScore}%)
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 py-2 text-xs font-semibold text-[#102B46]">
              {t.talentIntel.nineBox.perfAxisMed} ({matrixConfig.mediumMinScore}–
              {matrixConfig.highMinScore - 1}%)
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 py-2 text-xs font-semibold text-[#168B74]">
              {t.talentIntel.nineBox.perfAxisHigh} (≥{matrixConfig.highMinScore}%)
            </div>
          </div>

          {/* 3 Potential Rows */}
          {POT_ROWS.map((pot) => (
            <div key={pot} className="grid grid-cols-[120px_repeat(3,minmax(0,1fr))] gap-2.5">
              {/* Row Header */}
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-semibold text-[#102B46]">
                  {pot === 'high'
                    ? t.talentIntel.nineBox.potAxisHigh
                    : pot === 'medium'
                      ? t.talentIntel.nineBox.potAxisMed
                      : t.talentIntel.nineBox.potAxisDev}
                </span>
                <span className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                  {pot === 'high'
                    ? `≥${matrixConfig.highMinScore}%`
                    : pot === 'medium'
                      ? `${matrixConfig.mediumMinScore}–${matrixConfig.highMinScore - 1}%`
                      : `<${matrixConfig.mediumMinScore}%`}
                </span>
              </div>

              {PERF_COLS.map((perf) => {
                const key = getCellKey(perf, pot);
                const cfg = categoryMap.get(key);
                const cellItems = assessments.filter((a) => a.finalBoxKey === key);

                return (
                  <div
                    key={key}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 flex flex-col gap-2 min-h-[168px]"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-2">
                      <div className="min-w-0">
                        <p
                          className="text-xs font-semibold truncate"
                          style={{ color: cfg?.accentHex || '#102B46' }}
                        >
                          {cfg ? (isAr ? cfg.labelAr : cfg.label) : key}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#102B46] tabular-nums bg-white border border-slate-200 rounded px-1.5 py-0.5 shrink-0">
                        {cellItems.length}
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1">
                      {cellItems.length === 0 ? (
                        <p className="text-[11px] text-slate-400 py-4 text-center">—</p>
                      ) : (
                        cellItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openAssessmentDetail(item)}
                            className="w-full text-start rounded-lg border border-slate-200 bg-white hover:border-[#168B74] px-2.5 py-2 transition-colors cursor-pointer space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-semibold text-[#102B46] truncate">
                                {isAr && item.evidenceSnapshot.employeeNameAr
                                  ? item.evidenceSnapshot.employeeNameAr
                                  : item.evidenceSnapshot.employeeName}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
                                {item.performanceScore ?? '—'}% / {item.potentialScore ?? '—'}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[10px] text-slate-500 truncate">
                                {item.evidenceSnapshot.departmentName}
                              </span>
                              {renderApprovalLabel(item.approvalStatus)}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Explicit Insufficient Evidence Cohort */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-[#102B46]">
                {t.talentIntel.nineBox.insufficientTitle} ({insufficientList.length})
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.talentIntel.nineBox.insufficientDesc}
              </p>
            </div>
          </div>
        </div>

        {insufficientList.length === 0 ? (
          <p className="text-xs text-slate-500">
            {isAr
              ? 'جميع التقييمات في النطاق الحالي تستوفي الحد الأدنى من الأدلة.'
              : 'All scoped employees meet minimum evaluation and potential evidence thresholds.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insufficientList.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#102B46]">
                      {isAr && item.evidenceSnapshot.employeeNameAr
                        ? item.evidenceSnapshot.employeeNameAr
                        : item.evidenceSnapshot.employeeName}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      ({item.evidenceSnapshot.departmentName})
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">{item.performanceEvidenceNotes}</p>
                  {item.potentialInsufficientReasons.length > 0 && (
                    <ul className="list-disc list-inside text-[11px] text-amber-800 space-y-0.5">
                      {item.potentialInsufficientReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openAssessmentDetail(item)}
                  className="text-xs shrink-0"
                >
                  {t.common.view}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assessment Evidence Inspection, Override & HR Approval Dialog */}
      <Dialog
        open={Boolean(selectedAssessment)}
        onOpenChange={(open) => {
          if (!open) setSelectedAssessment(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedAssessment && (
            <>
              <DialogHeader>
                <DialogTitle>{t.talentIntel.nineBox.evidenceTitle}</DialogTitle>
                <DialogDescription>
                  {isAr && selectedAssessment.evidenceSnapshot.employeeNameAr
                    ? selectedAssessment.evidenceSnapshot.employeeNameAr
                    : selectedAssessment.evidenceSnapshot.employeeName}{' '}
                  · {selectedAssessment.evidenceSnapshot.positionTitle} ·{' '}
                  {selectedAssessment.periodLabel}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                {/* Performance Axis Evidence */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#102B46]">
                      {t.talentIntel.nineBox.perfEvidenceLabel}
                    </span>
                    <span className="font-bold tabular-nums text-[#102B46]">
                      {selectedAssessment.performanceScore !== null
                        ? `${selectedAssessment.performanceScore}%`
                        : t.talentIntel.nineBox.insufficientTitle}
                    </span>
                  </div>
                  <p className="text-slate-600">{selectedAssessment.performanceEvidenceNotes}</p>
                  <p className="text-[11px] text-[#168B74] flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    {t.talentIntel.nineBox.draftsExcludedNote}
                  </p>
                </div>

                {/* Potential Axis 7 Signals */}
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#102B46]">
                      {t.talentIntel.nineBox.potSignalsLabel} (
                      {selectedAssessment.potentialEvidenceCount}/7)
                    </span>
                    <span className="font-bold tabular-nums text-[#0284C7]">
                      {selectedAssessment.potentialScore !== null
                        ? `${selectedAssessment.potentialScore}%`
                        : t.talentIntel.nineBox.insufficientTitle}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        ['learningAgility', selectedAssessment.potentialSignals.learningAgility],
                        ['competencyGrowth', selectedAssessment.potentialSignals.competencyGrowth],
                        [
                          'responsibilityComplexity',
                          selectedAssessment.potentialSignals.responsibilityComplexity,
                        ],
                        [
                          'leadershipEvidence',
                          selectedAssessment.potentialSignals.leadershipEvidence,
                        ],
                        [
                          'objectiveConsistency',
                          selectedAssessment.potentialSignals.objectiveConsistency,
                        ],
                        ['idpProgress', selectedAssessment.potentialSignals.idpProgress],
                        [
                          'additionalResponsibilities',
                          selectedAssessment.potentialSignals.additionalResponsibilities,
                        ],
                      ] as const
                    ).map(([sigKey, val]) => (
                      <div
                        key={sigKey}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] text-slate-600">
                          {t.talentIntel.nineBox.signals[sigKey]}
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-[#102B46]">
                          {val !== null ? `${val}%` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Manual Override Section (Managers / HR) */}
                {canOverride && (
                  <div className="rounded-lg border border-slate-200 p-3.5 space-y-3">
                    <h4 className="font-semibold text-[#102B46] flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-[#168B74]" />
                      {t.talentIntel.nineBox.overrideBtn}
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[11px]">{t.talentIntel.nineBox.title}</Label>
                        <select
                          value={overrideBoxKey}
                          disabled={isDemoMode}
                          onChange={(e) =>
                            setOverrideBoxKey(
                              e.target.value as NineBoxCategoryKey | 'insufficient_evidence',
                            )
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                        >
                          {matrixConfig.categories.map((c) => (
                            <option key={c.key} value={c.key}>
                              {isAr ? c.labelAr : c.label}
                            </option>
                          ))}
                          <option value="insufficient_evidence">
                            {t.talentIntel.nineBox.insufficientTitle}
                          </option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.readinessLabel}
                        </Label>
                        <select
                          value={overrideReadiness}
                          disabled={isDemoMode}
                          onChange={(e) =>
                            setOverrideReadiness(e.target.value as PromotionReadinessStatus)
                          }
                          className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                        >
                          <option value="ready_for_consideration">
                            {t.talentIntel.nineBox.readinessStatuses.ready_for_consideration}
                          </option>
                          <option value="developing_readiness">
                            {t.talentIntel.nineBox.readinessStatuses.developing_readiness}
                          </option>
                          <option value="not_ready">
                            {t.talentIntel.nineBox.readinessStatuses.not_ready}
                          </option>
                          <option value="insufficient_evidence">
                            {t.talentIntel.nineBox.readinessStatuses.insufficient_evidence}
                          </option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={overrideNeedsDev}
                        disabled={isDemoMode}
                        onChange={(e) => setOverrideNeedsDev(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      {t.talentIntel.dashboard.needsDevelopment}
                    </label>

                    <div className="space-y-1">
                      <Label className="text-[11px]">
                        {t.talentIntel.nineBox.overrideReasonLabel}
                      </Label>
                      <textarea
                        rows={2}
                        disabled={isDemoMode}
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                        placeholder={
                          isAr
                            ? 'وثّق الأدلة والمشروعات التي تبرر هذا التعديل...'
                            : 'Document specific project/evaluation evidence supporting this placement...'
                        }
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isDemoMode || savingReview || overrideReason.trim().length < 5}
                        onClick={() => void handleSaveOverride()}
                        className="text-xs"
                      >
                        {t.talentIntel.nineBox.overrideBtn}
                      </Button>
                    </div>
                  </div>
                )}

                {/* HR Governance Approval (HR / Company Owner / Super Admin) */}
                {canApproveHr && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
                    <h4 className="font-semibold text-[#102B46]">
                      {t.talentIntel.nineBox.hrApproveBtn}
                    </h4>
                    <div className="space-y-1">
                      <Label className="text-[11px]">{t.talentIntel.nineBox.hrNotesLabel}</Label>
                      <Input
                        value={hrNotes}
                        disabled={isDemoMode}
                        onChange={(e) => setHrNotes(e.target.value)}
                        className="text-xs bg-white"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isDemoMode || savingReview}
                        onClick={() => void handleHrDecision('rejected')}
                        className="text-xs text-red-700 border-red-200 hover:bg-red-50"
                      >
                        {t.talentIntel.nineBox.hrRejectBtn}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={isDemoMode || savingReview}
                        onClick={() => void handleHrDecision('hr_approved')}
                        className="text-xs"
                      >
                        {t.talentIntel.nineBox.hrApproveBtn}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedAssessment(null)}
                >
                  {t.common.close}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Matrix Configuration Modal */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t.talentIntel.nineBox.configTitle}</DialogTitle>
            <DialogDescription>{t.talentIntel.nineBox.subtitle}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">{t.talentIntel.nineBox.highThreshold}</Label>
                <Input
                  type="number"
                  min={50}
                  max={100}
                  value={highMin}
                  onChange={(e) => setHighMin(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t.talentIntel.nineBox.medThreshold}</Label>
                <Input
                  type="number"
                  min={20}
                  max={95}
                  value={medMin}
                  onChange={(e) => setMedMin(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t.talentIntel.nineBox.minSignals}</Label>
                <Input
                  type="number"
                  min={1}
                  max={7}
                  value={minSignals}
                  onChange={(e) => setMinSignals(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pe-1">
              {editCategories.map((cat, idx) => (
                <div
                  key={cat.key}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  <div className="space-y-1">
                    <Label className="text-[11px]">Label (EN) · {cat.key}</Label>
                    <Input
                      value={cat.label}
                      onChange={(e) => {
                        const next = [...editCategories];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setEditCategories(next);
                      }}
                      className="text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">التسمية (AR)</Label>
                    <Input
                      value={cat.labelAr}
                      onChange={(e) => {
                        const next = [...editCategories];
                        next[idx] = { ...next[idx], labelAr: e.target.value };
                        setEditCategories(next);
                      }}
                      className="text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-[11px]">
                      {isAr ? 'توصية التطوير (AR / EN)' : 'Development Recommendation'}
                    </Label>
                    <Input
                      value={isAr ? cat.developmentRecommendationAr : cat.developmentRecommendation}
                      onChange={(e) => {
                        const next = [...editCategories];
                        if (isAr) {
                          next[idx] = {
                            ...next[idx],
                            developmentRecommendationAr: e.target.value,
                          };
                        } else {
                          next[idx] = {
                            ...next[idx],
                            developmentRecommendation: e.target.value,
                          };
                        }
                        setEditCategories(next);
                      }}
                      className="text-xs bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfigOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={savingConfig}
              onClick={() => void handleSaveConfig()}
            >
              {savingConfig ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
