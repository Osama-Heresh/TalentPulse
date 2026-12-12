import React, { useState } from 'react';
import {
  Activity,
  Lock,
  Plus,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { saveRetentionObservationRecord } from '@/src/services/talentIntelligenceService';
import type {
  Department,
  RetentionIntelligenceSummary,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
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

interface RetentionIntelligenceTabProps {
  retentionSummary: RetentionIntelligenceSummary;
  departments: Department[];
  isDemoMode: boolean;
  canRecord: boolean;
  onRefresh: () => Promise<void>;
}

export function RetentionIntelligenceTab({
  retentionSummary,
  departments,
  isDemoMode,
  canRecord,
  onRefresh,
}: RetentionIntelligenceTabProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const activeDepts = departments.filter((d) => d.status === 'active');

  const [modalOpen, setModalOpen] = useState(false);
  const [periodLabel, setPeriodLabel] = useState('2026 Q3');
  const [departmentId, setDepartmentId] = useState(activeDepts[0]?.id || '');
  const [headcountStart, setHeadcountStart] = useState(12);
  const [headcountEnd, setHeadcountEnd] = useState(12);
  const [voluntaryExits, setVoluntaryExits] = useState(0);
  const [involuntaryExits, setInvoluntaryExits] = useState(0);
  const [retirements, setRetirements] = useState(0);
  const [transfersIn, setTransfersIn] = useState(0);
  const [transfersOut, setTransfersOut] = useState(0);
  const [engagementScore, setEngagementScore] = useState('');
  const [themesText, setThemesText] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveRecord = async () => {
    if (!activeCompany || isDemoMode || !departmentId || !periodLabel.trim()) return;
    setSaving(true);
    try {
      await saveRetentionObservationRecord(
        activeCompany.id,
        {
          periodLabel: periodLabel.trim(),
          departmentId,
          headcountStart,
          headcountEnd,
          voluntaryExits,
          involuntaryExits,
          retirements,
          internalTransfersIn: transfersIn,
          internalTransfersOut: transfersOut,
          engagementSurveyScore: engagementScore.trim() ? Number(engagementScore) : null,
          documentedConcernThemes: themesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          notes,
        },
        {
          uid: firebaseUser?.uid || '',
          actorName: userProfile?.displayName || firebaseUser?.email || 'HR Manager',
          actorRole: effectiveRole,
        },
      );
      toast.success(
        isAr ? 'تم تسجيل بيانات الاحتفاظ التاريخية بنجاح.' : 'Historical retention record saved.',
      );
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save retention record.');
    } finally {
      setSaving(false);
    }
  };

  const kpis = [
    {
      label: t.talentIntel.retention.activeHeadcount,
      value: String(retentionSummary.totalActiveHeadcount),
    },
    {
      label: t.talentIntel.retention.historicalExits,
      value: String(retentionSummary.totalHistoricalExits),
    },
    {
      label: t.talentIntel.retention.turnoverRate,
      value:
        retentionSummary.organizationTurnoverRate !== null
          ? `${retentionSummary.organizationTurnoverRate}%`
          : t.talentIntel.retention.suppressedTag,
    },
    {
      label: t.talentIntel.retention.stabilityRate,
      value:
        retentionSummary.organizationStabilityRate !== null
          ? `${retentionSummary.organizationStabilityRate}%`
          : t.talentIntel.retention.suppressedTag,
    },
    {
      label: t.talentIntel.retention.internalTransfers,
      value: String(retentionSummary.internalTransfersTotal),
    },
    {
      label: t.talentIntel.retention.trainingParticipation,
      value: `${retentionSummary.trainingParticipationRate}%`,
    },
    {
      label: t.talentIntel.retention.avgEngagement,
      value:
        retentionSummary.avgEngagementScore !== null
          ? `${retentionSummary.avgEngagementScore}%`
          : '—',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Privacy & Ethical Safeguard Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-[#102B46]">
          <ShieldCheck className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
          <span>{retentionSummary.methodologyDisclaimer}</span>
        </div>
        {canRecord && (
          <Button
            type="button"
            size="sm"
            variant="accent"
            disabled={isDemoMode || activeDepts.length === 0}
            onClick={() => {
              setDepartmentId(activeDepts[0]?.id || '');
              setModalOpen(true);
            }}
            className="text-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.talentIntel.retention.addRecordBtn}
          </Button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[11px] text-slate-500 line-clamp-2 min-h-[2rem]">{item.label}</p>
            <p className="text-lg font-bold text-[#102B46] tabular-nums mt-1">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Tenure Distribution & Documented Themes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#102B46]" />
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.talentIntel.retention.tenureTitle}
            </h3>
          </div>
          <div className="space-y-2.5">
            {retentionSummary.tenureDistribution.map((b) => (
              <div key={b.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-medium">{isAr ? b.labelAr : b.label}</span>
                  <span className="text-[#102B46] font-semibold tabular-nums">
                    {b.count} ({b.sharePercent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#102B46] rounded-full"
                    style={{ width: `${Math.min(100, b.sharePercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#168B74]" />
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.talentIntel.retention.themesTitle}
            </h3>
          </div>
          {retentionSummary.documentedThemes.length === 0 ? (
            <p className="text-xs text-slate-500">
              {isAr
                ? 'لا توجد مواضيع مسجلة في السجلات التاريخية بعد.'
                : 'No documented themes recorded yet.'}
            </p>
          ) : (
            <div className="space-y-2">
              {retentionSummary.documentedThemes.map((item) => (
                <div
                  key={item.theme}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="text-[#102B46] font-medium">{item.theme}</span>
                  <span className="font-bold tabular-nums text-slate-600">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Department Retention Table with Cohort Privacy Threshold Enforcement */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.talentIntel.retention.deptTableTitle}
          </h3>
        </div>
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
                  {t.talentIntel.retention.historicalExits}
                </th>
                <th className="px-4 py-3 text-end font-semibold tabular-nums">
                  {t.talentIntel.retention.turnoverRate}
                </th>
                <th className="px-4 py-3 text-end font-semibold tabular-nums">
                  {t.talentIntel.retention.stabilityRate}
                </th>
                <th className="px-4 py-3 text-end font-semibold tabular-nums">
                  {t.talentIntel.retention.internalTransfers}
                </th>
                <th className="px-4 py-3 text-start font-semibold">
                  {isAr ? 'الاتجاه الإحصائي' : 'Trend'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {retentionSummary.departmentStats.map((stat) => (
                <tr key={stat.departmentId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-[#102B46]">{stat.departmentName}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{stat.activeCount}</td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {stat.suppressedForPrivacy ? (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Lock className="h-3 w-3" />
                        {t.talentIntel.retention.suppressedTag}
                      </span>
                    ) : (
                      stat.exitedCount
                    )}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {stat.suppressedForPrivacy ? (
                      <span className="text-slate-400">{t.talentIntel.retention.suppressedTag}</span>
                    ) : stat.turnoverRatePercent !== null ? (
                      `${stat.turnoverRatePercent}%`
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {stat.suppressedForPrivacy ? (
                      <span className="text-slate-400">{t.talentIntel.retention.suppressedTag}</span>
                    ) : stat.stabilityRatePercent !== null ? (
                      `${stat.stabilityRatePercent}%`
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">
                    {stat.suppressedForPrivacy ? '—' : stat.internalTransfersCount}
                  </td>
                  <td className="px-4 py-3">
                    {stat.suppressedForPrivacy ? (
                      <span className="text-[11px] text-slate-500">{stat.suppressionReason}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium">
                        {stat.trendDirection === 'improving' && (
                          <TrendingUp className="h-3.5 w-3.5 text-[#168B74]" />
                        )}
                        {stat.trendDirection === 'declining' && (
                          <TrendingDown className="h-3.5 w-3.5 text-red-700" />
                        )}
                        {t.talentIntel.retention.trends[stat.trendDirection]}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Aggregated Indicators & Suggested Interventions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#102B46]">
          {t.talentIntel.retention.indicatorsTitle}
        </h3>
        {retentionSummary.aggregatedRiskIndicators.length === 0 ? (
          <p className="text-xs text-slate-500">
            {isAr
              ? 'لا توجد مؤشرات دوران مرتفعة مسجلة على مستوى الإدارات.'
              : 'No elevated department-level retention indicators flagged.'}
          </p>
        ) : (
          <div className="space-y-3">
            {retentionSummary.aggregatedRiskIndicators.map((ind, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#102B46]">
                    {isAr ? ind.indicatorAr : ind.indicator}
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">
                    {ind.evidenceType === 'historical_fact'
                      ? t.talentIntel.retention.historicalFactTag
                      : t.talentIntel.retention.statisticalTrendTag}
                  </span>
                </div>
                <p className="text-[#168B74] font-medium">
                  {isAr ? ind.recommendedInterventionAr : ind.recommendedIntervention}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Record Historical Period Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t.talentIntel.retention.recordTitle}</DialogTitle>
            <DialogDescription>{retentionSummary.methodologyDisclaimer}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.periodField}</Label>
                <Input
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.deptField}</Label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {activeDepts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {isAr && d.nameAr ? d.nameAr : d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.headcountStartField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={headcountStart}
                  onChange={(e) => setHeadcountStart(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.headcountEndField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={headcountEnd}
                  onChange={(e) => setHeadcountEnd(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.voluntaryExitsField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={voluntaryExits}
                  onChange={(e) => setVoluntaryExits(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">
                  {t.talentIntel.retention.involuntaryExitsField}
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={involuntaryExits}
                  onChange={(e) => setInvoluntaryExits(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.retirementsField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={retirements}
                  onChange={(e) => setRetirements(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.engagementField}</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={engagementScore}
                  onChange={(e) => setEngagementScore(e.target.value)}
                  className="text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.transfersInField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={transfersIn}
                  onChange={(e) => setTransfersIn(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">{t.talentIntel.retention.transfersOutField}</Label>
                <Input
                  type="number"
                  min={0}
                  value={transfersOut}
                  onChange={(e) => setTransfersOut(Number(e.target.value))}
                  className="text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">{t.talentIntel.retention.themesField}</Label>
              <Input
                value={themesText}
                onChange={(e) => setThemesText(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">{t.talentIntel.retention.notesField}</Label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={saving}
              onClick={() => void handleSaveRecord()}
            >
              {saving ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
