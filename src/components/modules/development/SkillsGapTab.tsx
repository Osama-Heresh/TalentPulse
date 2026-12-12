import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  analyzeEmployeeSkillsGapServer,
  reviewSkillsGapAnalysis,
  saveSkillsGapAnalysis,
} from '@/src/services/learningDevelopmentService';
import type {
  Department,
  Employee,
  Position,
  SkillGapFinding,
  SkillsGapAnalysis,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface SkillsGapTabProps {
  employees: Employee[];
  departments: Department[];
  positions: Position[];
  analyses: SkillsGapAnalysis[];
  canManage: boolean;
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
  onCreateIdpFromGap?: (analysis: SkillsGapAnalysis) => void;
}

export function SkillsGapTab({
  employees,
  departments,
  positions,
  analyses,
  canManage,
  isDemoMode,
  onRefresh,
  onCreateIdpFromGap,
}: SkillsGapTabProps) {
  const { activeCompany, firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draftResult, setDraftResult] = useState<{
    employee: Employee;
    positionTitle: string;
    model: string;
    analysis: {
      demonstratedSkills: string[];
      improvementSkills: string[];
      missingCompetencies: string[];
      strengths: string[];
      developmentPriorities: string[];
      insufficientEvidenceNotes?: string;
      summaryExplanation: string;
      findings: SkillGapFinding[];
    };
  } | null>(null);
  const [reviewNotesMap, setReviewNotesMap] = useState<Record<string, string>>({});

  const empMap = new Map(employees.map((e) => [e.id, e]));
  const deptMap = new Map(departments.map((d) => [d.id, d]));

  const handleRunAnalysis = async () => {
    if (!activeCompany || !selectedEmpId) return;
    const emp = empMap.get(selectedEmpId);
    if (!emp) return;

    setRunning(true);
    try {
      const res = await analyzeEmployeeSkillsGapServer(activeCompany.id, selectedEmpId, locale);
      setDraftResult({
        employee: emp,
        positionTitle: res.positionTitle,
        model: res.model,
        analysis: res.analysis,
      });
      toast.success(isAr ? 'اكتمل تحليل فجوات المهارات بنجاح.' : 'AI skills-gap analysis complete.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to analyze skills gap.');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!activeCompany || !firebaseUser || !draftResult || isDemoMode) return;
    setSaving(true);
    try {
      await saveSkillsGapAnalysis(
        activeCompany.id,
        draftResult.employee,
        {
          positionTitle: draftResult.positionTitle,
          demonstratedSkills: draftResult.analysis.demonstratedSkills,
          improvementSkills: draftResult.analysis.improvementSkills,
          missingCompetencies: draftResult.analysis.missingCompetencies,
          strengths: draftResult.analysis.strengths,
          developmentPriorities: draftResult.analysis.developmentPriorities,
          findings: draftResult.analysis.findings,
          insufficientEvidenceNotes: draftResult.analysis.insufficientEvidenceNotes,
          summaryExplanation: draftResult.analysis.summaryExplanation,
          modelUsed: draftResult.model,
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Manager',
          actorRole: effectiveRole,
        },
      );
      setDraftResult(null);
      toast.success(isAr ? 'تم حفظ التحليل في سجل الشركة.' : 'Skills-gap analysis saved.');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save skills-gap analysis.');
    } finally {
      setSaving(false);
    }
  };

  const handleManagerReview = async (analysisId: string) => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const note = (reviewNotesMap[analysisId] || '').trim();
    try {
      await reviewSkillsGapAnalysis(activeCompany.id, analysisId, note, {
        uid: firebaseUser.uid,
        actorName: firebaseUser.displayName || 'Manager',
        actorRole: effectiveRole,
      });
      toast.success(isAr ? 'تم تسجيل مراجعة المدير.' : 'Manager review recorded.');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record review.');
    }
  };

  const renderGapStatusBadge = (status: SkillGapFinding['gapStatus']) => {
    if (status === 'confirmed_gap') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
          <AlertTriangle className="h-3 w-3" />
          {t.learningDev.skillsGap.statuses.confirmed_gap}
        </span>
      );
    }
    if (status === 'insufficient_evidence') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
          <HelpCircle className="h-3 w-3" />
          {t.learningDev.skillsGap.statuses.insufficient_evidence}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
        <CheckCircle2 className="h-3 w-3" />
        {t.learningDev.skillsGap.statuses.meeting_requirements}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Run AI Analysis Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.learningDev.skillsGap.runTitle}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.learningDev.skillsGap.insufficientBanner}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 min-w-[220px]"
            >
              {employees.length === 0 ? (
                <option value="">{t.common.noResults}</option>
              ) : (
                employees.map((e) => {
                  const pos = positions.find((p) => p.id === e.positionId);
                  return (
                    <option key={e.id} value={e.id}>
                      {isAr && e.fullNameAr ? e.fullNameAr : e.fullName}
                      {pos ? ` · ${pos.title}` : ''}
                    </option>
                  );
                })
              )}
            </select>
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={running || !selectedEmpId || isDemoMode}
              onClick={() => void handleRunAnalysis()}
              className="text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {running ? t.learningDev.skillsGap.running : t.learningDev.skillsGap.runBtn}
            </Button>
          </div>
        </div>
      </div>

      {/* Unsaved AI Draft Preview */}
      {draftResult && (
        <div className="rounded-xl border-2 border-[#168B74] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#168B74]">
                AI Draft Preview · {draftResult.model}
              </span>
              <h4 className="text-base font-bold text-[#102B46] mt-0.5">
                {draftResult.employee.fullName} — {draftResult.positionTitle}
              </h4>
              <p className="text-xs text-slate-600 mt-1">{draftResult.analysis.summaryExplanation}</p>
            </div>
            {canManage && !isDemoMode && (
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={saving}
                onClick={() => void handleSaveDraft()}
                className="text-xs gap-1.5"
              >
                <Save className="h-3.5 w-3.5" />
                {t.learningDev.skillsGap.saveBtn}
              </Button>
            )}
          </div>

          <div className="space-y-2.5">
            {draftResult.analysis.findings.map((finding, idx) => (
              <div
                key={`${finding.skillOrCompetency}_${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-xs text-[#102B46]">
                    {finding.skillOrCompetency}{' '}
                    <span className="text-slate-400 font-normal">
                      ({t.learningDev.skillsGap.categories[finding.category]})
                    </span>
                  </div>
                  {renderGapStatusBadge(finding.gapStatus)}
                </div>
                <p className="text-xs text-slate-700">{finding.explanation}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span>
                    Current: <strong className="text-slate-700">{finding.currentLevel}</strong>
                  </span>
                  <span>
                    Target: <strong className="text-slate-700">{finding.targetLevel}</strong>
                  </span>
                </div>
                {finding.supportingEvidence.length > 0 && (
                  <p className="text-[11px] text-slate-600">
                    <span className="font-medium">{t.learningDev.skillsGap.evidenceCitations}:</span>{' '}
                    {finding.supportingEvidence.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved / Demo Analyses List */}
      {analyses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          {t.learningDev.skillsGap.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {analyses.map((item) => {
            const emp = empMap.get(item.employeeId);
            const dept = deptMap.get(item.departmentId);
            const confirmedCount = (item.findings || []).filter(
              (f) => f.gapStatus === 'confirmed_gap',
            ).length;
            const insufficientCount = (item.findings || []).filter(
              (f) => f.gapStatus === 'insufficient_evidence',
            ).length;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-[#102B46]">
                      {emp
                        ? isAr && emp.fullNameAr
                          ? emp.fullNameAr
                          : emp.fullName
                        : item.employeeId}{' '}
                      <span className="text-slate-400 font-normal text-xs">
                        · {item.positionTitle}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {dept ? (isAr && dept.nameAr ? dept.nameAr : dept.name) : item.departmentId} ·{' '}
                      <span className="tabular-nums">
                        {confirmedCount} {t.learningDev.skillsGap.statuses.confirmed_gap} ·{' '}
                        {insufficientCount} {t.learningDev.skillsGap.statuses.insufficient_evidence}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && onCreateIdpFromGap && !isDemoMode && (
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={() => onCreateIdpFromGap(item)}
                        className="text-xs"
                      >
                        {t.learningDev.idp.generateAiBtn}
                      </Button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{item.summaryExplanation}</p>

                {item.insufficientEvidenceNotes && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    {item.insufficientEvidenceNotes}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                    <p className="font-semibold text-emerald-900 mb-1">
                      {t.learningDev.skillsGap.demonstratedSkills}
                    </p>
                    <p className="text-slate-700">
                      {item.demonstratedSkills.length > 0
                        ? item.demonstratedSkills.join(' · ')
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-100 bg-amber-50/40 p-3">
                    <p className="font-semibold text-amber-900 mb-1">
                      {t.learningDev.skillsGap.developmentPriorities}
                    </p>
                    <p className="text-slate-700">
                      {item.developmentPriorities.length > 0
                        ? item.developmentPriorities.join(' · ')
                        : '—'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {(item.findings || []).map((f, idx) => (
                    <div
                      key={`${item.id}_f_${idx}`}
                      className="rounded-lg border border-slate-200 p-3 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#102B46]">
                          {f.skillOrCompetency}
                        </span>
                        {renderGapStatusBadge(f.gapStatus)}
                      </div>
                      <p className="text-xs text-slate-600">{f.explanation}</p>
                      {f.supportingEvidence?.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          {t.learningDev.skillsGap.evidenceCitations}:{' '}
                          {f.supportingEvidence.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {canManage && !isDemoMode && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <Input
                      value={reviewNotesMap[item.id] ?? item.reviewerNotes ?? ''}
                      onChange={(e) =>
                        setReviewNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder={t.learningDev.skillsGap.reviewerNotes}
                      className="h-8 text-xs flex-1 min-w-[200px]"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleManagerReview(item.id)}
                      className="h-8 text-xs"
                    >
                      {t.learningDev.skillsGap.reviewBtn}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
