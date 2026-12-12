import React, { useState } from 'react';
import { Edit3, Plus, ShieldCheck, Sliders, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createEvaluationFramework,
  updateEvaluationFramework,
} from '@/src/services/evaluationService';
import {
  DEFAULT_EVALUATION_CATEGORIES,
  DEFAULT_PERFORMANCE_GRADES,
  sumCategoryWeights,
  validateFrameworkConfiguration,
} from '@/src/utils/evaluationScoring';
import type {
  Department,
  EvaluationApprovalWorkflow,
  EvaluationCategoryConfig,
  EvaluationCycleType,
  EvaluationFramework,
  PerformanceGradeBand,
  Position,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface EvaluationFrameworkTabProps {
  frameworks: EvaluationFramework[];
  departments: Department[];
  positions: Position[];
  onRefresh: () => Promise<void>;
}

export function EvaluationFrameworkTab({
  frameworks,
  departments,
  positions,
  onRefresh,
}: EvaluationFrameworkTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManageFrameworks = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [scaleMin, setScaleMin] = useState(0);
  const [scaleMax, setScaleMax] = useState(100);
  const [defaultFrequency, setDefaultFrequency] = useState<EvaluationCycleType>('quarterly');
  const [approvalWorkflow, setApprovalWorkflow] =
    useState<EvaluationApprovalWorkflow>('manager_then_hr');
  const [categories, setCategories] = useState<EvaluationCategoryConfig[]>(
    DEFAULT_EVALUATION_CATEGORIES,
  );
  const [grades, setGrades] = useState<PerformanceGradeBand[]>(DEFAULT_PERFORMANCE_GRADES);
  const [applicableDepartmentIds, setApplicableDepartmentIds] = useState<string[]>([]);
  const [applicableJobFamilies, setApplicableJobFamilies] = useState<string[]>([]);
  const [applicablePositionIds, setApplicablePositionIds] = useState<string[]>([]);

  const distinctJobFamilies = Array.from(
    new Set(positions.map((p) => p.jobFamily).filter(Boolean)),
  );

  const totalWeight = sumCategoryWeights(categories);
  const weightIsValid = Math.abs(totalWeight - 100) <= 0.01;

  const openCreate = (useSuggestedDefaults = true) => {
    setEditingId(null);
    setName(useSuggestedDefaults ? 'Enterprise Performance Framework' : '');
    setNameAr(useSuggestedDefaults ? 'إطار تقييم الأداء المؤسسي' : '');
    setScaleMin(0);
    setScaleMax(100);
    setDefaultFrequency('quarterly');
    setApprovalWorkflow('manager_then_hr');
    setCategories(DEFAULT_EVALUATION_CATEGORIES.map((c) => ({ ...c })));
    setGrades(DEFAULT_PERFORMANCE_GRADES.map((g) => ({ ...g })));
    setApplicableDepartmentIds([]);
    setApplicableJobFamilies([]);
    setApplicablePositionIds([]);
    setDialogOpen(true);
  };

  const openEdit = (fw: EvaluationFramework) => {
    setEditingId(fw.id);
    setName(fw.name);
    setNameAr(fw.nameAr || '');
    setScaleMin(fw.scaleMin);
    setScaleMax(fw.scaleMax);
    setDefaultFrequency(fw.defaultFrequency);
    setApprovalWorkflow(fw.approvalWorkflow);
    setCategories(fw.categories.map((c) => ({ ...c })));
    setGrades(fw.grades.map((g) => ({ ...g })));
    setApplicableDepartmentIds(fw.applicableDepartmentIds || []);
    setApplicableJobFamilies(fw.applicableJobFamilies || []);
    setApplicablePositionIds(fw.applicablePositionIds || []);
    setDialogOpen(true);
  };

  const handleAddCategory = () => {
    setCategories((prev) => [
      ...prev,
      {
        key: `cat_${Date.now().toString(36)}`,
        name: 'New Category',
        nameAr: 'فئة جديدة',
        weight: 0,
      },
    ]);
  };

  const toggleItem = (list: string[], val: string, setter: (next: string[]) => void) => {
    if (list.includes(val)) {
      setter(list.filter((x) => x !== val));
    } else {
      setter([...list, val]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;
    if (!name.trim()) {
      toast.error(t.evaluations.frameworkNameEn);
      return;
    }
    const validation = validateFrameworkConfiguration(categories, scaleMin, scaleMax, grades);
    if (validation.valid === false) {
      toast.error(validation.reason);
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Admin';
      if (editingId) {
        await updateEvaluationFramework(
          activeCompany.id,
          editingId,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          {
            name,
            nameAr,
            categories,
            scaleMin,
            scaleMax,
            grades,
            defaultFrequency,
            approvalWorkflow,
            applicableDepartmentIds,
            applicableJobFamilies,
            applicablePositionIds,
            isDefault: frameworks.length <= 1,
            status: 'active',
          },
        );
      } else {
        await createEvaluationFramework(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          {
            name,
            nameAr,
            categories,
            scaleMin,
            scaleMax,
            grades,
            defaultFrequency,
            approvalWorkflow,
            applicableDepartmentIds,
            applicableJobFamilies,
            applicablePositionIds,
            isDefault: frameworks.length === 0,
          },
        );
      }
      toast.success(t.common.save);
      setDialogOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save framework.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102B46]">{t.evaluations.tabFrameworks}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.evaluations.weightsMustEqual100}</p>
        </div>
        {canManageFrameworks && (
          <Button
            onClick={() => openCreate(true)}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-2"
          >
            <Plus className="h-4 w-4" />
            {t.evaluations.createFramework}
          </Button>
        )}
      </div>

      {frameworks.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center space-y-3">
            <Sliders className="h-9 w-9 text-[#168B74] mx-auto" />
            <h3 className="text-sm font-bold text-[#102B46]">{t.evaluations.createFramework}</h3>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              Configure your scoring categories (35% Objectives, 25% Job KPIs, 20% Competencies, 10% Quality, 10% Collaboration or custom weights totaling 100%), performance grade bands, and approval workflows.
            </p>
            {canManageFrameworks && (
              <Button
                onClick={() => openCreate(true)}
                className="bg-[#168B74] hover:bg-[#168B74]/90 text-white gap-2"
              >
                <Sparkles className="h-4 w-4" />
                {t.evaluations.createFramework}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {frameworks.map((fw) => (
            <Card key={fw.id} className="border-slate-200 bg-white">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#102B46]">
                        {isAr ? fw.nameAr || fw.name : fw.name}
                      </h3>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded border bg-[#168B74]/10 text-[#168B74] border-[#168B74]/25">
                        {fw.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {fw.defaultFrequency} · {fw.approvalWorkflow} · Scale {fw.scaleMin}–{fw.scaleMax}
                    </p>
                  </div>
                  {canManageFrameworks && fw.status !== 'archived' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(fw)}
                      className="gap-1.5 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {t.common.edit}
                    </Button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {fw.categories.map((cat) => (
                    <div
                      key={cat.key}
                      className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-slate-50 border border-slate-100"
                    >
                      <span className="font-medium text-slate-700">
                        {isAr ? cat.nameAr || cat.name : cat.name}
                      </span>
                      <span className="font-bold text-[#102B46] tabular-nums">{cat.weight}%</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    {t.evaluations.gradesTitle}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {fw.grades.map((g) => (
                      <div
                        key={g.key}
                        className="flex items-center justify-between text-[11px] px-2 py-1 rounded border border-slate-200 bg-white"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: g.color }}
                          />
                          <span className="truncate font-medium text-slate-700">
                            {isAr ? g.labelAr || g.label : g.label}
                          </span>
                        </span>
                        <span className="font-semibold text-slate-600 tabular-nums shrink-0 ms-1">
                          {g.minScore}–{g.maxScore}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {editingId ? t.evaluations.editFramework : t.evaluations.createFramework}
            </DialogTitle>
            <DialogDescription>{t.evaluations.weightsMustEqual100}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.evaluations.frameworkNameEn}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.frameworkNameAr}</Label>
                <Input
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  dir="rtl"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.frequencyLabel}</Label>
                <Select
                  value={defaultFrequency}
                  onValueChange={(v) => setDefaultFrequency(v as EvaluationCycleType)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="quarterly">{t.evaluations.freqQuarterly}</SelectItem>
                    <SelectItem value="mid_year">{t.evaluations.freqMidYear}</SelectItem>
                    <SelectItem value="annual">{t.evaluations.freqAnnual}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.workflowLabel}</Label>
                <Select
                  value={approvalWorkflow}
                  onValueChange={(v) => setApprovalWorkflow(v as EvaluationApprovalWorkflow)}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manager_only">{t.evaluations.wfManagerOnly}</SelectItem>
                    <SelectItem value="manager_then_hr">{t.evaluations.wfManagerThenHr}</SelectItem>
                    <SelectItem value="hr_calibration">{t.evaluations.wfHrCalibration}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.scaleMin}</Label>
                <Input
                  type="number"
                  min={0}
                  max={999}
                  value={scaleMin}
                  onChange={(e) => setScaleMin(Number(e.target.value))}
                  className="mt-1 tabular-nums"
                />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.scaleMax}</Label>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={scaleMax}
                  onChange={(e) => setScaleMax(Number(e.target.value))}
                  className="mt-1 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5 border border-slate-200 rounded-lg p-3.5 bg-slate-50/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#102B46]">
                  {t.evaluations.categoriesTitle}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded border ${
                      weightIsValid
                        ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {t.evaluations.totalWeightLabel}: {totalWeight}%
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddCategory}>
                    + {t.evaluations.addCategory}
                  </Button>
                </div>
              </div>

              {categories.map((cat, idx) => (
                <div key={cat.key} className="grid grid-cols-12 gap-2 items-center">
                  <Input
                    className="col-span-5 text-xs bg-white"
                    value={cat.name}
                    placeholder="Category Name (EN)"
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategories((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, name: val } : c)),
                      );
                    }}
                  />
                  <Input
                    className="col-span-4 text-xs bg-white"
                    dir="rtl"
                    value={cat.nameAr || ''}
                    placeholder="الاسم بالعربية"
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategories((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, nameAr: val } : c)),
                      );
                    }}
                  />
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    className="col-span-2 text-xs bg-white tabular-nums"
                    value={cat.weight}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCategories((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, weight: val } : c)),
                      );
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={categories.length <= 1}
                    onClick={() => setCategories((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 text-red-600 px-1"
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-2 border border-slate-200 rounded-lg p-3.5 bg-white">
              <p className="text-xs font-bold text-[#102B46]">{t.evaluations.gradesTitle}</p>
              {grades.map((g, idx) => (
                <div key={g.key} className="grid grid-cols-12 gap-2 items-center">
                  <Input
                    className="col-span-4 text-xs"
                    value={g.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGrades((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: val } : item)),
                      );
                    }}
                  />
                  <Input
                    className="col-span-3 text-xs"
                    dir="rtl"
                    value={g.labelAr || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGrades((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, labelAr: val } : item)),
                      );
                    }}
                  />
                  <Input
                    type="number"
                    className="col-span-2 text-xs tabular-nums"
                    value={g.minScore}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setGrades((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, minScore: val } : item)),
                      );
                    }}
                  />
                  <Input
                    type="number"
                    className="col-span-2 text-xs tabular-nums"
                    value={g.maxScore}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setGrades((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, maxScore: val } : item)),
                      );
                    }}
                  />
                  <input
                    type="color"
                    aria-label="Grade color"
                    className="col-span-1 h-8 w-full rounded border border-slate-200 cursor-pointer"
                    value={g.color}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGrades((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, color: val } : item)),
                      );
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 border border-slate-200 rounded-lg p-3.5 bg-slate-50/50">
              <p className="text-xs font-bold text-[#102B46]">{t.evaluations.applicabilityTitle}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-600 mb-1">{t.evaluations.filterDept}</p>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {departments.map((d) => (
                      <label key={d.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applicableDepartmentIds.includes(d.id)}
                          onChange={() =>
                            toggleItem(applicableDepartmentIds, d.id, setApplicableDepartmentIds)
                          }
                        />
                        <span className="truncate">{isAr ? d.nameAr || d.name : d.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-slate-600 mb-1">Job Families</p>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {distinctJobFamilies.map((jf) => (
                      <label key={jf} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applicableJobFamilies.includes(jf)}
                          onChange={() =>
                            toggleItem(applicableJobFamilies, jf, setApplicableJobFamilies)
                          }
                        />
                        <span className="truncate">{jf}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-slate-600 mb-1">{t.evaluations.filterPosition}</p>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {positions.map((p) => (
                      <label key={p.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applicablePositionIds.includes(p.id)}
                          onChange={() =>
                            toggleItem(applicablePositionIds, p.id, setApplicablePositionIds)
                          }
                        />
                        <span className="truncate">{isAr ? p.titleAr || p.title : p.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={saving || !weightIsValid}
                className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                {saving ? t.common.saving : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
