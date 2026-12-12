import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FileText,
  RefreshCw,
  Shield,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { parseCvFileAi } from '@/src/services/aiService';
import {
  approveCvSubmission,
  createCvSubmission,
  createEmployeeWithContact,
  downloadProtectedStorageFile,
  getEmployeePrivateContact,
  rejectCvSubmission,
  updateEmployeeWithContact,
  uploadCvToStorage,
} from '@/src/services/workforceService';
import type {
  Branch,
  CvSubmission,
  Department,
  Employee,
  ExtractedCvData,
  Position,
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

interface CvManagementModuleProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  cvSubmissions: CvSubmission[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

interface QueuedFileItem {
  id: string;
  file: File;
  status: 'queued' | 'processing' | 'done' | 'error';
  errorMessage?: string;
}

interface ReviewDraft {
  extractedData: ExtractedCvData;
  departmentId: string;
  branchId: string;
  positionId: string;
  linkEmployeeId: string;
}

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'doc', 'txt']);

function normalizeText(value?: string): string {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function findPotentialDuplicateEmployee(
  extracted: ExtractedCvData,
  employees: Employee[],
): string | undefined {
  const targetEn = normalizeText(extracted.fullName);
  const targetAr = normalizeText(extracted.fullNameAr);
  if (!targetEn && !targetAr) return undefined;

  for (const emp of employees) {
    const empEn = normalizeText(emp.fullName);
    const empAr = normalizeText(emp.fullNameAr);
    if (targetEn && empEn && (empEn === targetEn || (empEn.includes(targetEn) && targetEn.length > 5))) {
      return emp.id;
    }
    if (targetAr && empAr && (empAr === targetAr || (empAr.includes(targetAr) && targetAr.length > 5))) {
      return emp.id;
    }
  }
  return undefined;
}

const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

const splitCommaOrLines = (text: string) =>
  text
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);

