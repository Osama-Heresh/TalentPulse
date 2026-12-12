import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Edit3,
  GitCompareArrows,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { INDUSTRY_JOB_LIBRARY, type IndustryJobTemplate } from '@/src/data/industryJobLibrary';
import {
  generatePositionDescriptionAi,
  generatePositionKpisAi,
  matchEmployeeToPositionAi,
} from '@/src/services/aiService';
import { sanitizeDeptCode } from '@/src/services/tenantService';
import {
  createPosition,
  createPositionMatch,
  reviewPositionMatch,
  updatePosition,
} from '@/src/services/workforceService';
import {
  INDUSTRIES,
  JOB_LEVELS,
  type Department,
  type Employee,
  type Industry,
  type JobLevel,
  type Position,
  type PositionKpi,
  type PositionMatch,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';

interface PositionsModuleProps {
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  positionMatches: PositionMatch[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  initialTab?: string;
  initialMatchEmployeeId?: string;
}

const parseLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

const parseCommaOrLines = (text: string) =>
  text
    .split(/[\n,]+/)
    .map((l) => l.trim())
    .filter(Boolean);

export function PositionsModule({
  departments,
  positions,
  employees,
  positionMatches,
  loading,
  onRefresh,
  initialTab = 'catalog',
  initialMatchEmployeeId = '',
}: PositionsModuleProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { locale, dir, t } = useLocale();

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Manager';
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'active'),
    [departments],
  );
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);

  // Builder / Form State
  const [aiIndustry, setAiIndustry] = useState<Industry>(activeCompany?.industry || 'technology');
  const [departmentId, setDepartmentId] = useState<string>(activeDepts[0]?.id || '');
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [code, setCode] = useState('');
  const [jobFamily, setJobFamily] = useState('');
  const [jobLevel, setJobLevel] = useState<JobLevel>('specialist');
  const [reportsTo, setReportsTo] = useState('none');
  const [approvedCount, setApprovedCount] = useState('1');
  const [occupiedCount, setOccupiedCount] = useState('0');
  const [jobPurpose, setJobPurpose] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [dailyDutiesText, setDailyDutiesText] = useState('');
  const [qualificationsText, setQualificationsText] = useState('');
  const [experienceYears, setExperienceYears] = useState('2');
  const [techCompsText, setTechCompsText] = useState('');
  const [behavCompsText, setBehavCompsText] = useState('');
  const [certsText, setCertsText] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [kpis, setKpis] = useState<PositionKpi[]>([]);
  const [kpisWeight, setKpisWeight] = useState(60);
  const [competenciesWeight, setCompetenciesWeight] = useState(25);
  const [behaviorWeight, setBehaviorWeight] = useState(15);
  const [aiGeneratedFlag, setAiGeneratedFlag] = useState(false);

  const [generatingJd, setGeneratingJd] = useState(false);
  const [generatingKpis, setGeneratingKpis] = useState(false);
  const [savingPos, setSavingPos] = useState(false);

  // Library Filter
  const [libIndustryFilter, setLibIndustryFilter] = useState<string>('all');

  // Matching Engine State
  const [matchEmployeeId, setMatchEmployeeId] = useState(initialMatchEmployeeId);
  const [matchPositionId, setMatchPositionId] = useState('');
  const [runningMatch, setRunningMatch] = useState(false);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialMatchEmployeeId) {
      setMatchEmployeeId(initialMatchEmployeeId);
    }
  }, [initialMatchEmployeeId]);

  useEffect(() => {
    if (!departmentId && activeDepts.length > 0) {
      setDepartmentId(activeDepts[0].id);
    }
  }, [departmentId, activeDepts]);

  const totalKpiWeight = useMemo(
    () => kpis.reduce((sum, k) => sum + (Number(k.weight) || 0), 0),
    [kpis],
  );
  const totalEvalWeight = kpisWeight + competenciesWeight + behaviorWeight;

  const filteredPositions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return positions.filter((p) => {
      if (p.approvalStatus === 'archived') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.titleAr || '').toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.jobFamily.toLowerCase().includes(q)
      );
    });
  }, [positions, searchQuery]);

  const resetBuilder = () => {
    setEditingPosition(null);
    setDepartmentId(activeDepts[0]?.id || '');
    setTitle('');
    setTitleAr('');
    setCode('');
    setJobFamily('');
    setJobLevel('specialist');
    setReportsTo('none');
    setApprovedCount('1');
    setOccupiedCount('0');
    setJobPurpose('');
    setAdditionalInstructions('');
    setResponsibilitiesText('');
    setDailyDutiesText('');
    setQualificationsText('');
    setExperienceYears('2');
    setTechCompsText('');
    setBehavCompsText('');
    setCertsText('');
    setSkillsText('');
    setKpis([]);
    setKpisWeight(60);
    setCompetenciesWeight(25);
    setBehaviorWeight(15);
    setAiGeneratedFlag(false);
  };

  const loadPositionForEdit = (pos: Position) => {
    setEditingPosition(pos);
    setDepartmentId(pos.departmentId);
    setTitle(pos.title);
    setTitleAr(pos.titleAr || '');
    setCode(pos.code);
    setJobFamily(pos.jobFamily);
    setJobLevel(pos.jobLevel);
    setReportsTo(pos.reportsToPositionId || 'none');
    setApprovedCount(String(pos.approvedCount));
    setOccupiedCount(String(pos.occupiedCount));
    setJobPurpose(pos.jobPurpose || '');
    setResponsibilitiesText((pos.responsibilities || []).join('\n'));
    setDailyDutiesText((pos.dailyDuties || []).join('\n'));
    setQualificationsText((pos.requiredQualifications || []).join('\n'));
    setExperienceYears(String(pos.requiredExperienceYears ?? 0));
    setTechCompsText((pos.technicalCompetencies || []).join(', '));
    setBehavCompsText((pos.behavioralCompetencies || []).join(', '));
    setCertsText((pos.certifications || []).join(', '));
    setSkillsText((pos.requiredSkills || []).join(', '));
    setKpis(pos.kpis || []);
    setKpisWeight(pos.evaluationWeights?.kpisWeight ?? 60);
    setCompetenciesWeight(pos.evaluationWeights?.competenciesWeight ?? 25);
    setBehaviorWeight(pos.evaluationWeights?.behaviorWeight ?? 15);
    setAiGeneratedFlag(pos.aiGenerated);
    setActiveTab('builder');
  };

  const loadTemplateIntoBuilder = (tpl: IndustryJobTemplate) => {
    setEditingPosition(null);
    setAiIndustry(tpl.industry);
    setDepartmentId(activeDepts[0]?.id || '');
    setTitle(tpl.titleEn);
    setTitleAr(tpl.titleAr);
    setCode(tpl.code);
    setJobFamily(tpl.jobFamily);
    setJobLevel(tpl.jobLevel);
    setJobPurpose(locale === 'ar' ? tpl.jobPurposeAr : tpl.jobPurposeEn);
    setResponsibilitiesText(tpl.responsibilitiesEn.join('\n'));
    setDailyDutiesText(tpl.dailyDutiesEn.join('\n'));
    setQualificationsText(tpl.requiredQualificationsEn.join('\n'));
    setExperienceYears(String(tpl.requiredExperienceYears));
    setTechCompsText(tpl.technicalCompetenciesEn.join(', '));
    setBehavCompsText(tpl.behavioralCompetenciesEn.join(', '));
    setCertsText(tpl.certificationsEn.join(', '));
    setSkillsText(tpl.requiredSkillsEn.join(', '));
    setKpis(tpl.kpis);
    setAiGeneratedFlag(false);
    setActiveTab('builder');
    toast.success(t.positions.templateLoadedToast);
  };

  const handleGenerateJd = async () => {
    if (!activeCompany) return;
    if (!title.trim()) {
      toast.error(t.positions.enterTitleToast);
      return;
    }
    setGeneratingJd(true);
    try {
      const deptName = deptMap.get(departmentId)?.name || 'Operations';
      const draft = await generatePositionDescriptionAi({
        companyId: activeCompany.id,
        industry: t.industries[aiIndustry],
        departmentName: deptName,
        title,
        seniorityLevel: jobLevel,
        jobPurpose,
        additionalInstructions,
        locale,
      });
      setTitle(draft.titleEn || title);
      setTitleAr(draft.titleAr || titleAr);
      if (!code.trim()) {
        setCode(sanitizeDeptCode(`${draft.jobFamily?.slice(0, 3) || 'POS'}-${Date.now().toString().slice(-3)}`));
      }
      setJobFamily(draft.jobFamily || 'Operations');
      setJobPurpose(draft.jobPurpose || '');
      setResponsibilitiesText((draft.responsibilities || []).join('\n'));
      setDailyDutiesText((draft.dailyDuties || []).join('\n'));
      setQualificationsText((draft.requiredQualifications || []).join('\n'));
      setExperienceYears(String(draft.requiredExperienceYears ?? 2));
      setTechCompsText((draft.technicalCompetencies || []).join(', '));
      setBehavCompsText((draft.behavioralCompetencies || []).join(', '));
      setCertsText((draft.certifications || []).join(', '));
      setSkillsText((draft.requiredSkills || []).join(', '));
      if (draft.evaluationWeights) {
        setKpisWeight(draft.evaluationWeights.kpisWeight ?? 60);
        setCompetenciesWeight(draft.evaluationWeights.competenciesWeight ?? 25);
        setBehaviorWeight(draft.evaluationWeights.behaviorWeight ?? 15);
      }
      setAiGeneratedFlag(true);
      toast.success(t.positions.jdGeneratedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI JD generation failed.');
    } finally {
      setGeneratingJd(false);
    }
  };

  const handleGenerateKpis = async () => {
    if (!activeCompany) return;
    if (!title.trim()) {
      toast.error(t.positions.enterTitleToast);
      return;
    }
    setGeneratingKpis(true);
    try {
      const deptName = deptMap.get(departmentId)?.name || 'Operations';
      const generated = await generatePositionKpisAi({
        companyId: activeCompany.id,
        industry: t.industries[aiIndustry],
        departmentName: deptName,
        title,
        seniorityLevel: jobLevel,
        jobPurpose,
        responsibilities: parseLines(responsibilitiesText),
        locale,
      });
      setKpis(generated);
      toast.success(t.positions.kpisGeneratedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI KPI generation failed.');
    } finally {
      setGeneratingKpis(false);
    }
  };

  const addBlankKpi = () => {
    setKpis((prev) => [
      ...prev,
      {
        id: `kpi_${Date.now().toString(36)}`,
        name: '',
        description: '',
        measurementMethod: '',
        target: '',
        unit: '%',
        frequency: 'quarterly',
        weight: prev.length === 0 ? 100 : 0,
        evidence: '',
      },
    ]);
  };

  const updateKpiField = (idx: number, field: keyof PositionKpi, value: string | number) => {
    setKpis((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    );
  };

  const removeKpi = (idx: number) => {
    setKpis((prev) => prev.filter((_, i) => i !== idx));
  };

  const normalizeKpiWeights = () => {
    if (kpis.length === 0) return;
    const raw = kpis.map((k) => Math.max(1, Math.round(Number(k.weight) || 1)));
    const sum = raw.reduce((a, b) => a + b, 0);
    const scaled = raw.map((w) => Math.max(1, Math.round((w / sum) * 100)));
    const diff = 100 - scaled.reduce((a, b) => a + b, 0);
    scaled[0] = Math.max(1, scaled[0] + diff);
    setKpis((prev) => prev.map((k, idx) => ({ ...k, weight: scaled[idx] })));
  };

  const handleSavePosition = async (approvalStatus: 'draft' | 'approved') => {
    if (!activeCompany || !firebaseUser) return;
    if (!departmentId) {
      toast.error(t.positions.selectDeptToast);
      return;
    }
    if (!title.trim() || !code.trim()) {
      toast.error(t.positions.titleCodeRequiredToast);
      return;
    }
    if (approvalStatus === 'approved' && kpis.length === 0) {
      toast.error(t.positions.requireKpiApproval);
      return;
    }
    if (approvalStatus === 'approved' && totalKpiWeight !== 100) {
      toast.error(t.positions.kpiWeightWarning);
      return;
    }
    if (totalEvalWeight !== 100) {
      toast.error(t.positions.evalWeightsWarning);
      return;
    }

    setSavingPos(true);
    try {
      const input = {
        title,
        titleAr,
        code: sanitizeDeptCode(code),
        departmentId,
        jobFamily: jobFamily || 'General',
        jobLevel,
        reportsToPositionId: reportsTo === 'none' ? '' : reportsTo,
        approvedCount: Math.max(0, Math.round(Number(approvedCount) || 1)),
        occupiedCount: Math.max(0, Math.round(Number(occupiedCount) || 0)),
        jobPurpose,
        responsibilities: parseLines(responsibilitiesText),
        dailyDuties: parseLines(dailyDutiesText),
        requiredQualifications: parseLines(qualificationsText),
        requiredExperienceYears: Math.max(0, Math.round(Number(experienceYears) || 0)),
        technicalCompetencies: parseCommaOrLines(techCompsText),
        behavioralCompetencies: parseCommaOrLines(behavCompsText),
        certifications: parseCommaOrLines(certsText),
        requiredSkills: parseCommaOrLines(skillsText),
        kpis,
        evaluationWeights: {
          kpisWeight,
          competenciesWeight,
          behaviorWeight,
        },
        aiGenerated: aiGeneratedFlag,
        approvalStatus,
      };

      if (editingPosition) {
        await updatePosition(
          activeCompany.id,
          editingPosition.id,
          firebaseUser.uid,
          actorName,
          input,
          effectiveRole,
        );
        toast.success(t.positions.updatedToast);
      } else {
        await createPosition(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          input,
          effectiveRole,
        );
        toast.success(t.positions.createdToast);
      }
      resetBuilder();
      setActiveTab('catalog');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save position.');
    } finally {
      setSavingPos(false);
    }
  };

  const handleRunMatch = async () => {
    if (!activeCompany || !firebaseUser) return;
    const emp = empMap.get(matchEmployeeId);
    const pos = posMap.get(matchPositionId);
    if (!emp || !pos) {
      toast.error(t.positions.selectMatchInputsToast);
      return;
    }

    setRunningMatch(true);
    try {
      const result = await matchEmployeeToPositionAi(activeCompany.id, emp, pos, locale);
      await createPositionMatch(
        activeCompany.id,
        firebaseUser.uid,
        {
          employeeId: emp.id,
          positionId: pos.id,
          matchScore: result.matchScore,
          matchingQualifications: result.matchingQualifications,
          relevantExperience: result.relevantExperience,
          matchingSkills: result.matchingSkills,
          missingCompetencies: result.missingCompetencies,
          trainingRequirements: result.trainingRequirements,
          explanation: result.explanation,
        },
        { actorName, actorRole: effectiveRole },
      );
      toast.success(`${t.positions.matchCompleteToast} (${result.matchScore}%)`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Matching failed.');
    } finally {
      setRunningMatch(false);
    }
  };

  const handleReviewMatch = async (match: PositionMatch, decision: 'approved' | 'rejected') => {
    if (!activeCompany || !firebaseUser) return;
    try {
      await reviewPositionMatch(
        activeCompany.id,
        match,
        decision,
        firebaseUser.uid,
        actorName,
        effectiveRole,
      );
      toast.success(
        decision === 'approved'
          ? t.positions.matchApprovedToast
          : t.positions.matchRejectedToast,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update match decision.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.positions.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.positions.subtitle}</p>
        </div>
        {canManage && (
          <Button
            variant="accent"
            size="sm"
            onClick={() => {
              resetBuilder();
              setActiveTab('builder');
            }}
          >
            <Plus className="h-4 w-4" />
            {t.positions.addManual}
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} dir={dir}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="catalog">{t.positions.tabCatalog}</TabsTrigger>
          {canManage && <TabsTrigger value="builder">{t.positions.tabAiBuilder}</TabsTrigger>}
          <TabsTrigger value="library">{t.positions.tabLibrary}</TabsTrigger>
          {canManage && <TabsTrigger value="matching">{t.positions.tabMatching}</TabsTrigger>}
        </TabsList>

        {/* TAB 1: Positions Catalog */}
        <TabsContent value="catalog" className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.common.search}
              className="ps-9 bg-white"
            />
          </div>

          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center text-sm text-slate-500">{t.common.loading}</div>
              ) : filteredPositions.length === 0 ? (
                <div className="p-10 text-center">
                  <Briefcase className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                  <p className="text-base font-semibold text-[#102B46]">{t.positions.emptyTitle}</p>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    {t.positions.emptyDesc}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                        <th className="py-3 px-5 text-start font-medium">{t.positions.titleEn}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.positions.department}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.positions.jobLevel}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.positions.approvedPositions}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.positions.occupiedPositions}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.positions.vacancies}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.common.status}</th>
                        {canManage && (
                          <th className="py-3 px-5 text-end font-medium">{t.common.actions}</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPositions.map((pos) => {
                        const dept = deptMap.get(pos.departmentId);
                        const occupiedReal = employees.filter(
                          (e) => e.positionId === pos.id && e.status === 'active',
                        ).length;
                        const occupied = Math.max(pos.occupiedCount || 0, occupiedReal);
                        const vacant = Math.max(0, (pos.approvedCount || 0) - occupied);
                        return (
                          <tr key={pos.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5">
                              <p className="font-medium text-[#102B46]">
                                {locale === 'ar' && pos.titleAr ? pos.titleAr : pos.title}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500">
                                {pos.code} · {pos.jobFamily} · {(pos.kpis || []).length} {t.positions.kpisLabel}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              {dept ? (locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name) : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600">
                              {t.jobLevels[pos.jobLevel]}
                            </td>
                            <td className="py-3.5 px-4 text-end tabular-nums">{pos.approvedCount}</td>
                            <td className="py-3.5 px-4 text-end tabular-nums">{occupied}</td>
                            <td className="py-3.5 px-4 text-end tabular-nums font-semibold text-amber-700">
                              {vacant}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-medium">
                              <span
                                className={
                                  pos.approvalStatus === 'approved'
                                    ? 'text-[#168B74]'
                                    : 'text-amber-700'
                                }
                              >
                                {pos.approvalStatus === 'approved' ? t.common.approved : t.common.draft}
                              </span>
                            </td>
                            {canManage && (
                              <td className="py-3.5 px-5 text-end">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => loadPositionForEdit(pos)}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  {t.common.edit}
                                </Button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: AI Job Description & KPI Builder */}
        {canManage && (
          <TabsContent value="builder" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#168B74]" />
                  {t.positions.generateWithAi}
                </CardTitle>
                <CardDescription>
                  {t.positions.aiBuilderDesc}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t.onboarding.industry}</Label>
                    <Select value={aiIndustry} onValueChange={(v) => setAiIndustry(v as Industry)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map((ind) => (
                          <SelectItem key={ind} value={ind}>
                            {t.industries[ind]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.positions.department} *</Label>
                    <Select value={departmentId} onValueChange={setDepartmentId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeDepts.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.positions.jobLevel}</Label>
                    <Select value={jobLevel} onValueChange={(v) => setJobLevel(v as JobLevel)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {JOB_LEVELS.map((lvl) => (
                          <SelectItem key={lvl} value={lvl}>
                            {t.jobLevels[lvl]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.positions.titleEn} *</Label>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Clinical Quality Manager"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.positions.titleAr}</Label>
                    <Input
                      dir="rtl"
                      value={titleAr}
                      onChange={(e) => setTitleAr(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.positions.code} *</Label>
                    <Input
                      dir="ltr"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="POS-001"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t.positions.jobPurpose}</Label>
                    <textarea
                      rows={3}
                      value={jobPurpose}
                      onChange={(e) => setJobPurpose(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.additionalInstructions}</Label>
                    <textarea
                      rows={3}
                      value={additionalInstructions}
                      onChange={(e) => setAdditionalInstructions(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="accent"
                    onClick={handleGenerateJd}
                    disabled={generatingJd}
                  >
                    {generatingJd ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {aiGeneratedFlag ? t.positions.regenerate : t.positions.generateWithAi}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Full Editable Position Details */}
            <Card>
              <CardContent className="p-6 space-y-5">
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t.positions.jobFamily}</Label>
                    <Input value={jobFamily} onChange={(e) => setJobFamily(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.reportsTo}</Label>
                    <Select value={reportsTo} onValueChange={setReportsTo}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">—</SelectItem>
                        {positions
                          .filter((p) => p.id !== editingPosition?.id)
                          .map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.title}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.approvedPositions}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={approvedCount}
                      onChange={(e) => setApprovedCount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.occupiedPositions}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={occupiedCount}
                      onChange={(e) => setOccupiedCount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.experienceYears}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t.positions.responsibilities}</Label>
                    <textarea
                      rows={4}
                      value={responsibilitiesText}
                      onChange={(e) => setResponsibilitiesText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.dailyDuties}</Label>
                    <textarea
                      rows={4}
                      value={dailyDutiesText}
                      onChange={(e) => setDailyDutiesText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.qualifications}</Label>
                    <textarea
                      rows={3}
                      value={qualificationsText}
                      onChange={(e) => setQualificationsText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.certifications}</Label>
                    <textarea
                      rows={3}
                      value={certsText}
                      onChange={(e) => setCertsText(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.techCompetencies}</Label>
                    <Input value={techCompsText} onChange={(e) => setTechCompsText(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t.positions.behavCompetencies}</Label>
                    <Input value={behavCompsText} onChange={(e) => setBehavCompsText(e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>{t.positions.skills}</Label>
                  <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
                </div>

                {/* Evaluation Category Weights */}
                <div className="border-t border-slate-200 pt-4">
                  <Label className="block mb-3">
                    {t.positions.evalWeights} —{' '}
                    <span
                      className={
                        totalEvalWeight === 100 ? 'text-[#168B74]' : 'text-red-600'
                      }
                    >
                      {totalEvalWeight}%
                    </span>
                  </Label>
                  <div className="grid grid-cols-3 gap-4 max-w-lg">
                    <div>
                      <Label className="text-[11px] text-slate-500">{t.positions.evalKpisPct}</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={kpisWeight}
                        onChange={(e) => setKpisWeight(Number(e.target.value) || 0)}
                      />
                    </div>
                    <div>
                      <Label className="text-[11px] text-slate-500">{t.positions.evalCompsPct}</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={competenciesWeight}
                        onChange={(e) => setCompetenciesWeight(Number(e.target.value) || 0)}
                      />
                    </div>
                    <div>
                      <Label className="text-[11px] text-slate-500">{t.positions.evalBehaviorPct}</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={behaviorWeight}
                        onChange={(e) => setBehaviorWeight(Number(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Position KPIs Section */}
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>{t.positions.kpisTitle}</CardTitle>
                  <CardDescription className="mt-1">
                    {t.positions.kpiWeightTotal}:{' '}
                    <span
                      className={`font-semibold tabular-nums ${
                        totalKpiWeight === 100 ? 'text-[#168B74]' : 'text-amber-700'
                      }`}
                    >
                      {totalKpiWeight}%
                    </span>
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateKpis}
                    disabled={generatingKpis}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#168B74]" />
                    {t.positions.generateKpisBtn}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={addBlankKpi}>
                    <Plus className="h-3.5 w-3.5" />
                    KPI
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {kpis.length > 0 && totalKpiWeight !== 100 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>{t.positions.kpiWeightWarning}</span>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={normalizeKpiWeights}>
                      {t.positions.normalizeWeights}
                    </Button>
                  </div>
                )}

                {kpis.map((kpi, idx) => (
                  <div
                    key={kpi.id}
                    className="rounded-lg border border-slate-200 p-4 space-y-3 bg-slate-50/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Input
                        placeholder={t.positions.kpiName}
                        value={kpi.name}
                        onChange={(e) => updateKpiField(idx, 'name', e.target.value)}
                        className="font-semibold bg-white"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeKpi(idx)}
                        className="text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <Input
                        placeholder={t.positions.kpiTarget}
                        value={kpi.target}
                        onChange={(e) => updateKpiField(idx, 'target', e.target.value)}
                        className="bg-white"
                      />
                      <Input
                        placeholder={t.positions.kpiUnit}
                        value={kpi.unit}
                        onChange={(e) => updateKpiField(idx, 'unit', e.target.value)}
                        className="bg-white"
                      />
                      <Select
                        value={kpi.frequency}
                        onValueChange={(v) => updateKpiField(idx, 'frequency', v)}
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">{t.positions.freqMonthly}</SelectItem>
                          <SelectItem value="quarterly">{t.positions.freqQuarterly}</SelectItem>
                          <SelectItem value="semi_annual">{t.positions.freqSemiAnnual}</SelectItem>
                          <SelectItem value="annual">{t.positions.freqAnnual}</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        placeholder={t.positions.kpiWeight}
                        value={kpi.weight}
                        onChange={(e) =>
                          updateKpiField(idx, 'weight', Math.max(0, Number(e.target.value) || 0))
                        }
                        className="bg-white tabular-nums"
                      />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Input
                        placeholder={t.positions.kpiDesc}
                        value={kpi.description}
                        onChange={(e) => updateKpiField(idx, 'description', e.target.value)}
                        className="bg-white"
                      />
                      <Input
                        placeholder={t.positions.kpiMethod}
                        value={kpi.measurementMethod}
                        onChange={(e) => updateKpiField(idx, 'measurementMethod', e.target.value)}
                        className="bg-white"
                      />
                      <Input
                        placeholder={t.positions.kpiEvidence}
                        value={kpi.evidence}
                        onChange={(e) => updateKpiField(idx, 'evidence', e.target.value)}
                        className="bg-white"
                      />
                    </div>
                  </div>
                ))}

                <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-slate-200">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={savingPos}
                    onClick={() => void handleSavePosition('draft')}
                  >
                    {t.common.draft}
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    disabled={savingPos}
                    onClick={() => void handleSavePosition('approved')}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t.positions.approvePosition}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* TAB 3: Industry-Specific Job Library */}
        <TabsContent value="library" className="space-y-4">
          <div className="flex items-center gap-3">
            <Select value={libIndustryFilter} onValueChange={setLibIndustryFilter}>
              <SelectTrigger className="w-[260px] bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.filterAll}</SelectItem>
                {INDUSTRIES.map((ind) => (
                  <SelectItem key={ind} value={ind}>
                    {t.industries[ind]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {INDUSTRY_JOB_LIBRARY.filter(
              (tpl) => libIndustryFilter === 'all' || tpl.industry === libIndustryFilter,
            ).map((tpl) => (
              <Card key={tpl.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#168B74] mb-1">
                        {t.industries[tpl.industry]} · {tpl.code}
                      </p>
                      <CardTitle>
                        {locale === 'ar' ? tpl.titleAr : tpl.titleEn}
                      </CardTitle>
                    </div>
                    <BookOpen className="h-4 w-4 text-slate-400 shrink-0" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {locale === 'ar' ? tpl.jobPurposeAr : tpl.jobPurposeEn}
                  </p>
                  <div className="text-xs text-slate-500">
                    {t.jobLevels[tpl.jobLevel]} · {tpl.kpis.length} {t.positions.roleKpisSuffix} ·{' '}
                    {tpl.certificationsEn.slice(0, 2).join(', ')}
                  </div>
                  {canManage && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadTemplateIntoBuilder(tpl)}
                    >
                      {t.positions.useTemplate}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 4: AI Employee-to-Position Matching */}
        {canManage && (
          <TabsContent value="matching" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GitCompareArrows className="h-4 w-4 text-[#168B74]" />
                  {t.matching.title}
                </CardTitle>
                <CardDescription>{t.matching.subtitle}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  {t.matching.meritDisclaimer}
                </div>

                <div className="grid sm:grid-cols-3 gap-4 items-end">
                  <div className="space-y-1.5">
                    <Label>{t.matching.selectEmployee}</Label>
                    <Select value={matchEmployeeId} onValueChange={setMatchEmployeeId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.matching.selectEmployee} />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {locale === 'ar' && e.fullNameAr ? e.fullNameAr : e.fullName} (
                            {e.employeeNumber})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t.matching.selectPosition}</Label>
                    <Select value={matchPositionId} onValueChange={setMatchPositionId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.matching.selectPosition} />
                      </SelectTrigger>
                      <SelectContent>
                        {positions
                          .filter((p) => p.approvalStatus !== 'archived')
                          .map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {locale === 'ar' && p.titleAr ? p.titleAr : p.title} ({p.code})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    variant="accent"
                    onClick={handleRunMatch}
                    disabled={runningMatch || !matchEmployeeId || !matchPositionId}
                  >
                    <Sparkles className="h-4 w-4" />
                    {runningMatch ? t.matching.runningMatch : t.matching.runMatchBtn}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recorded Position Matches */}
            {positionMatches.length === 0 ? (
              <Card>
                <CardContent className="p-10 text-center">
                  <p className="text-base font-semibold text-[#102B46]">{t.matching.emptyTitle}</p>
                  <p className="text-xs text-slate-500 mt-1">{t.matching.emptyDesc}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {positionMatches.map((m) => {
                  const emp = empMap.get(m.employeeId);
                  const pos = posMap.get(m.positionId);
                  return (
                    <Card key={m.id}>
                      <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-4">
                        <div>
                          <CardTitle className="flex flex-wrap items-center gap-1.5">
                            <span>{emp ? (locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName) : m.employeeId}</span>
                            <ArrowRight className="h-4 w-4 text-[#168B74] rtl:rotate-180 shrink-0" />
                            <span>{pos ? (locale === 'ar' && pos.titleAr ? pos.titleAr : pos.title) : m.positionId}</span>
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {t.common.status}:{' '}
                            <span className="font-semibold text-[#102B46]">{t.common[m.reviewStatus]}</span>
                          </CardDescription>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-end">
                            <span className="text-[11px] text-slate-500 block">
                              {t.matching.matchScore}
                            </span>
                            <span className="text-2xl font-bold tabular-nums text-[#168B74]">
                              {m.matchScore}%
                            </span>
                          </div>

                          {m.reviewStatus === 'pending' && (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="accent"
                                onClick={() => void handleReviewMatch(m, 'approved')}
                              >
                                <Check className="h-3.5 w-3.5" />
                                {t.matching.approveAssignment}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void handleReviewMatch(m, 'rejected')}
                              >
                                {t.matching.rejectMatch}
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 text-xs">
                        <p className="text-sm text-slate-700 leading-relaxed">{m.explanation}</p>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                          <div>
                            <p className="font-semibold text-[#102B46] mb-1.5">
                              {t.matching.matchingQuals}
                            </p>
                            <ul className="list-disc ps-4 space-y-1 text-slate-600">
                              {(m.matchingQualifications || []).map((q, i) => (
                                <li key={i}>{q}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-[#102B46] mb-1.5">
                              {t.matching.matchingSkills}
                            </p>
                            <p className="text-slate-600">
                              {(m.matchingSkills || []).join(' · ') || '—'}
                            </p>
                          </div>
                          <div>
                            <p className="font-semibold text-amber-800 mb-1.5">
                              {t.matching.missingComps}
                            </p>
                            <ul className="list-disc ps-4 space-y-1 text-slate-600">
                              {(m.missingCompetencies || []).map((c, i) => (
                                <li key={i}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        {(m.trainingRequirements || []).length > 0 && (
                          <div className="pt-2 border-t border-slate-100">
                            <p className="font-semibold text-[#102B46] mb-1">
                              {t.matching.trainingReq}
                            </p>
                            <p className="text-slate-600">
                              {(m.trainingRequirements || []).join(' · ')}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
