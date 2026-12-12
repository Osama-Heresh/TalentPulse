import React, { useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  FileBarChart2,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  askHrCopilotServer,
  executeConfirmedCopilotActionServer,
} from '@/src/services/automationService';
import type {
  AdvisorChatMessage,
  BriefingCadence,
  CopilotResponsePayload,
  CopilotSuggestedAction,
  Department,
  NavModuleId,
} from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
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

interface AiHrCopilotModuleProps {
  departments: Department[];
  onNavigateToModule: (moduleId: NavModuleId) => void;
  onOpenBriefingDraft?: (draft: { cadence: BriefingCadence; title: string; narrative: string }) => void;
  onRefresh: () => void | Promise<void>;
}

interface CopilotThreadMessage extends AdvisorChatMessage {
  payload?: CopilotResponsePayload;
}

export function AiHrCopilotModule({
  departments,
  onNavigateToModule,
  onOpenBriefingDraft,
  onRefresh,
}: AiHrCopilotModuleProps) {
  const { activeCompany, effectiveRole, activeMember } = useAuth();
  const { locale, t } = useLocale();
  const isAr = locale === 'ar';

  const isEmployee = effectiveRole === 'employee';
  const isDeptManager = effectiveRole === 'dept_manager';
  const activeDepts = useMemo(() => {
    const base = departments.filter((d) => d.status === 'active');
    if (isDeptManager && activeMember?.departmentId) {
      return base.filter((d) => d.id === activeMember.departmentId);
    }
    return base;
  }, [departments, isDeptManager, activeMember]);

  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<CopilotThreadMessage[]>([]);
  const [executedActionIds, setExecutedActionIds] = useState<Set<string>>(new Set());

  // Confirmation modal state
  const [pendingAction, setPendingAction] = useState<CopilotSuggestedAction | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [executing, setExecuting] = useState(false);

  const starterPrompts = isEmployee
    ? t.copilot.starterEmployeeQuestions
    : t.copilot.starterLeadershipQuestions;

  const handleAsk = async (preset?: string) => {
    const q = (preset ?? question).trim();
    if (!q || !activeCompany) return;

    const userMsg: CopilotThreadMessage = {
      id: `cp_u_${Date.now()}`,
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!preset) setQuestion('');

    setLoading(true);
    try {
      const res = await askHrCopilotServer({
        companyId: activeCompany.id,
        question: q,
        language: locale,
        departmentId: isEmployee ? 'all' : selectedDeptId,
        conversationHistory: nextHistory.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `cp_a_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          createdAt: new Date().toISOString(),
          scopeSummary: res.scopeSummary,
          fairnessNotice: res.governanceNotice,
          payload: res,
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI HR Copilot request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmExecute = async () => {
    if (!activeCompany || !pendingAction) return;
    setExecuting(true);
    try {
      const result = await executeConfirmedCopilotActionServer({
        companyId: activeCompany.id,
        action: pendingAction,
        note: actionNote.trim(),
      });
      setExecutedActionIds((prev) => new Set(prev).add(pendingAction.actionId));
      toast.success(result.message || t.copilot.actionSuccessToast);
      setPendingAction(null);
      setActionNote('');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to execute confirmed action.');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Role-Scoped Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-[#168B74]" />
            <h1 className="text-2xl font-bold text-[#102B46]">{t.copilot.title}</h1>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">{t.copilot.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isEmployee && (
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#102B46]"
              aria-label={t.copilot.scopeDepartmentLabel}
            >
              {!isDeptManager && <option value="all">{t.copilot.allDepartmentsOption}</option>}
              {activeDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr && d.nameAr ? d.nameAr : d.name}
                </option>
              ))}
            </select>
          )}

          {messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMessages([])}
              className="whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.copilot.clearChat}
            </Button>
          )}
        </div>
      </div>

      {/* Governance Guardrail Notice */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-3">
        <ShieldCheck className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-slate-600">
          <p className="font-medium text-[#102B46]">{t.copilot.governanceNotice}</p>
          <p className="text-[11px] text-slate-500">
            {t.copilot.liveModeNotice} · {t.roles[effectiveRole].label}
          </p>
        </div>
      </div>

      {/* Starter Prompt Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#102B46]">
          {isEmployee ? t.copilot.starterEmployeeTitle : t.copilot.starterTitle}
        </p>
        <div className="flex flex-wrap gap-2">
          {starterPrompts.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading}
              onClick={() => void handleAsk(prompt)}
              className="text-start text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#102B46] transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Workspace */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="space-y-4 max-h-[540px] overflow-y-auto pe-1">
          {messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {t.copilot.placeholder}
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div
                    key={msg.id}
                    className="ms-auto max-w-2xl rounded-xl bg-[#102B46] text-white px-4 py-3 text-xs leading-relaxed"
                  >
                    {msg.content}
                  </div>
                );
              }

              const p = msg.payload;
              return (
                <div
                  key={msg.id}
                  className="me-auto max-w-4xl rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4 text-xs text-slate-800"
                >
                  <p className="text-sm font-medium text-[#102B46] leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>

                  {p && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {p.facts.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                          <p className="font-semibold text-[#102B46]">{t.copilot.factsTitle}</p>
                          <ul className="space-y-1 text-slate-600 list-disc ps-4">
                            {p.facts.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {p.analysis.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                          <p className="font-semibold text-[#102B46]">{t.copilot.analysisTitle}</p>
                          <ul className="space-y-1 text-slate-600 list-disc ps-4">
                            {p.analysis.map((a, i) => (
                              <li key={i}>{a}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {p.recommendations.length > 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                          <p className="font-semibold text-[#168B74]">
                            {t.copilot.recommendationsTitle}
                          </p>
                          <ul className="space-y-1 text-slate-600 list-disc ps-4">
                            {p.recommendations.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Draft Management Briefing Shortcut */}
                  {p?.draftBriefing && !isEmployee && onOpenBriefingDraft && (
                    <div className="rounded-lg border border-emerald-200 bg-[#ECFDF8]/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#102B46]">{p.draftBriefing.title}</p>
                        <p className="text-[11px] text-slate-600 line-clamp-2">
                          {p.draftBriefing.narrative}
                        </p>
                      </div>
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => onOpenBriefingDraft(p.draftBriefing!)}
                        className="whitespace-nowrap shrink-0"
                      >
                        <FileBarChart2 className="h-3.5 w-3.5" />
                        {t.copilot.openDraftBriefingBtn}
                      </Button>
                    </div>
                  )}

                  {/* Suggested Actions (Human-in-the-Loop Confirmation Required) */}
                  {p && p.suggestedActions.length > 0 && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
                      <div>
                        <p className="font-semibold text-[#102B46]">
                          {t.copilot.suggestedActionsTitle}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {t.copilot.suggestedActionsHint}
                        </p>
                      </div>
                      <div className="space-y-2">
                        {p.suggestedActions.map((act) => {
                          const isDone = executedActionIds.has(act.actionId);
                          return (
                            <div
                              key={act.actionId}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5"
                            >
                              <div className="space-y-0.5">
                                <p className="font-semibold text-[#102B46]">
                                  {isAr ? act.titleAr : act.title}
                                </p>
                                <p className="text-[11px] text-slate-600">
                                  {isAr ? act.descriptionAr : act.description}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {t.copilot.targetRecordLabel}: {act.targetRecordLabel} ·{' '}
                                  {t.copilot.recipientLabel}: {act.recipientLabel}
                                </p>
                              </div>

                              {isDone ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#168B74] whitespace-nowrap shrink-0">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {t.copilot.actionExecutedLabel}
                                </span>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setPendingAction(act);
                                    setActionNote('');
                                  }}
                                  className="whitespace-nowrap shrink-0"
                                >
                                  {t.copilot.reviewAndConfirmBtn}
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Related Module Deep Links */}
                  {p && p.moduleReferences.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-500">
                        {t.copilot.relatedModulesLabel}:
                      </span>
                      {p.moduleReferences.map((mod) => (
                        <Button
                          key={mod.moduleId}
                          variant="outline"
                          size="sm"
                          onClick={() => onNavigateToModule(mod.moduleId)}
                          className="h-7 px-2.5 text-[11px] whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {isAr ? mod.labelAr : mod.label}
                        </Button>
                      ))}
                    </div>
                  )}

                  {/* Period, Sources & Governance Footer */}
                  {p && (
                    <div className="pt-2 border-t border-slate-200 space-y-1 text-[11px] text-slate-500">
                      <p>
                        <strong className="text-[#102B46]">{t.copilot.scopeLabel}:</strong>{' '}
                        {p.scopeSummary} ·{' '}
                        <strong className="text-[#102B46]">{t.copilot.periodLabel}:</strong>{' '}
                        {p.periodUsed}
                      </p>
                      <p>
                        <strong className="text-[#102B46]">{t.copilot.sourcesLabel}:</strong>{' '}
                        {p.dataSourcesUsed.join(' · ')}
                      </p>
                      <p className="text-[#168B74]">{p.governanceNotice}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk();
          }}
          className="flex items-center gap-2 pt-3 border-t border-slate-100"
        >
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.copilot.placeholder}
            disabled={loading}
            className="text-xs flex-1"
          />
          <Button
            type="submit"
            variant="accent"
            size="sm"
            disabled={loading || !question.trim()}
            className="whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? t.copilot.thinking : t.copilot.sendBtn}
          </Button>
        </form>
      </div>

      {/* Explicit Human Confirmation Dialog */}
      <Dialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.copilot.confirmModalTitle}</DialogTitle>
            <DialogDescription>{t.copilot.confirmModalDesc}</DialogDescription>
          </DialogHeader>

          {pendingAction && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                <p className="font-semibold text-[#102B46]">
                  {isAr ? pendingAction.titleAr : pendingAction.title}
                </p>
                <p className="text-slate-600">
                  {isAr ? pendingAction.descriptionAr : pendingAction.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3">
                <div>
                  <span className="text-slate-500">{t.copilot.targetRecordLabel}:</span>
                  <p className="font-medium text-[#102B46] mt-0.5">
                    {pendingAction.targetRecordLabel}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">{t.copilot.recipientLabel}:</span>
                  <p className="font-medium text-[#102B46] mt-0.5">
                    {pendingAction.recipientLabel}
                  </p>
                </div>
              </div>

              <div>
                <Label className="text-xs">{t.copilot.optionalNoteLabel}</Label>
                <Input
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder={t.inbox.commentPlaceholder}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPendingAction(null)}
              className="whitespace-nowrap shrink-0"
            >
              {t.common.cancel}
            </Button>
            <Button
              variant="accent"
              size="sm"
              disabled={executing}
              onClick={() => void handleConfirmExecute()}
              className="whitespace-nowrap shrink-0"
            >
              {executing ? t.copilot.executingBtn : t.copilot.confirmExecuteBtn}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