export function CvManagementModule({
  branches,
  departments,
  positions,
  employees,
  cvSubmissions,
  loading,
  onRefresh,
}: CvManagementModuleProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { locale, t } = useLocale();

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Manager';

  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'active'),
    [departments],
  );
  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === 'active'),
    [branches],
  );
  const activePositions = useMemo(
    () => positions.filter((p) => p.approvalStatus !== 'archived'),
    [positions],
  );
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [processingQueue, setProcessingQueue] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'pending_review' | 'approved' | 'rejected' | 'all'>('pending_review');

  const [drafts, setDrafts] = useState<Record<string, ReviewDraft>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const sub of cvSubmissions) {
        if (!next[sub.id]) {
          next[sub.id] = {
            extractedData: {
              fullName: sub.extractedData?.fullName || '',
              fullNameAr: sub.extractedData?.fullNameAr || '',
              email: sub.extractedData?.email || '',
              phone: sub.extractedData?.phone || '',
              education: sub.extractedData?.education || [],
              professionalExperience: sub.extractedData?.professionalExperience || [],
              previousPositions: sub.extractedData?.previousPositions || [],
              skills: sub.extractedData?.skills || [],
              certifications: sub.extractedData?.certifications || [],
              languages: sub.extractedData?.languages || [],
              training: sub.extractedData?.training || [],
              achievements: sub.extractedData?.achievements || [],
              relevantQualifications: sub.extractedData?.relevantQualifications || [],
              estimatedYearsExperience: sub.extractedData?.estimatedYearsExperience ?? 0,
            },
            departmentId: activeDepts[0]?.id || '',
            branchId: 'none',
            positionId: 'none',
            linkEmployeeId: sub.duplicateMatchEmployeeId || 'none',
          };
        }
      }
      return next;
    });
  }, [cvSubmissions, activeDepts]);

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const validItems: QueuedFileItem[] = [];
    for (const file of selected) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        toast.error(`${t.cvProcessing.unsupportedFile} (${file.name})`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`${t.cvProcessing.fileTooLarge} (${file.name})`);
        continue;
      }
      validItems.push({
        id: `${file.name}_${file.size}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        status: 'queued',
      });
    }

    if (validItems.length > 0) {
      setQueue((prev) => [...prev, ...validItems]);
    }
    e.target.value = '';
  };

  const removeQueuedFile = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleProcessQueue = async () => {
    if (!activeCompany || !firebaseUser) return;
    const pendingItems = queue.filter((item) => item.status === 'queued' || item.status === 'error');
    if (pendingItems.length === 0) return;

    setProcessingQueue(true);
    let successCount = 0;

    for (const item of pendingItems) {
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', errorMessage: undefined } : q)),
      );

      try {
        const parsed = await parseCvFileAi(activeCompany.id, item.file, locale);

        let storagePath = '';
        try {
          const uploaded = await uploadCvToStorage(activeCompany.id, item.file);
          storagePath = uploaded.storagePath;
        } catch {
          toast.message(t.cvProcessing.storageNotDeployedNotice);
        }

        const duplicateId = findPotentialDuplicateEmployee(parsed.extractedData, employees);

        await createCvSubmission(
          activeCompany.id,
          firebaseUser.uid,
          {
            fileName: parsed.fileName,
            fileType: parsed.fileType,
            fileSizeBytes: parsed.fileSizeBytes,
            storagePath,
            extractedData: parsed.extractedData,
            duplicateMatchEmployeeId: duplicateId,
          },
          { actorName, actorRole: effectiveRole },
        );

        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'done' } : q)),
        );
        successCount += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Extraction failed.';
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'error', errorMessage: msg } : q)),
        );
      }
    }

    setProcessingQueue(false);
    if (successCount > 0) {
      toast.success(`${successCount} — ${t.cvProcessing.extractedToast}`);
      await onRefresh();
    }
  };

  const updateDraftField = <K extends keyof ReviewDraft>(
    submissionId: string,
    field: K,
    value: ReviewDraft[K],
  ) => {
    setDrafts((prev) => {
      const current = prev[submissionId];
      if (!current) return prev;
      return {
        ...prev,
        [submissionId]: { ...current, [field]: value },
      };
    });
  };

  const updateExtractedField = <K extends keyof ExtractedCvData>(
    submissionId: string,
    field: K,
    value: ExtractedCvData[K],
  ) => {
    setDrafts((prev) => {
      const current = prev[submissionId];
      if (!current) return prev;
      return {
        ...prev,
        [submissionId]: {
          ...current,
          extractedData: {
            ...current.extractedData,
            [field]: value,
          },
        },
      };
    });
  };

  const handleApproveSubmission = async (
    sub: CvSubmission,
    mode: 'create' | 'update',
  ) => {
    if (!activeCompany || !firebaseUser) return;
    const draft = drafts[sub.id];
    if (!draft) return;

    if (!draft.departmentId) {
      toast.error(t.cvProcessing.selectDeptToast);
      return;
    }
    if (!draft.extractedData.fullName.trim()) {
      toast.error(t.cvProcessing.nameRequiredToast);
      return;
    }

    setSubmittingId(sub.id);
    try {
      let targetEmployeeId = '';

      if (mode === 'update' && draft.linkEmployeeId && draft.linkEmployeeId !== 'none') {
        const existing = empMap.get(draft.linkEmployeeId);
        if (!existing) throw new Error('Selected employee record not found.');
        const existingContact = await getEmployeePrivateContact(activeCompany.id, existing.id);

        await updateEmployeeWithContact(
          activeCompany.id,
          existing.id,
          firebaseUser.uid,
          actorName,
          {
            employeeNumber: existing.employeeNumber,
            fullName: draft.extractedData.fullName || existing.fullName,
            fullNameAr: draft.extractedData.fullNameAr || existing.fullNameAr,
            status: existing.status,
            departmentId: draft.departmentId || existing.departmentId,
            positionId: draft.positionId === 'none' ? existing.positionId || '' : draft.positionId,
            branchId: draft.branchId === 'none' ? existing.branchId || '' : draft.branchId,
            managerEmployeeId: existing.managerEmployeeId || '',
            hireDate: existing.hireDate || '',
            employmentHistory:
              draft.extractedData.professionalExperience.length > 0
                ? draft.extractedData.professionalExperience
                : existing.employmentHistory,
            trainingHistory:
              draft.extractedData.training.length > 0
                ? draft.extractedData.training
                : existing.trainingHistory,
            certifications:
              draft.extractedData.certifications.length > 0
                ? draft.extractedData.certifications
                : existing.certifications,
            skills:
              draft.extractedData.skills.length > 0
                ? draft.extractedData.skills
                : existing.skills,
            education:
              draft.extractedData.education.length > 0
                ? draft.extractedData.education
                : existing.education,
            languages:
              draft.extractedData.languages.length > 0
                ? draft.extractedData.languages
                : existing.languages,
            previousEvaluationsSummary: existing.previousEvaluationsSummary || '',
            email: draft.extractedData.email || existingContact?.email || '',
            phone: draft.extractedData.phone || existingContact?.phone || '',
            nationalIdRef: existingContact?.nationalIdRef || '',
            cvFileName: sub.fileName,
            cvStoragePath: sub.storagePath || existingContact?.cvStoragePath || '',
            documents: existingContact?.documents || [],
          },
          effectiveRole,
        );
        targetEmployeeId = existing.id;
      } else {
        targetEmployeeId = await createEmployeeWithContact(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          {
            employeeNumber: `EMP-${Date.now().toString().slice(-4)}`,
            fullName: draft.extractedData.fullName,
            fullNameAr: draft.extractedData.fullNameAr,
            status: 'active',
            departmentId: draft.departmentId,
            positionId: draft.positionId === 'none' ? '' : draft.positionId,
            branchId: draft.branchId === 'none' ? '' : draft.branchId,
            hireDate: new Date().toISOString().slice(0, 10),
            employmentHistory: draft.extractedData.professionalExperience,
            trainingHistory: draft.extractedData.training,
            certifications: draft.extractedData.certifications,
            skills: draft.extractedData.skills,
            education: draft.extractedData.education,
            languages: draft.extractedData.languages,
            email: draft.extractedData.email,
            phone: draft.extractedData.phone,
            cvFileName: sub.fileName,
            cvStoragePath: sub.storagePath,
          },
          effectiveRole,
        );
      }

      await approveCvSubmission(
        activeCompany.id,
        sub.id,
        firebaseUser.uid,
        actorName,
        draft.extractedData,
        targetEmployeeId,
        effectiveRole,
      );

      toast.success(
        mode === 'update'
          ? t.cvProcessing.approvedLinkToast
          : t.cvProcessing.approvedCreateToast,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleRejectSubmission = async (sub: CvSubmission) => {
    if (!activeCompany || !firebaseUser) return;
    setSubmittingId(sub.id);
    try {
      await rejectCvSubmission(
        activeCompany.id,
        sub.id,
        firebaseUser.uid,
        actorName,
        effectiveRole,
      );
      toast.success(t.cvProcessing.rejectedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject CV.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleDownloadCv = async (sub: CvSubmission) => {
    if (!activeCompany || !sub.storagePath) return;
    try {
      await downloadProtectedStorageFile(activeCompany.id, sub.storagePath, sub.fileName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.employees.downloadFailedToast);
    }
  };

  const processedQueueCount = queue.filter((q) => q.status === 'done' || q.status === 'error').length;
  const progressPct = queue.length > 0 ? Math.round((processedQueueCount / queue.length) * 100) : 0;

  const filteredSubmissions = useMemo(() => {
    return cvSubmissions.filter((sub) =>
      historyFilter === 'all' ? true : sub.status === historyFilter,
    );
  }, [cvSubmissions, historyFilter]);

  const pendingReviewCount = useMemo(
    () => cvSubmissions.filter((s) => s.status === 'pending_review').length,
    [cvSubmissions],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.cvProcessing.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.cvProcessing.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Shield className="h-4 w-4 text-[#168B74]" />
          <span>{t.employees.protectedPiiNotice}</span>
        </div>
      </div>

      {/* Upload & Bulk Extraction Card */}
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#168B74]" />
              {t.cvProcessing.dropTitle}
            </CardTitle>
            <CardDescription>{t.cvProcessing.dropHint}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-[#102B46] hover:bg-slate-50 cursor-pointer">
                <Upload className="h-4 w-4 text-[#168B74]" />
                {t.cvProcessing.selectFiles}
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.doc,.txt"
                  className="sr-only"
                  onChange={handleSelectFiles}
                />
              </label>

              {queue.length > 0 && (
                <Button
                  variant="accent"
                  onClick={() => void handleProcessQueue()}
                  disabled={
                    processingQueue ||
                    queue.every((q) => q.status === 'done')
                  }
                >
                  {processingQueue ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {t.cvProcessing.processQueue}
                </Button>
              )}

              {queue.length > 0 && !processingQueue && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQueue([])}
                  className="text-slate-500"
                >
                  {t.cvProcessing.clearQueue}
                </Button>
              )}
            </div>

            {queue.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{t.cvProcessing.processingStatus}</span>
                  <span className="tabular-nums font-medium">
                    {processedQueueCount} / {queue.length} ({progressPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#168B74] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/40">
                  {queue.map((item) => (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-[#102B46] truncate">{item.file.name}</p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {Math.round(item.file.size / 1024)} KB
                            {item.errorMessage && (
                              <span className="text-red-600 ms-2">· {item.errorMessage}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-medium ${
                            item.status === 'done'
                              ? 'text-[#168B74]'
                              : item.status === 'error'
                              ? 'text-red-600'
                              : item.status === 'processing'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.status !== 'processing' && (
                          <button
                            type="button"
                            onClick={() => removeQueuedFile(item.id)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Remove file"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Review Queue Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#102B46]">
            {t.cvProcessing.reviewQueueTitle}{' '}
            <span className="text-sm font-normal text-slate-500 tabular-nums">
              ({pendingReviewCount} {t.common.pending})
            </span>
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(['pending_review', 'approved', 'rejected', 'all'] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setHistoryFilter(statusKey)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                historyFilter === statusKey
                  ? 'bg-white text-[#102B46] shadow-sm'
                  : 'text-slate-600 hover:text-[#102B46]'
              }`}
            >
              {statusKey === 'pending_review'
                ? t.common.pending
                : statusKey === 'approved'
                ? t.common.approved
                : statusKey === 'rejected'
                ? t.common.rejected
                : t.common.filterAll}
            </button>
          ))}
        </div>
      </div>

      {/* Extracted CV Review Cards */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : filteredSubmissions.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <FileText className="h-8 w-8 text-slate-400 mx-auto mb-3" />
            <p className="text-base font-semibold text-[#102B46]">{t.cvProcessing.emptyTitle}</p>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {t.cvProcessing.emptyDesc}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {filteredSubmissions.map((sub) => {
            const draft = drafts[sub.id];
            const isPending = sub.status === 'pending_review';
            const duplicateEmp = sub.duplicateMatchEmployeeId
              ? empMap.get(sub.duplicateMatchEmployeeId)
              : undefined;
            const linkedEmp = sub.linkedEmployeeId ? empMap.get(sub.linkedEmployeeId) : undefined;

            if (!draft) return null;

            return (
              <Card key={sub.id}>
                <CardHeader className="pb-4 border-b border-slate-100 flex flex-row flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono uppercase">{sub.fileType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{Math.round(sub.fileSizeBytes / 1024)} KB</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          sub.status === 'approved'
                            ? 'text-[#168B74]'
                            : sub.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {sub.status === 'approved'
                          ? t.common.approved
                          : sub.status === 'rejected'
                          ? t.common.rejected
                          : t.common.pending}
                      </span>
                    </div>
                    <CardTitle>{draft.extractedData.fullName || sub.fileName}</CardTitle>
                    <CardDescription className="mt-0.5">{sub.fileName}</CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {sub.storagePath && canManage && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleDownloadCv(sub)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t.cvProcessing.downloadCv}
                      </Button>
                    )}
                    {linkedEmp && (
                      <div className="text-xs text-[#168B74] font-medium">
                        {t.cvProcessing.linkedPrefix}:{' '}
                        {locale === 'ar' && linkedEmp.fullNameAr
                          ? linkedEmp.fullNameAr
                          : linkedEmp.fullName}{' '}
                        ({linkedEmp.employeeNumber})
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                  {isPending && duplicateEmp && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">{t.cvProcessing.duplicateWarning}</p>
                        <p className="mt-0.5">
                          {duplicateEmp.fullName} ({duplicateEmp.employeeNumber})
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Core Identity & Contact */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t.employees.fullNameEn}</Label>
                      <Input
                        disabled={!isPending}
                        value={draft.extractedData.fullName}
                        onChange={(e) => updateExtractedField(sub.id, 'fullName', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.fullNameAr}</Label>
                      <Input
                        dir="rtl"
                        disabled={!isPending}
                        value={draft.extractedData.fullNameAr || ''}
                        onChange={(e) => updateExtractedField(sub.id, 'fullNameAr', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.email}</Label>
                      <Input
                        dir="ltr"
                        disabled={!isPending}
                        value={draft.extractedData.email || ''}
                        onChange={(e) => updateExtractedField(sub.id, 'email', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.phone}</Label>
                      <Input
                        dir="ltr"
                        disabled={!isPending}
                        value={draft.extractedData.phone || ''}
                        onChange={(e) => updateExtractedField(sub.id, 'phone', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Extracted Career & Competencies */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>{t.employees.education}</Label>
                      <textarea
                        rows={3}
                        disabled={!isPending}
                        value={draft.extractedData.education.join('\n')}
                        onChange={(e) =>
                          updateExtractedField(sub.id, 'education', splitLines(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74] disabled:bg-slate-50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.employmentHistory}</Label>
                      <textarea
                        rows={3}
                        disabled={!isPending}
                        value={draft.extractedData.professionalExperience.join('\n')}
                        onChange={(e) =>
                          updateExtractedField(
                            sub.id,
                            'professionalExperience',
                            splitLines(e.target.value),
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74] disabled:bg-slate-50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.positions.skills}</Label>
                      <Input
                        disabled={!isPending}
                        value={draft.extractedData.skills.join(', ')}
                        onChange={(e) =>
                          updateExtractedField(sub.id, 'skills', splitCommaOrLines(e.target.value))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.positions.certifications}</Label>
                      <Input
                        disabled={!isPending}
                        value={draft.extractedData.certifications.join(', ')}
                        onChange={(e) =>
                          updateExtractedField(
                            sub.id,
                            'certifications',
                            splitCommaOrLines(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.languages}</Label>
                      <Input
                        disabled={!isPending}
                        value={draft.extractedData.languages.join(', ')}
                        onChange={(e) =>
                          updateExtractedField(
                            sub.id,
                            'languages',
                            splitCommaOrLines(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.employees.trainingHistory}</Label>
                      <Input
                        disabled={!isPending}
                        value={draft.extractedData.training.join(', ')}
                        onChange={(e) =>
                          updateExtractedField(
                            sub.id,
                            'training',
                            splitCommaOrLines(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.cvProcessing.achievements}</Label>
                      <textarea
                        rows={2}
                        disabled={!isPending}
                        value={draft.extractedData.achievements.join('\n')}
                        onChange={(e) =>
                          updateExtractedField(sub.id, 'achievements', splitLines(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74] disabled:bg-slate-50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t.cvProcessing.relevantQuals}</Label>
                      <textarea
                        rows={2}
                        disabled={!isPending}
                        value={draft.extractedData.relevantQualifications.join('\n')}
                        onChange={(e) =>
                          updateExtractedField(
                            sub.id,
                            'relevantQualifications',
                            splitLines(e.target.value),
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74] disabled:bg-slate-50"
                      />
                    </div>
                  </div>

                  {/* Assignment Target & Human Approval Controls */}
                  {isPending && canManage && (
                    <div className="pt-4 border-t border-slate-200 space-y-4">
                      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                          <Label>{t.cvProcessing.targetDept} *</Label>
                          <Select
                            value={draft.departmentId}
                            onValueChange={(v) => updateDraftField(sub.id, 'departmentId', v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={t.cvProcessing.selectDeptPlaceholder} />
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
                          <Label>{t.cvProcessing.targetBranch}</Label>
                          <Select
                            value={draft.branchId}
                            onValueChange={(v) => updateDraftField(sub.id, 'branchId', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">—</SelectItem>
                              {activeBranches.map((b) => (
                                <SelectItem key={b.id} value={b.id}>
                                  {locale === 'ar' && b.nameAr ? b.nameAr : b.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label>{t.cvProcessing.targetPosition}</Label>
                          <Select
                            value={draft.positionId}
                            onValueChange={(v) => updateDraftField(sub.id, 'positionId', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">—</SelectItem>
                              {activePositions.map((p) => (
                                <SelectItem key={p.id} value={p.id}>
                                  {locale === 'ar' && p.titleAr ? p.titleAr : p.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label>{t.cvProcessing.linkExistingLabel}</Label>
                          <Select
                            value={draft.linkEmployeeId}
                            onValueChange={(v) => updateDraftField(sub.id, 'linkEmployeeId', v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">{t.cvProcessing.createNewOption}</SelectItem>
                              {employees.map((emp) => (
                                <SelectItem key={emp.id} value={emp.id}>
                                  {locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName}{' '}
                                  ({emp.employeeNumber})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <Button
                          variant="outline"
                          disabled={submittingId === sub.id}
                          onClick={() => void handleRejectSubmission(sub)}
                        >
                          {t.cvProcessing.rejectBtn}
                        </Button>
                        {draft.linkEmployeeId !== 'none' && (
                          <Button
                            variant="outline"
                            disabled={submittingId === sub.id}
                            onClick={() => void handleApproveSubmission(sub, 'update')}
                            className="border-[#168B74] text-[#168B74] hover:bg-[#ECFDF8]"
                          >
                            <Check className="h-4 w-4" />
                            {t.cvProcessing.approveLink}
                          </Button>
                        )}
                        <Button
                          variant="accent"
                          disabled={submittingId === sub.id}
                          onClick={() => void handleApproveSubmission(sub, 'create')}
                        >
                          <Check className="h-4 w-4" />
                          {t.cvProcessing.approveCreate}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
