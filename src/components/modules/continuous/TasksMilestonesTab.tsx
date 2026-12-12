import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Flag,
  History,
  ListChecks,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createObjectiveTask,
  listTaskProgressHistory,
  reviewTaskByManager,
  updateTaskProgressByEmployee,
} from '@/src/services/continuousPerformanceService';
import { downloadProtectedStorageFile } from '@/src/services/workforceService';
import {
  getPriorityTone,
  getTaskStatusTone,
  isTaskApproachingDeadline,
  isTaskOverdue,
} from '@/src/utils/continuousPerformance';
import type {
  Employee,
  EmployeeObjective,
  ObjectiveTask,
  TaskApprovalStatus,
  TaskPriority,
  TaskProgressHistoryEntry,
  TaskStatus,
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

interface TasksMilestonesTabProps {
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  employees: Employee[];
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
}

export function TasksMilestonesTab({
  objectives,
  tasks,
  employees,
  isDemoMode,
  onRefresh,
}: TasksMilestonesTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );

  const [statusFilter, setStatusFilter] = useState('all');
  const [milestonesOnly, setMilestonesOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<ObjectiveTask | null>(null);
  const [taskHistory, setTaskHistory] = useState<TaskProgressHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form
  const [objectiveId, setObjectiveId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [startDate, setStartDate] = useState('2026-11-01');
  const [dueDate, setDueDate] = useState('2026-12-20');
  const [deliverable, setDeliverable] = useState('');
  const [isMilestone, setIsMilestone] = useState(false);
  const [requiresApproval, setRequiresApproval] = useState(true);

  // Progress / Review form
  const [progStatus, setProgStatus] = useState<Exclude<TaskStatus, 'cancelled'>>('in_progress');
  const [progPercent, setProgPercent] = useState('50');
  const [empComment, setEmpComment] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [mgrComment, setMgrComment] = useState('');

  const objMap = useMemo(() => new Map(objectives.map((o) => [o.id, o])), [objectives]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const approvalLabel = (st: TaskApprovalStatus) => {
    switch (st) {
      case 'pending':
        return t.continuousPerf.tasks.approvalStatuses.pending_review;
      case 'changes_requested':
        return t.continuousPerf.tasks.approvalStatuses.revision_requested;
      case 'approved':
        return t.continuousPerf.tasks.approvalStatuses.approved;
      default:
        return t.continuousPerf.tasks.approvalStatuses.not_required;
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((tk) => {
      if (statusFilter !== 'all' && tk.status !== statusFilter) return false;
      if (milestonesOnly && !tk.isMilestone) return false;
      if (overdueOnly && !isTaskOverdue(tk)) return false;
      return true;
    });
  }, [tasks, statusFilter, milestonesOnly, overdueOnly]);

  const openCreate = () => {
    const firstObj = objectives[0];
    setObjectiveId(firstObj?.id || '');
    setEmployeeId(firstObj?.employeeId || employees[0]?.id || '');
    setTitle('');
    setDescription('');
    setDeliverable('');
    setIsMilestone(false);
    setRequiresApproval(true);
    setCreateOpen(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const obj = objMap.get(objectiveId);
    const emp = empMap.get(employeeId);
    if (!obj || !emp) {
      toast.error('Select both an objective and an employee.');
      return;
    }
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      await createObjectiveTask(activeCompany.id, firebaseUser.uid, actorName, effectiveRole, {
        objective: obj,
        employee: emp,
        title,
        description,
        priority,
        startDate,
        dueDate,
        expectedDeliverable: deliverable,
        isMilestone,
        requiresManagerApproval: requiresApproval,
      });
      toast.success(t.common.save);
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create task.');
    } finally {
      setSaving(false);
    }
  };

  const openTaskWorkspace = async (task: ObjectiveTask) => {
    setActiveTask(task);
    setProgStatus(task.status === 'cancelled' ? 'in_progress' : task.status);
    setProgPercent(String(task.completionPercent ?? 0));
    setEmpComment(task.employeeComments || '');
    setEvidenceSummary(task.supportingEvidenceSummary || '');
    setEvidenceFile(null);
    setMgrComment(task.managerComments || '');
    setTaskHistory([]);

    if (!activeCompany || task.isDemo) return;
    setLoadingHistory(true);
    try {
      const hist = await listTaskProgressHistory(activeCompany.id, task.id);
      setTaskHistory(hist);
    } catch {
      setTaskHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleEmployeeProgressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || !activeTask || isDemoMode) return;
    if (evidenceFile && evidenceFile.size > 8 * 1024 * 1024) {
      toast.error(t.employees.docSizeError);
      return;
    }
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Employee';
      const siblingTasks = tasks.filter((x) => x.objectiveId === activeTask.objectiveId);
      await updateTaskProgressByEmployee(
        activeCompany.id,
        activeTask,
        siblingTasks,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          status: progStatus,
          completionPercent: Number(progPercent) || 0,
          employeeComments: empComment,
          supportingEvidenceSummary: evidenceSummary,
          evidenceFile,
        },
      );
      toast.success(t.common.save);
      setActiveTask(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update task progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleManagerDecision = async (decision: 'approved' | 'changes_requested') => {
    if (!activeCompany || !firebaseUser || !activeTask || isDemoMode) return;
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      await reviewTaskByManager(
        activeCompany.id,
        activeTask,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        decision,
        mgrComment,
      );
      toast.success(t.common.save);
      setActiveTask(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to record manager review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-44 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.continuousPerf.filters.allStatuses}</SelectItem>
              {(['not_started', 'in_progress', 'blocked', 'completed', 'cancelled'] as TaskStatus[]).map(
                (st) => (
                  <SelectItem key={st} value={st}>
                    {t.continuousPerf.tasks.statuses[st]}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-md px-3 h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={milestonesOnly}
              onChange={(e) => setMilestonesOnly(e.target.checked)}
            />
            <span>{t.continuousPerf.filters.milestonesOnly}</span>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-md px-3 h-9 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
            />
            <span>{t.continuousPerf.filters.overdueOnly}</span>
          </label>
        </div>

        {canManage && !isDemoMode && objectives.length > 0 && (
          <Button
            type="button"
            onClick={openCreate}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            {t.continuousPerf.tasks.createBtn}
          </Button>
        )}
      </div>

      {filteredTasks.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-10 text-center space-y-2">
            <ListChecks className="h-9 w-9 text-[#168B74] mx-auto" />
            <p className="text-xs text-slate-500">{t.continuousPerf.tasks.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((tk) => {
            const obj = objMap.get(tk.objectiveId);
            const emp = empMap.get(tk.employeeId);
            const overdue = isTaskOverdue(tk);
            const approaching = !overdue && isTaskApproachingDeadline(tk);

            return (
              <Card key={tk.id} className="border-slate-200 bg-white">
                <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      {tk.isMilestone && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#168B74] border border-[#168B74]/30 px-1.5 py-0.5 rounded">
                          <Flag className="h-3 w-3" />
                          {t.continuousPerf.tasks.milestoneBadge}
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-[#102B46]">
                        {isAr ? tk.titleAr || tk.title : tk.title}
                      </h4>
                      {overdue && (
                        <span className="text-[10px] font-semibold text-red-700 border border-red-200 bg-red-50 px-1.5 py-0.5 rounded">
                          {t.continuousPerf.tasks.overdueBadge}
                        </span>
                      )}
                      {approaching && (
                        <span className="text-[10px] font-semibold text-amber-800 border border-amber-200 bg-amber-50 px-1.5 py-0.5 rounded">
                          {t.continuousPerf.tasks.approachingBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {obj ? (isAr ? obj.titleAr || obj.title : obj.title) : tk.objectiveId} ·{' '}
                      {emp ? (isAr ? emp.fullNameAr || emp.fullName : emp.fullName) : tk.employeeId} ·{' '}
                      <span className={`font-semibold ${getPriorityTone(tk.priority)}`}>
                        {t.continuousPerf.tasks.priorities[tk.priority]}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="text-end tabular-nums">
                      <span className="text-[11px] text-slate-400 block">
                        <Clock className="h-3 w-3 inline me-1" />
                        {tk.dueDate}
                      </span>
                      <span className="font-bold text-[#102B46]">{tk.completionPercent}%</span>
                    </div>

                    <div className="space-y-1 text-end">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${getTaskStatusTone(
                          tk.status,
                        )}`}
                      >
                        {t.continuousPerf.tasks.statuses[tk.status]}
                      </span>
                      {tk.requiresManagerApproval && (
                        <span className="block text-[10px] text-slate-500">
                          {approvalLabel(tk.completionApprovalStatus)}
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void openTaskWorkspace(tk)}
                      className="text-xs"
                    >
                      {t.continuousPerf.tasks.updateProgressBtn}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Task Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.continuousPerf.tasks.createTitle}</DialogTitle>
            <DialogDescription>{t.continuousPerf.subtitle}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.objectiveLabel}</Label>
                <Select
                  value={objectiveId}
                  onValueChange={(v) => {
                    setObjectiveId(v);
                    const obj = objMap.get(v);
                    if (obj?.employeeId) setEmployeeId(obj.employeeId);
                  }}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {objectives.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {isAr ? o.titleAr || o.title : o.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.employeeLabel}</Label>
                <Select value={employeeId} onValueChange={setEmployeeId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employees
                      .filter((e) => e.status === 'active')
                      .map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {isAr ? e.fullNameAr || e.fullName : e.fullName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.tasks.titleLabel}</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1 text-xs" />
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.priorityLabel}</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['low', 'medium', 'high', 'critical'] as TaskPriority[]).map((p) => (
                      <SelectItem key={p} value={p}>
                        {t.continuousPerf.tasks.priorities[p]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.deliverable}</Label>
                <Input value={deliverable} onChange={(e) => setDeliverable(e.target.value)} className="mt-1 text-xs" />
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.startDate}</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.tasks.dueDate}</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required className="mt-1 text-xs" />
              </div>

              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.tasks.descLabel}</Label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMilestone}
                    onChange={(e) => setIsMilestone(e.target.checked)}
                  />
                  <span>{t.continuousPerf.tasks.isMilestone}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresApproval}
                    onChange={(e) => setRequiresApproval(e.target.checked)}
                  />
                  <span>{t.continuousPerf.tasks.requiresApproval}</span>
                </label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#102B46] hover:bg-[#102B46]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.tasks.createBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Task Progress & Manager Review Workspace Dialog */}
      <Dialog open={Boolean(activeTask)} onOpenChange={() => setActiveTask(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {activeTask ? (isAr ? activeTask.titleAr || activeTask.title : activeTask.title) : ''}
            </DialogTitle>
            <DialogDescription>
              {activeTask?.expectedDeliverable || ''} · Due {activeTask?.dueDate || ''}
            </DialogDescription>
          </DialogHeader>

          {activeTask && (
            <div className="space-y-4">
              {activeTask.evidenceStoragePath && activeCompany && (
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span className="truncate font-medium text-[#102B46]">
                    {activeTask.evidenceFileName || 'Evidence Attachment'}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void downloadProtectedStorageFile(
                        activeCompany.id,
                        activeTask.evidenceStoragePath!,
                        activeTask.evidenceFileName || 'evidence',
                      )
                    }
                    className="gap-1 text-xs bg-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.continuousPerf.tasks.downloadAttachment}
                  </Button>
                </div>
              )}

              {!isDemoMode &&
                activeTask.completionApprovalStatus !== 'approved' &&
                (firebaseUser?.uid === activeTask.linkedEmployeeUserId || canManage) && (
                  <form
                    onSubmit={handleEmployeeProgressSubmit}
                    className="rounded-lg border border-slate-200 p-3.5 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">{t.continuousPerf.tasks.statusLabel}</Label>
                        <Select
                          value={progStatus}
                          onValueChange={(v) => {
                            const next = v as Exclude<TaskStatus, 'cancelled'>;
                            setProgStatus(next);
                            if (next === 'completed') setProgPercent('100');
                          }}
                        >
                          <SelectTrigger className="mt-1 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(['not_started', 'in_progress', 'blocked', 'completed'] as const).map(
                              (st) => (
                                <SelectItem key={st} value={st}>
                                  {t.continuousPerf.tasks.statuses[st]}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs">{t.continuousPerf.tasks.progressPercent}</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={progPercent}
                          onChange={(e) => setProgPercent(e.target.value)}
                          className="mt-1 text-xs tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs">{t.continuousPerf.tasks.employeeComment}</Label>
                      <Input
                        value={empComment}
                        onChange={(e) => setEmpComment(e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">{t.continuousPerf.tasks.evidenceSummary}</Label>
                      <Input
                        value={evidenceSummary}
                        onChange={(e) => setEvidenceSummary(e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">{t.continuousPerf.tasks.attachFile}</Label>
                      <Input
                        type="file"
                        accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                        className="mt-1 text-xs"
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        disabled={saving}
                        className="bg-[#168B74] hover:bg-[#168B74]/90 text-white text-xs"
                      >
                        {saving ? t.common.saving : t.continuousPerf.tasks.updateProgressBtn}
                      </Button>
                    </div>
                  </form>
                )}

              {!isDemoMode &&
                canManage &&
                activeTask.requiresManagerApproval &&
                activeTask.completionApprovalStatus !== 'approved' && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                    <Label className="text-xs font-bold text-[#102B46]">
                      {t.continuousPerf.tasks.managerComment}
                    </Label>
                    <Input
                      value={mgrComment}
                      onChange={(e) => setMgrComment(e.target.value)}
                      className="bg-white text-xs"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={saving}
                        onClick={() => void handleManagerDecision('changes_requested')}
                        className="gap-1.5 text-xs border-amber-300 text-amber-800 bg-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t.continuousPerf.tasks.requestRevision}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={saving}
                        onClick={() => void handleManagerDecision('approved')}
                        className="gap-1.5 text-xs bg-[#102B46] hover:bg-[#102B46]/90 text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.continuousPerf.tasks.approveCompletion}
                      </Button>
                    </div>
                  </div>
                )}

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-[#102B46] flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5" />
                  {t.continuousPerf.tasks.historyTitle}
                </h4>
                {loadingHistory ? (
                  <p className="text-xs text-slate-500">{t.common.loading}</p>
                ) : taskHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.continuousPerf.tasks.noHistory}</p>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {taskHistory.map((h) => (
                      <div
                        key={h.id}
                        className="rounded border border-slate-200 px-3 py-2 text-xs bg-white flex items-start justify-between gap-2"
                      >
                        <div>
                          <p className="font-medium text-[#102B46]">{h.note}</p>
                          <p className="text-[11px] text-slate-500">
                            {h.actorName} · {h.actionType}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-[#168B74] tabular-nums shrink-0">
                          {h.previousPercent}% → {h.newPercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
