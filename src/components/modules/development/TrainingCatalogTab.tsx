import React, { useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, ExternalLink, Plus, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  recommendTrainingServer,
  saveTrainingCatalogCourse,
} from '@/src/services/learningDevelopmentService';
import {
  TRAINING_DELIVERY_METHODS,
  type Employee,
  type TrainingCatalogCourse,
  type TrainingDeliveryMethod,
  type TrainingRecommendationDraft,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface TrainingCatalogTabProps {
  courses: TrainingCatalogCourse[];
  employees: Employee[];
  canCurateCatalog: boolean;
  canAssignTraining: boolean;
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
  onAssignFromCourse: (prefill: {
    courseId?: string;
    courseTitle: string;
    courseTitleAr?: string;
    provider: string;
    category: string;
    deliveryMethod: TrainingDeliveryMethod;
    costAmount?: number;
  }) => void;
}

export function TrainingCatalogTab({
  courses,
  employees,
  canCurateCatalog,
  canAssignTraining,
  isDemoMode,
  onRefresh,
  onAssignFromCourse,
}: TrainingCatalogTabProps) {
  const { activeCompany, firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  // AI Recommendations state
  const [recEmployeeId, setRecEmployeeId] = useState(employees[0]?.id || '');
  const [focusTopic, setFocusTopic] = useState('');
  const [recommending, setRecommending] = useState(false);
  const [recommendations, setRecommendations] = useState<TrainingRecommendationDraft[]>([]);

  // Course Editor state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState('Technical & Quality');
  const [deliveryMethod, setDeliveryMethod] = useState<TrainingDeliveryMethod>('online_course');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [durationHours, setDurationHours] = useState('8');
  const [durationLabel, setDurationLabel] = useState('8 Hours');
  const [costAmount, setCostAmount] = useState('');
  const [verifiedUrl, setVerifiedUrl] = useState('');
  const [jobFamiliesText, setJobFamiliesText] = useState('');
  const [prerequisitesText, setPrerequisitesText] = useState('');
  const [certAvailable, setCertAvailable] = useState(true);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [savingCourse, setSavingCourse] = useState(false);

  const resetForm = (course?: TrainingCatalogCourse) => {
    setEditingId(course?.id);
    setTitle(course?.title || '');
    setTitleAr(course?.titleAr || '');
    setProvider(course?.provider || '');
    setCategory(course?.category || 'Technical & Quality');
    setDeliveryMethod(course?.deliveryMethod || 'online_course');
    setDescription(course?.description || '');
    setSkillsText((course?.skillsAddressed || []).join(', '));
    setObjectivesText((course?.learningObjectives || []).join(', '));
    setDurationHours(String(course?.durationHours ?? 8));
    setDurationLabel(course?.durationLabel || '8 Hours');
    setCostAmount(course?.costAmount !== undefined ? String(course.costAmount) : '');
    setVerifiedUrl(course?.verifiedUrl || '');
    setJobFamiliesText((course?.targetJobFamilies || []).join(', '));
    setPrerequisitesText((course?.prerequisites || []).join(', '));
    setCertAvailable(course?.certificationAvailable ?? true);
    setStatus(course?.status || 'active');
    setShowForm(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    if (!title.trim() || !provider.trim()) {
      toast.error(isAr ? 'العنوان والجهة المقدمة مطلوبان.' : 'Course title and provider are required.');
      return;
    }

    setSavingCourse(true);
    try {
      await saveTrainingCatalogCourse(
        activeCompany.id,
        {
          id: editingId,
          title,
          titleAr,
          provider,
          category,
          deliveryMethod,
          description,
          skillsAddressed: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          learningObjectives: objectivesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          durationHours: Number(durationHours) || 0,
          durationLabel,
          costAmount: costAmount.trim() !== '' ? Number(costAmount) : undefined,
          costCurrency: 'USD',
          certificationAvailable: certAvailable,
          verifiedUrl: verifiedUrl.trim() || undefined,
          targetJobFamilies: jobFamiliesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          prerequisites: prerequisitesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          status,
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'HR Admin',
          actorRole: effectiveRole,
        },
      );
      toast.success(isAr ? 'تم حفظ البرنامج التدريبي.' : 'Training course saved.');
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save course.');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleRecommendAi = async () => {
    if (!activeCompany || !recEmployeeId) return;
    setRecommending(true);
    try {
      const res = await recommendTrainingServer(
        activeCompany.id,
        recEmployeeId,
        locale,
        focusTopic.trim() || undefined,
      );
      setRecommendations(res.recommendations || []);
      toast.success(
        isAr ? 'تم توليد توصيات التدريب الذكية.' : 'AI training recommendations generated.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to recommend training.');
    } finally {
      setRecommending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* AI Training Recommendations Box */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.learningDev.catalog.recommendAiBtn}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.learningDev.fairnessBanner}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={recEmployeeId}
              onChange={(e) => setRecEmployeeId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {isAr && e.fullNameAr ? e.fullNameAr : e.fullName}
                </option>
              ))}
            </select>
            <Input
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder={t.learningDev.catalog.focusTopicLabel}
              className="h-9 text-xs w-52"
            />
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={recommending || !recEmployeeId || isDemoMode}
              onClick={() => void handleRecommendAi()}
              className="h-9 text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {recommending ? t.learningDev.catalog.recommending : t.learningDev.catalog.recommendAiBtn}
            </Button>
          </div>
        </div>

        {recommendations.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {recommendations.map((rec, idx) => (
              <div
                key={`${rec.title}_${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[#102B46]">{rec.title}</h4>
                    <p className="text-[11px] text-slate-500">
                      {t.learningDev.catalog.methods[rec.deliveryMethod] || rec.deliveryMethod} ·{' '}
                      {rec.targetSkill} · {rec.difficulty} · {rec.estimatedDuration}
                    </p>
                  </div>
                  {rec.verifiedCatalogCourse ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.learningDev.idp.verifiedCourseBadge}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Unlinked Topic
                    </span>
                  )}
                </div>

                <p className="text-slate-700">{rec.description}</p>
                <p className="text-slate-600">
                  <strong className="text-[#102B46]">Rationale:</strong> {rec.rationale}
                </p>
                <p className="text-slate-600">
                  <strong className="text-[#102B46]">Success Metric:</strong>{' '}
                  {rec.successMeasurement}
                </p>

                {!rec.verifiedCatalogCourse && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                    {rec.unverifiedExternalTopicNote || t.learningDev.catalog.unverifiedTopicWarning}
                  </p>
                )}

                {canAssignTraining && !isDemoMode && (
                  <div className="pt-1">
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      className="h-7 text-[11px]"
                      onClick={() => {
                        const matchedCourse = rec.catalogCourseId
                          ? courses.find((c) => c.id === rec.catalogCourseId)
                          : undefined;
                        onAssignFromCourse({
                          courseId: matchedCourse?.id,
                          courseTitle: matchedCourse?.title || rec.title,
                          courseTitleAr: matchedCourse?.titleAr,
                          provider: matchedCourse?.provider || 'Internal / HR Sourced',
                          category: matchedCourse?.category || rec.targetSkill,
                          deliveryMethod: rec.deliveryMethod,
                          costAmount: matchedCourse?.costAmount,
                        });
                      }}
                    >
                      {t.learningDev.catalog.assignBtn}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Catalogue Header & CRUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#168B74]" />
          <h3 className="text-sm font-semibold text-[#102B46]">
            {t.learningDev.tabs.catalog} ({courses.length})
          </h3>
        </div>
        {canCurateCatalog && !isDemoMode && (
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => resetForm()}
            className="text-xs gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.learningDev.catalog.addCourseBtn}
          </Button>
        )}
      </div>

      {showForm && canCurateCatalog && !isDemoMode && (
        <form
          onSubmit={(e) => void handleSaveCourse(e)}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h4 className="text-sm font-bold text-[#102B46]">
            {t.learningDev.catalog.editCourseTitle}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.learningDev.catalog.titleEn}
              className="text-xs"
              required
            />
            <Input
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              placeholder={t.learningDev.catalog.titleAr}
              className="text-xs"
            />
            <Input
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder={t.learningDev.catalog.provider}
              className="text-xs"
              required
            />
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={t.learningDev.catalog.category}
              className="text-xs"
              required
            />
            <select
              value={deliveryMethod}
              onChange={(e) => setDeliveryMethod(e.target.value as TrainingDeliveryMethod)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              {TRAINING_DELIVERY_METHODS.map((m) => (
                <option key={m} value={m}>
                  {t.learningDev.catalog.methods[m]}
                </option>
              ))}
            </select>
            <Input
              value={durationLabel}
              onChange={(e) => setDurationLabel(e.target.value)}
              placeholder={t.learningDev.catalog.durationLabel}
              className="text-xs"
            />
            <Input
              type="number"
              min="0"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              placeholder={t.learningDev.catalog.durationHours}
              className="text-xs"
            />
            <Input
              type="number"
              min="0"
              value={costAmount}
              onChange={(e) => setCostAmount(e.target.value)}
              placeholder={t.learningDev.catalog.costAmount}
              className="text-xs"
            />
            <Input
              value={verifiedUrl}
              onChange={(e) => setVerifiedUrl(e.target.value)}
              placeholder={t.learningDev.catalog.verifiedUrl}
              className="text-xs"
            />
          </div>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.learningDev.catalog.description}
            rows={2}
            className="w-full rounded-lg border border-slate-200 p-2.5 text-xs"
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder={t.learningDev.catalog.skillsAddressed}
              className="text-xs"
            />
            <Input
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder={t.learningDev.catalog.learningObjectives}
              className="text-xs"
            />
            <Input
              value={jobFamiliesText}
              onChange={(e) => setJobFamiliesText(e.target.value)}
              placeholder={t.learningDev.catalog.jobFamilies}
              className="text-xs"
            />
            <Input
              value={prerequisitesText}
              onChange={(e) => setPrerequisitesText(e.target.value)}
              placeholder={t.learningDev.catalog.prerequisites}
              className="text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={certAvailable}
                  onChange={(e) => setCertAvailable(e.target.checked)}
                />
                <span>{t.learningDev.catalog.certAvailable}</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="active">{t.learningDev.catalog.activeLabel}</option>
                <option value="inactive">{t.learningDev.catalog.inactiveLabel}</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowForm(false)}
                className="text-xs"
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="accent" size="sm" disabled={savingCourse} className="text-xs">
                {t.common.save}
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Catalogue Grid */}
      {courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          {t.learningDev.catalog.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#102B46]">
                      {isAr && course.titleAr ? course.titleAr : course.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {course.provider} · {course.category}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                      course.status === 'active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {course.status === 'active'
                      ? t.learningDev.catalog.activeLabel
                      : t.learningDev.catalog.inactiveLabel}
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3">
                  {isAr && course.descriptionAr ? course.descriptionAr : course.description}
                </p>

                <div className="text-[11px] text-slate-500 space-y-1">
                  <div>
                    <strong>{t.learningDev.catalog.methods[course.deliveryMethod]}</strong> ·{' '}
                    {course.durationLabel}
                    {typeof course.costAmount === 'number' && (
                      <> · ${course.costAmount.toLocaleString()}</>
                    )}
                  </div>
                  {course.skillsAddressed.length > 0 && (
                    <div>Skills: {course.skillsAddressed.join(', ')}</div>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {course.verifiedUrl && (
                    <a
                      href={course.verifiedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#168B74] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      URL
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {canCurateCatalog && !isDemoMode && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-[11px]"
                      onClick={() => resetForm(course)}
                    >
                      {t.common.edit}
                    </Button>
                  )}
                  {canAssignTraining && course.status === 'active' && !isDemoMode && (
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      className="h-7 text-[11px]"
                      onClick={() =>
                        onAssignFromCourse({
                          courseId: course.id,
                          courseTitle: course.title,
                          courseTitleAr: course.titleAr,
                          provider: course.provider,
                          category: course.category,
                          deliveryMethod: course.deliveryMethod,
                          costAmount: course.costAmount,
                        })
                      }
                    >
                      {t.learningDev.catalog.assignBtn}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
