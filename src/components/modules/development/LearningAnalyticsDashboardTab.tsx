import React from 'react';
import { BarChart3, Download, RotateCcw, ShieldCheck } from 'lucide-react';
import { useLocale } from '@/src/contexts/LocaleContext';
import type {
  Branch,
  Department,
  LearningAnalyticsMetrics,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface LearningAnalyticsDashboardTabProps {
  metrics: LearningAnalyticsMetrics;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  filters: {
    departmentId: string;
    branchId: string;
    jobFamily: string;
    positionId: string;
    fromDate: string;
    toDate: string;
  };
  onFiltersChange: (next: LearningAnalyticsDashboardTabProps['filters']) => void;
  onExportExcel: () => void;
}

export function LearningAnalyticsDashboardTab({
  metrics,
  branches,
  departments,
  positions,
  filters,
  onFiltersChange,
  onExportExcel,
}: LearningAnalyticsDashboardTabProps) {
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const jobFamilies = Array.from(
    new Set(positions.map((p) => p.jobFamily).filter(Boolean)),
  ).sort();

  const kpiDeltaLabel =
    metrics.avgKpiDeltaPostTraining !== null
      ? `${metrics.avgKpiDeltaPostTraining >= 0 ? '+' : ''}${metrics.avgKpiDeltaPostTraining}%`
      : '—';

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#102B46]">
            <BarChart3 className="h-4 w-4 text-[#168B74]" />
            <span>{t.learningDev.tabs.overview}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs gap-1.5"
              onClick={() =>
                onFiltersChange({
                  departmentId: 'all',
                  branchId: 'all',
                  jobFamily: 'all',
                  positionId: 'all',
                  fromDate: '',
                  toDate: '',
                })
              }
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.learningDev.filters.reset}
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              className="text-xs gap-1.5"
              onClick={onExportExcel}
            >
              <Download className="h-3.5 w-3.5" />
              {t.learningDev.exportExcel}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <select
            value={filters.departmentId}
            onChange={(e) => onFiltersChange({ ...filters, departmentId: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">{t.learningDev.filters.allDepartments}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {isAr && d.nameAr ? d.nameAr : d.name}
              </option>
            ))}
          </select>

          <select
            value={filters.branchId}
            onChange={(e) => onFiltersChange({ ...filters, branchId: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">{t.learningDev.filters.allBranches}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {isAr && b.nameAr ? b.nameAr : b.name}
              </option>
            ))}
          </select>

          <select
            value={filters.jobFamily}
            onChange={(e) => onFiltersChange({ ...filters, jobFamily: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">{t.learningDev.filters.allJobFamilies}</option>
            {jobFamilies.map((jf) => (
              <option key={jf} value={jf}>
                {jf}
              </option>
            ))}
          </select>

          <select
            value={filters.positionId}
            onChange={(e) => onFiltersChange({ ...filters, positionId: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">{t.learningDev.filters.allPositions}</option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {isAr && p.titleAr ? p.titleAr : p.title}
              </option>
            ))}
          </select>

          <Input
            type="date"
            value={filters.fromDate}
            onChange={(e) => onFiltersChange({ ...filters, fromDate: e.target.value })}
            className="h-9 text-xs"
            aria-label={t.learningDev.filters.fromDate}
          />

          <Input
            type="date"
            value={filters.toDate}
            onChange={(e) => onFiltersChange({ ...filters, toDate: e.target.value })}
            className="h-9 text-xs"
            aria-label={t.learningDev.filters.toDate}
          />
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.participationRate}
          </p>
          <p className="text-2xl font-bold text-[#102B46] mt-1 tabular-nums">
            {metrics.participationRate}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.participatingEmployees} / {metrics.totalEmployeesInScope}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.completionRate}
          </p>
          <p className="text-2xl font-bold text-[#168B74] mt-1 tabular-nums">
            {metrics.completionRate}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.completedEnrollments} / {metrics.totalEnrollments}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.confirmedGaps}
          </p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {metrics.confirmedGapCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {t.learningDev.metrics.insufficientEvidence}: {metrics.insufficientEvidenceCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.avgIdpProgress}
          </p>
          <p className="text-2xl font-bold text-[#102B46] mt-1 tabular-nums">
            {metrics.avgIdpProgress}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.approvedOrCompletedIdps} / {metrics.totalIdps} IDPs
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.certificationCoverage}
          </p>
          <p className="text-2xl font-bold text-[#168B74] mt-1 tabular-nums">
            {metrics.certificationCoverageRate}%
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.verifiedCertificates} verified
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.trainingInvestment}
          </p>
          <p className="text-2xl font-bold text-[#102B46] mt-1 tabular-nums">
            ${metrics.totalTrainingCost.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.activeCatalogCourses} / {metrics.totalCatalogCourses} active courses
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2">
          <p className="text-[11px] font-medium text-slate-500">
            {t.learningDev.metrics.postTrainingKpiDelta}
          </p>
          <div className="flex flex-wrap items-baseline gap-4 mt-1">
            <span className="text-2xl font-bold text-[#102B46] tabular-nums">{kpiDeltaLabel}</span>
            <span className="text-xs text-slate-500">
              {t.learningDev.effectiveness.causationCallout}
            </span>
          </div>
        </div>
      </div>

      {/* Department Needs & Top Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.learningDev.metrics.deptNeedsTitle}
          </h3>
          {metrics.departmentNeeds.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">{t.common.noResults}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 text-start font-medium">{t.positions.department}</th>
                    <th className="py-2 text-start font-medium">
                      {t.learningDev.metrics.confirmedGaps}
                    </th>
                    <th className="py-2 text-start font-medium">
                      {t.learningDev.metrics.insufficientEvidence}
                    </th>
                    <th className="py-2 text-start font-medium">
                      {t.learningDev.tabs.enrollments}
                    </th>
                    <th className="py-2 text-start font-medium">
                      {t.learningDev.metrics.avgIdpProgress}
                    </th>
                    <th className="py-2 text-start font-medium">
                      {t.learningDev.skillsGap.developmentPriorities}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.departmentNeeds.map((row) => (
                    <tr key={row.departmentId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 font-medium text-[#102B46]">{row.departmentName}</td>
                      <td className="py-2.5 tabular-nums text-amber-700 font-semibold">
                        {row.confirmedGaps}
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-600">
                        {row.insufficientEvidence}
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-700">
                        {row.completedEnrollments}/{row.enrollments}
                      </td>
                      <td className="py-2.5 tabular-nums font-medium text-[#168B74]">
                        {row.avgIdpProgress}%
                      </td>
                      <td className="py-2.5 text-slate-600">
                        {row.topGapTopics.length > 0 ? row.topGapTopics.join(', ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.learningDev.metrics.topGapsTitle}
          </h3>
          {metrics.topSkillGaps.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">{t.learningDev.skillsGap.empty}</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.topSkillGaps.map((item) => (
                <div key={item.skill} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.skill}</span>
                    <span className="tabular-nums text-slate-500">{item.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#168B74]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            15,
                            (item.count / (metrics.topSkillGaps[0]?.count || 1)) * 100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {metrics.effectivenessSeries.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <h4 className="text-xs font-semibold text-[#102B46]">
                {t.learningDev.metrics.effectivenessTrendTitle}
              </h4>
              <div className="space-y-1.5">
                {metrics.effectivenessSeries.map((pt) => (
                  <div
                    key={pt.label}
                    className="flex items-center justify-between text-[11px] text-slate-600 border-b border-slate-100 pb-1"
                  >
                    <span className="font-mono">{pt.label}</span>
                    <span className="tabular-nums">
                      {pt.preAvg ?? '—'}% → {pt.postAvg ?? '—'}% ({pt.completions})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fairness & Governance Notice */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
        <ShieldCheck className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
        <span>{t.learningDev.fairnessBanner}</span>
      </div>
    </div>
  );
}
