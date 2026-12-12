import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, MessageSquareText, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  acknowledgeCheckInByEmployee,
  createManagerCheckIn,
} from '@/src/services/continuousPerformanceService';
import type {
  CheckInFrequency,
  Employee,
  EmployeeObjective,
  ManagerCheckIn,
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

interface CheckInsTabProps {
  checkIns: ManagerCheckIn[];
  objectives: EmployeeObjective[];
  employees: Employee[];
  isDemoMode: boolean;
  onRefresh: () => Promise<void>;
}

export function CheckInsTab({
  checkIns,
  objectives,
  employees,
  isDemoMode,
  onRefresh,
}: CheckInsTabProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const canManage = ['super_admin', 'company_owner', 'hr_manager', 'dept_manager', 'supervisor'].includes(
    effectiveRole,
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [ackTarget, setAckTarget] = useState<ManagerCheckIn | null>(null);
  const [ackNote, setAckNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Create form
  const [employeeId, setEmployeeId] = useState('');
  const [frequency, setFrequency] = useState<CheckInFrequency>('monthly');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'scheduled' | 'completed'>('completed');
  const [selectedObjIds, setSelectedObjIds] = useState<string[]>([]);
  const [progressSummary, setProgressSummary] = useState('');
  const [challenges, setChallenges] = useState('');
  const [managerFeedback, setManagerFeedback] = useState('');
  const [obstacles, setObstacles] = useState('');
  const [correctiveActions, setCorrectiveActions] = useState('');
  const [developmentNeeds, setDevelopmentNeeds] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const objMap = useMemo(() => new Map(objectives.map((o) => [o.id, o])), [objectives]);

  const openCreate = () => {
    setEmployeeId(employees[0]?.id || '');
    setFrequency('monthly');
    setScheduledDate(new Date().toISOString().slice(0, 10));
    setStatus('completed');
    setSelectedObjIds([]);
    setProgressSummary('');
    setChallenges('');
    setManagerFeedback('');
    setObstacles('');
    setCorrectiveActions('');
    setDevelopmentNeeds('');
    setNextFollowUpDate('');
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || isDemoMode) return;
    const emp = empMap.get(employeeId);
    if (!emp) return;

    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Manager';
      await createManagerCheckIn(activeCompany.id, firebaseUser.uid, actorName, effectiveRole, {
        employee: emp,
        frequency,
        scheduledDate,
        conductedDate: status === 'completed' ? scheduledDate : undefined,
        status,
        objectiveIds: selectedObjIds,
        progressSummary,
        challenges,
        managerFeedback,
        obstacles,
        correctiveActions,
        developmentNeeds,
        nextFollowUpDate: nextFollowUpDate || undefined,
      });
      toast.success(t.common.save);
      setCreateOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save check-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleAcknowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !firebaseUser || !ackTarget || isDemoMode) return;
    setSaving(true);
    try {
      const actorName = activeMember?.displayName || firebaseUser.displayName || 'Employee';
      await acknowledgeCheckInByEmployee(
        activeCompany.id,
        ackTarget,
        firebaseUser.uid,
        actorName,
        effectiveRole,
        ackNote,
      );
      toast.success(t.continuousPerf.checkIns.acknowledgedBadge);
      setAckTarget(null);
      setAckNote('');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to acknowledge check-in.');
    } finally {
      setSaving(false);
    }
  };

  const statusLabel = (st: ManagerCheckIn['status']) => {
    if (st === 'cancelled') return t.continuousPerf.objectives.statuses.cancelled;
    return t.continuousPerf.checkIns.statuses[st];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[#102B46]">{t.continuousPerf.tabs.checkIns}</h3>
        {canManage && !isDemoMode && (
          <Button
            type="button"
            onClick={openCreate}
            className="bg-[#102B46] hover:bg-[#102B46]/90 text-white gap-1.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            {t.continuousPerf.checkIns.createBtn}
          </Button>
        )}
      </div>

      {checkIns.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-10 text-center space-y-2">
            <MessageSquareText className="h-9 w-9 text-[#168B74] mx-auto" />
            <p className="text-xs text-slate-500">{t.continuousPerf.checkIns.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {checkIns.map((ci) => {
            const emp = empMap.get(ci.employeeId);
            const canAcknowledge =
              !isDemoMode &&
              firebaseUser?.uid === ci.linkedEmployeeUserId &&
              ci.status !== 'acknowledged' &&
              ci.status !== 'cancelled';

            return (
              <Card key={ci.id} className="border-slate-200 bg-white">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[#102B46]">
                        {emp ? (isAr ? emp.fullNameAr || emp.fullName : emp.fullName) : ci.employeeId}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {t.continuousPerf.checkIns.cadences[ci.frequency]} · {ci.scheduledDate} ·{' '}
                        {ci.managerName}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border shrink-0 ${
                        ci.status === 'acknowledged'
                          ? 'bg-[#168B74]/10 text-[#168B74] border-[#168B74]/30'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {statusLabel(ci.status)}
                    </span>
                  </div>

                  {ci.objectiveIds && ci.objectiveIds.length > 0 && (
                    <div className="text-[11px] text-slate-600">
                      <span className="font-semibold text-[#102B46]">
                        {t.continuousPerf.checkIns.linkedObjectives}:
                      </span>{' '}
                      {ci.objectiveIds
                        .map((id) => objMap.get(id)?.title || id)
                        .join(', ')}
                    </div>
                  )}

                  {ci.progressSummary && (
                    <div className="text-xs">
                      <span className="font-semibold text-[#102B46] block">
                        {t.continuousPerf.checkIns.progressSummary}
                      </span>
                      <p className="text-slate-600 mt-0.5">{ci.progressSummary}</p>
                    </div>
                  )}

                  {ci.managerFeedback && (
                    <div className="text-xs">
                      <span className="font-semibold text-[#102B46] block">
                        {t.continuousPerf.checkIns.managerFeedback}
                      </span>
                      <p className="text-slate-600 mt-0.5">{ci.managerFeedback}</p>
                    </div>
                  )}

                  {(ci.correctiveActions || ci.developmentNeeds || ci.obstacles) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      {ci.obstacles && (
                        <div>
                          <span className="text-slate-400 block">{t.continuousPerf.checkIns.obstacles}</span>
                          <span className="text-slate-700">{ci.obstacles}</span>
                        </div>
                      )}
                      {ci.correctiveActions && (
                        <div>
                          <span className="text-slate-400 block">
                            {t.continuousPerf.checkIns.correctiveActions}
                          </span>
                          <span className="text-slate-700">{ci.correctiveActions}</span>
                        </div>
                      )}
                      {ci.developmentNeeds && (
                        <div className="sm:col-span-2">
                          <span className="text-slate-400 block">
                            {t.continuousPerf.checkIns.developmentNeeds}
                          </span>
                          <span className="text-slate-700">{ci.developmentNeeds}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 tabular-nums">
                      {ci.nextFollowUpDate && (
                        <>
                          <CalendarClock className="h-3 w-3 inline me-1" />
                          {t.continuousPerf.checkIns.followUpDate}: {ci.nextFollowUpDate}
                        </>
                      )}
                    </span>

                    {ci.status === 'acknowledged' && (
                      <span className="inline-flex items-center gap-1 text-[#168B74] font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.continuousPerf.checkIns.acknowledgedBadge}
                      </span>
                    )}

                    {canAcknowledge && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setAckTarget(ci);
                          setAckNote('');
                        }}
                        className="bg-[#168B74] hover:bg-[#168B74]/90 text-white text-xs h-7"
                      >
                        {t.continuousPerf.checkIns.acknowledgeBtn}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Check-in Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">{t.continuousPerf.checkIns.createTitle}</DialogTitle>
            <DialogDescription>{t.continuousPerf.subtitle}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.employeeLabel}</Label>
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
                <Label className="text-xs">{t.continuousPerf.checkIns.cadenceLabel}</Label>
                <Select value={frequency} onValueChange={(v) => setFrequency(v as CheckInFrequency)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['weekly', 'monthly', 'quarterly'] as CheckInFrequency[]).map((f) => (
                      <SelectItem key={f} value={f}>
                        {t.continuousPerf.checkIns.cadences[f]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.sessionDate}</Label>
                <Input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  required
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.objectives.status}</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as 'scheduled' | 'completed')}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">{t.continuousPerf.checkIns.statuses.scheduled}</SelectItem>
                    <SelectItem value="completed">{t.continuousPerf.checkIns.statuses.completed}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {objectives.filter((o) => !employeeId || o.employeeId === employeeId).length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs">{t.continuousPerf.checkIns.linkedObjectives}</Label>
                <div className="max-h-28 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 border border-slate-200 rounded p-2">
                  {objectives
                    .filter((o) => !employeeId || o.employeeId === employeeId || o.scope !== 'employee')
                    .map((o) => (
                      <label key={o.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedObjIds.includes(o.id)}
                          onChange={() =>
                            setSelectedObjIds((prev) =>
                              prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id],
                            )
                          }
                        />
                        <span className="truncate">{isAr ? o.titleAr || o.title : o.title}</span>
                      </label>
                    ))}
                </div>
              </div>
            )}

            <div>
              <Label className="text-xs">{t.continuousPerf.checkIns.progressSummary}</Label>
              <textarea
                rows={2}
                value={progressSummary}
                onChange={(e) => setProgressSummary(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs">{t.continuousPerf.checkIns.managerFeedback}</Label>
              <textarea
                rows={2}
                value={managerFeedback}
                onChange={(e) => setManagerFeedback(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.challenges}</Label>
                <Input value={challenges} onChange={(e) => setChallenges(e.target.value)} className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.obstacles}</Label>
                <Input value={obstacles} onChange={(e) => setObstacles(e.target.value)} className="mt-1 text-xs" />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.correctiveActions}</Label>
                <Input
                  value={correctiveActions}
                  onChange={(e) => setCorrectiveActions(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.developmentNeeds}</Label>
                <Input
                  value={developmentNeeds}
                  onChange={(e) => setDevelopmentNeeds(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">{t.continuousPerf.checkIns.followUpDate}</Label>
                <Input
                  type="date"
                  value={nextFollowUpDate}
                  onChange={(e) => setNextFollowUpDate(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#102B46] hover:bg-[#102B46]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.checkIns.createBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Employee Acknowledgment Dialog */}
      <Dialog open={Boolean(ackTarget)} onOpenChange={() => setAckTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#102B46]">
              {t.continuousPerf.checkIns.acknowledgeBtn}
            </DialogTitle>
            <DialogDescription>
              {ackTarget?.scheduledDate} · {ackTarget?.managerName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAcknowledge} className="space-y-3">
            <div>
              <Label className="text-xs">{t.continuousPerf.checkIns.acknowledgeNote}</Label>
              <textarea
                rows={3}
                value={ackNote}
                onChange={(e) => setAckNote(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAckTarget(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#168B74] hover:bg-[#168B74]/90 text-white">
                {saving ? t.common.saving : t.continuousPerf.checkIns.acknowledgeBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
