import React, { useState } from 'react';
import {
  APEX_DEMO_BRANCHES,
  APEX_DEMO_COURSES,
  APEX_DEMO_COMPANY,
  APEX_DEMO_DEPARTMENTS,
  APEX_DEMO_EMPLOYEES,
  APEX_DEMO_EVALUATIONS,
  APEX_DEMO_INTEGRATIONS,
  APEX_DEMO_OBJECTIVES,
  APEX_DEMO_SUCCESSIONS,
  COPILOT_DEMO_QA,
  type DemoEmployee,
  type DemoObjective,
} from '@/src/data/demoDataset';
import { useLocale } from '@/src/contexts/LocaleContext';

interface PublicDemoPortalProps {
  onExitDemo: () => void;
  onReturnHome?: () => void;
}

type DemoTab =
  | 'executive-dashboard'
  | 'org-structure'
  | 'employees'
  | 'evaluations'
  | 'okrs'
  | 'learning'
  | 'talent'
  | 'nine-box'
  | 'copilot'
  | 'analytics'
  | 'strategy'
  | 'integrations'
  | 'saas';

export function PublicDemoPortal({ onExitDemo, onReturnHome }: PublicDemoPortalProps) {
  const { locale, setLocale, dir } = useLocale();
  const isAr = locale === 'ar';

  const [viewMode, setViewMode] = useState<'landing' | 'demo'>('demo');
  const [activeTab, setActiveTab] = useState<DemoTab>('executive-dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('all');
  const [selectedEmployee, setSelectedEmployee] = useState<DemoEmployee | null>(null);
  const [selectedBoxFilter, setSelectedBoxFilter] = useState<number | null>(null);

  // Temporary interactive state
  const [objectivesState, setObjectivesState] = useState<DemoObjective[]>(APEX_DEMO_OBJECTIVES);
  const [forecastGrowth, setForecastGrowth] = useState<number>(10);
  const [forecastAttrition, setForecastAttrition] = useState<number>(5);
  const [forecastProductivity, setForecastProductivity] = useState<number>(4);

  const [copilotQuery, setCopilotQuery] = useState('');
  const [copilotHistory, setCopilotHistory] = useState<
    Array<{ role: 'user' | 'assistant'; text: string }>
  >([
    {
      role: 'assistant',
      text: isAr
        ? 'مرحباً بك في مساعد الموارد البشرية الذكي لـ مجموعة أيبكس الدولية. اختر من الأسئلة المقترحة أو اكتب استفسارك حول القوى العاملة.'
        : 'Welcome to the Apex International Group AI HR Copilot. Select a suggested inquiry or type your workforce question below.',
    },
  ]);
  const [showRequestModal, setShowRequestModal] = useState(false);

  const handleResetDemo = () => {
    setSearchTerm('');
    setSelectedDeptFilter('all');
    setSelectedEmployee(null);
    setSelectedBoxFilter(null);
    setObjectivesState(APEX_DEMO_OBJECTIVES);
    setForecastGrowth(10);
    setForecastAttrition(5);
    setForecastProductivity(4);
    setCopilotHistory([
      {
        role: 'assistant',
        text: isAr
          ? 'تمت إعادة ضبط البيئة التجريبية بنجاح إلى الحالة الافتراضية.'
          : 'Demo environment successfully reset to default state.',
      },
    ]);
  };

  const handleToggleTask = (objId: string, taskIdx: number) => {
    setObjectivesState((prev) =>
      prev.map((obj) => {
        if (obj.id !== objId) return obj;
        const newTasks = obj.tasks.map((t, idx) =>
          idx === taskIdx ? { ...t, completed: !t.completed } : t,
        );
        const completedCount = newTasks.filter((t) => t.completed).length;
        const progressPercent = Math.round((completedCount / newTasks.length) * 100);
        return {
          ...obj,
          tasks: newTasks,
          progressPercent,
          status: progressPercent === 100 ? 'completed' : progressPercent > 70 ? 'on_track' : 'at_risk',
        };
      }),
    );
  };

  const handleSendCopilotPrompt = (qText: string) => {
    if (!qText.trim()) return;
    const userMsg = qText.trim();
    const match = COPILOT_DEMO_QA.find(
      (item) =>
        item.question.toLowerCase().includes(userMsg.toLowerCase()) ||
        item.questionAr.includes(userMsg) ||
        item.answer.toLowerCase().includes(userMsg.toLowerCase()),
    );
    const replyText = match
      ? isAr
        ? match.answerAr
        : match.answer
      : isAr
        ? `بناءً على تحليل البيانات لـ ${APEX_DEMO_COMPANY.nameAr} (1,248 موظف)، تشير المؤشرات إلى استقرار عالٍ في الأداء (88.4٪) مع تركيز استراتيجي على ردم فجوات المهارات الرقمية في قطاعي العمليات والتقنية.`
        : `Based on workforce telemetry for ${APEX_DEMO_COMPANY.name} (1,248 employees), indicators show robust performance (88.4%) with prioritized focus on closing digital and technical skills gaps in Operations and Engineering.`;

    setCopilotHistory((prev) => [...prev, { role: 'user', text: userMsg }, { role: 'assistant', text: replyText }]);
    setCopilotQuery('');
  };

  const filteredEmployees = APEX_DEMO_EMPLOYEES.filter((emp) => {
    const matchesSearch =
      emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDeptFilter === 'all' || emp.department === selectedDeptFilter;
    const matchesBox = selectedBoxFilter === null || emp.nineBoxBox === selectedBoxFilter;
    return matchesSearch && matchesDept && matchesBox;
  });

  // Forecasting dynamic calculations
  const projected1Yr = Math.round(
    APEX_DEMO_COMPANY.totalHeadcount * (1 + (forecastGrowth - forecastAttrition) / 100),
  );
  const projected3Yr = Math.round(
    APEX_DEMO_COMPANY.totalHeadcount * Math.pow(1 + (forecastGrowth - forecastAttrition) / 100, 3),
  );
  const projected5Yr = Math.round(
    APEX_DEMO_COMPANY.totalHeadcount * Math.pow(1 + (forecastGrowth - forecastAttrition) / 100, 5),
  );

  return (
    <div dir={dir} className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* Top Banner */}
      <div className="bg-[#102B46] text-white px-4 py-2.5 text-xs font-medium flex items-center justify-between border-b border-[#168B74]/30">
        <div className="flex items-center gap-2 mx-auto">
          <span className="h-2 w-2 rounded-full bg-[#52D6AE] animate-pulse" />
          <span>
            {isAr
              ? 'بيئة تجريبية عامة — جميع البيانات المعروضة لـ مجموعة أيبكس الدولية افتراضية واسترشادية.'
              : 'PUBLIC DEMO ENVIRONMENT — All data shown for Apex International Group is illustrative and fictional.'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLocale(isAr ? 'en' : 'ar')}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition cursor-pointer"
          >
            {isAr ? 'English' : 'العربية'}
          </button>
          <button
            type="button"
            onClick={onExitDemo}
            className="px-2.5 py-1 rounded bg-[#168B74] hover:bg-[#168B74]/90 text-white text-[11px] font-semibold transition cursor-pointer"
          >
            {isAr ? 'تسجيل الدخول / المنصة الفعلية' : 'Sign In / Customer Portal'}
          </button>
        </div>
      </div>

      {/* View Mode 1: Commercial Landing Showcase */}
      {viewMode === 'landing' ? (
        <div className="flex-1 flex flex-col">
          {/* Hero Section */}
          <section className="bg-gradient-to-b from-white via-slate-50 to-[#F8FAFC] border-b border-slate-200 py-16 sm:py-24 px-4 sm:px-6 lg:px-8 text-center">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#168B74]">
                <span className="h-2 w-2 rounded-full bg-[#168B74]" />
                {isAr ? 'نبض المواهب — منصة ذكاء القوى العاملة' : 'TalentPulse — AI Workforce Intelligence'}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-[#102B46] tracking-tight leading-tight">
                {isAr ? (
                  <>
                    قياس الأداء. اكتشاف الإمكانات.{' '}
                    <span className="text-[#168B74]">وتطوير الكفاءات.</span>
                  </>
                ) : (
                  <>
                    Measure Performance. Discover Potential.{' '}
                    <span className="text-[#168B74]">Develop People.</span>
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                {isAr
                  ? 'نبض المواهب — من تقييم الأداء إلى تطوير القدرات واتخاذ القرار. منصة مؤسسية شاملة تجمع بين ذكاء المواهب، إدارة الأهداف المستمرة (OKRs)، تعاقب القيادات، ومساعد الموارد البشرية الذكي.'
                  : 'An enterprise-ready workforce intelligence platform uniting real-time analytics, continuous performance calibration, succession planning, and AI-driven organizational forecasting.'}
              </p>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setViewMode('demo')}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#102B46] hover:bg-[#102B46]/95 text-white font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{isAr ? 'استكشف العرض التفاعلي الكامل' : 'Explore Interactive Demo'}</span>
                  <span>→</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm transition cursor-pointer"
                >
                  {isAr ? 'طلب عرض مخصص لمؤسستك' : 'Request Personalized Demo'}
                </button>
              </div>

              {/* Fictional Enterprise Showcase Notice */}
              <div className="pt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  {isAr ? 'المؤسسة الاستعراضية:' : 'Showcase Enterprise:'}
                </span>
                <span>{isAr ? APEX_DEMO_COMPANY.nameAr : APEX_DEMO_COMPANY.name}</span>
                <span>·</span>
                <span>1,248 {isAr ? 'موظف' : 'Employees'}</span>
                <span>·</span>
                <span>8 {isAr ? 'أقسام' : 'Departments'}</span>
              </div>
            </div>
          </section>

          {/* Key Value Capabilities Grid */}
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl font-bold text-[#102B46]">
                {isAr ? 'قدرات متكاملة لإدارة المواهب والذكاء التنظيمي' : 'Enterprise Talent & Intelligence Capabilities'}
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                {isAr
                  ? 'صممت للمؤسسات الكبرى لدعم القرارات الاستراتيجية وتمكين القيادات التنفيذية.'
                  : 'Engineered for multi-entity groups and modern enterprises seeking data-driven talent governance.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  📊
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'لوحات القيادة والتحليلات التنفيذية' : 'Executive Dashboards & Analytics'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'رؤية شاملة ومباشرة لتوزيع القوى العاملة، ومعدلات الأداء، ومؤشرات الاحتفاظ بالمواهب، وتكاليف التدريب.'
                    : 'Real-time visibility across workforce tenure, department performance averages, retention risk indicators, and training ROI.'}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  🎯
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'الأهداف المستمرة ومؤشرات الأداء (OKRs)' : 'Continuous OKRs & Performance'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'ربط أهداف الموظفين بالرؤية المؤسسية، مع تتبع تقدم المهام ومعايرة التقييمات وفق معايير موضوعية.'
                    : 'Align individual goals to strategic business outcomes with real-time task progress and evidence-based reviews.'}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  🌟
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'مصفوفة المواهب وتعاقب القيادات' : 'Nine-Box Matrix & Succession'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'اكتشاف الكفاءات العالية، وتحديد خطط تعاقب القيادات الجاهزة للوظائف الحرجة، والحد من مخاطر التسرب.'
                    : 'Identify high-potential leaders with 9-box calibration, establish ready-now succession benches, and mitigate flight risk.'}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  🤖
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'مساعد الموارد البشرية الذكي (AI Copilot)' : 'AI HR Copilot & Forecasting'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'إجابات فورية وتحليلات تنبؤية لفجوات المهارات، واحتياجات التدريب، وتوقعات سيناريوهات التوسع 1-5 سنوات.'
                    : 'Contextual AI assistance addressing skills gap queries, development priorities, and 1-to-5 year headcount simulations.'}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  🔗
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'مركز التكامل المؤسسي' : 'Enterprise Integration Center'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'تبادل سلس للبيانات مع أنظمة HRIS، ERP، كشوف المرتبات، ومنصات إدارة التعلم LMS، والمصادقة الموحدة SSO.'
                    : 'Bi-directional interoperability connecting Workday, SAP, Oracle ERP, payroll gateways, LMS, and Okta SSO.'}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-[#168B74] transition space-y-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-lg">
                  🔒
                </div>
                <h3 className="font-bold text-[#102B46] text-base">
                  {isAr ? 'أمان وعزل متعدد المستأجرين' : 'Enterprise Security & Isolation'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'عزل صارم للبيانات بين الشركات، صلاحيات دقيقة قائمة على الأدوار (RBAC)، وسجلات تدقيق كاملة للعمليات.'
                    : 'Strict tenant cryptographic isolation, granular role-based authorization, and comprehensive audit logs.'}
                </p>
              </div>
            </div>

            {/* Bottom Call to Action */}
            <div className="mt-16 bg-[#102B46] rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
              <div className="space-y-2 text-center md:text-start">
                <h3 className="text-xl sm:text-2xl font-black">
                  {isAr ? 'جاهز لاستكشاف المنصة التفاعلية؟' : 'Ready to Experience TalentPulse Live?'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
                  {isAr
                    ? 'انتقل مباشرة إلى بيئة العرض التفاعلي لـ مجموعة أيبكس الدولية، واختبر جميع الوحدات بدون الحاجة لأي تسجيل.'
                    : 'Launch the interactive sandbox populated with 1,248 fictional employee records, live dashboards, and AI Copilot.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('demo')}
                className="px-8 py-3.5 rounded-xl bg-[#168B74] hover:bg-[#168B74]/90 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                {isAr ? 'بدء التجربة الآن' : 'Launch Demo Sandbox'}
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* View Mode 2: Interactive Demo Workspace */
        <div className="flex-1 flex flex-col">
          {/* Header Navigation */}
          <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onReturnHome || (() => setViewMode('landing'))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5"
                  title={isAr ? 'العودة إلى الموقع التعريفي' : 'Return to main website'}
                >
                  <span className={isAr ? 'rotate-180 inline-block' : 'inline-block'}>←</span>
                  <span>{isAr ? 'الموقع التعريفي' : 'Main Website'}</span>
                </button>
                <div className="h-6 w-px bg-slate-200" />
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="flex items-center gap-2 text-start group cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-lg bg-[#102B46] group-hover:bg-[#168B74] text-white flex items-center justify-center font-bold text-xs transition">
                    TP
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#102B46] text-sm group-hover:text-[#168B74] transition">
                        TalentPulse
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-[#168B74] border border-emerald-200 text-[9px] font-bold">
                        Demo
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {isAr ? APEX_DEMO_COMPANY.nameAr : APEX_DEMO_COMPANY.name} (1,248)
                    </p>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  {isAr ? 'إعادة ضبط' : 'Reset Demo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#168B74] hover:bg-[#168B74]/90 text-white text-xs font-bold transition cursor-pointer"
                >
                  {isAr ? 'طلب عرض مخصص' : 'Request Demo'}
                </button>
              </div>
            </div>

            {/* Module Navigation Tabs */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto flex gap-1 border-t border-slate-100 py-1.5 scrollbar-none">
              {(
                [
                  { id: 'executive-dashboard', label: isAr ? 'لوحة القيادة' : 'Executive Dashboard' },
                  { id: 'org-structure', label: isAr ? 'الهيكل التنظيمي' : 'Org Builder' },
                  { id: 'employees', label: isAr ? 'دليل الموظفين' : 'Employees (1,248)' },
                  { id: 'evaluations', label: isAr ? 'إدارة الأداء' : 'Evaluations' },
                  { id: 'okrs', label: isAr ? 'الأهداف و KPIs' : 'OKRs & KPIs' },
                  { id: 'learning', label: isAr ? 'التدريب والتطوير' : 'L&D & Skills' },
                  { id: 'talent', label: isAr ? 'تعاقب القيادات' : 'Succession' },
                  { id: 'nine-box', label: isAr ? 'مصفوفة 9-Box' : 'Nine-Box Matrix' },
                  { id: 'copilot', label: isAr ? 'مساعد الذكاء الاصطناعي' : 'AI HR Copilot' },
                  { id: 'analytics', label: isAr ? 'التحليلات والتنبؤ' : 'Forecasting' },
                  { id: 'strategy', label: isAr ? 'التخطيط الاستراتيجي' : 'Strategic Scenarios' },
                  { id: 'integrations', label: isAr ? 'مركز التكامل' : 'Integration Center' },
                  { id: 'saas', label: isAr ? 'الاشتراكات' : 'SaaS Tiers' },
                ] as Array<{ id: DemoTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#102B46] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </header>

          {/* Main Demo Tab Contents */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            {/* 1. Executive Dashboard */}
            {activeTab === 'executive-dashboard' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-[#102B46] to-[#168B74] rounded-2xl p-6 text-white shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                      {isAr ? 'مجموعة أيبكس الدولية' : 'Apex International Group'}
                    </span>
                    <h2 className="text-2xl font-black mt-1">
                      {isAr ? 'لوحة القيادة الاستراتيجية للقوى العاملة' : 'Executive Workforce Intelligence'}
                    </h2>
                    <p className="text-xs text-slate-100 mt-1 max-w-2xl">
                      {isAr
                        ? 'مؤشرات الأداء المجمعة لـ 1,248 موظفاً موزعين على 8 قطاعات و 5 مراكز دولية.'
                        : 'Unified performance, retention, and succession telemetry across 1,248 employees in 8 departments.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('copilot')}
                    className="px-4 py-2 rounded-xl bg-white text-[#102B46] font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
                  >
                    {isAr ? 'استفسار ذكي' : 'Ask Copilot'}
                  </button>
                </div>

                {/* Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'القوى العاملة' : 'Workforce'}</p>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-black text-[#102B46]">1,248</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">+4.2% YoY</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{isAr ? '100% نشطون وموثقون' : '100% verified active'}</p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'متوسط الأداء' : 'Avg Performance'}</p>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-black text-[#168B74]">88.4%</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">High Tier</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{isAr ? 'دورة 2024 المعتمدة' : '2024 Verified Cycle'}</p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'تغطية التعاقب' : 'Succession'}</p>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-black text-[#102B46]">92.1%</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Ready</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{isAr ? '84 وظيفة قيادية حرجة' : '84 Critical Leadership Roles'}</p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                    <p className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'مؤشر الاحتفاظ' : 'Retention Index'}</p>
                    <div className="flex items-baseline justify-between mt-1">
                      <span className="text-2xl font-black text-[#168B74]">95.6%</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Low Risk</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{isAr ? 'معدل استقرار سنوي' : 'Annual Stability'}</p>
                  </div>
                </div>

                {/* Department Summary Table */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-[#102B46]">
                    {isAr ? 'أداء الأقسام والميزانيات المعتمدة' : 'Departmental Breakdown & Performance'}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="pb-3 text-start">{isAr ? 'القسم' : 'Department'}</th>
                          <th className="pb-3 text-start">{isAr ? 'الرئيس' : 'Head'}</th>
                          <th className="pb-3 text-center">{isAr ? 'الموظفون' : 'Headcount'}</th>
                          <th className="pb-3 text-center">{isAr ? 'الأداء' : 'Performance'}</th>
                          <th className="pb-3 text-center">{isAr ? 'فجوة المهارات' : 'Skills Gap'}</th>
                          <th className="pb-3 text-end">{isAr ? 'الميزانية' : 'Budget'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {APEX_DEMO_DEPARTMENTS.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="py-3 font-semibold text-[#102B46]">{isAr ? d.nameAr : d.name}</td>
                            <td className="py-3 text-slate-600">{d.headName}</td>
                            <td className="py-3 text-center font-mono font-medium">{d.headCount}</td>
                            <td className="py-3 text-center font-bold text-[#168B74]">{d.performanceAvg}%</td>
                            <td className="py-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  d.skillsGapScore > 12 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {d.skillsGapScore}%
                              </span>
                            </td>
                            <td className="py-3 text-end font-mono font-medium">${d.budgetUsd.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. Organization Builder */}
            {activeTab === 'org-structure' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-[#102B46]">
                    {isAr ? 'الفروع الدولية ومراكز العمليات الإقليمية' : 'Global Hubs & Branch Hierarchy'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {APEX_DEMO_BRANCHES.map((b) => (
                      <div key={b.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
                        <h4 className="font-bold text-[#102B46] text-sm">{isAr ? b.nameAr : b.name}</h4>
                        <p className="text-xs text-slate-500">
                          {b.city}, {b.country}
                        </p>
                        <div className="pt-2 flex justify-between items-center text-xs font-semibold text-slate-700 border-t border-slate-200">
                          <span>{isAr ? 'الموظفون:' : 'Headcount:'}</span>
                          <span className="font-mono text-[#168B74]">{b.headCount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. Employee Intelligence */}
            {activeTab === 'employees' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="font-bold text-sm text-[#102B46]">
                      {isAr ? 'دليل موظفي المؤسسة (1,248 مسجلاً)' : 'Employee Directory (1,248 Records)'}
                    </h3>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <input
                        type="text"
                        placeholder={isAr ? 'بحث بالاسم أو الوظيفة...' : 'Search employee or position...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                      />
                      <select
                        value={selectedDeptFilter}
                        onChange={(e) => setSelectedDeptFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="all">{isAr ? 'جميع الأقسام' : 'All Departments'}</option>
                        {APEX_DEMO_DEPARTMENTS.map((d) => (
                          <option key={d.id} value={d.name}>
                            {isAr ? d.nameAr : d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredEmployees.map((emp) => (
                      <div
                        key={emp.id}
                        onClick={() => setSelectedEmployee(emp)}
                        className="border border-slate-200 rounded-xl p-4 bg-white hover:border-[#168B74] transition cursor-pointer shadow-xs space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-[#102B46] text-sm">{isAr ? emp.fullNameAr : emp.fullName}</h4>
                            <p className="text-xs text-slate-500">{isAr ? emp.positionAr : emp.position}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#168B74] text-[10px] font-bold font-mono">
                            {emp.performanceScore}%
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 space-y-1">
                          <p>
                            <span className="text-slate-400">{isAr ? 'القسم:' : 'Dept:'}</span>{' '}
                            {isAr ? emp.departmentAr : emp.department}
                          </p>
                          <p>
                            <span className="text-slate-400">{isAr ? 'الفرع:' : 'Branch:'}</span>{' '}
                            {isAr ? emp.branchAr : emp.branch}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-slate-500">{emp.salaryBand}</span>
                          <span className="text-[#168B74] font-semibold">{isAr ? 'عرض الملف ←' : 'View Profile →'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 4. Performance Management (Evaluations) */}
            {activeTab === 'evaluations' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#102B46]">
                        {isAr ? 'دورات تقييم الأداء ومعايرة الدرجات' : 'Performance Evaluation Cycles & Calibration'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isAr ? 'دورة المراجعة السنوية المعتمدة لعام 2024' : 'Annual Verified Evaluation Cycle 2024'}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#168B74] text-xs font-bold border border-emerald-200">
                      100% Calibrated
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {APEX_DEMO_EVALUATIONS.map((ev) => (
                      <div key={ev.id} className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-[#102B46]">
                              {isAr ? ev.employeeNameAr : ev.employeeName}
                            </h4>
                            <p className="text-xs text-slate-500">{ev.department}</p>
                          </div>
                          <span className="px-2.5 py-1 rounded bg-[#102B46] text-white text-xs font-bold">
                            {ev.grade} ({ev.score}%)
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg italic">
                          "{isAr ? ev.managerReviewAr : ev.managerReview}"
                        </p>
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          {ev.competencies.map((c, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                              <span className="text-slate-600">{isAr ? c.nameAr : c.name}</span>
                              <span className="font-bold text-[#168B74]">{c.score}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 5. Goals, OKRs & KPIs */}
            {activeTab === 'okrs' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#102B46]">
                        {isAr ? 'الأهداف الاستراتيجية ومؤشرات الأداء المستمرة (OKRs)' : 'Strategic OKRs & Continuous KPIs'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isAr ? 'انقر على مربعات المهام لتجربة التحديث التفاعلي الفوري لنِسَب الإنجاز' : 'Click task checkboxes to test interactive live progress updates'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {objectivesState.map((obj) => (
                      <div key={obj.id} className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-4">
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold text-[#168B74] bg-emerald-50 px-2 py-0.5 rounded">
                            {obj.department}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                              obj.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : obj.status === 'on_track'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {obj.status.replace('_', ' ')}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-sm text-[#102B46]">{isAr ? obj.titleAr : obj.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">Owner: {obj.ownerName}</p>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span>Progress</span>
                            <span className="font-mono text-[#168B74]">{obj.progressPercent}%</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#168B74] transition-all duration-300"
                              style={{ width: `${obj.progressPercent}%` }}
                            />
                          </div>
                        </div>

                        {/* Interactive Task Checkboxes */}
                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <p className="text-[11px] font-semibold text-slate-500">Tasks (Interactive):</p>
                          {obj.tasks.map((task, tIdx) => (
                            <label
                              key={tIdx}
                              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:text-[#102B46]"
                            >
                              <input
                                type="checkbox"
                                checked={task.completed}
                                onChange={() => handleToggleTask(obj.id, tIdx)}
                                className="rounded text-[#168B74] focus:ring-[#168B74] h-4 w-4"
                              />
                              <span className={task.completed ? 'line-through text-slate-400' : ''}>
                                {task.title}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 6. Learning & Development */}
            {activeTab === 'learning' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-[#102B46]">
                    {isAr ? 'برامج التدريب وخطط التطوير الفردي (IDP)' : 'L&D Catalog & Skills Programs'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {APEX_DEMO_COURSES.map((c) => (
                      <div key={c.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                        <div className="flex justify-between items-start">
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#168B74] text-[10px] font-bold">
                            {c.category}
                          </span>
                          <span className="text-xs font-bold text-amber-600">★ {c.rating}</span>
                        </div>
                        <h4 className="font-bold text-xs text-[#102B46]">{isAr ? c.titleAr : c.title}</h4>
                        <div className="text-[11px] text-slate-500 flex justify-between">
                          <span>{c.durationHours} hrs</span>
                          <span>{c.enrolledCount} enrolled</span>
                        </div>
                        <div className="pt-2 border-t border-slate-200 text-[10px] font-bold text-slate-600">
                          Level: {c.level}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 7. Talent & Retention */}
            {activeTab === 'talent' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-[#102B46]">
                    {isAr ? 'خطط تعاقب القيادات للوظائف الحرجة' : 'Critical Role Succession Planning'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {APEX_DEMO_SUCCESSIONS.map((s, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-3">
                        <div className="flex justify-between items-start">
                          <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 text-[10px] font-bold">
                            {s.criticality}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-[#102B46]">{isAr ? s.positionTitleAr : s.positionTitle}</h4>
                        <p className="text-xs text-slate-500">Current: {s.currentHolder}</p>
                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <p className="text-[11px] font-semibold text-slate-500">Successor Bench:</p>
                          {s.successors.map((suc, sIdx) => (
                            <div key={sIdx} className="bg-slate-50 p-2 rounded text-xs flex justify-between">
                              <span className="font-semibold text-slate-800">{suc.name}</span>
                              <span className="text-[#168B74] font-bold">{isAr ? suc.readinessAr : suc.readiness}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 8. Nine-Box Talent Matrix */}
            {activeTab === 'nine-box' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#102B46]">
                        {isAr ? 'مصفوفة المواهب التساعية (9-Box Talent Matrix)' : 'Interactive Nine-Box Talent Matrix'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isAr ? 'انقر على أي خلية لتصفية الموظفين المصنفين في تلك الخانة' : 'Click any box to filter the employee list below'}
                      </p>
                    </div>
                    {selectedBoxFilter !== null && (
                      <button
                        type="button"
                        onClick={() => setSelectedBoxFilter(null)}
                        className="px-2.5 py-1 rounded bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200 transition"
                      >
                        Clear Filter (Box {selectedBoxFilter})
                      </button>
                    )}
                  </div>

                  {/* 3x3 Grid */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    {[
                      { box: 7, label: 'Enigma / High Potential', count: 68 },
                      { box: 8, label: 'Growth / Future Leader', count: 184 },
                      { box: 9, label: 'Star / High Performer', count: 142 },
                      { box: 4, label: 'Dilemma / Inconsistent', count: 85 },
                      { box: 5, label: 'Core / Key Contributor', count: 480 },
                      { box: 6, label: 'High Professional', count: 195 },
                      { box: 1, label: 'Risk / Action Needed', count: 34 },
                      { box: 2, label: 'Effective Contributor', count: 42 },
                      { box: 3, label: 'Trusted Professional', count: 18 },
                    ].map((b) => (
                      <div
                        key={b.box}
                        onClick={() => setSelectedBoxFilter(b.box)}
                        className={`p-4 rounded-xl border transition cursor-pointer ${
                          selectedBoxFilter === b.box
                            ? 'bg-[#102B46] text-white border-[#102B46] shadow-sm'
                            : b.box === 9
                              ? 'bg-emerald-50/80 border-emerald-300 hover:border-emerald-500'
                              : 'bg-slate-50 border-slate-200 hover:border-[#168B74]'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wide">Box {b.box}</span>
                        <h4 className="font-bold text-xs mt-1">{b.label}</h4>
                        <span className="font-extrabold text-lg mt-1 block font-mono">{b.count}</span>
                      </div>
                    ))}
                  </div>

                  {/* Filtered Employees in Selected Box */}
                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-700 mb-3">
                      {selectedBoxFilter !== null ? `Employees in Box ${selectedBoxFilter}:` : 'Sample Calibrated Employees:'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      {filteredEmployees.map((emp) => (
                        <div
                          key={emp.id}
                          onClick={() => setSelectedEmployee(emp)}
                          className="p-3 rounded-lg border border-slate-200 bg-white hover:border-[#168B74] transition cursor-pointer text-xs"
                        >
                          <p className="font-bold text-[#102B46]">{isAr ? emp.fullNameAr : emp.fullName}</p>
                          <p className="text-[11px] text-slate-500">{emp.position}</p>
                          <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-100 text-[10px]">
                            <span className="text-[#168B74] font-bold">Box {emp.nineBoxBox}</span>
                            <span className="font-mono text-slate-500">{emp.performanceScore}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 9. AI HR Copilot */}
            {activeTab === 'copilot' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[650px]">
                <div className="p-4 border-b border-slate-200 bg-[#102B46] text-white rounded-t-xl flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm">
                      {isAr ? 'مساعد الموارد البشرية الذكي (مدعوم بالذكاء الاصطناعي)' : 'AI HR Copilot (Apex Intelligence)'}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {isAr ? 'تحليلات ذكية مستندة إلى بيانات القوى العاملة لـ 1,248 موظفاً' : 'Interactive intelligent queries over 1,248 workforce records'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#168B74] text-white text-[10px] font-bold">
                    Simulated Ready
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto">
                  {COPILOT_DEMO_QA.map((qa, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendCopilotPrompt(isAr ? qa.questionAr : qa.question)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-[#102B46] hover:bg-slate-100 whitespace-nowrap font-medium transition cursor-pointer shadow-2xs"
                    >
                      {isAr ? qa.questionAr : qa.question}
                    </button>
                  ))}
                </div>

                <div className="flex-1 p-6 overflow-y-auto space-y-4">
                  {copilotHistory.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xl rounded-2xl p-4 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#102B46] text-white'
                            : 'bg-slate-100 text-slate-800 border border-slate-200'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t border-slate-200 bg-white rounded-b-xl flex gap-2">
                  <input
                    type="text"
                    placeholder={isAr ? 'اكتب سؤالك لمساعد الموارد البشرية...' : 'Type your HR intelligence question...'}
                    value={copilotQuery}
                    onChange={(e) => setCopilotQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendCopilotPrompt(copilotQuery)}
                    className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendCopilotPrompt(copilotQuery)}
                    className="px-5 py-2 rounded-xl bg-[#168B74] hover:bg-[#168B74]/90 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {isAr ? 'إرسال' : 'Send'}
                  </button>
                </div>
              </div>
            )}

            {/* 10. Workforce Analytics & Forecasting */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
                  <div>
                    <h3 className="font-bold text-sm text-[#102B46]">
                      {isAr ? 'محاكي التنبؤ الاستراتيجي بالقوى العاملة' : 'Interactive Workforce Forecasting Simulator'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isAr ? 'غير فرضيات النمو والتسرب والإنتاجية لرؤية التأثير المستقبلي' : 'Adjust growth, attrition, and productivity levers to project future headcount'}
                    </p>
                  </div>

                  {/* Sliders */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 p-5 rounded-xl border border-slate-200">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-2">
                        <span>Target Growth Rate</span>
                        <span className="text-[#168B74]">{forecastGrowth}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="25"
                        value={forecastGrowth}
                        onChange={(e) => setForecastGrowth(Number(e.target.value))}
                        className="w-full accent-[#168B74]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-2">
                        <span>Expected Attrition</span>
                        <span className="text-amber-700">{forecastAttrition}%</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="15"
                        value={forecastAttrition}
                        onChange={(e) => setForecastAttrition(Number(e.target.value))}
                        className="w-full accent-amber-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-2">
                        <span>Productivity Gain (AI)</span>
                        <span className="text-[#102B46]">+{forecastProductivity}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="12"
                        value={forecastProductivity}
                        onChange={(e) => setForecastProductivity(Number(e.target.value))}
                        className="w-full accent-[#102B46]"
                      />
                    </div>
                  </div>

                  {/* Forecast Output Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="border border-slate-200 rounded-xl p-4 bg-white text-center space-y-1">
                      <p className="text-xs text-slate-500 uppercase font-semibold">1-Year Horizon</p>
                      <span className="text-2xl font-black text-[#102B46]">{projected1Yr.toLocaleString()}</span>
                      <p className="text-xs text-emerald-600 font-bold">
                        {projected1Yr > 1248 ? `+${projected1Yr - 1248} net hires` : `${projected1Yr - 1248} net hires`}
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-4 bg-white text-center space-y-1">
                      <p className="text-xs text-slate-500 uppercase font-semibold">3-Year Horizon</p>
                      <span className="text-2xl font-black text-[#168B74]">{projected3Yr.toLocaleString()}</span>
                      <p className="text-xs text-emerald-600 font-bold">
                        {projected3Yr > 1248 ? `+${projected3Yr - 1248} net hires` : `${projected3Yr - 1248} net hires`}
                      </p>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-4 bg-white text-center space-y-1">
                      <p className="text-xs text-slate-500 uppercase font-semibold">5-Year Horizon</p>
                      <span className="text-2xl font-black text-[#102B46]">{projected5Yr.toLocaleString()}</span>
                      <p className="text-xs text-emerald-600 font-bold">
                        {projected5Yr > 1248 ? `+${projected5Yr - 1248} net hires` : `${projected5Yr - 1248} net hires`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 11. Strategic Planning & Scenarios */}
            {activeTab === 'strategy' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-[#102B46]">
                    {isAr ? 'السيناريوهات الاستراتيجية المعتمدة للإدارة التنفيذية' : 'Executive Strategic Scenarios'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-3">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">
                        Scenario A
                      </span>
                      <h4 className="font-bold text-sm text-[#102B46]">GCC Regional Expansion</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Rapid scale in Riyadh & Jeddah (+350 headcount) focusing on enterprise B2B sales and engineering hubs.
                      </p>
                      <div className="pt-2 border-t border-slate-100 text-xs font-semibold text-[#168B74]">
                        Projected ROI: +24% ARR
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#168B74] text-[10px] font-bold uppercase">
                        Scenario B
                      </span>
                      <h4 className="font-bold text-sm text-[#102B46]">Automation & AI Modernization</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Automating logistics fulfillment and supply chain routing, redeploying 80 operators into digital oversight roles.
                      </p>
                      <div className="pt-2 border-t border-slate-100 text-xs font-semibold text-[#168B74]">
                        Projected Efficiency: +18% OPEX savings
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-xs space-y-3">
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-bold uppercase">
                        Scenario C
                      </span>
                      <h4 className="font-bold text-sm text-[#102B46]">European FinTech Acquisition</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Integrating London office with 88 specialists into diversified payments engineering unit.
                      </p>
                      <div className="pt-2 border-t border-slate-100 text-xs font-semibold text-[#168B74]">
                        Synergy Timeline: 6 months
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 12. Integration Center */}
            {activeTab === 'integrations' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#102B46]">
                        {isAr ? 'موصلات التكامل المؤسسي (محاكاة تجريبية)' : 'Enterprise Connectors & Interoperability'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isAr ? 'جميع الموصلات تعمل في وضع المحاكاة المعزول' : 'All integrations operate in isolated sandbox demo mode'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-[#168B74] text-xs font-bold">
                      Sandbox Active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {APEX_DEMO_INTEGRATIONS.map((intg) => (
                      <div key={intg.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="px-2 py-0.5 rounded bg-[#102B46] text-white text-[10px] font-bold">
                            {intg.category}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                            {intg.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h4 className="font-bold text-xs text-[#102B46]">{intg.name}</h4>
                        <div className="text-[11px] text-slate-500 flex justify-between pt-2 border-t border-slate-200">
                          <span>Last Sync: {intg.lastSync}</span>
                          <span className="font-mono">{intg.recordsSynced.toLocaleString()} records</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 13. SaaS Administration & Billing preview */}
            {activeTab === 'saas' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-sm text-[#102B46]">
                        {isAr ? 'باقات اشتراك نبض المواهب المؤسسية' : 'Enterprise SaaS Subscription & Entitlements'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isAr ? 'خطة مجموعة أيبكس الحالية: المؤسسات غير المحدودة' : 'Active Plan: Enterprise Tier (1,248 / 2,000 Seats)'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="border border-slate-200 rounded-2xl p-6 bg-white space-y-4">
                      <h4 className="font-bold text-base text-[#102B46]">Starter Tier</h4>
                      <p className="text-xs text-slate-500">For growth companies up to 100 employees</p>
                      <div className="text-2xl font-black text-[#102B46]">$490 <span className="text-xs text-slate-400 font-normal">/ mo</span></div>
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li>✓ Up to 100 Employees</li>
                        <li>✓ Basic Performance Cycles</li>
                        <li>✓ Standard OKRs & KPIs</li>
                        <li>✓ Community Support</li>
                      </ul>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-6 bg-white space-y-4">
                      <h4 className="font-bold text-base text-[#102B46]">Professional Tier</h4>
                      <p className="text-xs text-slate-500">For mid-market firms up to 500 employees</p>
                      <div className="text-2xl font-black text-[#102B46]">$1,890 <span className="text-xs text-slate-400 font-normal">/ mo</span></div>
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li>✓ Up to 500 Employees</li>
                        <li>✓ 9-Box Talent Calibration</li>
                        <li>✓ AI HR Copilot Access</li>
                        <li>✓ HRIS & Payroll Sync</li>
                      </ul>
                    </div>

                    <div className="border-2 border-[#168B74] rounded-2xl p-6 bg-emerald-50/20 space-y-4 relative shadow-sm">
                      <span className="absolute -top-3 end-4 bg-[#168B74] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        Apex Current Plan
                      </span>
                      <h4 className="font-bold text-base text-[#102B46]">Enterprise Unlimited</h4>
                      <p className="text-xs text-slate-500">For large multinational holding groups</p>
                      <div className="text-2xl font-black text-[#168B74]">Custom <span className="text-xs text-slate-400 font-normal">/ Enterprise</span></div>
                      <ul className="text-xs text-slate-600 space-y-2">
                        <li>✓ 1,000+ Unlimited Employees</li>
                        <li>✓ Full Succession & Retention AI</li>
                        <li>✓ Multi-Horizon Forecasting</li>
                        <li>✓ Dedicated Account Manager</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* Employee Detail Modal */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#168B74] text-[10px] font-bold">
                  {selectedEmployee.branch}
                </span>
                <h3 className="text-lg font-black text-[#102B46] mt-1">
                  {isAr ? selectedEmployee.fullNameAr : selectedEmployee.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr ? selectedEmployee.positionAr : selectedEmployee.position} ·{' '}
                  {isAr ? selectedEmployee.departmentAr : selectedEmployee.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
              <div>
                <span className="text-slate-400">{isAr ? 'تقييم الأداء:' : 'Performance Score:'}</span>
                <p className="font-extrabold text-[#168B74] text-sm mt-0.5">{selectedEmployee.performanceScore}%</p>
              </div>
              <div>
                <span className="text-slate-400">{isAr ? 'مصفوفة المواهب:' : 'Nine-Box Box:'}</span>
                <p className="font-extrabold text-[#102B46] text-sm mt-0.5">Box {selectedEmployee.nineBoxBox}</p>
              </div>
              <div>
                <span className="text-slate-400">{isAr ? 'فترة الخدمة:' : 'Tenure:'}</span>
                <p className="font-bold text-slate-700 mt-0.5">{selectedEmployee.tenureYears} {isAr ? 'سنوات' : 'years'}</p>
              </div>
              <div>
                <span className="text-slate-400">{isAr ? 'شريحة الراتب:' : 'Salary Band:'}</span>
                <p className="font-bold text-slate-700 mt-0.5">{selectedEmployee.salaryBand}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-500">{isAr ? 'المهارات والكفاءات:' : 'Core Competencies:'}</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedEmployee.skills.map((s, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#102B46] text-[11px] font-medium">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                className="px-4 py-2 rounded-xl bg-[#102B46] text-white text-xs font-bold hover:bg-[#102B46]/90 transition cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close Profile'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Demo Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#102B46]">
              {isAr ? 'اطلب عرضاً مخصصاً لمؤسستك' : 'Request Personalized Enterprise Demo'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isAr
                ? 'يسعد فريق خبراء نبض المواهب ترتيب عرض ترويجي خاص مخصص لاحتياجات مؤسستكم. يرجى التواصل معنا عبر القنوات المؤسسية.'
                : 'Our enterprise advisory team is ready to provide a customized walkthrough for your organization. Contact our sales team for an executive briefing.'}
            </p>
            <div className="bg-slate-50 p-4 rounded-xl text-xs space-y-2 text-slate-700 font-medium">
              <p>📧 Email: enterprise@talentpulse.demo</p>
              <p>🌐 Global Advisory: Dubai · Riyadh · London · Singapore</p>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="px-4 py-2 rounded-xl bg-[#168B74] text-white text-xs font-bold hover:bg-[#168B74]/95 transition cursor-pointer"
              >
                {isAr ? 'تم' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
