import React, { useMemo, useState } from 'react';
import { Calendar, Lock, Play, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  assignEvaluationsForCycle,
  createEvaluationCycle,
  updateEvaluationCycleStatus,
} from '@/src/services/evaluationService';
import type {
  CompanyMember,
  Department,
  Employee,
  EmployeeEvaluation,
  EvaluationCycle,
  EvaluationCycleType,
  EvaluationFramework,
  EvaluationTemplate,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface EvaluationCyclesTabProps {
  cycles: EvaluationCycle[];
  frameworks: EvaluationFramework[];
  templates: EvaluationTemplate[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  members: CompanyMember[];
  evaluations: EmployeeEvaluation[];
  onRefresh: () => Promise<void>;
}

export function EvaluationCyclesTab({
  cycles,
  frameworks,
  templates,
  departments,
  positions,
  employees,
  members,
  evaluations,
  onRefresh,
}: EvaluationCyclesTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManageCycles = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [createOpen, setCreateOpen] = useState(false);
  const [assignCycle, setAssignCycle] = useState<EvaluationCycle | null>(null);
  const [saving, setSaving] = useState(false);

  // Create Cycle State
  const [name, setName] = useState('Q4 2026 Performance Review');
  const [nameAr, setNameAr] = useState('دورة تقييم الأداء للربع الرابع 2026');
  const [cycleType, setCycleType] = useState<EvaluationCycleType>('quarterly');
  const [periodLabel, setPeriodLabel] = useState('Q4 2026');
  const [frameworkId, setFrameworkId] = useState('');
  const [startDate, setStartDate] = useState('2026-10-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [measurementCutoffDate, setMeasurementCutoffDate] = useState('2026-12-20');
  const [selfDeadline, setSelfDeadline] = useState('2026-12-15');
  const [managerDeadline, setManagerDeadline] = useState('2026-12-28');

  // Assignment State
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [filterDeptId, setFilterDeptId] = useState('all');
  const [overrideEvaluatorUid, setOverrideEvaluatorUid] = useState('default');

  const activeFrameworks = frameworks.filter((f) => f.status === 'active');
  const approvedTemplates = templates.filter((tpl) => tpl.approvalStatus === 'approved');
  const activeEmployees = employees.filter((e) => e.status === 'active');

  const evaluatorCandidates = useMemo(
    () =>
      members.filter(
        (m) =>
          m.status === 'active' &&
          ['company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(m.role),
      ),
    [members],
  );

  const filteredAssignEmployees = useMemo(() => {
    return activeEmployees.filter((emp) => {
      if (filterDeptId !== 'all' && emp.departmentId !== filterDeptId) return false;
      return true;
    });
  }, [activeEmployees, filterDeptId]);

  const handleOpenCreate = () => {
    if (activeFrameworks.length === 0) {
      toast.error('Create an Evaluation Framework first.');
      return;
    }
    setFrameworkId(activeFrameworks[0].id);
    setCreateOpen(true);
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || !frameworkId) return;
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Admin';
      await createEvaluationCycle(activeCompany.id, firebaseUser.uid, actorName, effectiveRole, {
        name,
        nameAr,
        cycleType,
        periodLabel,
        frameworkId,
        startDate,
        endDate,
        measurementCutoffDate: measurementCutoffDate || undefined,
        selfAssessmentDeadline: selfDeadline,
        managerReviewDeadline: managerDeadline,
        departmentIds: [],
        positionIds: [],
        employeeIds: [],
        status: 'open',
      });
      toast.success(t.common.save);
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create cycle.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (cyc: EvaluationCycle, status: EvaluationCycle['status']) => {
    if (!activeCompany || !firebaseUser) return;
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Admin';
      await updateEvaluationCycleStatus(
        activeCompany.id,
        cyc.id,
        cyc.name,
        status,
        firebaseUser.uid,
        actorName,
        effectiveRole,
      );
      toast.success(t.common.save);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update cycle.');
    }
  };

  const openAssignDialog = (cyc: EvaluationCycle) => {
    if (approvedTemplates.length === 0) {
      toast.error('Approve and publish at least one Evaluation Template first.');
      return;
    }
    setAssignCycle(cyc);
    setSelectedTemplateId(approvedTemplates[0].id);
    setSelectedEmployeeIds([]);
    setFilterDeptId('all');
    setOverrideEvaluatorUid('default');
  };

  const handleAssignSubmit = async () => {
    if (!activeCompany || !firebaseUser || !assignCycle) return;
    const tpl = approvedTemplates.find((x) => x.id === selectedTemplateId);
    const fw = frameworks.find((x) => x.id === assignCycle.frameworkId) || activeFrameworks[0];
    if (!tpl || !fw) {
      toast.error('Select an approved template.');
      return;
    }
    if (selectedEmployeeIds.length === 0) {
      toast.error('Select at least one employee.');
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Admin';
      const targetEmps = activeEmployees.filter((e) => selectedEmployeeIds.includes(e.id));
      const overrideMember =
        overrideEvaluatorUid !== 'default'
          ? evaluatorCandidates.find((m) => m.userId === overrideEvaluatorUid)
          : undefined;

      const res = await assignEvaluationsForCycle(
        activeCompany.id,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          cycle: assignCycle,
          template: tpl,
          framework: fw,
          employees: targetEmps,
          allEmployees: employees,
          departments,
          positions,
          overrideEvaluatorUid: overrideMember?.userId,
          overrideEvaluatorName: overrideMember?.displayName,
        },
      );

      if (res.skippedDuplicates.length > 0) {
        toast.info(
          `Assigned ${res.createdCount} evaluations. Skipped ${res.skippedDuplicates.length} duplicate active evaluation(s).`,
        );
      } else {
        toast.success(`Assigned ${res.createdCount} evaluations.`);
      }
      setAssignCycle(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to assign evaluations.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102B46]">{t.evaluations.tabCycles}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quarterly, mid-year, and annual cycles with deadline tracking and duplicate prevention.
          </p>
        </div>
        {canManageCycles && (
          <Button
            onClick={handleOpenCreate}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-2"
          >
            <Plus className="h-4 w-4" />
            {t.evaluations.createCycle}
          </Button>
        )}
      </div>

      {cycles.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center space-y-3">
            <Calendar className="h-9 w-9 text-[#168B74] mx-auto" />
            <h3 className="text-sm font-bold text-[#102B46]">{t.evaluations.createCycle}</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Create your first evaluation cycle to set self-assessment and manager review deadlines and assign employees.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cycles.map((cyc) => {
            const cycleEvals = evaluations.filter((ev) => ev.cycleId === cyc.id);
            const completedCount = cycleEvals.filter((ev) =>
              ['manager_submitted', 'approved', 'closed'].includes(ev.status),
            ).length;
            const completionPct =
              cycleEvals.length > 0 ? Math.round((completedCount / cycleEvals.length) * 100) : 0;

            return (
              <Card key={cyc.id} className="border-slate-200 bg-white">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#102B46]">
                          {isAr ? cyc.nameAr || cyc.name : cyc.name}
                        </h3>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-700">
                          {cyc.periodLabel}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                            cyc.status === 'open'
                              ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {cyc.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {cyc.startDate} → {cyc.endDate} · Self due {cyc.selfAssessmentDeadline} · Mgr due{' '}
                        {cyc.managerReviewDeadline}
                        {cyc.measurementCutoffDate ? ` · Cutoff ${cyc.measurementCutoffDate}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        {completedCount} / {cycleEvals.length} {t.evaluations.kpiCompleted}
                      </span>
                      <span className="font-bold text-[#102B46] tabular-nums">{completionPct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#168B74] transition-all"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>

                  {canManageCycles && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      {cyc.status === 'open' && (
                        <Button
                          size="sm"
                          onClick={() => openAssignDialog(cyc)}
                          className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
                        >
                          <Users className="h-3.5 w-3.5" />
                          {t.evaluations.assignEmployees}
                        </Button>
                      )}
                      {cyc.status !== 'open' && cyc.status !== 'archived' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleStatusChange(cyc, 'open')}
                          className="gap-1.5 text-xs"
                        >
                          <Play className="h-3.5 w-3.5 text-[#168B74]" />
                          {t.evaluations.openCycle}
                        </Button>
                      )}
                      {cyc.status === 'open' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleStatusChange(cyc, 'closed')}
                          className="gap-1.5 text-xs ms-auto"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          {t.evaluations.closeCycle}
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Cycle Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.evaluations.createCycle}</DialogTitle>
            <DialogDescription>
              Define cycle dates and deadlines for employee self-assessments and manager reviews.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCycle} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.evaluations.cycleNameEn}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.cycleNameAr}</Label>
                <Input
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  dir="rtl"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.frequencyLabel}</Label>
                <Select
                  value={cycleType}
                  onValueChange={(v) => setCycleType(v as EvaluationCycleType)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quarterly">{t.evaluations.freqQuarterly}</SelectItem>
                    <SelectItem value="mid_year">{t.evaluations.freqMidYear}</SelectItem>
                    <SelectItem value="annual">{t.evaluations.freqAnnual}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.periodLabel}</Label>
                <Input
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">{t.evaluations.tabFrameworks}</Label>
                <Select value={frameworkId} onValueChange={setFrameworkId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {activeFrameworks.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {isAr ? f.nameAr || f.name : f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.startDate}</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.endDate}</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.selfDeadline}</Label>
                <Input
                  type="date"
                  value={selfDeadline}
                  onChange={(e) => setSelfDeadline(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.managerDeadline}</Label>
                <Input
                  type="date"
                  value={managerDeadline}
                  onChange={(e) => setManagerDeadline(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.evalIntegration.cutoffDateLabel}</Label>
                <Input
                  type="date"
                  value={measurementCutoffDate}
                  onChange={(e) => setMeasurementCutoffDate(e.target.value)}
                  className="mt-1"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {t.continuousPerf.evalIntegration.cutoffHelp}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#102B46] hover:bg-[#102B46]/90 text-white"
              >
                {saving ? t.common.saving : t.evaluations.createCycle}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Employees Dialog */}
      <Dialog open={Boolean(assignCycle)} onOpenChange={() => setAssignCycle(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.evaluations.assignModalTitle}</DialogTitle>
            <DialogDescription>{t.evaluations.assignModalDesc}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.evaluations.selectTemplate}</Label>
                <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {approvedTemplates.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {isAr ? tpl.titleAr || tpl.title : tpl.title} ({tpl.criteria.length} criteria)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.overrideEvaluator}</Label>
                <Select value={overrideEvaluatorUid} onValueChange={setOverrideEvaluatorUid}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">{t.evaluations.defaultDirectManager}</SelectItem>
                    {evaluatorCandidates.map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.displayName} ({m.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-bold text-[#102B46]">
                  {t.evaluations.selectEmployees} ({selectedEmployeeIds.length})
                </Label>
                <div className="flex items-center gap-2">
                  <Select value={filterDeptId} onValueChange={setFilterDeptId}>
                    <SelectTrigger className="h-8 text-xs w-48 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.evaluations.allDepts}</SelectItem>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {isAr ? d.nameAr || d.name : d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedEmployeeIds(filteredAssignEmployees.map((e) => e.id))}
                  >
                    Select All
                  </Button>
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredAssignEmployees.map((emp) => {
                  const deptName = departments.find((d) => d.id === emp.departmentId)?.name || '';
                  const alreadyAssigned = evaluations.some(
                    (ev) => ev.cycleId === assignCycle?.id && ev.employeeId === emp.id,
                  );
                  return (
                    <label
                      key={emp.id}
                      className={`flex items-center justify-between gap-2 p-2 rounded border text-xs bg-white cursor-pointer ${
                        alreadyAssigned ? 'opacity-60 border-slate-200' : 'border-slate-200 hover:border-[#168B74]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          disabled={alreadyAssigned}
                          checked={selectedEmployeeIds.includes(emp.id)}
                          onChange={() => {
                            setSelectedEmployeeIds((prev) =>
                              prev.includes(emp.id)
                                ? prev.filter((id) => id !== emp.id)
                                : [...prev, emp.id],
                            );
                          }}
                        />
                        <span className="truncate font-medium text-[#102B46]">
                          {isAr ? emp.fullNameAr || emp.fullName : emp.fullName}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {alreadyAssigned ? 'Assigned' : deptName}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssignCycle(null)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              disabled={saving || selectedEmployeeIds.length === 0}
              onClick={() => void handleAssignSubmit()}
              className="bg-[#168B74] hover:bg-[#168B74]/90 text-white"
            >
              {saving ? t.common.saving : t.evaluations.confirmAssign}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
