import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit3,
  Eye,
  FileUp,
  GitCompareArrows,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createEmployeeWithContact,
  deleteProtectedStorageObject,
  downloadProtectedStorageFile,
  getEmployeePrivateContact,
  updateEmployeeWithContact,
  uploadEmployeeDocument,
} from '@/src/services/workforceService';
import { exportEmployeesToExcel } from '@/src/utils/excelExport';
import {
  EMPLOYEE_STATUSES,
  type Branch,
  type Department,
  type Employee,
  type EmployeePrivateContact,
  type EmployeeStatus,
  type Position,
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

interface EmployeesModuleProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onMatchEmployee: (employeeId: string) => void;
}

type SortField = 'name' | 'department' | 'position' | 'manager' | 'hireDate' | 'status';

const splitList = (raw: string) =>
  raw
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);

export function EmployeesModule({
  branches,
  departments,
  positions,
  employees,
  loading,
  onRefresh,
  onMatchEmployee,
}: EmployeesModuleProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { locale, t } = useLocale();

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const canDeleteDocuments = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Manager';

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);

  // Add / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editingContact, setEditingContact] = useState<EmployeePrivateContact | null>(null);
  const [loadingEditContact, setLoadingEditContact] = useState(false);
  const [empNum, setEmpNum] = useState('');
  const [fullName, setFullName] = useState('');
  const [fullNameAr, setFullNameAr] = useState('');
  const [status, setStatus] = useState<EmployeeStatus>('active');
  const [departmentId, setDepartmentId] = useState('');
  const [positionId, setPositionId] = useState('none');
  const [branchId, setBranchId] = useState('none');
  const [managerEmployeeId, setManagerEmployeeId] = useState('none');
  const [hireDate, setHireDate] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalIdRef, setNationalIdRef] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [certsText, setCertsText] = useState('');
  const [educationText, setEducationText] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [historyText, setHistoryText] = useState('');
  const [trainingText, setTrainingText] = useState('');
  const [prevEvalSummary, setPrevEvalSummary] = useState('');
  const [saving, setSaving] = useState(false);

  // Profile Drawer / Dialog
  const [profileEmp, setProfileEmp] = useState<Employee | null>(null);
  const [profileContact, setProfileContact] = useState<EmployeePrivateContact | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (deptFilter !== 'all' && e.departmentId !== deptFilter) return false;
      if (branchFilter !== 'all' && (e.branchId || '') !== branchFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        (e.fullNameAr || '').toLowerCase().includes(q) ||
        e.employeeNumber.toLowerCase().includes(q) ||
        (e.skills || []).some((s) => s.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      let va = '';
      let vb = '';
      switch (sortBy) {
        case 'department':
          va = deptMap.get(a.departmentId)?.name || '';
          vb = deptMap.get(b.departmentId)?.name || '';
          break;
        case 'position':
          va = (a.positionId && posMap.get(a.positionId)?.title) || '';
          vb = (b.positionId && posMap.get(b.positionId)?.title) || '';
          break;
        case 'manager':
          va = (a.managerEmployeeId && empMap.get(a.managerEmployeeId)?.fullName) || '';
          vb = (b.managerEmployeeId && empMap.get(b.managerEmployeeId)?.fullName) || '';
          break;
        case 'hireDate':
          va = a.hireDate || '';
          vb = b.hireDate || '';
          break;
        case 'status':
          va = a.status;
          vb = b.status;
          break;
        default:
          va = a.fullName;
          vb = b.fullName;
      }
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return list;
  }, [employees, searchQuery, statusFilter, deptFilter, branchFilter, sortBy, sortAsc, deptMap, posMap, empMap]);

  const openAdd = () => {
    setEditingEmp(null);
    setEditingContact(null);
    setLoadingEditContact(false);
    setEmpNum(`EMP-${String(employees.length + 101)}`);
    setFullName('');
    setFullNameAr('');
    setStatus('active');
    setDepartmentId(departments.find((d) => d.status === 'active')?.id || '');
    setPositionId('none');
    setBranchId('none');
    setManagerEmployeeId('none');
    setHireDate(new Date().toISOString().slice(0, 10));
    setEmail('');
    setPhone('');
    setNationalIdRef('');
    setSkillsText('');
    setCertsText('');
    setEducationText('');
    setLanguagesText('');
    setHistoryText('');
    setTrainingText('');
    setPrevEvalSummary('');
    setFormOpen(true);
  };

  const openEdit = async (emp: Employee) => {
    setEditingEmp(emp);
    setEditingContact(null);
    setEmpNum(emp.employeeNumber);
    setFullName(emp.fullName);
    setFullNameAr(emp.fullNameAr || '');
    setStatus(emp.status);
    setDepartmentId(emp.departmentId);
    setPositionId(emp.positionId || 'none');
    setBranchId(emp.branchId || 'none');
    setManagerEmployeeId(emp.managerEmployeeId || 'none');
    setHireDate(emp.hireDate || '');
    setSkillsText((emp.skills || []).join(', '));
    setCertsText((emp.certifications || []).join(', '));
    setEducationText((emp.education || []).join('\n'));
    setLanguagesText((emp.languages || []).join(', '));
    setHistoryText((emp.employmentHistory || []).join('\n'));
    setTrainingText((emp.trainingHistory || []).join('\n'));
    setPrevEvalSummary(emp.previousEvaluationsSummary || '');
    setEmail('');
    setPhone('');
    setNationalIdRef('');
    setFormOpen(true);

    if (activeCompany) {
      setLoadingEditContact(true);
      try {
        const contact = await getEmployeePrivateContact(activeCompany.id, emp.id);
        setEditingContact(contact);
        if (contact) {
          setEmail(contact.email || '');
          setPhone(contact.phone || '');
          setNationalIdRef(contact.nationalIdRef || '');
        }
      } catch {
        setEditingContact(null);
      } finally {
        setLoadingEditContact(false);
      }
    }
  };

  const openProfile = async (emp: Employee) => {
    setProfileEmp(emp);
    setProfileContact(null);
    const canViewOwnPii = Boolean(firebaseUser?.uid) && emp.linkedUserId === firebaseUser?.uid;
    if (activeCompany && (canManage || canViewOwnPii)) {
      try {
        const contact = await getEmployeePrivateContact(activeCompany.id, emp.id);
        setProfileContact(contact);
      } catch {
        setProfileContact(null);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;
    if (loadingEditContact) return;
    if (!departmentId) {
      toast.error(t.employees.selectDeptError);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        employeeNumber: empNum,
        fullName,
        fullNameAr,
        status,
        departmentId,
        positionId: positionId === 'none' ? '' : positionId,
        branchId: branchId === 'none' ? '' : branchId,
        managerEmployeeId: managerEmployeeId === 'none' ? '' : managerEmployeeId,
        hireDate,
        email,
        phone,
        nationalIdRef,
        cvFileName: editingContact?.cvFileName || '',
        cvStoragePath: editingContact?.cvStoragePath || '',
        documents: editingContact?.documents || [],
        skills: splitList(skillsText),
        certifications: splitList(certsText),
        education: educationText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        languages: splitList(languagesText),
        employmentHistory: historyText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        trainingHistory: trainingText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        previousEvaluationsSummary: prevEvalSummary,
      };

      if (editingEmp) {
        await updateEmployeeWithContact(
          activeCompany.id,
          editingEmp.id,
          firebaseUser.uid,
          actorName,
          payload,
          effectiveRole,
        );
        toast.success(t.employees.updatedToast);
      } else {
        await createEmployeeWithContact(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          payload,
          effectiveRole,
        );
        toast.success(t.employees.createdToast);
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeCompany || !profileEmp || !firebaseUser) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedDocExts = new Set(['pdf', 'docx', 'doc', 'txt', 'png', 'jpg', 'jpeg', 'webp']);
    if (!allowedDocExts.has(ext)) {
      toast.error(t.employees.docTypeError);
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error(t.employees.docSizeError);
      return;
    }

    setUploadingDoc(true);
    try {
      const docRef = await uploadEmployeeDocument(activeCompany.id, profileEmp.id, file, {
        actorName,
        actorRole: effectiveRole,
      });
      const existingDocs = profileContact?.documents || [];
      await updateEmployeeWithContact(
        activeCompany.id,
        profileEmp.id,
        firebaseUser.uid,
        actorName,
        {
          employeeNumber: profileEmp.employeeNumber,
          fullName: profileEmp.fullName,
          fullNameAr: profileEmp.fullNameAr,
          status: profileEmp.status,
          departmentId: profileEmp.departmentId,
          positionId: profileEmp.positionId,
          branchId: profileEmp.branchId,
          managerEmployeeId: profileEmp.managerEmployeeId,
          hireDate: profileEmp.hireDate,
          skills: profileEmp.skills,
          certifications: profileEmp.certifications,
          education: profileEmp.education,
          languages: profileEmp.languages,
          employmentHistory: profileEmp.employmentHistory,
          trainingHistory: profileEmp.trainingHistory,
          previousEvaluationsSummary: profileEmp.previousEvaluationsSummary,
          email: profileContact?.email,
          phone: profileContact?.phone,
          nationalIdRef: profileContact?.nationalIdRef,
          cvFileName: profileContact?.cvFileName,
          cvStoragePath: profileContact?.cvStoragePath,
          documents: [...existingDocs, docRef],
        },
        effectiveRole,
      );
      setProfileContact((prev) => ({
        employeeId: profileEmp.id,
        companyId: activeCompany.id,
        ...(prev || {}),
        documents: [...existingDocs, docRef],
        updatedAt: new Date(),
      }));
      toast.success(t.employees.docUploadedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.employees.docUploadFailedToast);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDownloadProtectedFile = async (storagePath: string, fileName: string) => {
    if (!activeCompany || !storagePath) return;
    try {
      await downloadProtectedStorageFile(activeCompany.id, storagePath, fileName);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.employees.downloadFailedToast);
    }
  };

  const handleRemoveDocument = async (storagePath: string) => {
    if (!activeCompany || !profileEmp || !firebaseUser || !canDeleteDocuments) return;
    try {
      const delRes = await deleteProtectedStorageObject(
        activeCompany.id,
        storagePath,
        profileEmp.id,
        { actorName, actorRole: effectiveRole },
      );
      const nextDocs = (profileContact?.documents || []).filter(
        (d) => d.storagePath !== storagePath,
      );
      await updateEmployeeWithContact(
        activeCompany.id,
        profileEmp.id,
        firebaseUser.uid,
        actorName,
        {
          employeeNumber: profileEmp.employeeNumber,
          fullName: profileEmp.fullName,
          fullNameAr: profileEmp.fullNameAr,
          status: profileEmp.status,
          departmentId: profileEmp.departmentId,
          positionId: profileEmp.positionId,
          branchId: profileEmp.branchId,
          managerEmployeeId: profileEmp.managerEmployeeId,
          hireDate: profileEmp.hireDate,
          skills: profileEmp.skills,
          certifications: profileEmp.certifications,
          education: profileEmp.education,
          languages: profileEmp.languages,
          employmentHistory: profileEmp.employmentHistory,
          trainingHistory: profileEmp.trainingHistory,
          previousEvaluationsSummary: profileEmp.previousEvaluationsSummary,
          email: profileContact?.email,
          phone: profileContact?.phone,
          nationalIdRef: profileContact?.nationalIdRef,
          cvFileName: profileContact?.cvFileName,
          cvStoragePath: profileContact?.cvStoragePath,
          documents: nextDocs,
        },
        effectiveRole,
      );
      setProfileContact((prev) => (prev ? { ...prev, documents: nextDocs } : prev));
      toast.success(
        delRes.deletedInStorage
          ? t.employees.docDeletedToast
          : t.employees.docDeletedMetadataOnlyToast,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove document.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.employees.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.employees.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (!activeCompany) return;
              void exportEmployeesToExcel(
                activeCompany.name,
                employees,
                departments,
                positions,
                branches,
                activeCompany.id,
              ).catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Export blocked by subscription policy.'),
              );
            }}
          >
            {t.common.exportExcel}
          </Button>
          {canManage && (
            <Button variant="accent" size="sm" onClick={openAdd}>
              <Plus className="h-4 w-4" />
              {t.employees.addBtn}
            </Button>
          )}
        </div>
      </div>

      {/* Filters & Sorting Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-xs">
          <Search className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.common.search}
            className="ps-9 bg-white"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[155px] bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.filterAll}</SelectItem>
            {EMPLOYEE_STATUSES.map((st) => (
              <SelectItem key={st} value={st}>
                {t.employeeStatuses[st]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-[175px] bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.filterAll}</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-[165px] bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.common.filterAll}</SelectItem>
            {branches.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {locale === 'ar' && b.nameAr ? b.nameAr : b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5">
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortField)}>
            <SelectTrigger className="w-[150px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">{t.employees.sortName}</SelectItem>
              <SelectItem value="department">{t.employees.sortDept}</SelectItem>
              <SelectItem value="position">{t.employees.sortPosition}</SelectItem>
              <SelectItem value="manager">{t.employees.sortManager}</SelectItem>
              <SelectItem value="hireDate">{t.employees.sortHireDate}</SelectItem>
              <SelectItem value="status">{t.employees.sortStatus}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 bg-white"
            onClick={() => setSortAsc((p) => !p)}
            title="Toggle sort direction"
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Employee Directory Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.common.loading}</div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="p-10 text-center">
              <Users className="h-8 w-8 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-semibold text-[#102B46]">{t.employees.emptyTitle}</p>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {t.employees.emptyDesc}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-4 text-start font-medium">{t.employees.employeeNumber}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.employees.fullNameEn}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.positions.department}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.positions.titleEn}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.branch}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.employees.hireDate}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.common.status}</th>
                    <th className="py-3 px-4 text-end font-medium">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAndSorted.map((emp) => {
                    const dept = deptMap.get(emp.departmentId);
                    const pos = emp.positionId ? posMap.get(emp.positionId) : undefined;
                    const br = emp.branchId ? branchMap.get(emp.branchId) : undefined;
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">
                          {emp.employeeNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#102B46]">
                          {locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {dept ? (locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name) : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {pos ? (locale === 'ar' && pos.titleAr ? pos.titleAr : pos.title) : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {br ? (locale === 'ar' && br.nameAr ? br.nameAr : br.name) : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-500">
                          {emp.hireDate || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          <span
                            className={
                              emp.status === 'active'
                                ? 'text-[#168B74]'
                                : emp.status === 'on_leave'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                            }
                          >
                            {t.employeeStatuses[emp.status]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-end">
                          <div className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => void openProfile(emp)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {canManage && (
                              <Button variant="ghost" size="sm" onClick={() => void openEdit(emp)}>
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Employee Profile Modal */}
      <Dialog open={Boolean(profileEmp)} onOpenChange={(o) => !o && setProfileEmp(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {profileEmp && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {locale === 'ar' && profileEmp.fullNameAr
                    ? profileEmp.fullNameAr
                    : profileEmp.fullName}
                </DialogTitle>
                <DialogDescription>
                  {profileEmp.employeeNumber} · {t.employeeStatuses[profileEmp.status]} ·{' '}
                  {(() => {
                    const dept = deptMap.get(profileEmp.departmentId);
                    return dept ? (locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name) : '';
                  })()}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center gap-2 text-slate-600">
                  <Shield className="h-4 w-4 text-[#168B74] shrink-0" />
                  <span>{t.employees.protectedPiiNotice}</span>
                </div>

                {profileContact && (
                  <div className="grid sm:grid-cols-3 gap-3 border border-slate-200 rounded-lg p-3">
                    <div>
                      <span className="text-slate-500 block">{t.employees.email}</span>
                      <span className="font-medium text-[#102B46]">{profileContact.email || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">{t.employees.phone}</span>
                      <span className="font-medium text-[#102B46]">{profileContact.phone || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">{t.employees.nationalIdRef}</span>
                      <span className="font-medium text-[#102B46]">
                        {profileContact.nationalIdRef || '—'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">{t.positions.skills}</p>
                    <p className="text-slate-600">{(profileEmp.skills || []).join(' · ') || '—'}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">{t.positions.certifications}</p>
                    <p className="text-slate-600">
                      {(profileEmp.certifications || []).join(' · ') || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">{t.employees.education}</p>
                    <ul className="list-disc ps-4 space-y-0.5 text-slate-600">
                      {(profileEmp.education || []).map((ed, i) => (
                        <li key={i}>{ed}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">
                      {t.employees.trainingHistory}
                    </p>
                    <ul className="list-disc ps-4 space-y-0.5 text-slate-600">
                      {(profileEmp.trainingHistory || []).map((tr, i) => (
                        <li key={i}>{tr}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">
                      {t.employees.employmentHistory}
                    </p>
                    {(profileEmp.employmentHistory || []).length > 0 ? (
                      <ul className="list-disc ps-4 space-y-0.5 text-slate-600">
                        {(profileEmp.employmentHistory || []).map((eh, i) => (
                          <li key={i}>{eh}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-500">—</p>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-[#102B46] mb-1">{t.employees.languages}</p>
                    <p className="text-slate-600">{(profileEmp.languages || []).join(' · ') || '—'}</p>
                  </div>
                </div>

                {profileEmp.previousEvaluationsSummary && (
                  <div className="border-t border-slate-100 pt-3">
                    <p className="font-semibold text-[#102B46] mb-1">
                      {t.employees.previousEvaluations}
                    </p>
                    <p className="text-slate-600">{profileEmp.previousEvaluationsSummary}</p>
                  </div>
                )}

                {/* Protected Documents & CV */}
                {(canManage || profileEmp.linkedUserId === firebaseUser?.uid) && (
                  <div className="border-t border-slate-200 pt-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-[#102B46]">{t.employees.documentsTitle}</p>
                      {canManage && (
                        <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
                          <FileUp className="h-3.5 w-3.5" />
                          {uploadingDoc ? t.common.loading : t.employees.uploadDocument}
                          <input
                            type="file"
                            accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                            className="sr-only"
                            onChange={handleUploadDoc}
                            disabled={uploadingDoc}
                          />
                        </label>
                      )}
                    </div>
                    {profileContact?.cvFileName && (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 bg-slate-50">
                        <span className="text-xs text-[#168B74] font-medium truncate">
                          CV: {profileContact.cvFileName}
                        </span>
                        {profileContact.cvStoragePath && canManage && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void handleDownloadProtectedFile(
                                profileContact.cvStoragePath!,
                                profileContact.cvFileName || 'cv.pdf',
                              )
                            }
                          >
                            <Download className="h-3.5 w-3.5" />
                            {t.employees.downloadCv}
                          </Button>
                        )}
                      </div>
                    )}
                    {(profileContact?.documents || []).map((d, i) => (
                      <div
                        key={d.storagePath || i}
                        className="flex items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 bg-white"
                      >
                        <span className="text-xs text-[#102B46] font-medium truncate">
                          {d.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {d.storagePath && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handleDownloadProtectedFile(d.storagePath, d.name)
                              }
                            >
                              <Download className="h-3.5 w-3.5" />
                              {t.employees.downloadDocument}
                            </Button>
                          )}
                          {canDeleteDocuments && d.storagePath && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-slate-500 hover:text-red-600"
                              onClick={() => void handleRemoveDocument(d.storagePath)}
                              title={t.employees.deleteDocument}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                {canManage && (
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={() => {
                      const id = profileEmp.id;
                      setProfileEmp(null);
                      onMatchEmployee(id);
                    }}
                  >
                    <GitCompareArrows className="h-4 w-4" />
                    {t.matching.runMatchBtn}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add / Edit Employee Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEmp ? t.employees.editTitle : t.employees.addBtn}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.employees.employeeNumber} *</Label>
                <Input required value={empNum} onChange={(e) => setEmpNum(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.common.status}</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as EmployeeStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYEE_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {t.employeeStatuses[st]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.fullNameEn} *</Label>
                <Input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.fullNameAr}</Label>
                <Input dir="rtl" value={fullNameAr} onChange={(e) => setFullNameAr(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.positions.department} *</Label>
                <Select value={departmentId} onValueChange={setDepartmentId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {departments
                      .filter((d) => d.status === 'active')
                      .map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.positions.titleEn}</Label>
                <Select value={positionId} onValueChange={setPositionId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {positions.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {locale === 'ar' && p.titleAr ? p.titleAr : p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.branch}</Label>
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {branches
                      .filter((b) => b.status === 'active')
                      .map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {locale === 'ar' && b.nameAr ? b.nameAr : b.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.directManager}</Label>
                <Select value={managerEmployeeId} onValueChange={setManagerEmployeeId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {employees
                      .filter((e) => e.id !== editingEmp?.id)
                      .map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.fullName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.hireDate}</Label>
                <Input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.email}</Label>
                <Input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.phone}</Label>
                <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.nationalIdRef}</Label>
                <Input value={nationalIdRef} onChange={(e) => setNationalIdRef(e.target.value)} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.positions.skills}</Label>
                <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.positions.certifications}</Label>
                <Input value={certsText} onChange={(e) => setCertsText(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.education}</Label>
                <textarea
                  rows={2}
                  value={educationText}
                  onChange={(e) => setEducationText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.employees.trainingHistory}</Label>
                <textarea
                  rows={2}
                  value={trainingText}
                  onChange={(e) => setTrainingText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t.employees.employmentHistory}</Label>
              <textarea
                rows={3}
                value={historyText}
                onChange={(e) => setHistoryText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t.employees.languages}</Label>
              <Input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>{t.employees.previousEvaluations}</Label>
              <Input value={prevEvalSummary} onChange={(e) => setPrevEvalSummary(e.target.value)} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={saving || loadingEditContact}>
                {loadingEditContact
                  ? t.employees.loadingPii
                  : saving
                    ? t.common.saving
                    : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
