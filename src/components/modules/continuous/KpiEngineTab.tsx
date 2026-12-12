import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Gauge,
  Import,
  Plus,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  createKpiMeasurementAssignment,
  reviewKpiMeasurementByManager,
  submitKpiMeasurementResult,
} from '@/src/services/continuousPerformanceService';
import { downloadProtectedStorageFile } from '@/src/services/workforceService';
import { calculateKpiAchievement } from '@/src/utils/continuousPerformance';
import type {
  Employee,
  EmployeeObjective,
  KpiDirection,
  KpiMeasurementRecord,
  KpiMetricType,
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

interface KpiEngineTabProps {
  kpis: KpiMeasurementRecord[];
  objectives: EmployeeObjective[];
  employees: Employee[];
  positions: Position[];
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
}

export function KpiEngineTab({
  kpis,
  objectives,
  employees,
  positions,
  isDemoMode,
  onRefresh,
}: KpiEngineTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );

  const [statusFilter, setStatusFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [recordKpi, setRecordKpi] = useState<KpiMeasurementRecord | null>(null);
  const [saving, setSaving] = useState(false);

  // Create KPI state
  const [employeeId, setEmployeeId] = useState('');
  const [objectiveId, setObjectiveId] = useState('none');
  const [kpiName, setKpiName] = useState('');
  const [metricType, setMetricType] = useState<KpiMetricType>('percentage');
  const [direction, setDirection] = useState<KpiDirection>('higher_is_better');
  const [targetValue, setTargetValue] = useState('95');
  const [unit, setUnit] = useState('%');
  const [measurementPeriod, setMeasurementPeriod] = useState('Q4 2026');
  const [periodEndDate, setPeriodEndDate] = useState('2026-12-31');
  const [dataSource, setDataSource] = useState('');

  // Import Position KPIs state
  const [importEmpId, setImportEmpId] = useState('');
  const [importPeriod, setImportPeriod] = useState('Q4 2026');
  const [importEndDate, setImportEndDate] = useState('2026-12-31');

  // Record Measurement state
  const [actualInput, setActualInput] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [mgrComment, setMgrComment] = useState('');

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const posMap = useMemo(() => new Map(positions.map((p) => [p.id, p])), [positions]);

  const statusLabel = (st: KpiMeasurementRecord['status']) => {
    if (st === 'pending_review') return t.continuousPerf.kpis.statuses.submitted;
    return t.continuousPerf.kpis.statuses[st];
  };

  const filteredKpis = useMemo(() => {
    return kpis.filter((k) => {
      if (statusFilter !== 'all' && k.status !== statusFilter) return false;
      return true;
    });
  }, [kpis, statusFilter]);

  const livePreview = useMemo(() => {
    if (!recordKpi) return null;
    const trimmed = actualInput.trim();
    const num = trimmed === '' ? null : Number(trimmed);
    return calculateKpiAchievement({
      metricType: recordKpi.metricType,
      direction: recordKpi.direction,
      targetValue: recordKpi.targetValue,
      actualValue: num !== null && Number.isFinite(num) ? num : null,
    });
  }, [recordKpi, actualInput]);

  const openCreate = () => {
    setEmployeeId(employees[0]?.id || '');
    setObjectiveId('none');
    setKpiName('');
    setMetricType('percentage');
    setDirection('higher_is_better');
    setTargetValue('95');
    setUnit('%');
    setDataSource('');
    setCreateOpen(true);
  };

  const handleCreateKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const emp = empMap.get(employeeId);
    if (!emp) return;
    const numericTarget = Number(targetValue);
    if (direction === 'higher_is_better' && (!Number.isFinite(numericTarget) || numericTarget <= 0)) {
      toast.error(t.continuousPerf.kpis.zeroTargetBlocked);
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      await createKpiMeasurementAssignment(
        activeCompany.id,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          employee: emp,
          objectiveId: objectiveId !== 'none' ? objectiveId : undefined,
          kpiName,
          metricType,
          direction,
          targetValue: numericTarget,
          actualValue: null,
          unit,
          measurementPeriod,
          periodEndDate,
          dataSource,
        },
      );
      toast.success(t.common.save);
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create KPI target.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportPositionKpis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const emp = empMap.get(importEmpId);
    if (!emp?.positionId) {
      toast.error('Selected employee does not have an assigned Position.');
      return;
    }
    const pos = posMap.get(emp.positionId);
    const posKpis = pos?.kpis || [];
    if (!pos || posKpis.length === 0) {
      toast.error('No Phase 2 Position KPIs defined on this employee position.');
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      let created = 0;
      for (const pk of posKpis) {
        const parsedTarget = parseFloat(String(pk.target).replace(/[^0-9.-]/g, ''));
        const safeTarget = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 100;
        const unitMatch = String(pk.target).replace(/[0-9.\s-]+/g, '').trim() || '%';
        await createKpiMeasurementAssignment(
          activeCompany.id,
          firebaseUser.uid,
          actorName,
          effectiveRole,
          {
            employee: emp,
            positionKpiId: pk.id,
            kpiName: pk.name,
            metricType: unitMatch === '%' ? 'percentage' : 'numeric',
            direction: 'higher_is_better',
            targetValue: safeTarget,
            actualValue: null,
            unit: unitMatch,
            measurementPeriod: importPeriod,
            periodEndDate: importEndDate,
            dataSource: `Position KPI (${pos.title})`,
          },
        );
        created += 1;
      }
      toast.success(`Imported ${created} position KPI target(s).`);
      setImportOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to import position KPIs.');
    } finally {
      setSaving(false);
    }
  };

  const openRecordModal = (rec: KpiMeasurementRecord) => {
    setRecordKpi(rec);
    setActualInput(rec.actualValue !== null && rec.actualValue !== undefined ? String(rec.actualValue) : '');
    setEvidenceNotes(rec.evidenceNotes || '');
    setEvidenceFile(null);
    setMgrComment(rec.managerComment || '');
  };

  const handleSubmitMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || !recordKpi || isDemoMode) return;
    if (evidenceFile && evidenceFile.size > 8 * 1024 * 1024) {
      toast.error(t.employees.docSizeError);
      return;
    }
    const trimmed = actualInput.trim();
    const numericActual = trimmed === '' ? null : Number(trimmed);
    if (trimmed !== '' && !Number.isFinite(numericActual)) {
      toast.error('Enter a valid numeric KPI measurement.');
      return;
    }

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'User';
      await submitKpiMeasurementResult(
        activeCompany.id,
        recordKpi,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        {
          actualValue: numericActual,
          evidenceNotes,
          evidenceFile,
        },
      );
      toast.success(t.common.save);
      setRecordKpi(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit KPI measurement.');
    } finally {
      setSaving(false);
    }
  };

  const handleManagerReview = async (decision: 'approved' | 'invalid') => {
    if (!activeCompany || !firebaseUser || !recordKpi || isDemoMode) return;
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      await reviewKpiMeasurementByManager(
        activeCompany.id,
        recordKpi,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        decision,
        mgrComment,
      );
      toast.success(t.common.save);
      setRecordKpi(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update KPI review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <span>{t.continuousPerf.kpis.excludedNotice}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-52 text-xs bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.continuousPerf.filters.allStatuses}</SelectItem>
            <SelectItem value="pending_measurement">
              {t.continuousPerf.kpis.statuses.pending_measurement}
            </SelectItem>
            <SelectItem value="pending_review">{t.continuousPerf.kpis.statuses.submitted}</SelectItem>
            <SelectItem value="approved">{t.continuousPerf.kpis.statuses.approved}</SelectItem>
            <SelectItem value="invalid">{t.continuousPerf.kpis.statuses.invalid}</SelectItem>
          </SelectContent>
        </Select>

        {canManage && !isDemoMode && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setImportEmpId(employees[0]?.id || '');
                setImportOpen(true);
              }}
              className="gap-1.5 text-xs bg-white"
            >
              <Import className="h-3.5 w-3.5 text-[#168B74]" />
              {t.continuousPerf.kpis.syncFromPositionBtn}
            </Button>
            <Button
              type="button"
              onClick={openCreate}
              className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              {t.continuousPerf.kpis.createBtn}
            </Button>
          </div>
        )}
      </div>

      {filteredKpis.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-10 text-center space-y-2">
            <Gauge className="h-9 w-9 text-[#168B74] mx-auto" />
            <p className="text-xs text-slate-500">{t.continuousPerf.kpis.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                  <th className="p-3 font-semibold text-start">{t.continuousPerf.kpis.kpiName}</th>
                  <th className="p-3 font-semibold text-start">{t.continuousPerf.kpis.employeeLabel}</th>
                  <th className="p-3 font-semibold text-start">{t.continuousPerf.kpis.periodLabel}</th>
                  <th className="p-3 font-semibold text-start">{t.continuousPerf.kpis.direction}</th>
                  <th className="p-3 font-semibold text-end">{t.continuousPerf.kpis.targetValue}</th>
                  <th className="p-3 font-semibold text-end">{t.continuousPerf.kpis.actualValue}</th>
                  <th className="p-3 font-semibold text-end">{t.continuousPerf.kpis.achievement}</th>
                  <th className="p-3 font-semibold text-start">{t.continuousPerf.objectives.status}</th>
                  <th className="p-3 font-semibold text-end" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredKpis.map((k) => {
                  const emp = empMap.get(k.employeeId);
                  const canEditKpi =
                    !isDemoMode &&
                    k.status !== 'approved' &&
                    (canManage || k.linkedEmployeeUserId === firebaseUser?.uid);

                  return (
                    <tr key={k.id} className="hover:bg-slate-50/50">
                      <td className="p-3">
                        <p className="font-semibold text-[#102B46]">
                          {isAr ? k.kpiNameAr || k.kpiName : k.kpiName}
                        </p>
                        <span className="text-[11px] text-slate-500">
                          {t.continuousPerf.kpis.metricTypes[k.metricType]}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700">
                        {emp ? (isAr ? emp.fullNameAr || emp.fullName : emp.fullName) : k.responsibleEmployeeName || '—'}
                      </td>
                      <td className="p-3 tabular-nums text-slate-600">
                        {k.measurementPeriod}
                        <span className="block text-[10px] text-slate-400">{k.periodEndDate}</span>
                      </td>
                      <td className="p-3 text-slate-600">
                        {t.continuousPerf.kpis.directions[k.direction]}
                      </td>
                      <td className="p-3 text-end tabular-nums font-medium text-[#102B46]">
                        {k.targetValue} {k.unit}
                      </td>
                      <td className="p-3 text-end tabular-nums">
                        {typeof k.actualValue === 'number' ? `${k.actualValue} ${k.unit}` : '—'}
                      </td>
                      <td className="p-3 text-end tabular-nums font-bold">
                        {k.calculationValid && typeof k.achievementPercent === 'number' ? (
                          <span className="text-[#168B74]">{k.achievementPercent}%</span>
                        ) : (
                          <span className="text-slate-400">Excluded</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                            k.status === 'approved'
                              ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                              : k.status === 'invalid'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {statusLabel(k.status)}
                        </span>
                      </td>
                      <td className="p-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {k.evidenceStoragePath && activeCompany && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                void downloadProtectedStorageFile(
                                  activeCompany.id,
                                  k.evidenceStoragePath!,
                                  k.evidenceFileName || 'kpi_evidence',
                                )
                              }
                            >
                              <Download className="h-3.5 w-3.5 text-slate-600" />
                            </Button>
                          )}
                          {canEditKpi && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openRecordModal(k)}
                              className="h-7 text-xs"
                            >
                              {t.continuousPerf.kpis.recordBtn}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Create KPI Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.continuousPerf.kpis.createTitle}</DialogTitle>
            <DialogDescription>{t.continuousPerf.kpis.excludedNotice}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateKpi} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.continuousPerf.kpis.employeeLabel}</Label>
                <Select value={employeeId} onValueChange={setEmployeeId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employees
                      .filter((e) => e.status === 'active')
                      .map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {isAr ? e.fullNameAr || e.fullName : e.fullName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.kpis.objectiveLabel}</Label>
                <Select value={objectiveId} onValueChange={setObjectiveId}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {objectives.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {isAr ? o.titleAr || o.title : o.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.kpis.kpiName}</Label>
                <Input value={kpiName} onChange={(e) => setKpiName(e.target.value)} required className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.kpis.metricType}</Label>
                <Select value={metricType} onValueChange={(v) => setMetricType(v as KpiMetricType)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      [
                        'numeric',
                        'percentage',
                        'currency',
                        'quantity',
                        'time',
                        'quality_compliance',
                        'qualitative',
                      ] as KpiMetricType[]
                    ).map((m) => (
                      <SelectItem key={m} value={m}>
                        {t.continuousPerf.kpis.metricTypes[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.kpis.direction}</Label>
                <Select value={direction} onValueChange={(v) => setDirection(v as KpiDirection)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="higher_is_better">
                      {t.continuousPerf.kpis.directions.higher_is_better}
                    </SelectItem>
                    <SelectItem value="lower_is_better">
                      {t.continuousPerf.kpis.directions.lower_is_better}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t.continuousPerf.kpis.targetValue}</Label>
                  <Input
                    type="number"
                    step="any"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    required
                    className="mt-1 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <Label className="text-xs">{t.continuousPerf.kpis.unit}</Label>
                  <Input value={unit} onChange={(e) => setUnit(e.target.value)} required className="mt-1 text-xs" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t.continuousPerf.kpis.periodLabel}</Label>
                  <Input
                    value={measurementPeriod}
                    onChange={(e) => setMeasurementPeriod(e.target.value)}
                    required
                    className="mt-1 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs">{t.continuousPerf.objectives.dueDate}</Label>
                  <Input
                    type="date"
                    value={periodEndDate}
                    onChange={(e) => setPeriodEndDate(e.target.value)}
                    required
                    className="mt-1 text-xs"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">{t.continuousPerf.kpis.evidenceSummary}</Label>
                <Input value={dataSource} onChange={(e) => setDataSource(e.target.value)} className="mt-1 text-xs" />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#102B46] hover:bg-[#102B46]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.kpis.createBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Import Position KPIs Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {t.continuousPerf.kpis.syncFromPositionBtn}
            </DialogTitle>
            <DialogDescription>
              Automatically create measurement targets from the employee&apos;s Phase 2 Position KPIs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleImportPositionKpis} className="space-y-3">
            <div>
              <Label className="text-xs">{t.continuousPerf.kpis.employeeLabel}</Label>
              <Select value={importEmpId} onValueChange={setImportEmpId}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {employees
                    .filter((e) => e.status === 'active' && e.positionId)
                    .map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {isAr ? e.fullNameAr || e.fullName : e.fullName}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">{t.continuousPerf.kpis.periodLabel}</Label>
                <Input value={importPeriod} onChange={(e) => setImportPeriod(e.target.value)} required className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.dueDate}</Label>
                <Input type="date" value={importEndDate} onChange={(e) => setImportEndDate(e.target.value)} required className="mt-1 text-xs" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#168B74] hover:bg-[#168B74]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.kpis.syncFromPositionBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Measurement & Review Dialog */}
      <Dialog open={Boolean(recordKpi)} onOpenChange={() => setRecordKpi(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.continuousPerf.kpis.recordTitle}</DialogTitle>
            <DialogDescription>
              {recordKpi?.kpiName} · Target: {recordKpi?.targetValue} {recordKpi?.unit} (
              {recordKpi ? t.continuousPerf.kpis.directions[recordKpi.direction] : ''})
            </DialogDescription>
          </DialogHeader>

          {recordKpi && (
            <div className="space-y-4">
              <form onSubmit={handleSubmitMeasurement} className="space-y-3">
                <div>
                  <Label className="text-xs">
                    {t.continuousPerf.kpis.actualValue} ({recordKpi.unit})
                  </Label>
                  <Input
                    type="number"
                    step="any"
                    value={actualInput}
                    onChange={(e) => setActualInput(e.target.value)}
                    placeholder="Leave blank if pending"
                    className="mt-1 text-xs tabular-nums"
                  />
                </div>

                {livePreview && (
                  <div
                    className={`rounded border px-3 py-2 text-xs ${
                      livePreview.valid
                        ? 'border-[#168B74]/30 bg-[#168B74]/5 text-[#102B46]'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {livePreview.valid ? (
                      <span className="font-semibold tabular-nums">
                        {t.continuousPerf.kpis.achievement}: {livePreview.achievementPercent}%
                      </span>
                    ) : (
                      <span>{livePreview.reason}</span>
                    )}
                  </div>
                )}

                <div>
                  <Label className="text-xs">{t.continuousPerf.kpis.evidenceSummary}</Label>
                  <Input
                    value={evidenceNotes}
                    onChange={(e) => setEvidenceNotes(e.target.value)}
                    className="mt-1 text-xs"
                  />
                </div>

                {recordKpi.objectiveId && (
                  <div>
                    <Label className="text-xs">{t.continuousPerf.tasks.attachFile}</Label>
                    <Input
                      type="file"
                      accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                      onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                      className="mt-1 text-xs"
                    />
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving} className="bg-[#102B46] hover:bg-[#102B46]/90 text-white text-xs">
                    {saving ? t.common.saving : t.continuousPerf.kpis.recordBtn}
                  </Button>
                </div>
              </form>

              {canManage && recordKpi.status !== 'pending_measurement' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                  <Label className="text-xs font-bold text-[#102B46]">
                    {t.continuousPerf.tasks.managerComment}
                  </Label>
                  <Input
                    value={mgrComment}
                    onChange={(e) => setMgrComment(e.target.value)}
                    className="bg-white text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleManagerReview('invalid')}
                      className="gap-1 text-xs border-red-200 text-red-700 bg-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {t.continuousPerf.kpis.markInvalidBtn}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving || !recordKpi.calculationValid}
                      onClick={() => void handleManagerReview('approved')}
                      className="gap-1 text-xs bg-[#168B74] hover:bg-[#168B74]/90 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.continuousPerf.kpis.approveBtn}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
