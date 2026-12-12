import React, { useState } from 'react';
import { CheckCircle2, Edit3, Eye, FileSpreadsheet, Plus, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createEvaluationTemplate,
  updateEvaluationTemplate,
} from '@/src/services/evaluationService';
import { buildTemplateCriteriaFromPosition } from '@/src/utils/evaluationScoring';
import type {
  EvaluationFramework,
  EvaluationTemplate,
  EvaluationTemplateCriterion,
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
import { Switch } from '@/src/components/ui/switch';

interface EvaluationTemplatesTabProps {
  frameworks: EvaluationFramework[];
  templates: EvaluationTemplate[];
  positions: Position[];
  onRefresh: () => Promise<void>;
}

export function EvaluationTemplatesTab({
  frameworks,
  templates,
  positions,
  onRefresh,
}: EvaluationTemplatesTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canCreateEdit = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const canPublish = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [editorOpen, setEditorOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<EvaluationTemplate | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [frameworkId, setFrameworkId] = useState('');
  const [positionId, setPositionId] = useState('');
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [description, setDescription] = useState('');
  const [criteria, setCriteria] = useState<EvaluationTemplateCriterion[]>([]);

  const activeFrameworks = frameworks.filter((f) => f.status === 'active');

  const openNewTemplate = () => {
    const fw = activeFrameworks[0];
    if (!fw) {
      toast.error('Create an Evaluation Framework first.');
      return;
    }
    setEditingId(null);
    setFrameworkId(fw.id);
    setPositionId('');
    setTitle('');
    setTitleAr('');
    setDescription('');
    setCriteria([]);
    setEditorOpen(true);
  };

  const openEditTemplate = (tpl: EvaluationTemplate) => {
    setEditingId(tpl.id);
    setFrameworkId(tpl.frameworkId);
    setPositionId(tpl.positionId || '');
    setTitle(tpl.title);
    setTitleAr(tpl.titleAr || '');
    setDescription(tpl.description || '');
    setCriteria(tpl.criteria.map((c) => ({ ...c })));
    setEditorOpen(true);
  };

  const selectedFramework = frameworks.find((f) => f.id === frameworkId) || activeFrameworks[0];
  const selectedPosition = positions.find((p) => p.id === positionId);

  const handleInheritFromPosition = (targetPosId?: string) => {
    const pid = targetPosId || positionId;
    const pos = positions.find((p) => p.id === pid);
    if (!pos) {
      toast.error('Select a position first.');
      return;
    }
    const fw = selectedFramework;
    const catKeys = fw ? fw.categories.map((c) => c.key) : ['objectives', 'job_kpis', 'competencies', 'quality', 'collaboration'];
    const generated = buildTemplateCriteriaFromPosition(pos, catKeys);
    setCriteria(generated);
    if (!title.trim()) {
      setTitle(`${pos.title} Performance Evaluation`);
      setTitleAr(`تقييم أداء: ${pos.titleAr || pos.title}`);
    }
    toast.success(`Loaded ${generated.length} criteria directly from ${pos.title}.`);
  };

  const handleAddCriterion = () => {
    const defaultCat = selectedFramework?.categories[0]?.key || 'objectives';
    setCriteria((prev) => [
      ...prev,
      {
        id: `crit_${Date.now().toString(36)}`,
        categoryKey: defaultCat,
        title: '',
        target: '',
        measurementMethod: '',
        weight: 25,
        requiredEvidence: false,
        sourceType: 'custom',
      },
    ]);
  };

  const handleSave = async (publishImmediately = false) => {
    if (!activeCompany || !firebaseUser || !selectedFramework) return;
    if (!title.trim()) {
      toast.error(t.evaluations.templateTitleEn);
      return;
    }
    if (criteria.length === 0 || criteria.some((c) => !c.title.trim())) {
      toast.error('Add at least one named evaluation criterion.');
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Manager';
      const categoryWeights = selectedFramework.categories.map((c) => ({
        categoryKey: c.key,
        categoryName: c.name,
        categoryNameAr: c.nameAr,
        weight: c.weight,
      }));
      const approvalStatus = publishImmediately && canPublish ? 'approved' : 'draft';

      if (editingId) {
        await updateEvaluationTemplate(
          activeCompany.id,
          editingId,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          {
            frameworkId: selectedFramework.id,
            title,
            titleAr,
            description,
            positionId: selectedPosition?.id || '',
            positionTitle: selectedPosition?.title || '',
            jobFamily: selectedPosition?.jobFamily || '',
            categoryWeights,
            criteria,
            approvalStatus,
          },
        );
      } else {
        await createEvaluationTemplate(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          {
            frameworkId: selectedFramework.id,
            title,
            titleAr,
            description,
            positionId: selectedPosition?.id,
            positionTitle: selectedPosition?.title,
            jobFamily: selectedPosition?.jobFamily,
            categoryWeights,
            criteria,
            approvalStatus,
          },
        );
      }
      toast.success(t.common.save);
      setEditorOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save template.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (tpl: EvaluationTemplate) => {
    if (!activeCompany || !firebaseUser || !canPublish) return;
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'HR Admin';
      await updateEvaluationTemplate(
        activeCompany.id,
        tpl.id,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        { title: tpl.title, approvalStatus: 'approved' },
      );
      toast.success(t.evaluations.publishApprove);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#102B46]">{t.evaluations.tabTemplates}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Position-specific evaluation forms inheriting KPIs and competencies directly from Phase 2 positions.
          </p>
        </div>
        {canCreateEdit && (
          <Button
            onClick={openNewTemplate}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-2"
          >
            <Plus className="h-4 w-4" />
            {t.evaluations.createTemplate}
          </Button>
        )}
      </div>

      {templates.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center space-y-3">
            <FileSpreadsheet className="h-9 w-9 text-[#168B74] mx-auto" />
            <h3 className="text-sm font-bold text-[#102B46]">{t.evaluations.createTemplate}</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Select a position to inherit its measurable KPIs and required competencies into an approved evaluation template.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <Card key={tpl.id} className="border-slate-200 bg-white">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[#102B46]">
                        {isAr ? tpl.titleAr || tpl.title : tpl.title}
                      </h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          tpl.approvalStatus === 'approved'
                            ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {tpl.approvalStatus === 'approved' ? t.common.approved : t.common.draft}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {tpl.positionTitle || 'Custom Role'} · {tpl.criteria.length} criteria ·{' '}
                      {tpl.criteria.filter((c) => c.requiredEvidence).length} evidence required
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewTemplate(tpl)}
                    className="gap-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t.evaluations.previewForm}
                  </Button>
                  {canCreateEdit && (tpl.approvalStatus === 'draft' || canPublish) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditTemplate(tpl)}
                      className="gap-1.5 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {t.common.edit}
                    </Button>
                  )}
                  {canPublish && tpl.approvalStatus === 'draft' && (
                    <Button
                      size="sm"
                      onClick={() => void handlePublish(tpl)}
                      className="bg-[#168B74] hover:bg-[#168B74]/90 text-white gap-1.5 text-xs ms-auto"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.evaluations.publishApprove}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Template Editor Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {editingId ? t.evaluations.editTemplate : t.evaluations.createTemplate}
            </DialogTitle>
            <DialogDescription>
              Inherit measurable KPIs and competencies from a specific Position, adjust weights, and specify required supporting evidence.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.evaluations.tabFrameworks}</Label>
                <Select value={frameworkId} onValueChange={setFrameworkId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Framework" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeFrameworks.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {isAr ? f.nameAr || f.name : f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.selectPositionSource}</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Select
                    value={positionId}
                    onValueChange={(v) => {
                      setPositionId(v);
                      handleInheritFromPosition(v);
                    }}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select Position..." />
                    </SelectTrigger>
                    <SelectContent>
                      {positions.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {isAr ? p.titleAr || p.title : p.title} ({p.kpis?.length || 0} KPIs)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleInheritFromPosition()}
                    className="gap-1 shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#168B74]" />
                    {t.evaluations.inheritFromPosition}
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.templateTitleEn}</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">{t.evaluations.templateTitleAr}</Label>
                <Input
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  dir="rtl"
                  className="mt-1"
                />
              </div>
            </div>

            <div className="space-y-3 border border-slate-200 rounded-lg p-3.5 bg-slate-50/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#102B46]">
                  {t.evaluations.criteriaTitle} ({criteria.length})
                </span>
                <Button type="button" variant="outline" size="sm" onClick={handleAddCriterion}>
                  + {t.evaluations.addCriterion}
                </Button>
              </div>

              {criteria.map((c, idx) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                    <div className="md:col-span-3">
                      <Select
                        value={c.categoryKey}
                        onValueChange={(v) =>
                          setCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, categoryKey: v } : item)),
                          )
                        }
                      >
                        <SelectTrigger className="text-xs h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(selectedFramework?.categories || []).map((cat) => (
                            <SelectItem key={cat.key} value={cat.key}>
                              {isAr ? cat.nameAr || cat.name : cat.name} ({cat.weight}%)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      className="md:col-span-5 text-xs h-8"
                      value={c.title}
                      placeholder="Criterion / KPI Title"
                      onChange={(e) => {
                        const val = e.target.value;
                        setCriteria((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, title: val } : item)),
                        );
                      }}
                    />
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      className="md:col-span-1 text-xs h-8 tabular-nums"
                      value={c.weight}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCriteria((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, weight: val } : item)),
                        );
                      }}
                    />
                    <div className="md:col-span-2 flex items-center gap-1.5 justify-end">
                      <Switch
                        checked={c.requiredEvidence}
                        onCheckedChange={(checked) =>
                          setCriteria((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, requiredEvidence: checked } : item,
                            ),
                          )
                        }
                      />
                      <span className="text-[11px] text-slate-600">
                        {t.evaluations.requiredEvidenceLabel}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                      className="md:col-span-1 text-red-600 h-8 px-1"
                    >
                      ×
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <Input
                      className="text-xs h-8"
                      value={c.target || ''}
                      placeholder="Target benchmark (e.g. >= 95%)"
                      onChange={(e) => {
                        const val = e.target.value;
                        setCriteria((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, target: val } : item)),
                        );
                      }}
                    />
                    <Input
                      className="text-xs h-8"
                      value={c.measurementMethod || ''}
                      placeholder="Measurement method"
                      onChange={(e) => {
                        const val = e.target.value;
                        setCriteria((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, measurementMethod: val } : item,
                          ),
                        );
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => void handleSave(false)}
            >
              {t.evaluations.saveDraft}
            </Button>
            {canPublish && (
              <Button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true)}
                className="bg-[#168B74] hover:bg-[#168B74]/90 text-white"
              >
                {t.evaluations.publishApprove}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Form Dialog */}
      <Dialog open={Boolean(previewTemplate)} onOpenChange={() => setPreviewTemplate(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {t.evaluations.previewForm}: {previewTemplate?.title}
            </DialogTitle>
            <DialogDescription>
              {previewTemplate?.positionTitle || 'Position Evaluation'} ·{' '}
              {previewTemplate?.criteria.length || 0} criteria
            </DialogDescription>
          </DialogHeader>
          {previewTemplate && (
            <div className="space-y-4">
              {previewTemplate.categoryWeights.map((cat) => {
                const catCriteria = previewTemplate.criteria.filter(
                  (c) => c.categoryKey === cat.categoryKey,
                );
                if (catCriteria.length === 0) return null;
                return (
                  <div key={cat.categoryKey} className="border border-slate-200 rounded-lg p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-bold text-[#102B46]">
                        {isAr ? cat.categoryNameAr || cat.categoryName : cat.categoryName}
                      </h4>
                      <span className="text-xs font-bold text-[#168B74] tabular-nums">
                        {cat.weight}%
                      </span>
                    </div>
                    <div className="space-y-2">
                      {catCriteria.map((c) => (
                        <div
                          key={c.id}
                          className="text-xs bg-slate-50 rounded p-2.5 border border-slate-100 flex items-start justify-between gap-3"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">{c.title}</p>
                            {c.target && (
                              <p className="text-[11px] text-slate-500 mt-0.5">Target: {c.target}</p>
                            )}
                          </div>
                          <div className="text-end shrink-0">
                            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                              Wt: {c.weight}
                            </span>
                            {c.requiredEvidence && (
                              <p className="text-[10px] font-semibold text-amber-700 mt-0.5">
                                {t.evaluations.requiredEvidenceLabel}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
