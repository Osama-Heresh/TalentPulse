import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Info,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { saveSuccessionPlan } from '@/src/services/talentIntelligenceService';
import type {
  Department,
  Employee,
  IndividualDevelopmentPlan,
  Position,
  SuccessionCandidate,
  SuccessionCriticality,
  SuccessionPlan,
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

interface SuccessionPlanningTabProps {
  successionPlans: SuccessionPlan[];
  positions: Position[];
  employees: Employee[];
  departments: Department[];
  developmentPlans: IndividualDevelopmentPlan[];
  isDemoMode: boolean;
  canEdit: boolean;
  onRefresh: () => Promise<void>;
}

export function SuccessionPlanningTab({
  successionPlans,
  positions,
  employees,
  departments,
  developmentPlans,
  isDemoMode,
  canEdit,
  onRefresh,
}: SuccessionPlanningTabProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const idpMap = useMemo(
    () => new Map(developmentPlans.map((p) => [p.id, p])),
    [developmentPlans],
  );
  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'active' || e.status === 'on_leave'),
    [employees],
  );
  const activePositions = useMemo(
    () => positions.filter((p) => p.approvalStatus !== 'archived'),
    [positions],
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | undefined>(undefined);
  const [positionId, setPositionId] = useState('');
  const [criticality, setCriticality] = useState<SuccessionCriticality>('mission_critical');
  const [importanceScore, setImportanceScore] = useState(90);
  const [incumbentId, setIncumbentId] = useState('');
  const [vacancyImpact, setVacancyImpact] = useState('');
  const [candidates, setCandidates] = useState<SuccessionCandidate[]>([]);
  const [saving, setSaving] = useState(false);

  const openCreateModal = () => {
    setEditingPlanId(undefined);
    setPositionId(activePositions[0]?.id || '');
    setCriticality('mission_critical');
    setImportanceScore(90);
    setIncumbentId('');
    setVacancyImpact('');
    setCandidates([]);
    setModalOpen(true);
  };

  const openEditModal = (plan: SuccessionPlan) => {
    setEditingPlanId(plan.id);
    setPositionId(plan.positionId);
    setCriticality(plan.criticality);
    setImportanceScore(plan.importanceScore);
    setIncumbentId(plan.incumbentEmployeeId || '');
    setVacancyImpact(plan.vacancyImpactSummary);
    setCandidates(plan.successors.map((s) => ({ ...s })));
    setModalOpen(true);
  };

  const addCandidateRow = () => {
    const firstEmp = activeEmployees[0];
    if (!firstEmp) return;
    const empPos = activePositions.find((p) => p.id === firstEmp.positionId);
    const matchingIdps = developmentPlans
      .filter((idp) => idp.employeeId === firstEmp.id)
      .map((idp) => idp.id);

    setCandidates((prev) => [
      ...prev,
      {
        candidateId: `cand_${Date.now().toString(36)}_${prev.length}`,
        employeeId: firstEmp.id,
        employeeName: firstEmp.fullName,
        employeeNameAr: firstEmp.fullNameAr,
        currentPositionTitle: empPos?.title || 'Specialist',
        departmentId: firstEmp.departmentId,
        readinessLevel: 'ready_1_2_years',
        missingCompetencies: [],
        missingQualifications: [],
        linkedIdpIds: matchingIdps.slice(0, 2),
        assignedDevelopmentActivities: [],
        progressPercent: 35,
        progressNotes: '',
        lastReviewedAt: new Date().toISOString().slice(0, 10),
      },
    ]);
  };

  const handleCandidateEmployeeChange = (idx: number, employeeId: string) => {
    const emp = activeEmployees.find((e) => e.id === employeeId);
    if (!emp) return;
    const empPos = activePositions.find((p) => p.id === emp.positionId);
    const matchingIdps = developmentPlans
      .filter((idp) => idp.employeeId === emp.id)
      .map((idp) => idp.id);
    setCandidates((prev) =>
      prev.map((c, i) =>
        i === idx
          ? {
              ...c,
              employeeId: emp.id,
              employeeName: emp.fullName,
              employeeNameAr: emp.fullNameAr,
              currentPositionTitle: empPos?.title || c.currentPositionTitle,
              departmentId: emp.departmentId,
              linkedIdpIds: matchingIdps.slice(0, 2),
            }
          : c,
      ),
    );
  };

  const handleSave = async () => {
    if (!activeCompany || isDemoMode) return;
    const pos = activePositions.find((p) => p.id === positionId);
    if (!pos) {
      toast.error(isAr ? 'يرجى اختيار الوظيفة الحرجة.' : 'Please select a critical position.');
      return;
    }
    const incumbent = activeEmployees.find((e) => e.id === incumbentId);
    setSaving(true);
    try {
      await saveSuccessionPlan(
        activeCompany.id,
        {
          id: editingPlanId,
          position: pos,
          incumbentEmployee: incumbent,
          criticality,
          importanceScore,
          vacancyImpactSummary: vacancyImpact,
          successors: candidates,
        },
        {
          uid: firebaseUser?.uid || '',
          actorName: userProfile?.displayName || firebaseUser?.email || 'Manager',
          actorRole: effectiveRole,
        },
      );
      toast.success(
        isAr ? 'تم حفظ خطة التعاقب الوظيفي بنجاح.' : 'Advisory succession plan saved.',
      );
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save succession plan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Advisory Notice Banner */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-[#102B46]">
        <Info className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
        <span>{t.talentIntel.succession.advisoryBanner}</span>
      </div>

      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.talentIntel.succession.title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{t.talentIntel.succession.subtitle}</p>
        </div>
        {canEdit && (
          <Button
            type="button"
            size="sm"
            variant="accent"
            disabled={isDemoMode || activePositions.length === 0}
            onClick={openCreateModal}
            className="text-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.talentIntel.succession.createBtn}
          </Button>
        )}
      </div>

      {/* Plans List */}
      {successionPlans.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          {t.talentIntel.succession.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {successionPlans.map((plan) => {
            const dept = deptMap.get(plan.departmentId);
            return (
              <div
                key={plan.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <GitBranch className="h-4 w-4 text-[#102B46] shrink-0" />
                      <h4 className="text-sm font-bold text-[#102B46]">
                        {isAr && plan.positionTitleAr ? plan.positionTitleAr : plan.positionTitle}
                      </h4>
                      <span className="text-xs font-medium text-slate-500">
                        · {isAr && dept?.nameAr ? dept.nameAr : dept?.name || plan.departmentId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{plan.vacancyImpactSummary}</p>
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                      <span>
                        {t.talentIntel.succession.criticalityLabel}:{' '}
                        <strong className="text-[#102B46]">
                          {t.talentIntel.succession.criticalities[plan.criticality]}
                        </strong>
                      </span>
                      <span className="tabular-nums">
                        {t.talentIntel.succession.importanceLabel}:{' '}
                        <strong className="text-[#102B46]">{plan.importanceScore}/100</strong>
                      </span>
                      {plan.incumbentEmployeeName && (
                        <span>
                          {t.talentIntel.succession.incumbentLabel}:{' '}
                          <strong className="text-[#102B46]">{plan.incumbentEmployeeName}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {plan.coverageStatus === 'covered_ready_now' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#168B74]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.talentIntel.succession.coverageStatuses.covered_ready_now}
                      </span>
                    ) : plan.coverageStatus === 'no_identified_successor' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {t.talentIntel.succession.coverageStatuses.no_identified_successor}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <Info className="h-3.5 w-3.5" />
                        {t.talentIntel.succession.coverageStatuses.pipeline_in_progress}
                      </span>
                    )}

                    {canEdit && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isDemoMode}
                        onClick={() => openEditModal(plan)}
                        className="text-xs whitespace-nowrap shrink-0"
                      >
                        {t.common.edit}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Successor Candidates Table */}
                {plan.successors.length === 0 ? (
                  <div className="px-4 py-4 bg-red-50/40 text-xs text-red-800 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {t.talentIntel.succession.readinessLevels.no_identified_successor}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 text-start font-semibold">
                            {t.talentIntel.succession.candidateLabel}
                          </th>
                          <th className="px-4 py-2.5 text-start font-semibold">
                            {t.talentIntel.succession.readinessLabel}
                          </th>
                          <th className="px-4 py-2.5 text-start font-semibold">
                            {t.talentIntel.succession.missingCompetenciesLabel}
                          </th>
                          <th className="px-4 py-2.5 text-start font-semibold">
                            {t.talentIntel.succession.linkedIdpLabel}
                          </th>
                          <th className="px-4 py-2.5 text-end font-semibold tabular-nums">
                            {t.talentIntel.succession.progressLabel}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {plan.successors.map((cand) => (
                          <tr key={cand.candidateId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#102B46]">
                                {isAr && cand.employeeNameAr
                                  ? cand.employeeNameAr
                                  : cand.employeeName}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {cand.currentPositionTitle}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-medium text-[#102B46]">
                              {t.talentIntel.succession.readinessLevels[cand.readinessLevel]}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {[...cand.missingCompetencies, ...cand.missingQualifications].join(
                                ', ',
                              ) || '—'}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {cand.linkedIdpIds.length === 0 ? (
                                <span className="text-slate-400">—</span>
                              ) : (
                                <div className="space-y-0.5">
                                  {cand.linkedIdpIds.map((id) => {
                                    const idp = idpMap.get(id);
                                    return (
                                      <p key={id} className="text-[11px] text-[#168B74] font-medium">
                                        {idp ? `${idp.title} (${idp.progressPercent}%)` : id}
                                      </p>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-end font-bold tabular-nums text-[#102B46]">
                              {cand.progressPercent}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Succession Plan Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlanId
                ? t.talentIntel.succession.editBtn
                : t.talentIntel.succession.createBtn}
            </DialogTitle>
            <DialogDescription>{t.talentIntel.succession.advisoryBanner}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.succession.positionLabel}</Label>
                <select
                  value={positionId}
                  disabled={Boolean(editingPlanId)}
                  onChange={(e) => setPositionId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {activePositions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isAr && p.titleAr ? p.titleAr : p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.succession.incumbentLabel}</Label>
                <select
                  value={incumbentId}
                  onChange={(e) => setIncumbentId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="">—</option>
                  {activeEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {isAr && emp.fullNameAr ? emp.fullNameAr : emp.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.succession.criticalityLabel}</Label>
                <select
                  value={criticality}
                  onChange={(e) => setCriticality(e.target.value as SuccessionCriticality)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="mission_critical">
                    {t.talentIntel.succession.criticalities.mission_critical}
                  </option>
                  <option value="high">{t.talentIntel.succession.criticalities.high}</option>
                  <option value="medium">{t.talentIntel.succession.criticalities.medium}</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.succession.importanceLabel}</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={importanceScore}
                  onChange={(e) => setImportanceScore(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">{t.talentIntel.succession.vacancyImpactLabel}</Label>
              <textarea
                rows={2}
                value={vacancyImpact}
                onChange={(e) => setVacancyImpact(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs"
              />
            </div>

            <div className="space-y-2.5 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-[#102B46]">
                  {t.talentIntel.succession.candidateLabel} ({candidates.length})
                </h4>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addCandidateRow}
                  className="text-xs gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {t.talentIntel.succession.addCandidateBtn}
                </Button>
              </div>

              {candidates.map((cand, idx) => {
                const empIdps = developmentPlans.filter((p) => p.employeeId === cand.employeeId);
                return (
                  <div
                    key={cand.candidateId}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#102B46]">#{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCandidates((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.candidateLabel}
                        </Label>
                        <select
                          value={cand.employeeId}
                          onChange={(e) => handleCandidateEmployeeChange(idx, e.target.value)}
                          className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                        >
                          {activeEmployees.map((emp) => (
                            <option key={emp.id} value={emp.id}>
                              {isAr && emp.fullNameAr ? emp.fullNameAr : emp.fullName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.readinessLabel}
                        </Label>
                        <select
                          value={cand.readinessLevel}
                          onChange={(e) => {
                            const val = e.target.value as SuccessionCandidate['readinessLevel'];
                            setCandidates((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, readinessLevel: val } : c)),
                            );
                          }}
                          className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                        >
                          <option value="ready_now">
                            {t.talentIntel.succession.readinessLevels.ready_now}
                          </option>
                          <option value="ready_1_2_years">
                            {t.talentIntel.succession.readinessLevels.ready_1_2_years}
                          </option>
                          <option value="ready_3_5_years">
                            {t.talentIntel.succession.readinessLevels.ready_3_5_years}
                          </option>
                          <option value="development_required">
                            {t.talentIntel.succession.readinessLevels.development_required}
                          </option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.progressLabel}
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={cand.progressPercent}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setCandidates((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, progressPercent: val } : c)),
                            );
                          }}
                          className="h-8 text-xs bg-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.missingCompetenciesLabel}
                        </Label>
                        <Input
                          value={cand.missingCompetencies.join(', ')}
                          onChange={(e) => {
                            const arr = e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            setCandidates((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, missingCompetencies: arr } : c,
                              ),
                            );
                          }}
                          className="h-8 text-xs bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.missingQualificationsLabel}
                        </Label>
                        <Input
                          value={cand.missingQualifications.join(', ')}
                          onChange={(e) => {
                            const arr = e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                            setCandidates((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, missingQualifications: arr } : c,
                              ),
                            );
                          }}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                    </div>

                    {empIdps.length > 0 && (
                      <div className="space-y-1">
                        <Label className="text-[11px]">
                          {t.talentIntel.succession.linkedIdpLabel}
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          {empIdps.map((idp) => {
                            const checked = cand.linkedIdpIds.includes(idp.id);
                            return (
                              <label
                                key={idp.id}
                                className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    setCandidates((prev) =>
                                      prev.map((c, i) => {
                                        if (i !== idx) return c;
                                        const nextIds = e.target.checked
                                          ? Array.from(new Set([...c.linkedIdpIds, idp.id]))
                                          : c.linkedIdpIds.filter((x) => x !== idp.id);
                                        return { ...c, linkedIdpIds: nextIds };
                                      }),
                                    );
                                  }}
                                />
                                {idp.title}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={saving}
              onClick={() => void handleSave()}
            >
              {saving ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
