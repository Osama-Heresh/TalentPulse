import React from 'react';
import { AlertCircle, TrendingUp } from 'lucide-react';
import { useLocale } from '@/src/contexts/LocaleContext';
import type { TrainingEffectivenessComparison } from '@/src/types/domain';

interface TrainingEffectivenessTabProps {
  comparisons: TrainingEffectivenessComparison[];
}

export function TrainingEffectivenessTab({ comparisons }: TrainingEffectivenessTabProps) {
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const formatDelta = (delta: number | null, suffix = '') => {
    if (delta === null) return '—';
    const sign = delta > 0 ? '+' : '';
    return `${sign}${delta}${suffix}`;
  };

  const deltaTone = (delta: number | null) => {
    if (delta === null) return 'text-slate-500';
    if (delta > 0) return 'text-emerald-700 font-semibold';
    if (delta < 0) return 'text-amber-700 font-semibold';
    return 'text-slate-700';
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-900">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <div>
          <p className="font-semibold">{t.learningDev.effectiveness.title}</p>
          <p className="mt-0.5">{t.learningDev.effectiveness.causationCallout}</p>
        </div>
      </div>

      {comparisons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          {t.learningDev.effectiveness.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {comparisons.map((row) => (
            <div
              key={row.enrollmentId}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#168B74]" />
                    <h4 className="text-sm font-bold text-[#102B46]">
                      {isAr && row.courseTitleAr ? row.courseTitleAr : row.courseTitle}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {row.employeeName} · {row.departmentName} · Completed{' '}
                    <span className="tabular-nums font-medium">{row.completedDate}</span>
                  </p>
                </div>

                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
                    row.evidenceAdequacy === 'sufficient_comparison'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : row.evidenceAdequacy === 'partial_evidence'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.learningDev.effectiveness.adequacy[row.evidenceAdequacy]}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">{t.learningDev.effectiveness.preKpi}</p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.preKpiAvg !== null ? `${row.preKpiAvg}%` : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">{t.learningDev.effectiveness.postKpi}</p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.postKpiAvg !== null ? `${row.postKpiAvg}%` : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">{t.learningDev.effectiveness.kpiDelta}</p>
                  <p className={`mt-0.5 tabular-nums ${deltaTone(row.kpiDelta)}`}>
                    {formatDelta(row.kpiDelta, '%')}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    {t.learningDev.effectiveness.preTasks}
                  </p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.preTaskCompletionRate !== null ? `${row.preTaskCompletionRate}%` : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    {t.learningDev.effectiveness.postTasks}
                  </p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.postTaskCompletionRate !== null ? `${row.postTaskCompletionRate}%` : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    {t.learningDev.effectiveness.preEval}
                  </p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.preEvaluationScore ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    {t.learningDev.effectiveness.postEval}
                  </p>
                  <p className="font-bold text-[#102B46] mt-0.5 tabular-nums">
                    {row.postEvaluationScore ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    {t.learningDev.effectiveness.idpProgress}
                  </p>
                  <p className="font-bold text-[#168B74] mt-0.5 tabular-nums">
                    {row.relatedIdpProgress !== null ? `${row.relatedIdpProgress}%` : '—'}
                  </p>
                </div>
              </div>

              <div className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3.5 py-2.5 border border-slate-100 space-y-1">
                <p className="font-medium text-[#102B46]">{row.assessmentConclusion}</p>
                <p className="text-[11px] text-slate-500">{row.causationDisclaimer}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
