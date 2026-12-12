import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Target,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { useLocale } from '@/src/contexts/LocaleContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { computeContinuousDashboardMetrics } from '@/src/utils/continuousPerformance';
import { exportContinuousPerformanceToExcel } from '@/src/utils/excelExport';
import type {
  Branch,
  Department,
  Employee,
  EmployeeObjective,
  EvaluationCycle,
  KpiMeasurementRecord,
  ManagerCheckIn,
  ObjectiveTask,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface ContinuousPerformanceDashboardTabProps {
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  cycles: EvaluationCycle[];
  isDemoMode: boolean;
}

export function ContinuousPerformanceDashboardTab({
  objectives,
  tasks,
  kpis,
  checkIns,
  branches,
  departments,
  positions,
  employees,
  cycles,
  isDemoMode,
}: ContinuousPerformanceDashboardTabProps) {
  const { activeCompany, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';
  const isEmployeeOnly = effectiveRole === 'employee';

  const [cycleId, setCycleId] = useState('all');
  const [branchId, setBranchId] = useState('all');
  const [departmentId, setDepartmentId] = useState('all');
  const [positionId, setPositionId] = useState('all');
  const [managerUid, setManagerUid] = useState('all');
  const [employeeId, setEmployeeId] = useState('all');

  const selectedCycle = useMemo(
    () => cycles.find((c) => c.id === cycleId) || null,
    [cycles, cycleId],
  );

  const employeeMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const managerOptions = useMemo(() => {
    const map = new Map<string, string>();
    objectives.forEach((o) => {
      if (o.managerUid && o.managerName) map.set(o.managerUid, o.managerName);
    });
    checkIns.forEach((c) => {
      if (c.managerUid && c.managerName) map.set(c.managerUid, c.managerName);
    });
    return Array.from(map.entries()).map(([uid, name]) => ({ uid, name }));
  }, [objectives, checkIns]);

  const filteredData = useMemo(() => {
    const matchEmployeeMeta = (empId?: string, objDeptId?: string, objBranchId?: string) => {
      const emp = empId ? employeeMap.get(empId) : undefined;
      const effDept = objDeptId || emp?.departmentId;
      const effBranch = objBranchId || emp?.branchId;
      const effPos = emp?.positionId;
      if (branchId !== 'all' && effBranch !== branchId) return false;
      if (departmentId !== 'all' && effDept !== departmentId) return false;
      if (positionId !== 'all' && effPos !== positionId) return false;
      if (employeeId !== 'all' && empId !== employeeId) return false;
      return true;
    };

    const inCycleDates = (dateStr?: string) => {
      if (!selectedCycle || !dateStr) return true;
      if (selectedCycle.startDate && dateStr < selectedCycle.startDate) return false;
      const upper = selectedCycle.measurementCutoffDate || selectedCycle.endDate;
      if (upper && dateStr > upper) return false;
      return true;
    };

    const fObjs = objectives.filter((o) => {
      if (!matchEmployeeMeta(o.employeeId, o.departmentId, o.branchId)) return false;
      if (positionId !== 'all' && o.positionId && o.positionId !== positionId) return false;
      if (managerUid !== 'all' && o.managerUid !== managerUid) return false;
      if (!inCycleDates(o.dueDate)) return false;
      return true;
    });

    const objIdSet = new Set(fObjs.map((o) => o.id));
    const fTasks = tasks.filter((tk) => {
      if (managerUid !== 'all' && tk.managerUid !== managerUid) return false;
      if (!matchEmployeeMeta(tk.employeeId, tk.departmentId)) return false;
      if (selectedCycle && !inCycleDates(tk.dueDate)) return false;
      if (
        (positionId !== 'all' || managerUid !== 'all') &&
        tk.objectiveId &&
        objectives.some((o) => o.id === tk.objectiveId) &&
        !objIdSet.has(tk.objectiveId)
      ) {
        return false;
      }
      return true;
    });

    const fKpis = kpis.filter((k) => {
      if (!matchEmployeeMeta(k.employeeId, k.departmentId, k.branchId)) return false;
      if (positionId !== 'all' && k.positionId !== positionId) return false;
      if (!inCycleDates(k.periodEndDate)) return false;
      return true;
    });

    const fCheckIns = checkIns.filter((ci) => {
      if (!matchEmployeeMeta(ci.employeeId, ci.departmentId, ci.branchId)) return false;
      if (managerUid !== 'all' && ci.managerUid !== managerUid) return false;
      if (!inCycleDates(ci.conductedDate || ci.scheduledDate)) return false;
      return true;
    });

    return { fObjs, fTasks, fKpis, fCheckIns };
  }, [
    objectives,
    tasks,
    kpis,
    checkIns,
    employeeMap,
    branchId,
    departmentId,
    positionId,
    managerUid,
    employeeId,
    selectedCycle,
  ]);

  const metrics = useMemo(
    () =>
      computeContinuousDashboardMetrics({
        objectives: filteredData.fObjs,
        tasks: filteredData.fTasks,
        kpis: filteredData.fKpis,
        checkIns: filteredData.fCheckIns,
        departments,
        branches,
        employees,
      }),
    [filteredData, departments, branches, employees],
  );

  const handleExport = async () => {
    try {
      await exportContinuousPerformanceToExcel(
        activeCompany?.name || 'TalentPulse',
        filteredData.fObjs,
        filteredData.fTasks,
        filteredData.fKpis,
        filteredData.fCheckIns,
        departments,
        employees,
        activeCompany?.id,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export blocked by subscription policy.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 flex-1">
              <Select value={cycleId} onValueChange={setCycleId}>
                <SelectTrigger className="h-9 text-xs bg-white">
                  <SelectValue placeholder="All Periods" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Periods</SelectItem>
                  {cycles.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.periodLabel} ({isAr ? c.nameAr || c.name : c.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {!isEmployeeOnly && (
                <>
                  <Select value={branchId} onValueChange={setBranchId}>
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.continuousPerf.filters.allBranches}</SelectItem>
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {isAr ? b.nameAr || b.name : b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={departmentId} onValueChange={setDepartmentId}>
                    <SelectTrigger className="h-9 text-xs bg-white">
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

                  <Select value={positionId} onValueChange={setPositionId}>
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.continuousPerf.filters.allPositions}</SelectItem>
                      {positions.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {isAr ? p.titleAr || p.title : p.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={managerUid} onValueChange={setManagerUid}>
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.continuousPerf.filters.allManagers}</SelectItem>
                      {managerOptions.map((m) => (
                        <SelectItem key={m.uid} value={m.uid}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={employeeId} onValueChange={setEmployeeId}>
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t.continuousPerf.filters.allEmployees}</SelectItem>
                      {employees.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {isAr ? e.fullNameAr || e.fullName : e.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleExport()}
              className="gap-1.5 text-xs shrink-0 bg-white"
            >
              <Download className="h-3.5 w-3.5 text-[#168B74]" />
              {t.continuousPerf.exportExcel}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Primary KPI Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.objectiveCompletion}</span>
              <Target className="h-4 w-4 text-[#168B74]" />
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {metrics.objectiveCompletionRate}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {metrics.completedObjectives} / {metrics.totalObjectives} {t.continuousPerf.metrics.totalObjectives}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.taskCompletion}</span>
              <CheckCircle2 className="h-4 w-4 text-[#168B74]" />
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {metrics.taskCompletionRate}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {metrics.completedTasks} / {metrics.totalTasks} {t.continuousPerf.metrics.completedTasks}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.overdueTasks}</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p
              className={`text-2xl font-bold tabular-nums ${
                metrics.overdueTasks > 0 ? 'text-amber-700' : 'text-[#102B46]'
              }`}
            >
              {metrics.overdueTasks}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {isDemoMode ? 'DEMO' : 'Live'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.blockedTasks}</span>
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <p
              className={`text-2xl font-bold tabular-nums ${
                metrics.blockedTasks > 0 ? 'text-red-700' : 'text-[#102B46]'
              }`}
            >
              {metrics.blockedTasks}
            </p>
            <p className="text-[11px] text-slate-500">Escalation Queue</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.kpiAchievement}</span>
              <TrendingUp className="h-4 w-4 text-[#168B74]" />
            </div>
            <p className="text-2xl font-bold text-[#168B74] tabular-nums">
              {metrics.kpiAchievementAvg !== null ? `${metrics.kpiAchievementAvg}%` : '—'}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {metrics.validKpiCount} valid KPIs
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">{t.continuousPerf.metrics.checkInCompletion}</span>
              <ClipboardCheck className="h-4 w-4 text-[#102B46]" />
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {metrics.checkInCompletionRate}%
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {metrics.completedCheckIns} / {metrics.totalCheckIns} sessions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Department Progress & Branch Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#102B46]" />
              <h3 className="text-sm font-bold text-[#102B46]">
                {t.continuousPerf.analytics.deptProgress}
              </h3>
            </div>
            {metrics.departmentProgress.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {t.continuousPerf.analytics.noData}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-start">
                      <th className="py-2 font-semibold text-start">{t.continuousPerf.analytics.department}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.objectivesCount}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.avgProgress}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.kpiAvg}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.tasksOverdue}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.departmentProgress.map((row) => (
                      <tr key={row.departmentId}>
                        <td className="py-2.5 font-medium text-[#102B46]">{row.departmentName}</td>
                        <td className="py-2.5 text-end tabular-nums">{row.objectiveCount}</td>
                        <td className="py-2.5 text-end font-semibold text-[#168B74] tabular-nums">
                          {row.avgObjectiveProgress}%
                        </td>
                        <td className="py-2.5 text-end tabular-nums">
                          {row.kpiAvg !== null ? `${row.kpiAvg}%` : '—'}
                        </td>
                        <td className="py-2.5 text-end tabular-nums text-amber-700">
                          {row.overdueTasks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#168B74]" />
              <h3 className="text-sm font-bold text-[#102B46]">
                {t.continuousPerf.analytics.branchComparison}
              </h3>
            </div>
            {metrics.branchComparison.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {t.continuousPerf.analytics.noData}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold text-start">{t.continuousPerf.analytics.branch}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.objectivesCount}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.avgProgress}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.kpiAvg}</th>
                      <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.checkInsDone}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.branchComparison.map((row) => (
                      <tr key={row.branchId}>
                        <td className="py-2.5 font-medium text-[#102B46]">{row.branchName}</td>
                        <td className="py-2.5 text-end tabular-nums">{row.objectiveCount}</td>
                        <td className="py-2.5 text-end font-semibold text-[#168B74] tabular-nums">
                          {row.avgObjectiveProgress}%
                        </td>
                        <td className="py-2.5 text-end tabular-nums">
                          {row.kpiAvg !== null ? `${row.kpiAvg}%` : '—'}
                        </td>
                        <td className="py-2.5 text-end tabular-nums">{row.checkInRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Employee Progress Summary */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#102B46]">
            {t.continuousPerf.analytics.employeeTrends}
          </h3>
          {metrics.employeeTrends.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {t.continuousPerf.analytics.noData}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-semibold text-start">{t.continuousPerf.analytics.employee}</th>
                    <th className="py-2 font-semibold text-start">{t.continuousPerf.analytics.department}</th>
                    <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.objectivesCount}</th>
                    <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.avgProgress}</th>
                    <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.kpiAvg}</th>
                    <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.tasksOverdue}</th>
                    <th className="py-2 font-semibold text-end">{t.continuousPerf.analytics.checkInsDone}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.employeeTrends.map((emp) => (
                    <tr key={emp.employeeId}>
                      <td className="py-2.5 font-medium text-[#102B46]">{emp.employeeName}</td>
                      <td className="py-2.5 text-slate-600">{emp.departmentName}</td>
                      <td className="py-2.5 text-end tabular-nums">
                        {emp.objectivesCompleted} / {emp.totalObjectives}
                      </td>
                      <td className="py-2.5 text-end font-semibold text-[#168B74] tabular-nums">
                        {emp.avgObjectiveProgress}%
                      </td>
                      <td className="py-2.5 text-end tabular-nums">
                        {emp.kpiAvg !== null ? `${emp.kpiAvg}%` : '—'}
                      </td>
                      <td className="py-2.5 text-end tabular-nums text-amber-700">
                        {emp.overdueTasks}
                      </td>
                      <td className="py-2.5 text-end tabular-nums">{emp.acknowledgedCheckIns}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
