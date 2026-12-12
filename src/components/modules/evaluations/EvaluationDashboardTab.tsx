import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Search,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  buildDemoEvaluations,
  DEFAULT_PERFORMANCE_GRADES,
  getStatusToneClasses,
  isEvaluationOverdue,
} from '@/src/utils/evaluationScoring';
import { exportEvaluationsToExcel } from '@/src/utils/excelExport';
import type {
  Branch,
  Department,
  Employee,
  EmployeeEvaluation,
  EvaluationCycle,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface EvaluationDashboardTabProps {
  cycles: EvaluationCycle[];
  evaluations: EmployeeEvaluation[];
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  onOpenEvaluation: (ev: EmployeeEvaluation) => void;
}

export function EvaluationDashboardTab({
  cycles,
  evaluations,
  branches,
  departments,
  positions,
  employees,
  onOpenEvaluation,
}: EvaluationDashboardTabProps) {
  const { activeCompany } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [dataMode, setDataMode] = useState<'live' | 'demo'>('live');
  const [filterCycleId, setFilterCycleId] = useState('all');
  const [filterBranchId, setFilterBranchId] = useState('all');
  const [filterDeptId, setFilterDeptId] = useState('all');
  const [filterPositionId, setFilterPositionId] = useState('all');
  const [filterManagerName, setFilterManagerName] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const demoEvaluations = useMemo(
    () =>
      buildDemoEvaluations(
        activeCompany?.id || 'demo_company',
        departments,
        positions,
        employees,
      ),
    [activeCompany?.id, departments, positions, employees],
  );

  const sourceEvaluations = dataMode === 'demo' ? demoEvaluations : evaluations;

  const managerOptions = useMemo(
    () =>
      Array.from(
        new Set(sourceEvaluations.map((ev) => ev.evaluatorName).filter(Boolean) as string[]),
      ),
    [sourceEvaluations],
  );

  const filteredEvaluations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sourceEvaluations.filter((ev) => {
      if (filterCycleId !== 'all' && ev.cycleId !== filterCycleId) return false;
      if (filterBranchId !== 'all' && ev.branchId !== filterBranchId) return false;
      if (filterDeptId !== 'all' && ev.departmentId !== filterDeptId) return false;
      if (filterPositionId !== 'all' && ev.positionId !== filterPositionId) return false;
      if (filterManagerName !== 'all' && ev.evaluatorName !== filterManagerName) return false;
      if (q) {
        const hay = `${ev.snapshot.employeeName} ${ev.snapshot.employeeNameAr || ''} ${ev.snapshot.employeeNumber} ${ev.snapshot.positionTitle} ${ev.snapshot.departmentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    sourceEvaluations,
    filterCycleId,
    filterBranchId,
    filterDeptId,
    filterPositionId,
    filterManagerName,
    searchTerm,
  ]);

  const metrics = useMemo(() => {
    const activeEmpCount =
      dataMode === 'demo'
        ? Math.max(employees.filter((e) => e.status === 'active').length, filteredEvaluations.length)
        : employees.filter((e) => {
            if (e.status !== 'active') return false;
            if (filterBranchId !== 'all' && e.branchId !== filterBranchId) return false;
            if (filterDeptId !== 'all' && e.departmentId !== filterDeptId) return false;
            if (filterPositionId !== 'all' && e.positionId !== filterPositionId) return false;
            return true;
          }).length;

    const assigned = filteredEvaluations.length;
    const notStarted = filteredEvaluations.filter((e) => e.status === 'not_started').length;
    const inProgress = filteredEvaluations.filter(
      (e) => e.status === 'in_progress' || e.status === 'returned_for_revision',
    ).length;
    const awaitingManager = filteredEvaluations.filter(
      (e) => e.status === 'awaiting_manager',
    ).length;
    const completed = filteredEvaluations.filter((e) =>
      ['manager_submitted', 'approved', 'closed'].includes(e.status),
    ).length;
    const overdue = filteredEvaluations.filter((e) => isEvaluationOverdue(e)).length;

    const scored = filteredEvaluations.filter(
      (e) => typeof e.calculatedScore === 'number' && Number.isFinite(e.calculatedScore),
    );
    const averageScore =
      scored.length > 0
        ? Number(
            (
              scored.reduce((acc, e) => acc + Number(e.calculatedScore || 0), 0) /
              scored.length
            ).toFixed(1),
          )
        : null;

    const gradeCounts = DEFAULT_PERFORMANCE_GRADES.map((band) => ({
      ...band,
      count: scored.filter(
        (ev) =>
          ev.gradeLabel === band.label ||
          ((ev.calculatedScore ?? -1) >= band.minScore &&
            (ev.calculatedScore ?? -1) <= band.maxScore),
      ).length,
    }));

    return {
      totalIncluded: activeEmpCount,
      assigned,
      notStarted,
      inProgress,
      awaitingManager,
      completed,
      overdue,
      averageScore,
      scoredCount: scored.length,
      gradeCounts,
    };
  }, [
    dataMode,
    employees,
    filteredEvaluations,
    filterBranchId,
    filterDeptId,
    filterPositionId,
  ]);

  return (
    <div className="space-y-5">
      {/* Top Toolbar: Live vs Demo Switch + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setDataMode('live')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              dataMode === 'live'
                ? 'bg-[#102B46] text-white'
                : 'text-slate-600 hover:text-[#102B46]'
            }`}
          >
            {t.evaluations.liveMode}
          </button>
          <button
            type="button"
            onClick={() => setDataMode('demo')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              dataMode === 'demo'
                ? 'bg-amber-600 text-white'
                : 'text-slate-600 hover:text-[#102B46]'
            }`}
          >
            {t.evaluations.demoMode}
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={filteredEvaluations.length === 0}
          onClick={() =>
            void exportEvaluationsToExcel(
              activeCompany?.name || 'TalentPulse',
              filteredEvaluations,
              activeCompany?.id,
            ).catch((err) =>
              toast.error(err instanceof Error ? err.message : 'Export blocked by subscription policy.'),
            )
          }
          className="gap-1.5 text-xs bg-white"
        >
          <Download className="h-3.5 w-3.5" />
          {t.common.exportExcel}
        </Button>
      </div>

      {dataMode === 'demo' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-600 text-white uppercase">
                {t.common.demoTag}
              </span>
              <p className="text-xs font-bold text-amber-950">{t.evaluations.demoBannerTitle}</p>
            </div>
            <p className="text-[11px] text-amber-800 mt-1">{t.evaluations.demoBannerDesc}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.common.search}
              className="ps-8 h-9 text-xs"
            />
          </div>

          <Select value={filterCycleId} onValueChange={setFilterCycleId}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t.evaluations.filterCycle} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.evaluations.allCycles}</SelectItem>
              {cycles.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {isAr ? c.nameAr || c.name : c.name} ({c.periodLabel})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterBranchId} onValueChange={setFilterBranchId}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t.evaluations.filterBranch} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.evaluations.allBranches}</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {isAr ? b.nameAr || b.name : b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterDeptId} onValueChange={setFilterDeptId}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t.evaluations.filterDept} />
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

          <Select value={filterPositionId} onValueChange={setFilterPositionId}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t.evaluations.filterPosition} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.evaluations.allPositions}</SelectItem>
              {positions.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {isAr ? p.titleAr || p.title : p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterManagerName} onValueChange={setFilterManagerName}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder={t.evaluations.filterManager} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.evaluations.allManagers}</SelectItem>
              {managerOptions.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          {
            label: t.evaluations.kpiTotalIncluded,
            value: metrics.totalIncluded,
            icon: Users,
            tone: 'text-[#102B46]',
          },
          {
            label: t.evaluations.kpiAssigned,
            value: metrics.assigned,
            icon: BarChart3,
            tone: 'text-[#102B46]',
          },
          {
            label: t.evaluations.kpiNotStarted,
            value: metrics.notStarted,
            icon: Clock,
            tone: 'text-slate-600',
          },
          {
            label: t.evaluations.kpiInProgress,
            value: metrics.inProgress,
            icon: Clock,
            tone: 'text-sky-700',
          },
          {
            label: t.evaluations.kpiAwaitingManager,
            value: metrics.awaitingManager,
            icon: Clock,
            tone: 'text-[#102B46]',
          },
          {
            label: t.evaluations.kpiCompleted,
            value: metrics.completed,
            icon: CheckCircle2,
            tone: 'text-[#168B74]',
          },
          {
            label: t.evaluations.kpiOverdue,
            value: metrics.overdue,
            icon: AlertCircle,
            tone: metrics.overdue > 0 ? 'text-red-600' : 'text-slate-500',
          },
          {
            label: t.evaluations.kpiAvgScore,
            value: metrics.averageScore !== null ? `${metrics.averageScore}` : '—',
            sub:
              metrics.averageScore === null
                ? t.evaluations.insufficientAvg
                : `${metrics.scoredCount} scored`,
            icon: BarChart3,
            tone: 'text-[#168B74]',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="border-slate-200 bg-white">
              <CardContent className="p-4 flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {kpi.label}
                  </p>
                  <p className={`text-2xl font-bold mt-1.5 tabular-nums ${kpi.tone}`}>
                    {kpi.value}
                  </p>
                  {'sub' in kpi && kpi.sub && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</p>
                  )}
                </div>
                <div className="h-9 w-9 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                  <Icon className={`h-4 w-4 ${kpi.tone}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Grade Distribution & Status Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#102B46]">
              {t.evaluations.gradeDistribution}
            </h3>
            {metrics.scoredCount === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {t.evaluations.insufficientAvg}
              </p>
            ) : (
              <div className="space-y-2.5">
                {metrics.gradeCounts.map((g) => {
                  const pct =
                    metrics.scoredCount > 0
                      ? Math.round((g.count / metrics.scoredCount) * 100)
                      : 0;
                  return (
                    <div key={g.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {isAr ? g.labelAr || g.label : g.label} ({g.minScore}–{g.maxScore})
                        </span>
                        <span className="font-bold text-[#102B46] tabular-nums">
                          {g.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: g.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#102B46]">
              {t.evaluations.statusBreakdown}
            </h3>
            <div className="space-y-2.5">
              {[
                { label: t.evaluations.kpiNotStarted, count: metrics.notStarted, color: '#64748B' },
                { label: t.evaluations.kpiInProgress, count: metrics.inProgress, color: '#0284C7' },
                {
                  label: t.evaluations.kpiAwaitingManager,
                  count: metrics.awaitingManager,
                  color: '#102B46',
                },
                { label: t.evaluations.kpiCompleted, count: metrics.completed, color: '#168B74' },
              ].map((stage) => {
                const pct =
                  metrics.assigned > 0 ? Math.round((stage.count / metrics.assigned) * 100) : 0;
                return (
                  <div key={stage.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{stage.label}</span>
                      <span className="font-bold text-[#102B46] tabular-nums">
                        {stage.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: stage.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Evaluations List Table */}
      <Card className="border-slate-200 bg-white overflow-hidden">
        <CardContent className="p-0">
          {filteredEvaluations.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <h3 className="text-sm font-bold text-[#102B46]">{t.evaluations.emptyEvaluations}</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {t.evaluations.emptyEvaluationsDesc}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="text-start px-4 py-3 font-semibold">Employee</th>
                    <th className="text-start px-4 py-3 font-semibold">Department / Position</th>
                    <th className="text-start px-4 py-3 font-semibold">Period</th>
                    <th className="text-start px-4 py-3 font-semibold">Evaluator</th>
                    <th className="text-start px-4 py-3 font-semibold">Due Date</th>
                    <th className="text-start px-4 py-3 font-semibold">{t.common.status}</th>
                    <th className="text-start px-4 py-3 font-semibold">Score / Grade</th>
                    <th className="text-end px-4 py-3 font-semibold">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEvaluations.map((ev) => {
                    const overdue = isEvaluationOverdue(ev);
                    return (
                      <tr key={ev.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#102B46]">
                            {isAr ? ev.snapshot.employeeNameAr || ev.snapshot.employeeName : ev.snapshot.employeeName}
                          </div>
                          <div className="text-[11px] text-slate-500">{ev.snapshot.employeeNumber}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">{ev.snapshot.departmentName}</div>
                          <div className="text-[11px] text-slate-500">
                            {isAr ? ev.snapshot.positionTitleAr || ev.snapshot.positionTitle : ev.snapshot.positionTitle}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">{ev.periodLabel}</td>
                        <td className="px-4 py-3 text-slate-600">{ev.evaluatorName || '—'}</td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className={overdue ? 'text-red-600 font-bold' : 'text-slate-600'}>
                            {ev.dueDate}
                          </span>
                          {overdue && (
                            <span className="block text-[10px] font-semibold text-red-600">
                              {t.evaluations.kpiOverdue}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${getStatusToneClasses(
                              ev.status,
                            )}`}
                          >
                            {t.evaluations.statuses[ev.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {typeof ev.calculatedScore === 'number' ? (
                            <span
                              className="font-bold"
                              style={{ color: ev.gradeColor || '#102B46' }}
                            >
                              {ev.calculatedScore} · {isAr ? ev.gradeLabelAr || ev.gradeLabel : ev.gradeLabel}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenEvaluation(ev)}
                            className="gap-1 text-xs"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {t.evaluations.openWorkspace}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
