import React, { useMemo, useState } from 'react';
import { GitBranch, Pencil, Plus, Search, Target } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { createObjective, updateObjective } from '@/src/services/continuousPerformanceService';
import { getObjectiveStatusTone, getPriorityTone } from '@/src/utils/continuousPerformance';
import type {
  Department,
  Employee,
  EmployeeObjective,
  ObjectiveScope,
  ObjectiveStatus,
  ObjectiveType,
  Position,
  TaskPriority,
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

interface ObjectivesTabProps {
  objectives: EmployeeObjective[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
}

export function ObjectivesTab({
  objectives,
  departments,
  positions,
  employees,
  isDemoMode,
  onRefresh,
}: ObjectivesTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );
  const canCreateCompanyLevel = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingObj, setEditingObj] = useState<EmployeeObjective | null>(null);
  const [saving, setSaving] = useState(false);

  // Create Objective Form State
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [description, setDescription] = useState('');
  const [objectiveType, setObjectiveType] = useState<ObjectiveType>('individual');
  const [scope, setScope] = useState<ObjectiveScope>('employee');
  const [parentObjectiveId, setParentObjectiveId] = useState('none');
  const [departmentId, setDepartmentId] = useState('none');
  const [positionId, setPositionId] = useState('none');
  const [employeeId, setEmployeeId] = useState('none');
  const [startDate, setStartDate] = useState('2026-10-01');
  const [dueDate, setDueDate] = useState('2026-12-31');
  const [targetValue, setTargetValue] = useState('100');
  const [measurementUnit, setMeasurementUnit] = useState('%');
  const [weight, setWeight] = useState('25');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [positionKpiId, setPositionKpiId] = useState('none');
  const [successCriteria, setSuccessCriteria] = useState('');

  // Edit / Progress Update State
  const [editStatus, setEditStatus] = useState<ObjectiveStatus>('active');
  const [editProgress, setEditProgress] = useState('0');
  const [editEvidenceNotes, setEditEvidenceNotes] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);
  const objMap = useMemo(() => new Map(objectives.map((o) => [o.id, o])), [objectives]);

  const selectedPosKpis = useMemo(() => {
    if (positionId === 'none') return [];
    return posMap.get(positionId)?.kpis || [];
  }, [positionId, posMap]);

  const filteredObjectives = useMemo(() => {
    const q = search.trim().toLowerCase();
    return objectives.filter((o) => {
      if (typeFilter !== 'all' && o.objectiveType !== typeFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (deptFilter !== 'all' && o.departmentId !== deptFilter) return false;
      if (q) {
        const hay = `${o.title} ${o.titleAr || ''} ${o.description || ''} ${o.positionKpiName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [objectives, typeFilter, statusFilter, deptFilter, search]);

  const openCreate = () => {
    setTitle('');
    setTitleAr('');
    setDescription('');
    setObjectiveType(canCreateCompanyLevel ? 'department' : 'individual');
    setScope(canCreateCompanyLevel ? 'employee' : 'employee');
    setParentObjectiveId('none');
    setDepartmentId(departments[0]?.id || 'none');
    setPositionId('none');
    setEmployeeId(employees[0]?.id || 'none');
    setPositionKpiId('none');
    setSuccessCriteria('');
    setCreateOpen(true);
  };

  const handleSelectEmployee = (val: string) => {
    setEmployeeId(val);
    const emp = empMap.get(val);
    if (emp) {
      if (emp.departmentId) setDepartmentId(emp.departmentId);
      if (emp.positionId) setPositionId(emp.positionId);
      setPositionKpiId('none');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    setSaving(true);
    try {
      const emp = employeeId !== 'none' ? empMap.get(employeeId) : undefined;
      const mgrEmp = emp?.managerEmployeeId ? empMap.get(emp.managerEmployeeId) : undefined;
      const selectedKpi = selectedPosKpis.find((k) => k.id === positionKpiId);
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';

      await createObjective(activeCompany.id, firebaseUser.uid, actorName, effectiveRole, {
        title,
        titleAr,
        description,
        objectiveType,
        scope,
        parentObjectiveId: parentObjectiveId !== 'none' ? parentObjectiveId : undefined,
        departmentId: departmentId !== 'none' ? departmentId : emp?.departmentId,
        positionId: positionId !== 'none' ? positionId : emp?.positionId,
        branchId: emp?.branchId || deptMap.get(departmentId)?.branchId,
        employeeId: scope === 'employee' && emp ? emp.id : undefined,
        linkedEmployeeUserId: scope === 'employee' && emp?.linkedUserId ? emp.linkedUserId : undefined,
        managerEmployeeId: emp?.managerEmployeeId,
        managerUid: mgrEmp?.linkedUserId || firebaseUser.uid,
        managerName: mgrEmp?.fullName || actorName,
        startDate,
        dueDate,
        targetValue: targetValue ? Number(targetValue) : undefined,
        targetDisplay: targetValue ? `${targetValue} ${measurementUnit}`.trim() : undefined,
        measurementUnit,
        weight: Number(weight) || 0,
        priority,
        positionKpiId: selectedKpi?.id,
        positionKpiName: selectedKpi?.name,
        successCriteria,
        status: 'active',
      });
      toast.success(t.common.save);
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create objective.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (obj: EmployeeObjective) => {
    setEditingObj(obj);
    setEditStatus(obj.status);
    setEditProgress(String(obj.progressPercent ?? 0));
    setEditEvidenceNotes(obj.supportingEvidenceNotes || '');
    setEditTitle(obj.title);
    setEditDueDate(obj.dueDate);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || !editingObj || isDemoMode) return;
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'User';
      const isEmployeeProgressOnly =
        !canManage && editingObj.linkedEmployeeUserId === firebaseUser.uid;
      await updateObjective(
        activeCompany.id,
        editingObj.id,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          title: editTitle,
          dueDate: editDueDate,
          status: editStatus,
          progressPercent: Number(editProgress) || 0,
          supportingEvidenceNotes: editEvidenceNotes,
        },
        { employeeProgressOnly: isEmployeeProgressOnly },
      );
      toast.success(t.common.save);
      setEditingObj(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update objective.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.continuousPerf.filters.searchPlaceholder}
              className="ps-8 h-9 text-xs bg-white"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 w-40 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.continuousPerf.filters.allTypes}</SelectItem>
              {(['strategic', 'department', 'individual', 'operational', 'development'] as ObjectiveType[]).map(
                (tp) => (
                  <SelectItem key={tp} value={tp}>
                    {t.continuousPerf.objectives.types[tp]}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-40 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.continuousPerf.filters.allStatuses}</SelectItem>
              {(['draft', 'active', 'at_risk', 'completed', 'cancelled'] as ObjectiveStatus[]).map(
                (st) => (
                  <SelectItem key={st} value={st}>
                    {t.continuousPerf.objectives.statuses[st]}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          {canManage && (
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="h-9 w-44 text-xs bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.continuousPerf.filters.allDepartments}</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {isAr ? d.nameAr || d.name : d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {canManage && !isDemoMode && (
          <Button
            type="button"
            onClick={openCreate}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            {t.continuousPerf.objectives.assignBtn}
          </Button>
        )}
      </div>

      {filteredObjectives.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-10 text-center space-y-2">
            <Target className="h-9 w-9 text-[#168B74] mx-auto" />
            <h3 className="text-sm font-bold text-[#102B46]">{t.continuousPerf.objectives.empty}</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {t.continuousPerf.objectives.emptyDesc}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredObjectives.map((obj) => {
            const parent = obj.parentObjectiveId ? objMap.get(obj.parentObjectiveId) : undefined;
            const dept = obj.departmentId ? deptMap.get(obj.departmentId) : undefined;
            const emp = obj.employeeId ? empMap.get(obj.employeeId) : undefined;
            const childCount = objectives.filter((c) => c.parentObjectiveId === obj.id).length;
            const canEditThis =
              !isDemoMode &&
              (canManage || (firebaseUser?.uid && obj.linkedEmployeeUserId === firebaseUser.uid));

            return (
              <Card key={obj.id} className="border-slate-200 bg-white">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-[#102B46] uppercase tracking-wider">
                          {t.continuousPerf.objectives.types[obj.objectiveType]}
                        </span>
                        <span>·</span>
                        <span>{t.continuousPerf.objectives.scopes[obj.scope]}</span>
                        <span>·</span>
                        <span className={`font-semibold ${getPriorityTone(obj.priority)}`}>
                          {t.continuousPerf.tasks.priorities[obj.priority]}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#102B46]">
                        {isAr ? obj.titleAr || obj.title : obj.title}
                      </h3>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 ${getObjectiveStatusTone(
                        obj.status,
                      )}`}
                    >
                      {t.continuousPerf.objectives.statuses[obj.status]}
                    </span>
                  </div>

                  {obj.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{obj.description}</p>
                  )}

                  {parent && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-[#168B74] shrink-0" />
                      <span className="truncate">
                        {t.continuousPerf.objectives.cascadingBadge}:{' '}
                        <strong className="text-[#102B46]">
                          {isAr ? parent.titleAr || parent.title : parent.title}
                        </strong>
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-400 block">{t.continuousPerf.objectives.employee}</span>
                      <span className="font-medium text-[#102B46] truncate block">
                        {emp ? (isAr ? emp.fullNameAr || emp.fullName : emp.fullName) : dept ? (isAr ? dept.nameAr || dept.name : dept.name) : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t.continuousPerf.objectives.dueDate}</span>
                      <span className="font-medium text-[#102B46] tabular-nums">{obj.dueDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t.continuousPerf.objectives.targetValue}</span>
                      <span className="font-medium text-[#102B46] tabular-nums">
                        {obj.targetDisplay ||
                          (obj.targetValue !== undefined
                            ? `${obj.targetValue} ${obj.measurementUnit || ''}`
                            : '—')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">{t.continuousPerf.objectives.weight}</span>
                      <span className="font-medium text-[#102B46] tabular-nums">{obj.weight}%</span>
                    </div>
                  </div>

                  {obj.positionKpiName && (
                    <p className="text-[11px] text-[#168B74] font-medium">
                      {t.continuousPerf.objectives.linkedKpi}: {obj.positionKpiName}
                    </p>
                  )}

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">{t.continuousPerf.objectives.progress}</span>
                      <span className="font-bold text-[#102B46] tabular-nums">
                        {obj.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#168B74] transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, obj.progressPercent))}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>
                      {childCount > 0
                        ? `${childCount} ${t.continuousPerf.objectives.childObjectives}`
                        : obj.managerName
                          ? `${t.continuousPerf.objectives.manager}: ${obj.managerName}`
                          : ''}
                    </span>
                    {canEditThis && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(obj)}
                        className="h-7 text-xs gap-1"
                      >
                        <Pencil className="h-3 w-3" />
                        {t.continuousPerf.objectives.updateProgressBtn}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Objective Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {t.continuousPerf.objectives.createTitle}
            </DialogTitle>
            <DialogDescription>
              {t.continuousPerf.subtitle}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.titleLabel} (EN)</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.titleLabel} (AR)</Label>
                <Input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} dir="rtl" className="mt-1 text-xs" />
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.typeLabel}</Label>
                <Select value={objectiveType} onValueChange={(v) => setObjectiveType(v as ObjectiveType)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['strategic', 'department', 'individual', 'operational', 'development'] as ObjectiveType[]).map(
                      (tp) => (
                        <SelectItem key={tp} value={tp}>
                          {t.continuousPerf.objectives.types[tp]}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.scopeLabel}</Label>
                <Select value={scope} onValueChange={(v) => setScope(v as ObjectiveScope)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {canCreateCompanyLevel && (
                      <SelectItem value="company">{t.continuousPerf.objectives.scopes.company}</SelectItem>
                    )}
                    <SelectItem value="department">{t.continuousPerf.objectives.scopes.department}</SelectItem>
                    <SelectItem value="employee">{t.continuousPerf.objectives.scopes.employee}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.objectives.parentObjective}</Label>
                <Select value={parentObjectiveId} onValueChange={setParentObjectiveId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t.continuousPerf.objectives.noParent}</SelectItem>
                    {objectives.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        [{t.continuousPerf.objectives.scopes[o.scope]}] {isAr ? o.titleAr || o.title : o.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.department}</Label>
                <Select value={departmentId} onValueChange={setDepartmentId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {isAr ? d.nameAr || d.name : d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {scope === 'employee' && (
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.employee}</Label>
                  <Select value={employeeId} onValueChange={handleSelectEmployee}>
                    <SelectTrigger className="mt-1 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">—</SelectItem>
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
              )}

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.position}</Label>
                <Select
                  value={positionId}
                  onValueChange={(v) => {
                    setPositionId(v);
                    setPositionKpiId('none');
                  }}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {positions.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {isAr ? p.titleAr || p.title : p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.linkedKpi}</Label>
                <Select value={positionKpiId} onValueChange={setPositionKpiId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t.continuousPerf.objectives.noLinkedKpi}</SelectItem>
                    {selectedPosKpis.map((k) => (
                      <SelectItem key={k.id} value={k.id}>
                        {k.name} ({k.target})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.startDate}</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.dueDate}</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required className="mt-1 text-xs" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.targetValue}</Label>
                  <Input type="number" step="any" value={targetValue} onChange={(e) => setTargetValue(e.target.value)} className="mt-1 text-xs tabular-nums" />
                </div>
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.measurementUnit}</Label>
                  <Input value={measurementUnit} onChange={(e) => setMeasurementUnit(e.target.value)} className="mt-1 text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.weight}</Label>
                  <Input type="number" min={0} max={100} value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1 text-xs tabular-nums" />
                </div>
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.priority}</Label>
                  <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
                    <SelectTrigger className="mt-1 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(['low', 'medium', 'high', 'critical'] as TaskPriority[]).map((pr) => (
                        <SelectItem key={pr} value={pr}>
                          {t.continuousPerf.tasks.priorities[pr]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.objectives.descLabel}</Label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.objectives.successCriteria}</Label>
                <Input
                  value={successCriteria}
                  onChange={(e) => setSuccessCriteria(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#102B46] hover:bg-[#102B46]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.objectives.assignBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit / Progress Update Dialog */}
      <Dialog open={Boolean(editingObj)} onOpenChange={() => setEditingObj(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {t.continuousPerf.objectives.editTitle}
            </DialogTitle>
            <DialogDescription>
              {editingObj ? (isAr ? editingObj.titleAr || editingObj.title : editingObj.title) : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateSubmit} className="space-y-3">
            {canManage && (
              <>
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.titleLabel}</Label>
                  <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required className="mt-1 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">{t.continuousPerf.objectives.status}</Label>
                    <Select value={editStatus} onValueChange={(v) => setEditStatus(v as ObjectiveStatus)}>
                      <SelectTrigger className="mt-1 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(['draft', 'active', 'at_risk', 'completed', 'cancelled'] as ObjectiveStatus[]).map(
                          (st) => (
                            <SelectItem key={st} value={st}>
                              {t.continuousPerf.objectives.statuses[st]}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">{t.continuousPerf.objectives.dueDate}</Label>
                    <Input type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} className="mt-1 text-xs" />
                  </div>
                </div>
              </>
            )}

            <div>
              <Label className="text-xs">{t.continuousPerf.objectives.progress}</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={editProgress}
                onChange={(e) => setEditProgress(e.target.value)}
                className="mt-1 text-xs tabular-nums"
              />
            </div>

            <div>
              <Label className="text-xs">{t.continuousPerf.objectives.evidenceNotes}</Label>
              <textarea
                rows={3}
                value={editEvidenceNotes}
                onChange={(e) => setEditEvidenceNotes(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingObj(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#168B74] hover:bg-[#168B74]/90 text-white">
                {saving ? t.common.saving : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
