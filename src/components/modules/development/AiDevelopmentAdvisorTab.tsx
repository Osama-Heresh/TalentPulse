import React, { useState } from 'react';
import { Bot, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { askDevelopmentAdvisorServer } from '@/src/services/learningDevelopmentService';
import type { AdvisorChatMessage, Employee } from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';

interface AiDevelopmentAdvisorTabProps {
  employees: Employee[];
  canManage: boolean;
  isDemoMode: boolean;
}

export function AiDevelopmentAdvisorTab({
  employees,
  canManage,
  isDemoMode,
}: AiDevelopmentAdvisorTabProps) {
  const { activeCompany } = useAuth();
  const { t, locale } = useLocale();
  const isAr = locale === 'ar';

  const [focusEmployeeId, setFocusEmployeeId] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AdvisorChatMessage[]>([]);

  const starterPrompts = canManage
    ? t.learningDev.advisor.starterLeader
    : t.learningDev.advisor.starterEmployee;

  const handleSend = async (overrideText?: string) => {
    const q = (overrideText ?? question).trim();
    if (!q || !activeCompany || isDemoMode) return;

    const userMsg: AdvisorChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setQuestion('');

    setLoading(true);
    try {
      const res = await askDevelopmentAdvisorServer(activeCompany.id, q, locale, {
        employeeId: canManage && focusEmployeeId ? focusEmployeeId : undefined,
        conversationHistory: nextHistory,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          createdAt: new Date().toISOString(),
          scopeSummary: res.scopeSummary,
          fairnessNotice: res.fairnessNotice,
        },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Advisor request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-[#168B74]" />
            <h3 className="text-sm font-semibold text-[#102B46]">
              {t.learningDev.advisor.title}
            </h3>
          </div>
          {canManage && (
            <select
              value={focusEmployeeId}
              onChange={(e) => setFocusEmployeeId(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="">
                {isAr ? 'نطاق الشركة بالكامل' : 'Entire Authorized Company Scope'}
              </option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {isAr && e.fullNameAr ? e.fullNameAr : e.fullName}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="text-xs text-slate-600">{t.learningDev.advisor.subtitle}</p>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center gap-2 text-[11px] text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-[#168B74] shrink-0" />
          <span>
            {canManage
              ? t.learningDev.advisor.scopeLeaderNotice
              : t.learningDev.advisor.scopeEmployeeNotice}
          </span>
        </div>
      </div>

      {/* Starter Prompts */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <p className="text-xs font-semibold text-[#102B46]">
          {t.learningDev.advisor.starterPromptsTitle}
        </p>
        <div className="flex flex-wrap gap-2">
          {starterPrompts.map((prompt, idx) => (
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
        <div className="space-y-3 max-h-[420px] overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              {t.learningDev.advisor.placeholder}
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3.5 text-xs space-y-1.5 ${
                  msg.role === 'user'
                    ? 'bg-[#102B46] text-white ms-8'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 me-8'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                {msg.scopeSummary && (
                  <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/80">
                    {msg.scopeSummary}
                  </p>
                )}
                {msg.fairnessNotice && (
                  <p className="text-[10px] text-[#168B74]">{msg.fairnessNotice}</p>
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
            placeholder={t.learningDev.advisor.placeholder}
            disabled={loading || isDemoMode}
            className="text-xs flex-1"
          />
          <Button
            type="submit"
            variant="accent"
            size="sm"
            disabled={loading || !question.trim() || isDemoMode}
            className="text-xs gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? t.learningDev.advisor.thinking : t.learningDev.advisor.sendBtn}
          </Button>
        </form>
      </div>
    </div>
  );
}
