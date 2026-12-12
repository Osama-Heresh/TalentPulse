import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Download, FileUp, Lock, Plus, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  assignTrainingEnrollment,
  updateTrainingEnrollmentEmployee,
  uploadTrainingCertificateFile,
  verifyTrainingCertificate,
} from '@/src/services/learningDevelopmentService';
import { downloadProtectedStorageFile } from '@/src/services/workforceService';
import {
  TRAINING_DELIVERY_METHODS,
  type Employee,
  type IndividualDevelopmentPlan,
  type TrainingCatalogCourse,
  type TrainingDeliveryMethod,
  type TrainingEnrollment,
  type TrainingEnrollmentStatus,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface EnrollmentsCertificatesTabProps {
  employees: Employee[];
  courses: TrainingCatalogCourse[];
  idps: IndividualDevelopmentPlan[];
  enrollments: TrainingEnrollment[];
  canManage: boolean;
  isDemoMode: boolean;
  prefillAssignment?: {
    courseId?: string;
    courseTitle: string;
    courseTitleAr?: string;
    provider: string;
    category: string;
    deliveryMethod: TrainingDeliveryMethod;
    costAmount?: number;
  } | null;
  onClearPrefill?: () => void;
  onRefresh: () => Promise<void>;
}

export function EnrollmentsCertificatesTab({
  employees,
  courses,
  idps,
  enrollments,
  canManage,
  isDemoMode,
  prefillAssignment,
  onClearPrefill,
  onRefresh,
}: EnrollmentsCertificatesTabProps) {
  const { activeCompany, firebaseUser, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [showAssignForm, setShowAssignForm] = useState(false);
  const [assignEmployeeId, setAssignEmployeeId] = useState(employees[0]?.id || '');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [provider, setProvider] = useState('Internal Academy');
  const [category, setCategory] = useState('Technical Training');
  const [deliveryMethod, setDeliveryMethod] = useState<TrainingDeliveryMethod>('online_course');
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [idpId, setIdpId] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Employee progress/feedback/cert local map
  const [progressDraft, setProgressDraft] = useState<Record<string, number>>({});
  const [statusDraft, setStatusDraft] = useState<Record<string, TrainingEnrollmentStatus>>({});
  const [feedbackDraft, setFeedbackDraft] = useState<Record<string, string>>({});
  const [ratingDraft, setRatingDraft] = useState<Record<string, number>>({});
  const [verifierCommentDraft, setVerifierCommentDraft] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillAssignment) {
      setSelectedCourseId(prefillAssignment.courseId || '');
      setCustomTitle(prefillAssignment.courseTitle);
      setProvider(prefillAssignment.provider);
      setCategory(prefillAssignment.category);
      setDeliveryMethod(prefillAssignment.deliveryMethod);
      setCostAmount(
        prefillAssignment.costAmount !== undefined ? String(prefillAssignment.costAmount) : '',
      );
      setShowAssignForm(true);
    }
  }, [prefillAssignment]);

  const empMap = new Map(employees.map((e) => [e.id, e]));

  const handleCourseSelect = (cid: string) => {
    setSelectedCourseId(cid);
    const course = courses.find((c) => c.id === cid);
    if (course) {
      setCustomTitle(course.title);
      setProvider(course.provider);
      setCategory(course.category);
      setDeliveryMethod(course.deliveryMethod);
      setCostAmount(course.costAmount !== undefined ? String(course.costAmount) : '');
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const emp = empMap.get(assignEmployeeId);
    if (!emp || !customTitle.trim()) {
      toast.error(isAr ? 'اختر الموظف وعنوان البرنامج.' : 'Select an employee and course title.');
      return;
    }

    setAssigning(true);
    try {
      const course = selectedCourseId ? courses.find((c) => c.id === selectedCourseId) : undefined;
      await assignTrainingEnrollment(
        activeCompany.id,
        emp,
        {
          courseId: course?.id,
          courseTitle: customTitle,
          courseTitleAr: course?.titleAr,
          provider,
          category,
          deliveryMethod,
          dueDate,
          idpId: idpId || undefined,
          costAmount: costAmount.trim() !== '' ? Number(costAmount) : undefined,
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Manager',
          actorRole: effectiveRole,
        },
      );
      toast.success(isAr ? 'تم تعيين التدريب للموظف.' : 'Training assigned successfully.');
      setShowAssignForm(false);
      onClearPrefill?.();
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to assign training.');
    } finally {
      setAssigning(false);
    }
  };

  const handleEmployeeSave = async (enr: TrainingEnrollment) => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const nextStatus = statusDraft[enr.id] || enr.status;
    const nextProgress = progressDraft[enr.id] ?? enr.progressPercent;
    try {
      await updateTrainingEnrollmentEmployee(
        activeCompany.id,
        enr,
        {
          status: nextStatus,
          progressPercent: nextProgress,
          employeeFeedback: feedbackDraft[enr.id] ?? enr.employeeFeedback,
          employeeRating: ratingDraft[enr.id] ?? enr.employeeRating,
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Employee',
          actorRole: effectiveRole,
        },
      );
      toast.success(isAr ? 'تم تحديث تقدم التدريب.' : 'Training progress updated.');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update enrollment.');
    }
  };

  const handleUploadCert = async (enr: TrainingEnrollment, file: File | undefined) => {
    if (!file || !activeCompany || !firebaseUser || isDemoMode) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error(t.employees.docSizeError);
      return;
    }
    setUploadingId(enr.id);
    try {
      const uploaded = await uploadTrainingCertificateFile(activeCompany.id, enr.employeeId, file);
      await updateTrainingEnrollmentEmployee(
        activeCompany.id,
        enr,
        {
          status: 'completed',
          progressPercent: 100,
          employeeFeedback: feedbackDraft[enr.id] ?? enr.employeeFeedback,
          employeeRating: ratingDraft[enr.id] ?? enr.employeeRating,
          certificateStoragePath: uploaded.storagePath,
          certificateFileName: uploaded.fileName,
        },
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Employee',
          actorRole: effectiveRole,
        },
      );
      toast.success(
        isAr
          ? 'تم رفع الشهادة بنجاح وهي بانتظار التحقق.'
          : 'Certificate uploaded securely and queued for verification.',
      );
      await onRefresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Upload failed. Ensure storage.rules are deployed.',
      );
    } finally {
      setUploadingId(null);
    }
  };

  const handleVerify = async (enr: TrainingEnrollment, decision: 'verified' | 'rejected') => {
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    try {
      await verifyTrainingCertificate(
        activeCompany.id,
        enr,
        decision,
        verifierCommentDraft[enr.id] ?? enr.verifierComment ?? '',
        {
          uid: firebaseUser.uid,
          actorName: firebaseUser.displayName || 'Reviewer',
          actorRole: effectiveRole,
        },
      );
      toast.success(
        decision === 'verified'
          ? isAr
            ? 'تم اعتماد الشهادة والإتمام.'
            : 'Training completion and certificate verified.'
          : isAr
            ? 'تم رفض الشهادة.'
            : 'Certificate rejected.',
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to verify certificate.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Lock className="h-3.5 w-3.5 text-[#168B74]" />
          <span>{t.learningDev.enrollments.protectedCertNotice}</span>
        </div>
        {canManage && !isDemoMode && (
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={() => setShowAssignForm((v) => !v)}
            className="text-xs gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.learningDev.enrollments.assignBtn}
          </Button>
        )}
      </div>

      {showAssignForm && canManage && !isDemoMode && (
        <form
          onSubmit={(e) => void handleAssignSubmit(e)}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <h4 className="text-sm font-bold text-[#102B46]">
            {t.learningDev.enrollments.assignTitle}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={assignEmployeeId}
              onChange={(e) => setAssignEmployeeId(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {isAr && e.fullNameAr ? e.fullNameAr : e.fullName}
                </option>
              ))}
            </select>

            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseSelect(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="">{t.learningDev.enrollments.selectCourse}</option>
              {courses
                .filter((c) => c.status === 'active')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr && c.titleAr ? c.titleAr : c.title} ({c.provider})
                  </option>
                ))}
            </select>

            <Input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={t.learningDev.enrollments.customTitle}
              className="text-xs"
              required
            />

            <Input
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder={t.learningDev.catalog.provider}
              className="text-xs"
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
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs"
              required
            />

            <select
              value={idpId}
              onChange={(e) => setIdpId(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="">{t.learningDev.enrollments.linkIdp}</option>
              {idps
                .filter((p) => p.employeeId === assignEmployeeId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {isAr && p.titleAr ? p.titleAr : p.title}
                  </option>
                ))}
            </select>

            <Input
              type="number"
              min="0"
              value={costAmount}
              onChange={(e) => setCostAmount(e.target.value)}
              placeholder={t.learningDev.catalog.costAmount}
              className="text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowAssignForm(false);
                onClearPrefill?.();
              }}
              className="text-xs"
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="accent" size="sm" disabled={assigning} className="text-xs">
              {t.learningDev.enrollments.assignBtn}
            </Button>
          </div>
        </form>
      )}

      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          {t.learningDev.enrollments.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {enrollments.map((enr) => {
            const emp = empMap.get(enr.employeeId);
            const isLinkedEmployee = Boolean(
              firebaseUser && enr.linkedEmployeeUserId === firebaseUser.uid,
            );
            const canEmployeeAct =
              isLinkedEmployee && enr.status !== 'cancelled' && !isDemoMode;

            return (
              <div
                key={enr.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Award className="h-4 w-4 text-[#168B74]" />
                      <h4 className="text-sm font-bold text-[#102B46]">
                        {isAr && enr.courseTitleAr ? enr.courseTitleAr : enr.courseTitle}
                      </h4>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[#102B46]">
                        {t.learningDev.enrollments.statuses[enr.status]}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          enr.verificationStatus === 'verified'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : enr.verificationStatus === 'rejected'
                              ? 'border-red-200 bg-red-50 text-red-700'
                              : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {t.learningDev.enrollments.verificationStatuses[enr.verificationStatus]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {emp
                        ? isAr && emp.fullNameAr
                          ? emp.fullNameAr
                          : emp.fullName
                        : enr.employeeId}{' '}
                      · {enr.provider} · {t.learningDev.catalog.methods[enr.deliveryMethod]} · Due{' '}
                      <span className="tabular-nums">{enr.dueDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-[#168B74] tabular-nums">
                      {enr.progressPercent}%
                    </span>
                    {enr.certificateStoragePath && enr.certificateFileName && activeCompany && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs gap-1.5"
                        onClick={() =>
                          void downloadProtectedStorageFile(
                            activeCompany.id,
                            enr.certificateStoragePath!,
                            enr.certificateFileName!,
                          ).catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Download failed.'),
                          )
                        }
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t.learningDev.enrollments.downloadCertBtn}
                      </Button>
                    )}
                  </div>
                </div>

                {enr.employeeFeedback && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                    <strong className="text-[#102B46]">Feedback:</strong> {enr.employeeFeedback}
                    {enr.employeeRating ? ` (${enr.employeeRating}/5)` : ''}
                  </p>
                )}

                {canEmployeeAct && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2.5">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                      <select
                        value={statusDraft[enr.id] || enr.status}
                        onChange={(e) =>
                          setStatusDraft((prev) => ({
                            ...prev,
                            [enr.id]: e.target.value as TrainingEnrollmentStatus,
                          }))
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                      >
                        <option value="accepted">{t.learningDev.enrollments.statuses.accepted}</option>
                        <option value="in_progress">
                          {t.learningDev.enrollments.statuses.in_progress}
                        </option>
                        <option value="completed">{t.learningDev.enrollments.statuses.completed}</option>
                      </select>

                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={progressDraft[enr.id] ?? enr.progressPercent}
                        onChange={(e) =>
                          setProgressDraft((prev) => ({
                            ...prev,
                            [enr.id]: Number(e.target.value),
                          }))
                        }
                        className="h-8 text-xs bg-white"
                      />

                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={ratingDraft[enr.id] ?? enr.employeeRating ?? ''}
                        onChange={(e) =>
                          setRatingDraft((prev) => ({
                            ...prev,
                            [enr.id]: Number(e.target.value),
                          }))
                        }
                        placeholder={t.learningDev.enrollments.ratingLabel}
                        className="h-8 text-xs bg-white"
                      />

                      <Input
                        value={feedbackDraft[enr.id] ?? enr.employeeFeedback ?? ''}
                        onChange={(e) =>
                          setFeedbackDraft((prev) => ({ ...prev, [enr.id]: e.target.value }))
                        }
                        placeholder={t.learningDev.enrollments.feedbackLabel}
                        className="h-8 text-xs bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={() => void handleEmployeeSave(enr)}
                        className="h-8 text-xs"
                      >
                        {t.learningDev.enrollments.updateProgressBtn}
                      </Button>

                      <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#102B46] hover:bg-slate-50 cursor-pointer">
                        <FileUp className="h-3.5 w-3.5 text-[#168B74]" />
                        <span>
                          {uploadingId === enr.id
                            ? t.common.loading
                            : t.learningDev.enrollments.uploadCertBtn}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            void handleUploadCert(enr, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {canManage && !isDemoMode && enr.status === 'completed' && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <Input
                      value={verifierCommentDraft[enr.id] ?? enr.verifierComment ?? ''}
                      onChange={(e) =>
                        setVerifierCommentDraft((prev) => ({ ...prev, [enr.id]: e.target.value }))
                      }
                      placeholder={t.learningDev.enrollments.verifierComment}
                      className="h-8 text-xs flex-1 min-w-[200px]"
                    />
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => void handleVerify(enr, 'verified')}
                      className="h-8 text-xs gap-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.learningDev.enrollments.verifyBtn}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleVerify(enr, 'rejected')}
                      className="h-8 text-xs gap-1 text-red-700"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {t.learningDev.enrollments.rejectCertBtn}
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
