import React, { useState } from 'react';
import { Bot, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { askTalentAdvisorServer } from '@/src/services/talentIntelligenceService';
import type { AdvisorChatMessage, Department } from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface AiTalentAdvisorTabProps {
  departments: Department[];
  selectedDepartmentId: string;
  selectedPeriodLabel: string;
  isDemoMode: boolean;
}

interface TalentAdvisorMessage extends AdvisorChatMessage {
  periodUsed?: string;
  dataSourcesUsed?: string[];
}

export function AiTalentAdvisorTab({
  departments,
  selectedDepartmentId,
  selectedPeriodLabel,
  isDemoMode,
}: AiTalentAdvisorTabProps) {
  const { activeCompany } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [deptFilter, setDeptFilter] = useState(
    selectedDepartmentId === 'all' ? '' : selectedDepartmentId,
  );
  const [periodInput, setPeriodInput] = useState(
    selectedPeriodLabel === 'all' ? '' : selectedPeriodLabel,
  );
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TalentAdvisorMessage[]>([]);

  const activeDepts = departments.filter((d) => d.status === 'active');

  const handleSend = async (preset?: string) => {
    const q = (preset ?? question).trim();
    if (!q || !activeCompany || isDemoMode) return;

    const userMsg: TalentAdvisorMessage = {
      id: `tu_${Date.now()}`,
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!preset) setQuestion('');

    setLoading(true);
    try {
      const res = await askTalentAdvisorServer({
        companyId: activeCompany.id,
        question: q,
        language: locale,
        departmentId: deptFilter || undefined,
        periodLabel: periodInput.trim() || undefined,
        conversationHistory: nextHistory,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ta_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          createdAt: new Date().toISOString(),
          scopeSummary: res.scopeSummary,
          fairnessNotice: res.fairnessNotice,
          periodUsed: res.periodUsed,
          dataSourcesUsed: res.dataSourcesUsed,
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI Talent Advisor failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#168B74]" />
            <h3 className="text-sm font-semibold text-[#102B46]">{t.talentIntel.advisor.title}</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="">{t.talentIntel.filters.allDepartments}</option>
              {activeDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr && d.nameAr ? d.nameAr : d.name}
                </option>
              ))}
            </select>

            <Input
              value={periodInput}
              onChange={(e) => setPeriodInput(e.target.value)}
              placeholder={isAr ? 'الفترة (اختياري)' : 'Period (optional)'}
              className="h-8 w-36 text-xs"
            />
          </div>
        </div>

        <p className="text-xs text-slate-600">{t.talentIntel.advisor.subtitle}</p>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-start gap-2 text-[11px] text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-[#168B74] shrink-0 mt-0.5" />
          <span>{t.talentIntel.advisor.fairnessNotice}</span>
        </div>
      </div>

      {/* Starter Questions */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <p className="text-xs font-semibold text-[#102B46]">{t.talentIntel.advisor.starterTitle}</p>
        <div className="flex flex-wrap gap-2">
          {t.talentIntel.advisor.starterQuestions.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading || isDemoMode}
              onClick={() => void handleSend(prompt)}
              className="text-start text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#102B46] transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="space-y-3 max-h-[440px] overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              {t.talentIntel.advisor.placeholder}
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3.5 text-xs space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-[#102B46] text-white ms-8'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 me-8'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                {msg.role === 'assistant' && (
                  <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[10px]">
                    {msg.scopeSummary && <p className="text-slate-500">{msg.scopeSummary}</p>}
                    {msg.periodUsed && (
                      <p className="text-slate-600">
                        <strong>{t.talentIntel.advisor.periodUsedLabel}:</strong> {msg.periodUsed}
                      </p>
                    )}
                    {msg.dataSourcesUsed && msg.dataSourcesUsed.length > 0 && (
                      <p className="text-slate-600">
                        <strong>{t.talentIntel.advisor.dataSourcesLabel}:</strong>{' '}
                        {msg.dataSourcesUsed.join(' · ')}
                      </p>
                    )}
                    {msg.fairnessNotice && (
                      <p className="text-[#168B74]">{msg.fairnessNotice}</p>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex items-center gap-2 pt-2 border-t border-slate-100"
        >
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.talentIntel.advisor.placeholder}
            disabled={loading || isDemoMode}
            className="text-xs flex-1"
          />
          <Button
            type="submit"
            variant="accent"
            size="sm"
            disabled={loading || !question.trim() || isDemoMode}
            className="text-xs gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? t.talentIntel.advisor.thinking : t.talentIntel.advisor.sendBtn}
          </Button>
        </form>
      </div>
    </div>
  );
}
