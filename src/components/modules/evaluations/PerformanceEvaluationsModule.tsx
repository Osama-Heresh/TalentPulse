import React, { useMemo, useState } from 'react';
import { Award, ClipboardCheck, ExternalLink, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { getStatusToneClasses, isEvaluationOverdue } from '@/src/utils/evaluationScoring';
import type {
  Branch,
  CompanyMember,
  Department,
  Employee,
  EmployeeEvaluation,
  EvaluationCycle,
  EvaluationFramework,
  EvaluationTemplate,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { EvaluationCyclesTab } from './EvaluationCyclesTab';
import { EvaluationDashboardTab } from './EvaluationDashboardTab';
import { EvaluationFrameworkTab } from './EvaluationFrameworkTab';
import { EvaluationTemplatesTab } from './EvaluationTemplatesTab';
import { EvaluationWorkspaceDialog } from './EvaluationWorkspaceDialog';

interface PerformanceEvaluationsModuleProps {
  frameworks: EvaluationFramework[];
  templates: EvaluationTemplate[];
  cycles: EvaluationCycle[];
  evaluations: EmployeeEvaluation[];
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  members: CompanyMember[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function PerformanceEvaluationsModule({
  frameworks,
  templates,
  cycles,
  evaluations,
  branches,
  departments,
  positions,
  employees,
  members,
  loading,
  onRefresh,
}: PerformanceEvaluationsModuleProps) {
  const { firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const isEmployeeOnly = effectiveRole === 'employee';
  const isAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const isLeadership = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );
  const canSeeTemplates = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );

  const defaultTab = isEmployeeOnly ? 'my_evals' : 'dashboard';
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [selectedEvaluation, setSelectedEvaluation] = useState<EmployeeEvaluation | null>(null);

  const myEvaluations = useMemo(() => {
    if (!firebaseUser) return [];
    return evaluations.filter((ev) => ev.linkedEmployeeUserId === firebaseUser.uid);
  }, [evaluations, firebaseUser]);

  const teamReviews = useMemo(() => {
    if (!firebaseUser) return [];
    if (isAdmin) return evaluations;
    return evaluations.filter(
      (ev) =>
        ev.linkedEmployeeUserId !== firebaseUser.uid &&
        (ev.evaluatorUid === firebaseUser.uid || effectiveRole === 'dept_manager'),
    );
  }, [evaluations, firebaseUser, isAdmin, effectiveRole]);

  const renderEvaluationCards = (items: EmployeeEvaluation[], emptyMessage: string) => {
    if (items.length === 0) {
      return (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center space-y-2">
            <ClipboardCheck className="h-9 w-9 text-[#168B74] mx-auto" />
            <h3 className="text-sm font-bold text-[#102B46]">{t.evaluations.emptyEvaluations}</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{emptyMessage}</p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((ev) => {
          const overdue = isEvaluationOverdue(ev);
          return (
            <Card key={ev.id} className="border-slate-200 bg-white">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#102B46]">
                      {isAr
                        ? ev.snapshot.employeeNameAr || ev.snapshot.employeeName
                        : ev.snapshot.employeeName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isAr
                        ? ev.snapshot.positionTitleAr || ev.snapshot.positionTitle
                        : ev.snapshot.positionTitle}{' '}
                      · {ev.snapshot.departmentName}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${getStatusToneClasses(
                      ev.status,
                    )}`}
                  >
                    {t.evaluations.statuses[ev.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span className="tabular-nums">
                    {ev.periodLabel} · Due{' '}
                    <strong className={overdue ? 'text-red-600' : 'text-[#102B46]'}>
                      {ev.dueDate}
                    </strong>
                  </span>
                  {typeof ev.calculatedScore === 'number' && (
                    <span
                      className="font-bold tabular-nums"
                      style={{ color: ev.gradeColor || '#168B74' }}
                    >
                      {ev.calculatedScore} ({isAr ? ev.gradeLabelAr || ev.gradeLabel : ev.gradeLabel})
                    </span>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => setSelectedEvaluation(ev)}
                    className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t.evaluations.openWorkspace}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#102B46] text-white flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#102B46]">{t.evaluations.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{t.evaluations.subtitle}</p>
          </div>
        </div>
        <Button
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

      {isEmployeeOnly && employees.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{t.evaluations.noLinkedEmployeeNotice}</span>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-white border border-slate-200 p-1">
          {isLeadership && (
            <TabsTrigger value="dashboard" className="text-xs">
              {t.evaluations.tabDashboard}
            </TabsTrigger>
          )}
          <TabsTrigger value="my_evals" className="text-xs">
            {t.evaluations.tabMyEvaluations} ({myEvaluations.length})
          </TabsTrigger>
          {isLeadership && (
            <TabsTrigger value="team_reviews" className="text-xs">
              {t.evaluations.tabTeamReviews} ({teamReviews.length})
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="cycles" className="text-xs">
              {t.evaluations.tabCycles} ({cycles.length})
            </TabsTrigger>
          )}
          {canSeeTemplates && (
            <TabsTrigger value="templates" className="text-xs">
              {t.evaluations.tabTemplates} ({templates.length})
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="frameworks" className="text-xs">
              {t.evaluations.tabFrameworks} ({frameworks.length})
            </TabsTrigger>
          )}
        </TabsList>

        {isLeadership && (
          <TabsContent value="dashboard">
            <EvaluationDashboardTab
              cycles={cycles}
              evaluations={evaluations}
              branches={branches}
              departments={departments}
              positions={positions}
              employees={employees}
              onOpenEvaluation={(ev) => setSelectedEvaluation(ev)}
            />
          </TabsContent>
        )}

        <TabsContent value="my_evals">
          {renderEvaluationCards(myEvaluations, t.evaluations.emptyEvaluationsDesc)}
        </TabsContent>

        {isLeadership && (
          <TabsContent value="team_reviews">
            {renderEvaluationCards(
              teamReviews,
              'No assigned team evaluations match your reviewer scope yet.',
            )}
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="cycles">
            <EvaluationCyclesTab
              cycles={cycles}
              frameworks={frameworks}
              templates={templates}
              departments={departments}
              positions={positions}
              employees={employees}
              members={members}
              evaluations={evaluations}
              onRefresh={onRefresh}
            />
          </TabsContent>
        )}

        {canSeeTemplates && (
          <TabsContent value="templates">
            <EvaluationTemplatesTab
              frameworks={frameworks}
              templates={templates}
              positions={positions}
              onRefresh={onRefresh}
            />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="frameworks">
            <EvaluationFrameworkTab
              frameworks={frameworks}
              departments={departments}
              positions={positions}
              onRefresh={onRefresh}
            />
          </TabsContent>
        )}
      </Tabs>

      <EvaluationWorkspaceDialog
        evaluation={selectedEvaluation}
        open={Boolean(selectedEvaluation)}
        onClose={() => setSelectedEvaluation(null)}
        onUpdated={onRefresh}
      />
    </div>
  );
}
