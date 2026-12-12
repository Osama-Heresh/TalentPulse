import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { logSensitiveTalentReportExport } from '@/src/services/talentIntelligenceService';
import type {
  Department,
  RetentionIntelligenceSummary,
  SuccessionPlan,
  TalentAssessment,
  TalentDashboardMetrics,
  TalentMatrixConfig,
  TalentReportType,
  WorkforceCapabilityMapSummary,
} from '@/src/types/domain';
import { exportTalentIntelligenceToExcel } from '@/src/utils/excelExport';
import { Button } from '@/src/components/ui/button';

interface TalentReportsTabProps {
  dashboardMetrics: TalentDashboardMetrics;
  assessments: TalentAssessment[];
  matrixConfig: TalentMatrixConfig;
  successionPlans: SuccessionPlan[];
  retentionSummary: RetentionIntelligenceSummary;
  capabilityMap: WorkforceCapabilityMapSummary;
  departments: Department[];
  canExportSuccession: boolean;
  canExportRetention: boolean;
}

export function TalentReportsTab({
  dashboardMetrics,
  assessments,
  matrixConfig,
  successionPlans,
  retentionSummary,
  capabilityMap,
  departments,
  canExportSuccession,
  canExportRetention,
}: TalentReportsTabProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const availableReports = useMemo(() => {
    const list: TalentReportType[] = ['talent_distribution', 'nine_box_talent'];
    if (canExportSuccession) {
      list.push('succession_planning', 'critical_position_coverage');
    }
    if (canExportRetention) {
      list.push('workforce_retention');
    }
    list.push('skills_competency_coverage', 'org_development_priorities');
    return list;
  }, [canExportSuccession, canExportRetention]);

  const [selectedReport, setSelectedReport] =
    useState<TalentReportType>('talent_distribution');
  const [exporting, setExporting] = useState(false);

  const boxLabelMap = useMemo(() => {
    const m = new Map<string, string>();
    matrixConfig.categories.forEach((c) => m.set(c.key, isAr ? c.labelAr : c.label));
    m.set('insufficient_evidence', t.talentIntel.nineBox.insufficientTitle);
    return m;
  }, [matrixConfig, isAr, t]);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const actor = {
    uid: firebaseUser?.uid || '',
    actorName: userProfile?.displayName || firebaseUser?.email || 'Manager',
    actorRole: effectiveRole,
  };

  const handleExcelDownload = async () => {
    if (!activeCompany) return;
    setExporting(true);
    try {
      await exportTalentIntelligenceToExcel({
        companyId: activeCompany.id,
        companyName: activeCompany.name,
        dashboardMetrics,
        assessments,
        matrixConfig,
        successionPlans,
        retentionSummary,
        capabilityMap,
        departments,
        canExportSuccession,
        canExportRetention,
      });
      await logSensitiveTalentReportExport(
        activeCompany.id,
        'full_talent_workbook',
        'excel',
        actor,
      );
      toast.success(
        isAr
          ? 'تم تصدير مصنف تقارير المواهب والاحتفاظ بنجاح.'
          : 'Talent & Retention Intelligence workbook downloaded.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = async () => {
    if (activeCompany) {
      void logSensitiveTalentReportExport(activeCompany.id, selectedReport, 'pdf_print', actor);
    }
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar (hidden on print) */}
      <div className="no-print rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-[#102B46]">{t.talentIntel.reports.title}</h3>
          <p className="text-xs text-slate-500">{t.talentIntel.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedReport}
            onChange={(e) => setSelectedReport(e.target.value as TalentReportType)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#102B46]"
          >
            {availableReports.map((rep) => (
              <option key={rep} value={rep}>
                {t.talentIntel.reports.types[rep]}
              </option>
            ))}
          </select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handlePrintPdf()}
            className="text-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            {t.talentIntel.reports.printPdfBtn}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="accent"
            disabled={exporting}
            onClick={() => void handleExcelDownload()}
            className="text-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {t.talentIntel.reports.exportWorkbookBtn}
          </Button>
        </div>
      </div>

      {/* Print-Friendly Report Preview Sheet */}
      <div className="print-report-sheet rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <p className="text-[11px] font-semibold text-[#168B74]">{activeCompany?.name}</p>
            <h2 className="text-lg font-bold text-[#102B46]">
              {t.talentIntel.reports.types[selectedReport]}
            </h2>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {t.talentIntel.reports.generatedLabel}: {new Date().toISOString().slice(0, 10)}
          </p>
        </div>

        {selectedReport === 'talent_distribution' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">{t.talentIntel.retention.deptField}</th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.retention.activeHeadcount}</th>
                  <th className="px-3 py-2 text-end">
                    {t.talentIntel.dashboard.assessedEmployees}
                  </th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.dashboard.highPerformance}</th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.dashboard.highPotential}</th>
                  <th className="px-3 py-2 text-end">
                    {t.talentIntel.dashboard.needsDevelopment}
                  </th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.dashboard.avgIdpProgress}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dashboardMetrics.departmentDistribution.map((row) => (
                  <tr key={row.departmentId}>
                    <td className="px-3 py-2 font-medium text-[#102B46]">{row.departmentName}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.employeesCount}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.assessedCount}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.highPerfCount}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.highPotCount}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.needsDevCount}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{row.avgIdpProgress}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedReport === 'nine_box_talent' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="px-3 py-2 text-start">{t.talentIntel.retention.deptField}</th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.nineBox.perfAxisHigh}</th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.nineBox.potAxisHigh}</th>
                  <th className="px-3 py-2 text-start">{t.talentIntel.nineBox.title}</th>
                  <th className="px-3 py-2 text-start">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assessments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2 font-medium text-[#102B46]">
                      {isAr && a.evidenceSnapshot.employeeNameAr
                        ? a.evidenceSnapshot.employeeNameAr
                        : a.evidenceSnapshot.employeeName}
                    </td>
                    <td className="px-3 py-2">{a.evidenceSnapshot.departmentName}</td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {a.performanceScore !== null ? `${a.performanceScore}%` : '—'}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {a.potentialScore !== null ? `${a.potentialScore}%` : '—'}
                    </td>
                    <td className="px-3 py-2">{boxLabelMap.get(a.finalBoxKey) || a.finalBoxKey}</td>
                    <td className="px-3 py-2">
                      {t.talentIntel.nineBox.approvalStatuses[a.approvalStatus]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedReport === 'succession_planning' && canExportSuccession && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.positionLabel}
                  </th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.candidateLabel}
                  </th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.readinessLabel}
                  </th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.missingCompetenciesLabel}
                  </th>
                  <th className="px-3 py-2 text-end">{t.talentIntel.succession.progressLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {successionPlans.flatMap((sp) =>
                  sp.successors.length === 0
                    ? [
                        <tr key={sp.id}>
                          <td className="px-3 py-2 font-medium text-[#102B46]">
                            {sp.positionTitle}
                          </td>
                          <td className="px-3 py-2 text-red-700">
                            {t.talentIntel.succession.readinessLevels.no_identified_successor}
                          </td>
                          <td className="px-3 py-2">—</td>
                          <td className="px-3 py-2">—</td>
                          <td className="px-3 py-2 text-end tabular-nums">0%</td>
                        </tr>,
                      ]
                    : sp.successors.map((c) => (
                        <tr key={`${sp.id}_${c.candidateId}`}>
                          <td className="px-3 py-2 font-medium text-[#102B46]">
                            {sp.positionTitle}
                          </td>
                          <td className="px-3 py-2">{c.employeeName}</td>
                          <td className="px-3 py-2">
                            {t.talentIntel.succession.readinessLevels[c.readinessLevel]}
                          </td>
                          <td className="px-3 py-2">
                            {c.missingCompetencies.join(', ') || '—'}
                          </td>
                          <td className="px-3 py-2 text-end tabular-nums">{c.progressPercent}%</td>
                        </tr>
                      )),
                )}
              </tbody>
            </table>
          </div>
        )}

        {selectedReport === 'critical_position_coverage' && canExportSuccession && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.positionLabel}
                  </th>
                  <th className="px-3 py-2 text-start">{t.talentIntel.retention.deptField}</th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.succession.criticalityLabel}
                  </th>
                  <th className="px-3 py-2 text-end">
                    {t.talentIntel.succession.importanceLabel}
                  </th>
                  <th className="px-3 py-2 text-start">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {successionPlans.map((sp) => (
                  <tr key={sp.id}>
                    <td className="px-3 py-2 font-medium text-[#102B46]">{sp.positionTitle}</td>
                    <td className="px-3 py-2">
                      {deptMap.get(sp.departmentId)?.name || sp.departmentId}
                    </td>
                    <td className="px-3 py-2">
                      {t.talentIntel.succession.criticalities[sp.criticality]}
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">{sp.importanceScore}</td>
                    <td className="px-3 py-2">
                      {t.talentIntel.succession.coverageStatuses[sp.coverageStatus]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedReport === 'workforce_retention' && canExportRetention && (
          <div className="space-y-3">
            <p className="text-[11px] text-slate-600">{retentionSummary.methodologyDisclaimer}</p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 text-start">{t.talentIntel.retention.deptField}</th>
                    <th className="px-3 py-2 text-end">
                      {t.talentIntel.retention.activeHeadcount}
                    </th>
                    <th className="px-3 py-2 text-end">
                      {t.talentIntel.retention.historicalExits}
                    </th>
                    <th className="px-3 py-2 text-end">{t.talentIntel.retention.turnoverRate}</th>
                    <th className="px-3 py-2 text-end">
                      {t.talentIntel.retention.stabilityRate}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {retentionSummary.departmentStats.map((d) => (
                    <tr key={d.departmentId}>
                      <td className="px-3 py-2 font-medium text-[#102B46]">{d.departmentName}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{d.activeCount}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {d.suppressedForPrivacy
                          ? t.talentIntel.retention.suppressedTag
                          : d.exitedCount}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {d.suppressedForPrivacy
                          ? t.talentIntel.retention.suppressedTag
                          : d.turnoverRatePercent !== null
                            ? `${d.turnoverRatePercent}%`
                            : '—'}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {d.suppressedForPrivacy
                          ? t.talentIntel.retention.suppressedTag
                          : d.stabilityRatePercent !== null
                            ? `${d.stabilityRatePercent}%`
                            : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedReport === 'skills_competency_coverage' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">{t.talentIntel.retention.deptField}</th>
                  <th className="px-3 py-2 text-end">
                    {t.talentIntel.capabilities.competencyCoverage}
                  </th>
                  <th className="px-3 py-2 text-end">
                    {t.talentIntel.capabilities.certificationCoverage}
                  </th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.dashboard.capabilityGapsSummary}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {capabilityMap.departmentCoverage.map((dc) => (
                  <tr key={dc.departmentId}>
                    <td className="px-3 py-2 font-medium text-[#102B46]">{dc.departmentName}</td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {dc.competencyCoveragePercent}%
                    </td>
                    <td className="px-3 py-2 text-end tabular-nums">
                      {dc.certificationCoveragePercent}%
                    </td>
                    <td className="px-3 py-2">{dc.topMissingSkills.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedReport === 'org_development_priorities' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-start">{isAr ? 'المهارة / الكفاءة' : 'Skill / Competency'}</th>
                  <th className="px-3 py-2 text-end">{isAr ? 'الوظائف المطلوبة' : 'Positions'}</th>
                  <th className="px-3 py-2 text-end">{isAr ? 'الفجوة' : 'Shortage Gap'}</th>
                  <th className="px-3 py-2 text-start">
                    {t.talentIntel.capabilities.recommendedTrainingLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {capabilityMap.criticalShortages.map((cs) => (
                  <tr key={cs.skill}>
                    <td className="px-3 py-2 font-medium text-[#102B46]">{cs.skill}</td>
                    <td className="px-3 py-2 text-end tabular-nums">{cs.positionsRequiring}</td>
                    <td className="px-3 py-2 text-end tabular-nums text-red-700 font-bold">
                      {cs.shortageGap}
                    </td>
                    <td className="px-3 py-2">{cs.recommendedTraining.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
