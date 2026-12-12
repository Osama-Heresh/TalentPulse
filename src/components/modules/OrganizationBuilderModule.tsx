import React, { useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  ChevronDown,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  GitBranch,
  MapPin,
  Network,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { sanitizeDeptCode } from '@/src/services/tenantService';
import {
  createBranch,
  createOrgDepartment,
  updateBranch,
  updateOrgDepartment,
} from '@/src/services/workforceService';
import { exportOrganizationToExcel } from '@/src/utils/excelExport';
import {
  VALIDATION_LIMITS,
  type Branch,
  type Department,
  type Employee,
  type OrgUnitType,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';

interface OrganizationBuilderModuleProps {
  branches: Branch[];
  departments: Department[];
  employees: Employee[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const UNIT_TYPES: OrgUnitType[] = ['department', 'subdepartment', 'org_unit', 'team'];

export function OrganizationBuilderModule({
  branches,
  departments,
  employees,
  loading,
  onRefresh,
}: OrganizationBuilderModuleProps) {
  const { activeCompany, firebaseUser, userProfile, effectiveRole } = useAuth();
  const { locale, dir, t } = useLocale();

  const canManageUnits = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager'].includes(
    effectiveRole,
  );
  const canManageBranches = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);
  const actorName = userProfile?.displayName || firebaseUser?.displayName || 'Manager';

  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [unitTypeFilter, setUnitTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  // Unit dialog state
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [viewDept, setViewDept] = useState<Department | null>(null);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [uName, setUName] = useState('');
  const [uNameAr, setUNameAr] = useState('');
  const [uCode, setUCode] = useState('');
  const [uDesc, setUDesc] = useState('');
  const [uType, setUType] = useState<OrgUnitType>('department');
  const [uParentId, setUParentId] = useState<string>('none');
  const [uBranchId, setUBranchId] = useState<string>('none');
  const [uApproved, setUApproved] = useState('20');
  const [uCurrent, setUCurrent] = useState('0');
  const [uManager, setUManager] = useState('');
  const [uManagerEmpId, setUManagerEmpId] = useState('none');
  const [savingUnit, setSavingUnit] = useState(false);

  // Branch dialog state
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [bName, setBName] = useState('');
  const [bNameAr, setBNameAr] = useState('');
  const [bCode, setBCode] = useState('');
  const [bCountry, setBCountry] = useState(activeCompany?.country || '');
  const [bCity, setBCity] = useState('');
  const [bHq, setBHq] = useState(false);
  const [savingBranch, setSavingBranch] = useState(false);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === 'active'),
    [branches],
  );
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'active'),
    [departments],
  );

  const getEmployeeCountForDept = (dept: Department): number => {
    const counted = employees.filter(
      (e) => e.departmentId === dept.id && e.status === 'active',
    ).length;
    return Math.max(counted, dept.currentHeadcount ?? 0);
  };

  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return departments.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (branchFilter !== 'all' && (d.branchId || '') !== branchFilter) return false;
      if (unitTypeFilter !== 'all' && (d.unitType || 'department') !== unitTypeFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        (d.nameAr || '').toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.managerName || '').toLowerCase().includes(q)
      );
    });
  }, [departments, searchQuery, statusFilter, branchFilter, unitTypeFilter]);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const openCreateUnit = (presetParentId?: string, presetBranchId?: string) => {
    setEditingDept(null);
    setUName('');
    setUNameAr('');
    setUCode('');
    setUDesc('');
    setUType(presetParentId ? 'subdepartment' : 'department');
    setUParentId(presetParentId || 'none');
    setUBranchId(presetBranchId || 'none');
    setUApproved('15');
    setUCurrent('0');
    setUManager('');
    setUManagerEmpId('none');
    setUnitDialogOpen(true);
  };

  const openEditUnit = (dept: Department) => {
    setEditingDept(dept);
    setUName(dept.name);
    setUNameAr(dept.nameAr || '');
    setUCode(dept.code);
    setUDesc(dept.description || '');
    setUType(dept.unitType || 'department');
    setUParentId(dept.parentDepartmentId || 'none');
    setUBranchId(dept.branchId || 'none');
    setUApproved(String(dept.headcountTarget ?? 0));
    setUCurrent(String(dept.currentHeadcount ?? 0));
    setUManager(dept.managerName || '');
    setUManagerEmpId(dept.managerEmployeeId || 'none');
    setUnitDialogOpen(true);
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;
    if (editingDept && uParentId === editingDept.id) {
      toast.error(t.orgBuilder.selfParentError);
      return;
    }
    setSavingUnit(true);
    try {
      const payload = {
        name: uName,
        nameAr: uNameAr,
        code: sanitizeDeptCode(uCode),
        description: uDesc,
        unitType: uType,
        parentDepartmentId: uParentId === 'none' ? '' : uParentId,
        branchId: uBranchId === 'none' ? '' : uBranchId,
        headcountTarget: Math.max(0, Math.round(Number(uApproved) || 0)),
        currentHeadcount: Math.max(0, Math.round(Number(uCurrent) || 0)),
        managerName: uManager,
        managerEmployeeId: uManagerEmpId === 'none' ? '' : uManagerEmpId,
      };
      if (editingDept) {
        await updateOrgDepartment(
          activeCompany.id,
          editingDept.id,
          firebaseUser.uid,
          actorName,
          {
            ...payload,
            status: editingDept.status,
          },
          effectiveRole,
        );
        toast.success(t.departments.updatedToast);
      } else {
        await createOrgDepartment(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          payload,
          effectiveRole,
        );
        toast.success(t.departments.createdToast);
      }
      setUnitDialogOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save unit.');
    } finally {
      setSavingUnit(false);
    }
  };

  const handleArchiveUnit = async (dept: Department) => {
    if (!activeCompany || !firebaseUser) return;
    try {
      await updateOrgDepartment(
        activeCompany.id,
        dept.id,
        firebaseUser.uid,
        actorName,
        {
          name: dept.name,
          nameAr: dept.nameAr,
          code: dept.code,
          description: dept.description,
          unitType: dept.unitType || 'department',
          parentDepartmentId: dept.parentDepartmentId || '',
          branchId: dept.branchId || '',
          headcountTarget: dept.headcountTarget,
          currentHeadcount: dept.currentHeadcount ?? 0,
          managerName: dept.managerName,
          managerEmployeeId: dept.managerEmployeeId || '',
          status: 'archived',
        },
        effectiveRole,
      );
      toast.success(t.departments.archivedToast);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to archive unit.');
    }
  };

  const openCreateBranch = () => {
    setEditingBranch(null);
    setBName('');
    setBNameAr('');
    setBCode('');
    setBCountry(activeCompany?.country || '');
    setBCity('');
    setBHq(branches.length === 0);
    setBranchDialogOpen(true);
  };

  const openEditBranch = (branch: Branch) => {
    setEditingBranch(branch);
    setBName(branch.name);
    setBNameAr(branch.nameAr || '');
    setBCode(branch.code);
    setBCountry(branch.country);
    setBCity(branch.city);
    setBHq(branch.isHeadquarters);
    setBranchDialogOpen(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser) return;
    setSavingBranch(true);
    try {
      if (editingBranch) {
        await updateBranch(
          activeCompany.id,
          editingBranch.id,
          firebaseUser.uid,
          actorName,
          {
            name: bName,
            nameAr: bNameAr,
            code: bCode,
            country: bCountry,
            city: bCity,
            isHeadquarters: bHq,
            status: editingBranch.status,
          },
          effectiveRole,
        );
        toast.success(t.orgBuilder.branchUpdated);
      } else {
        await createBranch(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          {
            name: bName,
            nameAr: bNameAr,
            code: bCode,
            country: bCountry,
            city: bCity,
            isHeadquarters: bHq,
          },
          effectiveRole,
        );
        toast.success(t.orgBuilder.branchCreated);
      }
      setBranchDialogOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save branch.');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleArchiveBranch = async (branch: Branch) => {
    if (!activeCompany || !firebaseUser) return;
    try {
      await updateBranch(
        activeCompany.id,
        branch.id,
        firebaseUser.uid,
        actorName,
        {
          name: branch.name,
          nameAr: branch.nameAr,
          code: branch.code,
          country: branch.country,
          city: branch.city,
          isHeadquarters: branch.isHeadquarters,
          status: 'archived',
        },
        effectiveRole,
      );
      toast.success(t.orgBuilder.branchUpdated);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to archive branch.');
    }
  };

  const handleExport = async () => {
    if (!activeCompany) return;
    try {
      await exportOrganizationToExcel(
        activeCompany.name,
        branches,
        departments,
        employees,
        activeCompany.id,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export blocked by subscription policy.');
    }
  };

  const renderTreeNode = (
    dept: Department,
    depth = 0,
    visited: Set<string> = new Set(),
  ): React.ReactNode => {
    if (visited.has(dept.id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(dept.id);

    const children = activeDepts.filter(
      (d) => (d.parentDepartmentId || '') === dept.id && !nextVisited.has(d.id),
    );
    const isExpanded = expandedNodes[dept.id] ?? true;
    const currentCount = getEmployeeCountForDept(dept);
    const branch = dept.branchId ? branchMap.get(dept.branchId) : undefined;
    const displayName = locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name;

    return (
      <div key={dept.id} className="space-y-1.5">
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 hover:border-slate-300 transition-colors"
          style={{ marginInlineStart: `${Math.min(depth, 4) * 24}px` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {children.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setExpandedNodes((prev) => ({ ...prev, [dept.id]: !isExpanded }))
                }
                className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                )}
              </button>
            ) : (
              <GitBranch className="h-4 w-4 text-[#168B74] shrink-0 ms-1" />
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#102B46]">
                <span className="truncate">{displayName}</span>
                <span className="font-mono text-xs font-normal text-slate-500">{dept.code}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span>{t.unitTypes[dept.unitType || 'department']}</span>
                {dept.managerName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{dept.managerName}</span>
                  </>
                )}
                {branch && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{locale === 'ar' && branch.nameAr ? branch.nameAr : branch.name}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-end text-xs tabular-nums">
              <span className="font-semibold text-[#102B46]">{currentCount}</span>
              <span className="text-slate-400"> / {dept.headcountTarget}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setViewDept(dept)}>
                <Eye className="h-3.5 w-3.5" />
              </Button>
              {canManageUnits && (
                <>
                  <Button variant="ghost" size="sm" onClick={() => openEditUnit(dept)}>
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openCreateUnit(dept.id, dept.branchId)}
                    title={t.orgBuilder.addUnit}
                  >
                    <Plus className="h-3.5 w-3.5 text-[#168B74]" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {isExpanded && children.map((child) => renderTreeNode(child, depth + 1, nextVisited))}
      </div>
    );
  };

  const rootDepartments = activeDepts.filter(
    (d) =>
      !d.parentDepartmentId ||
      !deptMap.has(d.parentDepartmentId) ||
      d.parentDepartmentId === d.id,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.orgBuilder.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.orgBuilder.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" />
            {t.common.exportExcel}
          </Button>
          {canManageBranches && (
            <Button variant="outline" size="sm" onClick={openCreateBranch}>
              <MapPin className="h-4 w-4" />
              {t.orgBuilder.addBranch}
            </Button>
          )}
          {canManageUnits && (
            <Button variant="accent" size="sm" onClick={() => openCreateUnit()}>
              <Plus className="h-4 w-4" />
              {t.orgBuilder.addUnit}
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="hierarchy" dir={dir}>
        <TabsList>
          <TabsTrigger value="hierarchy">{t.orgBuilder.tabHierarchy}</TabsTrigger>
          <TabsTrigger value="units">{t.orgBuilder.tabUnits}</TabsTrigger>
          <TabsTrigger value="branches">{t.orgBuilder.tabBranches}</TabsTrigger>
        </TabsList>

        {/* TAB 1: Visual Organizational Hierarchy */}
        <TabsContent value="hierarchy" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Network className="h-4 w-4 text-[#168B74]" />
                {t.orgBuilder.reportingTree}
              </CardTitle>
              <CardDescription>
                {activeCompany?.name} · {activeBranches.length} {t.dashboard.wpBranches} ·{' '}
                {activeDepts.length} {t.dashboard.kpiDepartments}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <p className="text-sm text-slate-500 py-6 text-center">{t.common.loading}</p>
              ) : rootDepartments.length === 0 ? (
                <div className="py-10 text-center">
                  <Network className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#102B46]">
                    {t.orgBuilder.noHierarchyTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {t.orgBuilder.noHierarchyDesc}
                  </p>
                  {canManageUnits && (
                    <Button variant="accent" size="sm" className="mt-4" onClick={() => openCreateUnit()}>
                      <Plus className="h-4 w-4" />
                      {t.orgBuilder.addUnit}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {rootDepartments.map((root) => renderTreeNode(root, 0))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Units & Departments Table */}
        <TabsContent value="units" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute start-3 top-3" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.common.search}
                className="ps-9 bg-white"
              />
            </div>

            <Select value={unitTypeFilter} onValueChange={setUnitTypeFilter}>
              <SelectTrigger className="w-[180px] bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.filterAll}</SelectItem>
                {UNIT_TYPES.map((ut) => (
                  <SelectItem key={ut} value={ut}>
                    {t.unitTypes[ut]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={branchFilter} onValueChange={setBranchFilter}>
              <SelectTrigger className="w-[180px] bg-white">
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

            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(['active', 'archived', 'all'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-[#102B46] shadow-sm'
                      : 'text-slate-600 hover:text-[#102B46]'
                  }`}
                >
                  {st === 'active'
                    ? t.common.active
                    : st === 'archived'
                      ? t.common.archived
                      : t.common.filterAll}
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              {filteredUnits.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  {t.common.noResults}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                        <th className="py-3 px-4 text-start font-medium">{t.dashboard.deptColName}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.unitType}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.parentUnit}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.branch}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.dashboard.deptColManager}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.orgBuilder.currentHeadcount}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.orgBuilder.approvedHeadcount}</th>
                        <th className="py-3 px-4 text-end font-medium">{t.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUnits.map((d) => {
                        const parent = d.parentDepartmentId ? deptMap.get(d.parentDepartmentId) : undefined;
                        const branch = d.branchId ? branchMap.get(d.branchId) : undefined;
                        return (
                          <tr key={d.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4">
                              <p className="font-medium text-[#102B46]">
                                {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">{d.code}</p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {t.unitTypes[d.unitType || 'department']}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {parent ? (locale === 'ar' && parent.nameAr ? parent.nameAr : parent.name) : '—'}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {branch ? (locale === 'ar' && branch.nameAr ? branch.nameAr : branch.name) : '—'}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">{d.managerName || '—'}</td>
                            <td className="py-3 px-4 text-end tabular-nums text-slate-700">
                              {getEmployeeCountForDept(d)}
                            </td>
                            <td className="py-3 px-4 text-end tabular-nums font-semibold text-[#102B46]">
                              {d.headcountTarget}
                            </td>
                            <td className="py-3 px-4 text-end">
                              <div className="inline-flex items-center gap-1">
                                <Button variant="ghost" size="sm" onClick={() => setViewDept(d)}>
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                                {canManageUnits && d.status === 'active' && (
                                  <>
                                    <Button variant="ghost" size="sm" onClick={() => openEditUnit(d)}>
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-slate-500 hover:text-red-600"
                                      onClick={() => void handleArchiveUnit(d)}
                                    >
                                      <Archive className="h-3.5 w-3.5" />
                                    </Button>
                                  </>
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
        </TabsContent>

        {/* TAB 3: Company Branches */}
        <TabsContent value="branches" className="space-y-4">
          <Card>
            <CardContent className="p-0">
              {branches.length === 0 ? (
                <div className="p-10 text-center">
                  <Building2 className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#102B46]">
                    {t.orgBuilder.noBranchesTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {t.orgBuilder.noBranchesDesc}
                  </p>
                  {canManageBranches && (
                    <Button variant="accent" size="sm" className="mt-4" onClick={openCreateBranch}>
                      <Plus className="h-4 w-4" />
                      {t.orgBuilder.addBranch}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                        <th className="py-3 px-5 text-start font-medium">{t.orgBuilder.branchNameEn}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.branchCode}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.onboarding.country}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.orgBuilder.city}</th>
                        <th className="py-3 px-4 text-start font-medium">{t.common.status}</th>
                        {canManageBranches && (
                          <th className="py-3 px-5 text-end font-medium">{t.common.actions}</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {branches.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/60">
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-[#102B46]">
                              {locale === 'ar' && b.nameAr ? b.nameAr : b.name}
                              {b.isHeadquarters && (
                                <span className="ms-2 text-[11px] font-semibold text-[#168B74]">
                                  HQ
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{b.code}</td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">{b.country}</td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">{b.city}</td>
                          <td className="py-3.5 px-4 text-xs font-medium text-[#168B74]">
                            {b.status === 'active' ? t.common.active : t.common.archived}
                          </td>
                          {canManageBranches && (
                            <td className="py-3.5 px-5 text-end">
                              {b.status === 'active' && (
                                <div className="inline-flex items-center gap-1">
                                  <Button variant="ghost" size="sm" onClick={() => openEditBranch(b)}>
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-slate-500 hover:text-red-600"
                                    onClick={() => void handleArchiveBranch(b)}
                                  >
                                    <Archive className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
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
        </TabsContent>
      </Tabs>

      {/* View Department Details Modal */}
      <Dialog open={Boolean(viewDept)} onOpenChange={(o) => !o && setViewDept(null)}>
        <DialogContent>
          {viewDept && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {locale === 'ar' && viewDept.nameAr ? viewDept.nameAr : viewDept.name}
                </DialogTitle>
                <DialogDescription>
                  {viewDept.code} · {t.unitTypes[viewDept.unitType || 'department']}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                {viewDept.description && (
                  <p className="text-slate-600 leading-relaxed">{viewDept.description}</p>
                )}
                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">{t.dashboard.deptColManager}</span>
                    <span className="font-medium text-[#102B46]">{viewDept.managerName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">{t.orgBuilder.approvedHeadcount}</span>
                    <span className="font-semibold tabular-nums text-[#102B46]">
                      {getEmployeeCountForDept(viewDept)} / {viewDept.headcountTarget}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / Edit Org Unit Dialog */}
      <Dialog open={unitDialogOpen} onOpenChange={setUnitDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingDept ? t.departments.editTitle : t.orgBuilder.addUnit}
            </DialogTitle>
            <DialogDescription>{t.departments.dialogDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveUnit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.departments.nameEn} *</Label>
                <Input
                  required
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH}
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.departments.nameAr}</Label>
                <Input
                  dir="rtl"
                  maxLength={VALIDATION_LIMITS.MAX_DEPT_NAME_LENGTH}
                  value={uNameAr}
                  onChange={(e) => setUNameAr(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.departments.code} *</Label>
                <Input
                  required
                  dir="ltr"
                  minLength={2}
                  maxLength={VALIDATION_LIMITS.MAX_DEPT_CODE_LENGTH}
                  value={uCode}
                  onChange={(e) => setUCode(e.target.value.toUpperCase())}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.unitType}</Label>
                <Select value={uType} onValueChange={(v) => setUType(v as OrgUnitType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIT_TYPES.map((ut) => (
                      <SelectItem key={ut} value={ut}>
                        {t.unitTypes[ut]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.parentUnit}</Label>
                <Select value={uParentId} onValueChange={setUParentId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t.orgBuilder.rootLevel}</SelectItem>
                    {activeDepts
                      .filter((d) => d.id !== editingDept?.id)
                      .map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.branch}</Label>
                <Select value={uBranchId} onValueChange={setUBranchId}>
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
                <Label>{t.orgBuilder.approvedHeadcount} *</Label>
                <Input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={uApproved}
                  onChange={(e) => setUApproved(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.currentHeadcount}</Label>
                <Input
                  type="number"
                  min={0}
                  max={100000}
                  value={uCurrent}
                  onChange={(e) => setUCurrent(e.target.value)}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.managerEmployee}</Label>
                <Select
                  value={uManagerEmpId}
                  onValueChange={(val) => {
                    setUManagerEmpId(val);
                    if (val !== 'none') {
                      const emp = employees.find((item) => item.id === val);
                      if (emp) setUManager(locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {employees
                      .filter((item) => item.status === 'active')
                      .map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {locale === 'ar' && emp.fullNameAr ? emp.fullNameAr : emp.fullName} (
                          {emp.employeeNumber})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t.departments.managerName}</Label>
                <Input
                  maxLength={120}
                  value={uManager}
                  onChange={(e) => setUManager(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t.orgBuilder.description}</Label>
              <Input
                maxLength={VALIDATION_LIMITS.MAX_DEPT_DESC_LENGTH}
                value={uDesc}
                onChange={(e) => setUDesc(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUnitDialogOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={savingUnit}>
                {savingUnit ? t.common.saving : editingDept ? t.common.save : t.common.create}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Branch Dialog */}
      <Dialog open={branchDialogOpen} onOpenChange={setBranchDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.orgBuilder.addBranch}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveBranch} className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t.orgBuilder.branchNameEn} *</Label>
              <Input required minLength={2} maxLength={120} value={bName} onChange={(e) => setBName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t.orgBuilder.branchNameAr}</Label>
              <Input dir="rtl" maxLength={120} value={bNameAr} onChange={(e) => setBNameAr(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.branchCode} *</Label>
                <Input
                  required
                  dir="ltr"
                  minLength={2}
                  maxLength={24}
                  value={bCode}
                  onChange={(e) => setBCode(e.target.value.toUpperCase())}
                  placeholder="HQ-RUH"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t.orgBuilder.city} *</Label>
                <Input required maxLength={80} value={bCity} onChange={(e) => setBCity(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t.onboarding.country} *</Label>
              <Input required maxLength={80} value={bCountry} onChange={(e) => setBCountry(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={bHq}
                onChange={(e) => setBHq(e.target.checked)}
                className="h-4 w-4 accent-[#168B74]"
              />
              {t.orgBuilder.isHq}
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setBranchDialogOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={savingBranch}>
                {savingBranch ? t.common.saving : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
