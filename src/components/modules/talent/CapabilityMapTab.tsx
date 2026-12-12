import React from 'react';
import { Award, Briefcase, CheckCircle2, Layers } from 'lucide-react';
import { useLocale } from '@/src/contexts/LocaleContext';
import type { WorkforceCapabilityMapSummary } from '@/src/types/domain';

interface CapabilityMapTabProps {
  capabilityMap: WorkforceCapabilityMapSummary;
}

export function CapabilityMapTab({ capabilityMap }: CapabilityMapTabProps) {
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const getCellStyle = (pct: number) => {
    if (pct >= 75) return 'bg-emerald-50 border-emerald-200 text-emerald-900';
    if (pct >= 45) return 'bg-amber-50 border-amber-200 text-amber-900';
    return 'bg-red-50 border-red-200 text-red-900';
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {t.talentIntel.capabilities.competencyCoverage}
            </p>
            <p className="text-2xl font-bold text-[#168B74] tabular-nums mt-1">
              {capabilityMap.overallCompetencyCoveragePercent}%
            </p>
          </div>
          <CheckCircle2 className="h-5 w-5 text-[#168B74]" />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {t.talentIntel.capabilities.certificationCoverage}
            </p>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums mt-1">
              {capabilityMap.certificationCoveragePercent}%
            </p>
          </div>
          <Award className="h-5 w-5 text-[#102B46]" />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {t.talentIntel.capabilities.positionsAnalyzed}
            </p>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums mt-1">
              {capabilityMap.totalPositionsAnalyzed}
            </p>
          </div>
          <Briefcase className="h-5 w-5 text-[#102B46]" />
        </div>
      </div>

      {/* Visual Capability Heatmap */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#168B74]" />
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.talentIntel.capabilities.heatmapTitle}
          </h3>
        </div>

        {capabilityMap.topCompetencies.length === 0 ||
        capabilityMap.departmentCoverage.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">{t.talentIntel.dashboard.noData}</p>
        ) : (
          <table className="w-full text-xs border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-3 py-2.5 text-start font-semibold text-[#102B46]">
                  {t.talentIntel.retention.deptField}
                </th>
                {capabilityMap.topCompetencies.map((comp) => (
                  <th
                    key={comp}
                    className="px-2.5 py-2.5 text-center font-semibold text-slate-700 max-w-[130px] truncate"
                    title={comp}
                  >
                    {comp}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {capabilityMap.departmentCoverage.map((dept) => (
                <tr key={dept.departmentId}>
                  <td className="px-3 py-2.5 font-medium text-[#102B46] whitespace-nowrap">
                    {dept.departmentName}
                  </td>
                  {capabilityMap.topCompetencies.map((comp) => {
                    const cell = capabilityMap.heatmapCells.find(
                      (c) => c.departmentId === dept.departmentId && c.competency === comp,
                    );
                    if (!cell) {
                      return (
                        <td key={comp} className="px-2 py-2 text-center text-slate-400">
                          —
                        </td>
                      );
                    }
                    return (
                      <td key={comp} className="p-1.5 text-center">
                        <div
                          className={`rounded-md border px-2 py-1.5 tabular-nums ${getCellStyle(
                            cell.coveragePercent,
                          )}`}
                        >
                          <div className="font-bold text-xs">{cell.coveragePercent}%</div>
                          <div className="text-[10px] opacity-80">
                            {cell.employeesDemonstrating}/{cell.employeesInDept}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Department Capability Coverage & Critical Shortages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.talentIntel.capabilities.deptCoverageTitle}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {capabilityMap.departmentCoverage.map((dc) => (
              <div key={dc.departmentId} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#102B46]">
                    {dc.departmentName} ({dc.employeeCount})
                  </span>
                  <span className="tabular-nums font-semibold text-[#168B74]">
                    {dc.competencyCoveragePercent}% · {t.talentIntel.capabilities.certificationCoverage}:{' '}
                    {dc.certificationCoveragePercent}%
                  </span>
                </div>
                {dc.topMissingSkills.length > 0 && (
                  <p className="text-[11px] text-slate-500">
                    {isAr ? 'أبرز الفجوات:' : 'Top gaps:'} {dc.topMissingSkills.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.talentIntel.capabilities.shortagesTitle}
            </h3>
          </div>
          {capabilityMap.criticalShortages.length === 0 ? (
            <p className="text-xs text-slate-500 p-5">{t.talentIntel.capabilities.noShortages}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {capabilityMap.criticalShortages.map((cs) => (
                <div key={cs.skill} className="p-4 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#102B46]">{cs.skill}</span>
                    <span className="text-red-700 font-bold tabular-nums">
                      -{cs.shortageGap} ({cs.employeesWithSkill}/{cs.positionsRequiring})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#168B74]">
                    {t.talentIntel.capabilities.recommendedTrainingLabel}:{' '}
                    {cs.recommendedTraining.length > 0
                      ? cs.recommendedTraining.join(', ')
                      : isAr
                        ? 'يوصى بإضافة دورة تدريبية في الدليل'
                        : 'Recommend adding targeted training in catalogue'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Position Qualification & Experience Gaps */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.talentIntel.capabilities.positionGapsTitle}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-start font-semibold">
                  {t.talentIntel.succession.positionLabel}
                </th>
                <th className="px-4 py-2.5 text-start font-semibold">
                  {t.talentIntel.retention.deptField}
                </th>
                <th className="px-4 py-2.5 text-end font-semibold tabular-nums">
                  {t.talentIntel.capabilities.requiredExpLabel}
                </th>
                <th className="px-4 py-2.5 text-end font-semibold tabular-nums">
                  {isAr ? 'نسبة التطابق %' : 'Match %'}
                </th>
                <th className="px-4 py-2.5 text-start font-semibold">
                  {t.talentIntel.succession.missingCompetenciesLabel}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {capabilityMap.positionGaps.map((pg) => (
                <tr key={pg.positionId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-[#102B46]">{pg.positionTitle}</td>
                  <td className="px-4 py-3 text-slate-600">{pg.departmentName}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {pg.requiredExperienceYears}+ {isAr ? 'سنوات' : 'yrs'}
                  </td>
                  <td className="px-4 py-3 text-end font-bold tabular-nums text-[#102B46]">
                    {pg.avgEmployeeSkillsMatchPercent}%
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {[...pg.missingCompetencies, ...pg.missingCertifications].join(', ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
