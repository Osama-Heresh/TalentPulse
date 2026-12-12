import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  GitCompareArrows,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { fetchAiStatus, generateWorkforceBrief } from '@/src/services/aiService';
import {
  JOB_LEVELS,
  ROLES,
  type Branch,
  type Department,
  type Employee,
  type JobLevel,
  type NavModuleId,
  type Position,
  type PositionMatch,
  type WorkforceBrief,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

interface DemoDepartmentRow {
  code: string;
  nameEn: string;
  nameAr: string;
  approved: number;
  active: number;
  lead: string;
  vacancies: number;
}

const DEMO_DEPARTMENTS: DemoDepartmentRow[] = [
  {
    code: 'OPS-01',
    nameEn: 'Operations & Service Delivery',
    nameAr: 'العمليات وتقديم الخدمات',
    approved: 150,
    active: 145,
    lead: 'Tariq Al-Mansoor',
    vacancies: 5,
  },
  {
    code: 'ENG-02',
    nameEn: 'Engineering & Quality Assurance',
    nameAr: 'الهندسة وضمان الجودة',
    approved: 98,
    active: 92,
    lead: 'Nadia Haddad',
    vacancies: 6,
  },
  {
    code: 'FIN-03',
    nameEn: 'Finance, Risk & Compliance',
    nameAr: 'المالية والمخاطر والالتزام',
    approved: 40,
    active: 38,
    lead: 'Karim Farouk',
    vacancies: 2,
  },
  {
    code: 'HRD-04',
    nameEn: 'People Operations & Training',
    nameAr: 'عمليات الموارد البشرية والتدريب',
    approved: 26,
    active: 24,
    lead: 'Sara Al-Qahtani',
    vacancies: 2,
  },
];

const DEMO_BRANCHES = [
  { nameEn: 'Riyadh Headquarters', nameAr: 'المقر الرئيسي - الرياض', code: 'RUH-HQ', active: 168, total: 174 },
  { nameEn: 'Jeddah Regional Hub', nameAr: 'مركز جدة الإقليمي', code: 'JED-01', active: 84, total: 88 },
  { nameEn: 'Dammam Operations Plant', nameAr: 'مجمع عمليات الدمام', code: 'DMM-02', active: 47, total: 50 },
];

const DEMO_POS_DISTRIBUTION: { level: JobLevel; approved: number; occupied: number }[] = [
  { level: 'executive', approved: 6, occupied: 6 },
  { level: 'director', approved: 14, occupied: 13 },
  { level: 'manager', approved: 34, occupied: 31 },
  { level: 'lead', approved: 48, occupied: 45 },
  { level: 'senior', approved: 82, occupied: 78 },
  { level: 'specialist', approved: 95, occupied: 91 },
  { level: 'entry', approved: 35, occupied: 35 },
];

interface ExecutiveDashboardProps {
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  positionMatches: PositionMatch[];
  memberCount: number;
  loadingData: boolean;
  onNavigate: (module: NavModuleId) => void;
}

export function ExecutiveDashboard({
  branches,
  departments,
  positions,
  employees,
  positionMatches,
  memberCount,
  loadingData,
  onNavigate,
}: ExecutiveDashboardProps) {
  const { activeCompany, effectiveRole } = useAuth();
  const { locale, t } = useLocale();
  const [viewMode, setViewMode] = useState<'live' | 'demo'>('live');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');

  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBrief, setAiBrief] = useState<WorkforceBrief | null>(null);

  useEffect(() => {
    let active = true;
    fetchAiStatus()
      .then((data) => {
        if (active && data) setAiStatus(data);
      })
      .catch(() => {
        if (active) setAiStatus({ configured: false, model: 'gemini-4-hydrogen' });
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === 'active'),
    [branches],
  );
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'active'),
    [departments],
  );
  const activePositions = useMemo(
    () => positions.filter((p) => p.approvalStatus !== 'archived'),
    [positions],
  );

  // Filtered Live Slices
  const filteredDepts = useMemo(() => {
    return activeDepts.filter((d) => {
      if (deptFilter !== 'all' && d.id !== deptFilter) return false;
      if (branchFilter !== 'all' && d.branchId !== branchFilter) return false;
      return true;
    });
  }, [activeDepts, deptFilter, branchFilter]);

  const filteredDeptIds = useMemo(
    () => new Set(filteredDepts.map((d) => d.id)),
    [filteredDepts],
  );

  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (branchFilter !== 'all' && e.branchId !== branchFilter) return false;
      if (deptFilter !== 'all' && e.departmentId !== deptFilter) return false;
      return true;
    });
  }, [employees, branchFilter, deptFilter]);

  const filteredPositions = useMemo(() => {
    return activePositions.filter((p) => {
      if (deptFilter !== 'all' && p.departmentId !== deptFilter) return false;
      if (branchFilter !== 'all' && !filteredDeptIds.has(p.departmentId)) return false;
      return true;
    });
  }, [activePositions, deptFilter, branchFilter, filteredDeptIds]);

  const liveMetrics = useMemo(() => {
    const totalEmployees = filteredEmployees.length;
    const activeEmpCount = filteredEmployees.filter((e) => e.status === 'active').length;
    const approvedPositions = filteredPositions.reduce((acc, p) => acc + (p.approvedCount || 0), 0);
    const occupiedPositions = filteredPositions.reduce((acc, p) => {
      const realOccupied = filteredEmployees.filter(
        (e) => e.positionId === p.id && e.status === 'active',
      ).length;
      return acc + Math.max(p.occupiedCount || 0, realOccupied);
    }, 0);
    const vacantPositions = Math.max(0, approvedPositions - occupiedPositions);

    const pendingMatches = positionMatches.filter((m) => m.reviewStatus === 'pending').length;
    const approvedMatches = positionMatches.filter((m) => m.reviewStatus === 'approved').length;
    const avgMatchScore =
      positionMatches.length > 0
        ? Math.round(
            positionMatches.reduce((acc, m) => acc + (m.matchScore || 0), 0) /
              positionMatches.length,
          )
        : 0;

    return {
      totalEmployees,
      activeEmpCount,
      branchesCount: branchFilter === 'all' ? activeBranches.length : 1,
      deptsCount: filteredDepts.length,
      approvedPositions,
      occupiedPositions,
      vacantPositions,
      totalMatches: positionMatches.length,
      pendingMatches,
      approvedMatches,
      avgMatchScore,
    };
  }, [
    filteredEmployees,
    filteredPositions,
    filteredDepts.length,
    activeBranches.length,
    branchFilter,
    positionMatches,
  ]);

  const liveBranchBreakdown = useMemo(() => {
    return activeBranches.map((b) => {
      const branchEmps = employees.filter((e) => e.branchId === b.id);
      const activeCount = branchEmps.filter((e) => e.status === 'active').length;
      return {
        id: b.id,
        name: locale === 'ar' && b.nameAr ? b.nameAr : b.name,
        code: b.code,
        active: activeCount,
        total: branchEmps.length,
      };
    });
  }, [activeBranches, employees, locale]);

  const livePositionLevelDist = useMemo(() => {
    return JOB_LEVELS.map((level) => {
      const levelPositions = filteredPositions.filter((p) => p.jobLevel === level);
      const approved = levelPositions.reduce((acc, p) => acc + (p.approvedCount || 0), 0);
      const occupied = levelPositions.reduce((acc, p) => {
        const realOcc = filteredEmployees.filter(
          (e) => e.positionId === p.id && e.status === 'active',
        ).length;
        return acc + Math.max(p.occupiedCount || 0, realOcc);
      }, 0);
      return { level, approved, occupied, vacant: Math.max(0, approved - occupied) };
    }).filter((row) => row.approved > 0 || row.occupied > 0);
  }, [filteredPositions, filteredEmployees]);

  const canRunAiBrief = [
    'super_admin',
    'company_owner',
    'hr_manager',
    'dept_manager',
  ].includes(effectiveRole);

  const handleGenerateBrief = async () => {
    if (!activeCompany || !canRunAiBrief) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const brief = await generateWorkforceBrief({
        companyId: activeCompany.id,
        companyName: activeCompany.name,
        industry: t.industries[activeCompany.industry],
        size: activeCompany.size,
        country: activeCompany.country,
        departmentCount: activeDepts.length,
        locale,
      });
      setAiBrief(brief);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Server AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const isDemo = viewMode === 'demo';
  const showEmptyGuidance =
    !isDemo &&
    !loadingData &&
    activeDepts.length === 0 &&
    employees.length === 0 &&
    activePositions.length === 0;

  return (
    <div className="space-y-6">
      {/* Header & Live/Demo Switch + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>{activeCompany ? t.industries[activeCompany.industry] : t.brand.subtitle}</span>
            <span aria-hidden="true">·</span>
            <span className={isDemo ? 'text-amber-700 font-semibold' : 'text-[#168B74] font-semibold'}>
              {isDemo ? t.common.demoTag : t.common.liveTag}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#102B46] text-balance">{t.dashboard.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.dashboard.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isDemo && (
            <>
              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="w-[175px] bg-white h-9 text-xs">
                  <SelectValue placeholder={t.orgBuilder.branch} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.common.filterAll} ({t.dashboard.wpBranches})</SelectItem>
                  {activeBranches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {locale === 'ar' && b.nameAr ? b.nameAr : b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={deptFilter} onValueChange={setDeptFilter}>
                <SelectTrigger className="w-[185px] bg-white h-9 text-xs">
                  <SelectValue placeholder={t.positions.department} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.common.filterAll} ({t.nav.departments})</SelectItem>
                  {activeDepts.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {locale === 'ar' && d.nameAr ? d.nameAr : d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('live')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'live'
                  ? 'bg-white text-[#102B46] shadow-sm'
                  : 'text-slate-600 hover:text-[#102B46]'
              }`}
            >
              {t.dashboard.modeLive}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('demo')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'demo'
                  ? 'bg-white text-[#102B46] shadow-sm'
                  : 'text-slate-600 hover:text-[#102B46]'
              }`}
            >
              {t.dashboard.modeDemo}
            </button>
          </div>
        </div>
      </div>

      {/* Unambiguous DEMO Warning Banner */}
      {isDemo && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Eye className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900 tracking-wide">
                {t.dashboard.demoBannerTitle}
              </p>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed max-w-3xl">
                {t.dashboard.demoBannerDesc}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode('live')}
            className="border-amber-300 bg-white text-amber-950 hover:bg-amber-100 self-start sm:self-center"
          >
            {t.dashboard.switchToLive}
          </Button>
        </div>
      )}

      {/* 6-Card Workforce Planning KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpTotalEmployees}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {isDemo ? '312' : String(liveMetrics.totalEmployees)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {isDemo
                ? `299 ${t.dashboard.wpActiveEmployees}`
                : `${liveMetrics.activeEmpCount} ${t.dashboard.wpActiveEmployees} · ${memberCount} ${t.dashboard.wpUsersSuffix}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpBranches}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {isDemo ? String(DEMO_BRANCHES.length) : String(liveMetrics.branchesCount)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {isDemo ? `${DEMO_DEPARTMENTS.length} ${t.dashboard.wpUnitsSuffix}` : `${liveMetrics.deptsCount} ${t.dashboard.kpiDepartments}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpApprovedPositions}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {isDemo ? '314' : String(liveMetrics.approvedPositions)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {isDemo ? `24 ${t.dashboard.wpTemplatesSuffix}` : `${filteredPositions.length} ${t.nav['positions-jds']}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpOccupiedPositions}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-[#168B74] tabular-nums">
              {isDemo ? '299' : String(liveMetrics.occupiedPositions)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {isDemo
                ? `95.2% ${t.dashboard.wpFilledSuffix}`
                : liveMetrics.approvedPositions > 0
                ? `${Math.round((liveMetrics.occupiedPositions / liveMetrics.approvedPositions) * 100)}% ${t.dashboard.wpFilledSuffix}`
                : t.dashboard.kpiUnitCompletion}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpVacantPositions}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-amber-700 tabular-nums">
              {isDemo ? '15' : String(liveMetrics.vacantPositions)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{t.positions.vacancies}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
              <span>{t.dashboard.wpAvgMatchScore}</span>
              <span>{isDemo ? t.common.demoTag : t.common.liveTag}</span>
            </div>
            <p className="text-2xl font-bold text-[#102B46] tabular-nums">
              {isDemo ? '87%' : `${liveMetrics.avgMatchScore}%`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {isDemo
                ? `4 ${t.dashboard.wpPendingSuffix}`
                : `${liveMetrics.pendingMatches} ${t.dashboard.wpPendingMatches}`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Live Empty State Guidance */}
      {showEmptyGuidance && (
        <Card className="bg-white">
          <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="h-11 w-11 rounded-lg bg-[#ECFDF8] text-[#168B74] flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#102B46]">
                  {t.dashboard.emptyStateTitle}
                </h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {t.dashboard.emptyStateBody}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button variant="accent" onClick={() => onNavigate('organization-builder')}>
                {t.dashboard.emptyActionDept}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Button>
              <Button variant="outline" onClick={() => setViewMode('demo')}>
                {t.dashboard.emptyActionPreviewDemo}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Headcount by Department + Headcount by Branch + Position Distribution */}
        <div className="xl:col-span-7 space-y-6">
          {/* Headcount by Department */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle>{t.dashboard.wpHeadcountByDept}</CardTitle>
                <CardDescription className="mt-1">
                  {t.dashboard.deptOverviewDesc}
                  {isDemo && ` · ${t.common.demoTag}`}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => onNavigate('organization-builder')}>
                {t.nav['organization-builder']}
              </Button>
            </CardHeader>
            <CardContent>
              {isDemo ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 text-start font-medium">{t.dashboard.deptColName}</th>
                        <th className="py-2.5 text-end font-medium">{t.dashboard.deptColTarget}</th>
                        <th className="py-2.5 text-end font-medium">{t.dashboard.wpActiveEmployees}</th>
                        <th className="py-2.5 text-end font-medium">{t.positions.vacancies}</th>
                        <th className="py-2.5 ps-4 text-start font-medium">{t.dashboard.deptColManager}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {DEMO_DEPARTMENTS.map((row) => {
                        const pct = Math.min(100, Math.round((row.active / row.approved) * 100));
                        return (
                          <tr key={row.code} className="hover:bg-slate-50/70">
                            <td className="py-3 font-medium text-[#102B46]">
                              <div>
                                {locale === 'ar' ? row.nameAr : row.nameEn}
                                <span className="ms-2 text-[11px] font-normal text-amber-700">
                                  {t.common.demoTag}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-32 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full bg-[#168B74]" style={{ width: `${pct}%` }} />
                              </div>
                            </td>
                            <td className="py-3 text-end tabular-nums text-slate-700">{row.approved}</td>
                            <td className="py-3 text-end tabular-nums font-semibold text-[#168B74]">{row.active}</td>
                            <td className="py-3 text-end tabular-nums text-amber-700">{row.vacancies}</td>
                            <td className="py-3 ps-4 text-slate-600 text-xs">{row.lead}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : filteredDepts.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 border-t border-slate-100">
                  {t.departments.emptyTitle}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 text-start font-medium">{t.dashboard.deptColName}</th>
                        <th className="py-2.5 text-end font-medium">{t.dashboard.deptColTarget}</th>
                        <th className="py-2.5 text-end font-medium">{t.dashboard.wpActiveEmployees}</th>
                        <th className="py-2.5 text-end font-medium">{t.positions.vacancies}</th>
                        <th className="py-2.5 ps-4 text-start font-medium">{t.dashboard.deptColManager}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDepts.map((dept) => {
                        const actualActive = Math.max(
                          dept.currentHeadcount || 0,
                          filteredEmployees.filter(
                            (e) => e.departmentId === dept.id && e.status === 'active',
                          ).length,
                        );
                        const deptVacancy = Math.max(0, (dept.headcountTarget || 0) - actualActive);
                        const fillPct =
                          dept.headcountTarget > 0
                            ? Math.min(100, Math.round((actualActive / dept.headcountTarget) * 100))
                            : 0;
                        return (
                          <tr key={dept.id} className="hover:bg-slate-50/70">
                            <td className="py-3 font-medium text-[#102B46]">
                              <div>
                                {locale === 'ar' && dept.nameAr ? dept.nameAr : dept.name}
                                <span className="ms-2 font-mono text-[11px] text-slate-400">
                                  {dept.code}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-32 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full bg-[#168B74]" style={{ width: `${fillPct}%` }} />
                              </div>
                            </td>
                            <td className="py-3 text-end tabular-nums text-slate-700">
                              {dept.headcountTarget}
                            </td>
                            <td className="py-3 text-end tabular-nums font-semibold text-[#168B74]">
                              {actualActive}
                            </td>
                            <td className="py-3 text-end tabular-nums text-amber-700">
                              {deptVacancy}
                            </td>
                            <td className="py-3 ps-4 text-slate-600 text-xs">
                              {dept.managerName || '—'}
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

          {/* Headcount by Branch & Position Distribution */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="h-4 w-4 text-[#168B74]" />
                  {t.dashboard.wpHeadcountByBranch}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isDemo ? (
                  DEMO_BRANCHES.map((br) => {
                    const pct = Math.min(100, Math.round((br.active / 200) * 100));
                    return (
                      <div key={br.code} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#102B46]">
                            {locale === 'ar' ? br.nameAr : br.nameEn}
                          </span>
                          <span className="tabular-nums text-slate-600">
                            {br.active} / {br.total}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#102B46]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                ) : liveBranchBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.orgBuilder.noBranchesTitle}</p>
                ) : (
                  liveBranchBreakdown.map((br) => {
                    const maxEmp = Math.max(1, ...liveBranchBreakdown.map((x) => x.total));
                    const pct = Math.min(100, Math.round((br.total / maxEmp) * 100));
                    return (
                      <div key={br.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#102B46]">{br.name}</span>
                          <span className="tabular-nums text-slate-600">
                            {br.active} {t.dashboard.wpActiveSuffix} · {br.total} {t.dashboard.wpTotalSuffix}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#102B46]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t.dashboard.wpPositionDistribution}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {isDemo ? (
                  DEMO_POS_DISTRIBUTION.map((row) => {
                    const pct = Math.min(100, Math.round((row.occupied / row.approved) * 100));
                    return (
                      <div key={row.level} className="flex items-center justify-between text-xs gap-3">
                        <span className="text-slate-700 w-28 truncate">{t.jobLevels[row.level]}</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#168B74]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums text-slate-600 w-16 text-end">
                          {row.occupied}/{row.approved}
                        </span>
                      </div>
                    );
                  })
                ) : livePositionLevelDist.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.positions.emptyTitle}</p>
                ) : (
                  livePositionLevelDist.map((row) => {
                    const pct =
                      row.approved > 0
                        ? Math.min(100, Math.round((row.occupied / row.approved) * 100))
                        : 0;
                    return (
                      <div key={row.level} className="flex items-center justify-between text-xs gap-3">
                        <span className="text-slate-700 w-28 truncate">{t.jobLevels[row.level]}</span>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#168B74]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums text-slate-600 w-20 text-end">
                          {row.occupied}/{row.approved}
                        </span>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Column: Matching Statistics + AI Workforce Brief + RBAC */}
        <div className="xl:col-span-5 space-y-6">
          {/* AI Employee-to-Position Matching Stats */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <GitCompareArrows className="h-4 w-4 text-[#168B74]" />
                {t.dashboard.wpMatchingStats}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('positions-jds')}>
                {t.common.view}
              </Button>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.dashboard.wpAvgMatchScore}</p>
                <p className="text-xl font-bold text-[#102B46] tabular-nums mt-1">
                  {isDemo ? '87%' : `${liveMetrics.avgMatchScore}%`}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.dashboard.wpPendingMatches}</p>
                <p className="text-xl font-bold text-amber-700 tabular-nums mt-1">
                  {isDemo ? '4' : String(liveMetrics.pendingMatches)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">{t.dashboard.wpApprovedMatches}</p>
                <p className="text-xl font-bold text-[#168B74] tabular-nums mt-1">
                  {isDemo ? '19' : String(liveMetrics.approvedMatches)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Server-side AI Workforce Brief */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#168B74]" />
                    {t.dashboard.aiBriefTitle}
                  </CardTitle>
                  <CardDescription className="mt-1">{t.dashboard.aiBriefDesc}</CardDescription>
                </div>
                {canRunAiBrief && (
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={handleGenerateBrief}
                    disabled={aiLoading || (aiStatus !== null && !aiStatus.configured)}
                  >
                    {aiLoading ? t.dashboard.aiBriefGenerating : t.dashboard.aiBriefGenerate}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {aiStatus && !aiStatus.configured && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{t.dashboard.aiBriefNotConfigured}</span>
                </div>
              )}

              {aiError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiBrief ? (
                <div className="space-y-4 text-sm">
                  <p className="text-slate-700 leading-relaxed">{aiBrief.executiveSummary}</p>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-[#102B46] mb-2">
                      {t.dashboard.aiBriefPriorityKpis}
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600 list-disc ps-4">
                      {aiBrief.priorityKpis?.map((kpi, idx) => (
                        <li key={idx}>{kpi}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-[#102B46] mb-1">
                      {t.dashboard.aiBriefGovernance}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {aiBrief.governanceCadence}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-[#168B74] mb-1">
                      {t.dashboard.aiBriefNextStep}
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {aiBrief.nextStepRecommendation}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">{t.dashboard.aiBriefEmpty}</p>
              )}
            </CardContent>
          </Card>

          {/* RBAC Governance Matrix Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#102B46]" />
                {t.dashboard.rbacCardTitle}
              </CardTitle>
              <CardDescription>{t.dashboard.rbacCardDesc}</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100">
              {ROLES.map((roleKey) => {
                const isCurrent = effectiveRole === roleKey;
                return (
                  <div key={roleKey} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#102B46]">
                        {t.roles[roleKey].label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                        {t.roles[roleKey].scope}
                      </p>
                    </div>
                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-[#168B74] whitespace-nowrap shrink-0">
                        {t.dashboard.currentAccess}
                      </span>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
