import React from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useLocale } from '@/src/contexts/LocaleContext';
import type {
  TalentDashboardMetrics,
  TalentMatrixConfig,
  WorkforceCapabilityMapSummary,
} from '@/src/types/domain';

interface TalentDashboardTabProps {
  metrics: TalentDashboardMetrics;
  matrixConfig: TalentMatrixConfig;
  capabilityMap: WorkforceCapabilityMapSummary;
  showSuccessionCounts: boolean;
}

export function TalentDashboardTab({
  metrics,
  matrixConfig,
  capabilityMap,
  showSuccessionCounts,
}: TalentDashboardTabProps) {
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const cards = [
    {
      label: t.talentIntel.dashboard.assessedEmployees,
      value: `${metrics.totalAssessed} / ${metrics.totalInScopeEmployees}`,
      icon: Users,
      tone: 'text-[#102B46]',
    },
    {
      label: t.talentIntel.dashboard.highPerformance,
      value: String(metrics.highPerformingCount),
      icon: Award,
      tone: 'text-[#168B74]',
    },
    {
      label: t.talentIntel.dashboard.highPotential,
      value: String(metrics.highPotentialCount),
      icon: TrendingUp,
      tone: 'text-[#0284C7]',
    },
    {
      label: t.talentIntel.dashboard.readyPromotion,
      value: String(metrics.readyForPromotionCount),
      icon: UserCheck,
      tone: 'text-[#168B74]',
    },
    {
      label: t.talentIntel.dashboard.needsDevelopment,
      value: String(metrics.requiresDevelopmentCount),
      icon: BookOpen,
      tone: 'text-amber-700',
    },
    ...(showSuccessionCounts
      ? [
          {
            label: t.talentIntel.dashboard.criticalNoSuccessor,
            value: `${metrics.criticalPositionsWithoutSuccessor} / ${metrics.criticalPositionsTotal}`,
            icon: AlertTriangle,
            tone:
              metrics.criticalPositionsWithoutSuccessor > 0
                ? 'text-red-700'
                : 'text-[#168B74]',
          },
        ]
      : []),
    {
      label: t.talentIntel.dashboard.skillsCoverage,
      value: `${metrics.skillsCoveragePercent}%`,
      icon: CheckCircle2,
      tone: 'text-[#102B46]',
    },
    {
      label: t.talentIntel.dashboard.avgIdpProgress,
      value: `${metrics.avgIdpProgress}%`,
      icon: BarChart3,
      tone: 'text-[#168B74]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 truncate">{card.label}</p>
                <p className={`text-2xl font-bold mt-1.5 tabular-nums ${card.tone}`}>
                  {card.value}
                </p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-[#102B46]" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Nine-Box Summary Distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#102B46]">{t.talentIntel.nineBox.title}</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {t.talentIntel.nineBox.insufficientTitle}: {metrics.insufficientEvidenceCount}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {matrixConfig.categories.map((cat) => {
            const count = metrics.boxCounts[cat.key] || 0;
            return (
              <div
                key={cat.key}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#102B46] truncate">
                    {isAr ? cat.labelAr : cat.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    {isAr ? cat.developmentRecommendationAr : cat.developmentRecommendation}
                  </p>
                </div>
                <span
                  className="text-base font-bold tabular-nums shrink-0 px-2.5 py-1 rounded-md bg-white border border-slate-200"
                  style={{ color: cat.accentHex }}
                >
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Department Distribution Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.talentIntel.dashboard.deptDistributionTitle}
          </h3>
        </div>
        {metrics.departmentDistribution.length === 0 ? (
          <p className="text-xs text-slate-500 p-6 text-center">{t.talentIntel.dashboard.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">
                    {t.talentIntel.retention.deptField}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.retention.activeHeadcount}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.dashboard.assessedEmployees}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.dashboard.highPerformance}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.dashboard.highPotential}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.dashboard.needsDevelopment}
                  </th>
                  <th className="px-4 py-3 text-end font-semibold tabular-nums">
                    {t.talentIntel.dashboard.avgIdpProgress}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.departmentDistribution.map((row) => (
                  <tr key={row.departmentId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-[#102B46]">{row.departmentName}</td>
                    <td className="px-4 py-3 text-end tabular-nums text-slate-700">
                      {row.employeesCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-slate-700">
                      {row.assessedCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-[#168B74] font-semibold">
                      {row.highPerfCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-[#0284C7] font-semibold">
                      {row.highPotCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-amber-700 font-semibold">
                      {row.needsDevCount}
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums text-slate-700">
                      {row.avgIdpProgress}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Priority Capability Gaps Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#102B46]">
          {t.talentIntel.dashboard.capabilityGapsSummary}
        </h3>
        {capabilityMap.criticalShortages.length === 0 ? (
          <p className="text-xs text-slate-500">{t.talentIntel.capabilities.noShortages}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {capabilityMap.criticalShortages.slice(0, 6).map((item) => (
              <div
                key={item.skill}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#102B46] truncate">
                    {item.skill}
                  </span>
                  <span className="text-[11px] font-semibold text-red-700 tabular-nums shrink-0">
                    -{item.shortageGap}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {item.employeesWithSkill} / {item.positionsRequiring}{' '}
                  {isAr ? 'تغطية حالية مقابل المطلوب' : 'demonstrating vs required'}
                </p>
                {item.recommendedTraining.length > 0 && (
                  <p className="text-[11px] text-[#168B74] truncate">
                    {item.recommendedTraining.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
