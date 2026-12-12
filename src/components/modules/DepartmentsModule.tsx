import React, { useMemo, useState } from 'react';
import { Archive, Building2, Edit3, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createDepartment,
  sanitizeDeptCode,
  updateDepartment,
} from '@/src/services/tenantService';
import { VALIDATION_LIMITS, type Department } from '@/src/types/domain';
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

interface DepartmentsModuleProps {
  departments: Department[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function DepartmentsModule({
  departments,
  loading,
  onRefresh,
}: DepartmentsModuleProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { locale, t } = useLocale();

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Manager';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('active');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [code, setCode] = useState('');
  const [headcountTarget, setHeadcountTarget] = useState('25');
  const [managerName, setManagerName] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return departments.filter((dept) => {
      if (statusFilter !== 'all' && dept.status !== statusFilter) return false;
      if (!q) return true;
      return (
        dept.name.toLowerCase().includes(q) ||
        (dept.nameAr || '').toLowerCase().includes(q) ||
        dept.code.toLowerCase().includes(q) ||
        (dept.managerName || '').toLowerCase().includes(q)
      );
    });
  }, [departments, searchQuery, statusFilter]);

  const openCreate = () => {
    setEditingDept(null);
    setName('');
    setNameAr('');
    setCode('');
    setHeadcountTarget('25');
    setManagerName('');
    setDialogOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditingDept(dept);
    setName(dept.name);
    setNameAr(dept.nameAr || '');
    setCode(dept.code);
    setHeadcountTarget(String(dept.headcountTarget ?? 0));
    setManagerName(dept.managerName || '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;

    setSaving(true);
    try {
      const normalizedCode = sanitizeDeptCode(code);
      const parsedTarget = Math.max(0, Math.round(Number(headcountTarget) || 0));

      if (editingDept) {
        await updateDepartment(
          activeCompany.id,
          editingDept.id,
          {
            name,
            nameAr,
            code: normalizedCode,
            headcountTarget: parsedTarget,
            managerName,
            status: editingDept.status,
          },
          { uid: firebaseUser.uid, actorName, actorRole: effectiveRole },
        );
        toast.success(t.departments.updatedToast);
      } else {
        await createDepartment(
          activeCompany.id,
          firebaseUser.uid,
          {
            name,
            nameAr,
            code: normalizedCode,
            headcountTarget: parsedTarget,
            managerName,
          },
          { actorName, actorRole: effectiveRole },
        );
        toast.success(t.departments.createdToast);
      }
      setDialogOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save department.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (dept: Department) => {
    if (!activeCompany || !firebaseUser) return;
    try {
      await updateDepartment(
        activeCompany.id,
        dept.id,
        {
          name: dept.name,
          nameAr: dept.nameAr,
          code: dept.code,
          headcountTarget: dept.headcountTarget,
          managerName: dept.managerName,
          status: 'archived',
        },
        { uid: firebaseUser.uid, actorName, actorRole: effectiveRole },
      );
      toast.success(t.departments.archivedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to archive department.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.departments.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.departments.subtitle}</p>
        </div>
        {canManage && (
          <Button variant="accent" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t.departments.addBtn}
          </Button>
        )}
      </div>

      {!canManage && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          {t.departments.readOnlyNotice}
        </div>
      )}

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-sm w-full">
          <Search className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.common.search}
            className="ps-9 bg-white"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(['active', 'archived', 'all'] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setStatusFilter(statusKey)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                statusFilter === statusKey
                  ? 'bg-white text-[#102B46] shadow-sm'
                  : 'text-slate-600 hover:text-[#102B46]'
              }`}
            >
              {statusKey === 'active'
                ? t.common.active
                : statusKey === 'archived'
                  ? t.common.archived
                  : t.common.filterAll}
            </button>
          ))}
        </div>
      </div>

      {/* Table or Empty State */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.common.loading}</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <div className="h-11 w-11 rounded-lg bg-slate-100 text-[#102B46] flex items-center justify-center mx-auto mb-3">
                <Building2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-[#102B46]">
                {departments.length === 0 ? t.departments.emptyTitle : t.common.noResults}
              </h2>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {t.departments.emptyDesc}
              </p>
              {canManage && departments.length === 0 && (
                <Button variant="accent" className="mt-5" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t.departments.addBtn}
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/60">
                    <th className="py-3 px-5 text-start font-medium">{t.dashboard.deptColName}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.dashboard.deptColCode}</th>
                    <th className="py-3 px-4 text-end font-medium">{t.dashboard.deptColTarget}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.dashboard.deptColManager}</th>
                    <th className="py-3 px-4 text-start font-medium">{t.common.status}</th>
                    {canManage && (
                      <th className="py-3 px-5 text-end font-medium">{t.common.actions}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((dept) => (
                    <tr key={dept.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#102B46]">
                          {locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name}
                        </p>
                        {dept.nameAr && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            {locale === 'ar' ? dept.name : dept.nameAr}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700">{dept.code}</td>
                      <td className="py-3.5 px-4 text-end tabular-nums text-slate-700">
                        {dept.headcountTarget}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{dept.managerName || '—'}</td>
                      <td className="py-3.5 px-4 text-xs font-medium">
                        <span
                          className={
                            dept.status === 'active' ? 'text-[#168B74]' : 'text-slate-500'
                          }
                        >
                          {dept.status === 'active' ? t.common.active : t.common.archived}
                        </span>
                      </td>
                      {canManage && (
                        <td className="py-3.5 px-5 text-end">
                          {dept.status === 'active' ? (
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(dept)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                {t.common.edit}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-slate-500 hover:text-red-600"
                                onClick={() => void handleArchive(dept)}
                              >
                                <Archive className="h-3.5 w-3.5" />
                                {t.common.archive}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDept ? t.departments.editTitle : t.departments.createTitle}
            </DialogTitle>
            <DialogDescription>{t.departments.dialogDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deptName">{t.departments.nameEn} *</Label>
              <Input
                id="deptName"
                required
                minLength={2}
                maxLength={VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deptNameAr">{t.departments.nameAr}</Label>
              <Input
                id="deptNameAr"
                dir="rtl"
                maxLength={VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="deptCode">{t.departments.code} *</Label>
                <Input
                  id="deptCode"
                  required
                  dir="ltr"
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.MAX_DEPT_CODE_LENGTH}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="OPS-01"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deptHeadcount">{t.departments.headcountTarget} *</Label>
                <Input
                  id="deptHeadcount"
                  type="number"
                  min={0}
                  max={VALIDATION_LIMITS.MAX_HEADCOUNT_TARGET}
                  required
                  value={headcountTarget}
                  onChange={(e) => setHeadcountTarget(e.target.value)}
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 -mt-2">{t.departments.codeHint}</p>

            <div className="space-y-1.5">
              <Label htmlFor="deptManager">{t.departments.managerName}</Label>
              <Input
                id="deptManager"
                maxLength={VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH}
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? t.common.saving : editingDept ? t.common.save : t.common.create}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
