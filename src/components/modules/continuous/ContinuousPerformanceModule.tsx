import React, { useMemo, useState } from 'react';
import { FlaskConical, RefreshCw, Target } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { buildDemoContinuousData } from '@/src/utils/continuousPerformance';
import type {
  Branch,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  EvaluationCycle,
  KpiMeasurementRecord,
  ManagerCheckIn,
  ObjectiveTask,
  PerformanceTimelineEvent,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { CheckInsTab } from './CheckInsTab';
import { ContinuousPerformanceDashboardTab } from './ContinuousPerformanceDashboardTab';
import { KpiEngineTab } from './KpiEngineTab';
import { ObjectivesTab } from './ObjectivesTab';
import { PerformanceTimelineTab } from './PerformanceTimelineTab';
import { TasksMilestonesTab } from './TasksMilestonesTab';

interface ContinuousPerformanceModuleProps {
  objectives: EmployeeObjective[];
  tasks: ObjectiveTask[];
  kpis: KpiMeasurementRecord[];
  checkIns: ManagerCheckIn[];
  timelineEvents: PerformanceTimelineEvent[];
  evaluations: EmployeeEvaluation[];
  cycles: EvaluationCycle[];
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function ContinuousPerformanceModule({
  objectives,
  tasks,
  kpis,
  checkIns,
  timelineEvents,
  evaluations,
  cycles,
  branches,
  departments,
  positions,
  employees,
  loading,
  onRefresh,
}: ContinuousPerformanceModuleProps) {
  const { activeCompany, effectiveRole } = useAuth();
  const { t } = useLocale();

  const isEmployeeOnly = effectiveRole === 'employee';
  const [activeTab, setActiveTab] = useState(isEmployeeOnly ? 'objectives' : 'dashboard');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const demoBundle = useMemo(() => {
    if (!isDemoMode || !activeCompany) return null;
    return buildDemoContinuousData(activeCompany.id, branches, departments, employees);
  }, [isDemoMode, activeCompany, branches, departments, employees]);

  const effectiveObjectives = isDemoMode && demoBundle ? demoBundle.objectives : objectives;
  const effectiveTasks = isDemoMode && demoBundle ? demoBundle.tasks : tasks;
  const effectiveKpis = isDemoMode && demoBundle ? demoBundle.kpis : kpis;
  const effectiveCheckIns = isDemoMode && demoBundle ? demoBundle.checkIns : checkIns;
  const effectiveTimeline = isDemoMode && demoBundle ? demoBundle.timeline : timelineEvents;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#102B46] text-white flex items-center justify-center shrink-0">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#102B46]">{t.continuousPerf.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{t.continuousPerf.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={isDemoMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setIsDemoMode((v) => !v)}
            className={
              isDemoMode
                ? 'bg-amber-600 hover:bg-amber-700 text-white gap-1.5 text-xs'
                : 'gap-1.5 text-xs bg-white'
            }
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {isDemoMode ? t.continuousPerf.demoMode : t.continuousPerf.demoToggle}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="gap-1.5 text-xs bg-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.common.refresh}
          </Button>
        </div>
      </div>

      {isDemoMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <span className="font-medium">{t.continuousPerf.demoBanner}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsDemoMode(false)}
            className="h-7 text-xs bg-white border-amber-300 shrink-0"
          >
            {t.continuousPerf.liveMode}
          </Button>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-white border border-slate-200 p-1">
          <TabsTrigger value="dashboard" className="text-xs">
            {t.continuousPerf.tabs.dashboard}
          </TabsTrigger>
          <TabsTrigger value="objectives" className="text-xs">
            {t.continuousPerf.tabs.objectives} ({effectiveObjectives.length})
          </TabsTrigger>
          <TabsTrigger value="tasks" className="text-xs">
            {t.continuousPerf.tabs.tasks} ({effectiveTasks.length})
          </TabsTrigger>
          <TabsTrigger value="kpis" className="text-xs">
            {t.continuousPerf.tabs.kpis} ({effectiveKpis.length})
          </TabsTrigger>
          <TabsTrigger value="checkins" className="text-xs">
            {t.continuousPerf.tabs.checkIns} ({effectiveCheckIns.length})
          </TabsTrigger>
          <TabsTrigger value="timeline" className="text-xs">
            {t.continuousPerf.tabs.timeline}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <ContinuousPerformanceDashboardTab
            objectives={effectiveObjectives}
            tasks={effectiveTasks}
            kpis={effectiveKpis}
            checkIns={effectiveCheckIns}
            branches={branches}
            departments={departments}
            positions={positions}
            employees={employees}
            cycles={cycles}
            isDemoMode={isDemoMode}
          />
        </TabsContent>

        <TabsContent value="objectives">
          <ObjectivesTab
            objectives={effectiveObjectives}
            departments={departments}
            positions={positions}
            employees={employees}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="tasks">
          <TasksMilestonesTab
            objectives={effectiveObjectives}
            tasks={effectiveTasks}
            employees={employees}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="kpis">
          <KpiEngineTab
            kpis={effectiveKpis}
            objectives={effectiveObjectives}
            employees={employees}
            positions={positions}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="checkins">
          <CheckInsTab
            checkIns={effectiveCheckIns}
            objectives={effectiveObjectives}
            employees={employees}
            isDemoMode={isDemoMode}
            onRefresh={onRefresh}
          />
        </TabsContent>

        <TabsContent value="timeline">
          <PerformanceTimelineTab
            timelineEvents={effectiveTimeline}
            evaluations={evaluations}
            employees={employees}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
