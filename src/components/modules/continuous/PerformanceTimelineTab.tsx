import React, { useMemo, useState } from 'react';
import { Award, Calendar, CheckSquare, Flag, Gauge, MessageSquare, Target } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import type {
  Employee,
  EmployeeEvaluation,
  PerformanceTimelineEvent,
  TimelineCategory,
} from '@/src/types/domain';
import { Card, CardContent } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface PerformanceTimelineTabProps {
  timelineEvents: PerformanceTimelineEvent[];
  evaluations: EmployeeEvaluation[];
  employees: Employee[];
}

export function PerformanceTimelineTab({
  timelineEvents,
  evaluations,
  employees,
}: PerformanceTimelineTabProps) {
  const { effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const isEmployeeOnly = effectiveRole === 'employee';
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const combinedEvents = useMemo(() => {
    const evalTimelineItems: PerformanceTimelineEvent[] = evaluations
      .filter((ev) => ['awaiting_manager', 'manager_submitted', 'approved'].includes(ev.status))
      .map((ev) => {
        const eventDate = (ev.approvedAt || ev.managerSubmittedAt || ev.selfSubmittedAt || ev.dueDate || '').slice(
          0,
          10,
        );
        return {
          id: `eval_tl_${ev.id}`,
          companyId: ev.companyId,
          employeeId: ev.employeeId,
          linkedEmployeeUserId: ev.linkedEmployeeUserId,
          departmentId: ev.departmentId,
          category: 'evaluation' as TimelineCategory,
          eventType: `evaluation_${ev.status}`,
          title: `Evaluation ${ev.status.replace(/_/g, ' ')}: ${ev.periodLabel}`,
          summary:
            typeof ev.calculatedScore === 'number'
              ? `${ev.snapshot.employeeName} · Score ${ev.calculatedScore} (${ev.gradeLabel || ''})`
              : `${ev.snapshot.employeeName} · ${ev.snapshot.templateTitle}`,
          actorUid: ev.evaluatorUid || ev.createdBy,
          actorName: ev.evaluatorName || 'Evaluation Cycle',
          relatedEntityId: ev.id,
          eventDate: eventDate || new Date().toISOString().slice(0, 10),
          visibility: 'employee_and_management' as const,
          createdAt: ev.updatedAt,
        };
      });

    const merged = [...timelineEvents, ...evalTimelineItems].filter((ev) => {
      if (isEmployeeOnly && ev.visibility === 'management_only') return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (employeeFilter !== 'all' && ev.employeeId !== employeeFilter) return false;
      if (fromDate && ev.eventDate < fromDate) return false;
      if (toDate && ev.eventDate > toDate) return false;
      return true;
    });

    return merged.sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));
  }, [timelineEvents, evaluations, isEmployeeOnly, categoryFilter, employeeFilter, fromDate, toDate]);

  const categoryIcon = (cat: TimelineCategory) => {
    switch (cat) {
      case 'objective':
        return <Target className="h-4 w-4 text-[#102B46]" />;
      case 'milestone':
        return <Flag className="h-4 w-4 text-[#168B74]" />;
      case 'task':
        return <CheckSquare className="h-4 w-4 text-[#102B46]" />;
      case 'kpi':
        return <Gauge className="h-4 w-4 text-[#168B74]" />;
      case 'checkin':
      case 'feedback':
        return <MessageSquare className="h-4 w-4 text-[#102B46]" />;
      case 'evaluation':
        return <Award className="h-4 w-4 text-[#168B74]" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-9 w-44 text-xs bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.continuousPerf.filters.allCategories}</SelectItem>
            {(
              ['objective', 'task', 'milestone', 'kpi', 'checkin', 'feedback', 'evaluation'] as TimelineCategory[]
            ).map((cat) => (
              <SelectItem key={cat} value={cat}>
                {t.continuousPerf.timeline.categories[cat]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {!isEmployeeOnly && (
          <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
            <SelectTrigger className="h-9 w-48 text-xs bg-white">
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
        )}

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500">{t.continuousPerf.filters.fromDate}</span>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-9 w-36 text-xs bg-white"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500">{t.continuousPerf.filters.toDate}</span>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-9 w-36 text-xs bg-white"
          />
        </div>
      </div>

      {combinedEvents.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-10 text-center space-y-2">
            <Calendar className="h-9 w-9 text-[#168B74] mx-auto" />
            <p className="text-xs text-slate-500">{t.continuousPerf.timeline.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {combinedEvents.map((ev) => {
            const emp = empMap.get(ev.employeeId);
            return (
              <Card key={ev.id} className="border-slate-200 bg-white">
                <CardContent className="p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 mt-0.5">
                      {categoryIcon(ev.category)}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#168B74]">
                          {t.continuousPerf.timeline.categories[ev.category]}
                        </span>
                        {emp && (
                          <span className="text-[11px] font-medium text-slate-500">
                            · {isAr ? emp.fullNameAr || emp.fullName : emp.fullName}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-[#102B46]">
                        {isAr ? ev.titleAr || ev.title : ev.title}
                      </h4>
                      <p className="text-xs text-slate-600">
                        {isAr ? ev.summaryAr || ev.summary : ev.summary}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {ev.actorName} ·{' '}
                        {ev.visibility === 'management_only'
                          ? t.continuousPerf.timeline.visibilityMgmt
                          : t.continuousPerf.timeline.visibilityAll}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
                    {ev.eventDate}
                  </span>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
