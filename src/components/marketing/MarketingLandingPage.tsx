import React, { useState } from 'react';
import { MARKETING_DATA } from '@/src/data/marketingContent';
import { useLocale } from '@/src/contexts/LocaleContext';

interface MarketingLandingPageProps {
  onNavigateToDemo?: () => void;
  onNavigateToApp?: () => void;
  onOpenDemo?: () => void;
  onOpenApp?: () => void;
}

export function MarketingLandingPage({
  onNavigateToDemo,
  onNavigateToApp,
  onOpenDemo,
  onOpenApp,
}: MarketingLandingPageProps) {
  const handleOpenDemo = onNavigateToDemo || onOpenDemo || (() => {});
  const handleOpenApp = onNavigateToApp || onOpenApp || (() => {});
  const { locale, setLocale, dir } = useLocale();
  const isAr = locale === 'ar';

  const [activeCopilotQueryIndex, setActiveCopilotQueryIndex] = useState<number>(0);
  const [selectedIndustryIndex, setSelectedIndustryIndex] = useState<number>(0);
  const [activeDiffTab, setActiveDiffTab] = useState<string>('diff-continuous-performance');
  const [showPresentationModal, setShowPresentationModal] = useState<boolean>(false);
  const [presentationRequested, setPresentationRequested] = useState<boolean>(false);
  const [orgSizeInput, setOrgSizeInput] = useState<string>('100-500');

  const content = MARKETING_DATA;

  const handleToggleLanguage = () => {
    setLocale(isAr ? 'en' : 'ar');
  };

  const handleRequestPresentation = (e: React.FormEvent) => {
    e.preventDefault();
    setPresentationRequested(true);
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans selection:bg-[#168B74]/20 selection:text-[#102B46]"
    >
      {/* =========================================================================
          Top Bar: Strict 3-Zone Contract
          [Zone 1: Wordmark] — [Zone 2: 4-5 Nav Links] — [Zone 3: Lang + Actions]
          ========================================================================= */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-[#102B46] text-white flex items-center justify-center font-black text-sm tracking-tight shadow-xs group-hover:bg-[#168B74] transition-colors">
              TP
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-[#102B46]">
                {content.brand.nameEn}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                {content.brand.nameAr}
              </span>
            </div>
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-600">
            <a
              href="#problem"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'التحديات' : 'The Problem'}
            </a>
            <a
              href="#differentiators"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'لماذا نبض المواهب؟' : 'Why TalentPulse'}
            </a>
            <a
              href="#modules"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'الوحدات المؤسسية' : 'Platform Modules'}
            </a>
            <a
              href="#copilot"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'مساعد الذكاء الاصطناعي' : 'AI Copilot'}
            </a>
            <a
              href="#industries"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'القطاعات' : 'Industries'}
            </a>
            <a
              href="#security"
              className="hover:text-[#102B46] transition-colors whitespace-nowrap shrink-0"
            >
              {isAr ? 'الأمان والحوكمة' : 'Security'}
            </a>
          </nav>

          {/* Zone 3: Language Toggle + Primary Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title={isAr ? 'Switch to English' : 'التحويل إلى العربية'}
            >
              {isAr ? 'English' : 'العربية'}
            </button>
            <button
              type="button"
              onClick={handleOpenDemo}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-[#168B74]/30 bg-emerald-50/50 hover:bg-emerald-50 text-[#168B74] text-xs font-bold transition cursor-pointer whitespace-nowrap"
            >
              {isAr ? 'العرض التفاعلي' : 'Explore Demo'}
            </button>
            <button
              type="button"
              onClick={handleOpenApp}
              className="px-4 py-2 rounded-xl bg-[#102B46] hover:bg-[#102B46]/90 text-white text-xs font-bold shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              {isAr ? 'دخول المنصة' : 'Access TalentPulse'}
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================================
          Hero Section: The First Impression
          ========================================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50/60 to-[#F8FAFC] pt-12 pb-20 sm:pt-16 sm:pb-28 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Clean Editorial Kicker */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-700">
              <span className="font-bold text-[#168B74]">TalentPulse</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span>{isAr ? content.hero.badgeAr : content.hero.badgeEn}</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#102B46] tracking-tight leading-[1.15] text-balance">
              {isAr ? content.hero.headlineAr : content.hero.headlineEn}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed text-balance">
              {isAr ? content.hero.subtextAr : content.hero.subtextEn}
            </p>

            {/* CTA Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={handleOpenDemo}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#168B74] hover:bg-[#168B74]/95 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isAr ? content.hero.ctaDemoAr : content.hero.ctaDemoEn}</span>
                <span>{isAr ? '←' : '→'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenApp}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#102B46] hover:bg-[#102B46]/95 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer"
              >
                {isAr ? content.hero.ctaAppAr : content.hero.ctaAppEn}
              </button>
              <button
                type="button"
                onClick={() => setShowPresentationModal(true)}
                className="w-full sm:w-auto px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                {isAr ? 'طلب عرض مخصص' : 'Request Presentation'}
              </button>
            </div>

            <p className="text-xs text-slate-400 font-medium">
              {isAr ? content.hero.captionAr : content.hero.captionEn}
            </p>
          </div>

          {/* Product Interface Composition (High-Fidelity Dashboard Artwork) */}
          <div className="mt-14 max-w-5xl mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden">
            {/* Mock Dashboard App Window Header */}
            <div className="bg-[#102B46] px-4 py-3 flex items-center justify-between text-white border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-semibold text-slate-200">
                  {isAr ? 'نبض المواهب — لوحة القيادة التنفيذية المباشرة' : 'TalentPulse — Executive Workforce Intelligence'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-300">
                <span className="font-mono">Apex International Group</span>
                <span>·</span>
                <span className="font-bold text-[#52D6AE]">1,248 {isAr ? 'موظف' : 'Employees'}</span>
              </div>
            </div>

            {/* Metric Summary Ribbon */}
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-100 bg-slate-50/70 border-b border-slate-200 text-xs">
              <div className="p-4 text-center">
                <span className="text-slate-500 font-medium">{isAr ? 'متوسط الأداء المعتمد' : 'Verified Performance'}</span>
                <p className="text-xl font-extrabold text-[#168B74] mt-0.5">88.4%</p>
                <span className="text-[10px] text-emerald-600 font-semibold">{isAr ? 'معايرة كاملة' : 'Full Calibration'}</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-slate-500 font-medium">{isAr ? 'تغطية تعاقب القيادات' : 'Succession Coverage'}</span>
                <p className="text-xl font-extrabold text-[#102B46] mt-0.5">92.1%</p>
                <span className="text-[10px] text-slate-500 font-semibold">{isAr ? '84 وظيفة حرجة' : '84 Critical Roles'}</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-slate-500 font-medium">{isAr ? 'مؤشر الاستقرار المؤسسي' : 'Retention Index'}</span>
                <p className="text-xl font-extrabold text-[#168B74] mt-0.5">95.6%</p>
                <span className="text-[10px] text-emerald-600 font-semibold">{isAr ? 'مخاطر منخفضة' : 'Low Volatility'}</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-slate-500 font-medium">{isAr ? 'الأهداف المنجزة (OKRs)' : 'Objectives Completed'}</span>
                <p className="text-xl font-extrabold text-[#102B46] mt-0.5">82.0%</p>
                <span className="text-[10px] text-blue-600 font-semibold">{isAr ? 'على المسار' : 'On Track'}</span>
              </div>
            </div>

            {/* Split Composition Body: Left Module Snapshot / Right AI Copilot & 9-Box Snippet */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 bg-white">
              {/* Left Column: Objectives & Nine-Box Preview */}
              <div className="md:col-span-7 space-y-5">
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-[#102B46]">
                      {isAr ? 'الأهداف الاستراتيجية ومؤشرات الأداء المستمرة' : 'Strategic OKRs & Real-time Tasks'}
                    </span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                      Q1/Q2 Active
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>{isAr ? 'تسريع تبني تقنيات الذكاء الاصطناعي في فروع الخليج' : 'Accelerate Enterprise AI Adoption across GCC Branches'}</span>
                        <span className="text-[#168B74] font-mono">82%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#168B74] w-[82%]" />
                      </div>
                      <span className="text-[10px] text-slate-400">{isAr ? 'القسم: الهندسة والتقنية · المالك: طارق بنعلي' : 'Dept: Engineering · Owner: Tariq Benali'}</span>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>{isAr ? 'توسيع الإيرادات المؤسسية في المملكة العربية السعودية' : 'Expand Enterprise ARR in Kingdom of Saudi Arabia'}</span>
                        <span className="text-[#168B74] font-mono">91%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#168B74] w-[91%]" />
                      </div>
                      <span className="text-[10px] text-slate-400">{isAr ? 'القسم: المبيعات والنمو · المالك: يلينا روستوفا' : 'Dept: Sales · Owner: Elena Rostova'}</span>
                    </div>
                  </div>
                </div>

                {/* Nine-Box Matrix Mini Preview */}
                <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-[#102B46]">
                      {isAr ? 'معايرة مصفوفة المواهب التساعية' : 'Calibrated Nine-Box Talent Distribution'}
                    </span>
                    <span className="text-slate-500 text-[10px]">1,248 Evaluated</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Box 7 · Future Leaders</span>
                      <span className="font-bold font-mono text-[#102B46]">68</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Box 8 · High Growth</span>
                      <span className="font-bold font-mono text-[#102B46]">184</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                      <span className="text-[10px] text-emerald-700 font-semibold block">Box 9 · Top Stars</span>
                      <span className="font-black font-mono text-emerald-800 text-sm">142</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: AI HR Copilot Dialogue & Skills Gap Radar */}
              <div className="md:col-span-5 space-y-4">
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded bg-[#102B46] text-white flex items-center justify-center font-bold text-[10px]">
                        AI
                      </div>
                      <span className="font-bold text-[#102B46]">
                        {isAr ? 'مساعد الموارد البشرية الذكي' : 'AI HR Copilot'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#168B74] bg-emerald-50 px-2 py-0.5 rounded">
                      Live Decision Support
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="bg-white p-3 rounded-lg border border-slate-200 text-slate-700">
                      <p className="font-bold text-[#102B46] text-[11px] mb-1">
                        {isAr ? 'س: ما هي الأقسام التي تسجل أكبر فجوات مهارية؟' : 'Q: Which departments exhibit the largest skills gaps?'}
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        {isAr
                          ? 'يسجل قطاع العمليات فجوة كفاءات بنسبة 16.8٪ بسبب أتمتة المستودعات، يليه قطاع التقنية (14.2٪) في متطلبات الذكاء الاصطناعي وأمن السحابة.'
                          : 'Operations exhibits a 16.8% gap due to warehouse automation; Engineering follows at 14.2% around AI & cloud infrastructure.'}
                      </p>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200 text-slate-700">
                      <p className="font-bold text-[#102B46] text-[11px] mb-1">
                        {isAr ? 'س: ما هو وضع تعاقب القيادات للمناصب الحرجة؟' : 'Q: What is our critical role succession readiness?'}
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        {isAr
                          ? 'تتوفر خطط تعاقب جاهزة فورياً لـ 72 منصباً من أصل 84 وظيفة حرجة، مع توصية بتأهيل فوري لقطاع العمليات الإقليمي.'
                          : '72 of 84 critical roles have ready-now successors in place; immediate bench development recommended for Regional Operations.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200/80 text-[11px] text-emerald-950 flex items-center justify-between">
                  <span className="font-semibold">
                    {isAr ? 'استكشف المنصة الكاملة لـ 1,248 موظفاً' : 'Experience full 1,248 employee dataset'}
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenDemo}
                    className="font-bold text-[#168B74] hover:underline cursor-pointer"
                  >
                    {isAr ? 'فتح العرض ←' : 'Open Demo →'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 2: The Problem We Solve
          ========================================================================= */}
      <section id="problem" className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight">
              {isAr ? content.problems.sectionTitleAr : content.problems.sectionTitleEn}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
              {isAr ? content.problems.sectionSubtitleAr : content.problems.sectionSubtitleEn}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.problems.items.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-6 space-y-2.5 hover:border-slate-300 transition-colors"
              >
                <div className="text-xs font-mono font-bold text-slate-400">
                  {String(idx + 1).padStart(2, '0')}.
                </div>
                <h3 className="text-base font-bold text-[#102B46]">
                  {isAr ? item.titleAr : item.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? item.descAr : item.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-[#102B46] rounded-2xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
            <p className="text-sm sm:text-base font-bold leading-relaxed max-w-2xl">
              {isAr ? content.problems.conclusionAr : content.problems.conclusionEn}
            </p>
            <button
              type="button"
              onClick={handleOpenDemo}
              className="px-6 py-3 rounded-xl bg-[#168B74] hover:bg-[#168B74]/90 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition cursor-pointer"
            >
              {isAr ? 'شاهد كيف تحلها نبض المواهب' : 'See How TalentPulse Solves It'}
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 3: Why TalentPulse Is Different — Five Key Differentiators
          ========================================================================= */}
      <section id="differentiators" className="py-24 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'الركائز الخمس للتميز' : 'Core Architectural Differentiators'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight">
              {isAr
                ? 'لماذا تختلف نبض المواهب عن برامج الموارد البشرية التقليدية؟'
                : 'Why TalentPulse Is Fundamentally Different from Legacy HR Software'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isAr
                ? 'خمس ركائز تقنية واستراتيجية تحول إدارة الأداء من عبء إداري إلى محرك حقيقي لنمو المؤسسة.'
                : 'Five architectural foundations that elevate workforce governance from compliance tracking to strategic enterprise intelligence.'}
            </p>
          </div>

          {/* Differentiator Navigation Controls */}
          <div className="flex justify-center flex-wrap gap-2">
            {content.differentiators.map((diff) => (
              <button
                key={diff.id}
                type="button"
                onClick={() => setActiveDiffTab(diff.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeDiffTab === diff.id
                    ? 'bg-[#102B46] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{diff.number}. </span>
                <span>{isAr ? diff.subheadAr : diff.subheadEn}</span>
              </button>
            ))}
          </div>

          {/* Active Differentiator Deep Dive */}
          {content.differentiators
            .filter((d) => d.id === activeDiffTab)
            .map((diff) => (
              <div
                key={diff.id}
                className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm space-y-8"
              >
                <div className="space-y-3">
                  <div className="text-xs font-bold font-mono text-[#168B74]">
                    {isAr ? `الركيزة ${diff.number}` : `DIFFERENTIATOR ${diff.number}`}
                  </div>
                  <h3 className="text-xl sm:text-3xl font-extrabold text-[#102B46] tracking-tight">
                    {isAr ? diff.headlineAr : diff.headlineEn}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl">
                    {isAr ? diff.explanationAr : diff.explanationEn}
                  </p>
                </div>

                {/* Workflow Sequence if applicable */}
                {diff.workflowEn && (
                  <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/80 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {isAr ? 'مسار ذكاء الكفاءات والتطوير الفردي:' : 'Continuous Capability Workflow:'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {(isAr ? diff.workflowAr! : diff.workflowEn).map((wf, idx, arr) => (
                        <React.Fragment key={idx}>
                          <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[#102B46]">
                            {wf}
                          </span>
                          {idx < arr.length - 1 && (
                            <span className="text-slate-400 font-bold">
                              {isAr ? '←' : '→'}
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                {/* Feature & Benefits Columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-slate-100">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {isAr ? 'القدرات البرمجية الفعلية في المنصة:' : 'Verified Product Capabilities:'}
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                      {(isAr ? diff.featuresAr : diff.featuresEn).map((f, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2">
                          <span className="text-[#168B74] font-bold">✓</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {isAr ? 'القيمة والمردود على الأعمال:' : 'Measurable Business Value:'}
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                      {(isAr ? diff.benefitsAr : diff.benefitsEn).map((b, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">★</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Ethical Guardrail Note if defined */}
                {diff.ethicalNoteEn && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 italic">
                    <span className="font-semibold text-slate-700">{isAr ? 'ملاحظة أخلاقية: ' : 'Ethical Guardrail: '}</span>
                    {isAr ? diff.ethicalNoteAr : diff.ethicalNoteEn}
                  </div>
                )}
              </div>
            ))}
        </div>
      </section>

      {/* =========================================================================
          Section 4: The 13 Integrated Enterprise Modules
          ========================================================================= */}
      <section id="modules" className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'منظومة عمل متكاملة' : 'Complete Functional Suite'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight mt-1">
              {isAr
                ? 'ثلاث عشرة وحدة متخصصة تغطي دورة حياة الموظف والقرار التنفيذي'
                : 'Thirteen Integrated Modules Powering Modern Workforce Intelligence'}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {isAr
                ? 'جميع الوحدات مترابطة وقائمة على مصدر بيانات واحد موحد، دون الحاجة للدمج بين أنظمة متعددة متنافرة.'
                : 'Every module shares unified tenant entities, role permissions, and analytical telemetry for zero reconciliation overhead.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {content.modules.map((mod, idx) => (
              <div
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5 hover:border-[#168B74] hover:shadow-xs transition-all"
              >
                <div className="flex justify-between items-start">
                  <span className="text-xs font-mono font-bold text-slate-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#102B46]">
                  {isAr ? mod.titleAr : mod.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? mod.descAr : mod.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center pt-4">
            <button
              type="button"
              onClick={handleOpenDemo}
              className="px-8 py-3 rounded-xl bg-[#102B46] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#102B46]/90 transition cursor-pointer"
            >
              {isAr ? 'تجربة جميع الوحدات في العرض التفاعلي' : 'Test All 13 Modules in Demo Sandbox'}
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 5: AI-Powered HR Copilot
          ========================================================================= */}
      <section id="copilot" className="py-24 bg-[#102B46] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-2">
            <span className="text-xs font-bold text-[#52D6AE] uppercase tracking-wider">
              {isAr ? 'ذكاء اصطناعي سيادي ومسؤول' : 'Server-Mediated Enterprise AI'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {isAr ? content.copilot.titleAr : content.copilot.titleEn}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isAr ? content.copilot.subtitleAr : content.copilot.subtitleEn}
            </p>
          </div>

          {/* Interactive Copilot Query Simulator */}
          <div className="bg-slate-900/60 rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6 backdrop-blur-xs">
            <div className="flex flex-wrap gap-2">
              {content.copilot.sampleQueries.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveCopilotQueryIndex(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    activeCopilotQueryIndex === idx
                      ? 'bg-[#168B74] text-white shadow-xs'
                      : 'bg-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {isAr ? item.qAr : item.qEn}
                </button>
              ))}
            </div>

            {/* Answer Display Card */}
            <div className="bg-white/5 rounded-2xl border border-white/10 p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-[#52D6AE] font-bold">
                <span className="h-2 w-2 rounded-full bg-[#52D6AE]" />
                <span>
                  {isAr
                    ? 'تحليل المساعد الذكي المستند إلى بيانات القوى العاملة:'
                    : 'TalentPulse Copilot Synthesized Finding:'}
                </span>
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-slate-100 font-medium">
                {isAr
                  ? content.copilot.sampleQueries[activeCopilotQueryIndex].aAr
                  : content.copilot.sampleQueries[activeCopilotQueryIndex].aEn}
              </p>
            </div>

            <p className="text-[11px] text-slate-400 italic">
              {isAr ? content.copilot.disclaimerAr : content.copilot.disclaimerEn}
            </p>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 6: Designed for Diverse Industries
          ========================================================================= */}
      <section id="industries" className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'مرونة قطاعية كاملة' : 'Industry Adaptability'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight mt-1">
              {isAr
                ? 'مصممة لتلبية متطلبات مختلف القطاعات الاقتصادية'
                : 'Configurable Architecture for Diverse Industry Verticals'}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {isAr
                ? 'تتيح نبض المواهب تخصيص مسميات الوظائف، ومعايير التقييم، ومؤشرات الأداء لتناسب طبيعة كل نشاط تجاري أو خدمي.'
                : 'Configure hierarchical branches, job descriptions, evaluation frameworks, and KPI rubrics matched to your sector.'}
            </p>
          </div>

          {/* Industry Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.industries.map((ind, idx) => (
              <div
                key={idx}
                className="bg-slate-50/70 rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-[#168B74] transition"
              >
                <h3 className="font-bold text-base text-[#102B46]">
                  {isAr ? ind.titleAr : ind.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? ind.descAr : ind.descEn}
                </p>
                <div className="pt-2 border-t border-slate-200/80 text-[11px] font-semibold text-[#168B74]">
                  {isAr ? ind.exampleAr : ind.exampleEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 7: Business Outcomes (What Customers Gain)
          ========================================================================= */}
      <section className="py-24 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'عائد حقيقي وملموس' : 'Business Value Outcomes'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight mt-1">
              {isAr
                ? 'ما الذي يتغير فعلياً عندما تعتمد مؤسستك منصة نبض المواهب؟'
                : 'What Changes When Your Organization Implements TalentPulse?'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.outcomes.map((out, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5 shadow-xs"
              >
                <div className="h-8 w-8 rounded-lg bg-emerald-50 text-[#168B74] flex items-center justify-center font-bold text-xs">
                  0{idx + 1}
                </div>
                <h3 className="font-bold text-base text-[#102B46]">
                  {isAr ? out.titleAr : out.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? out.descAr : out.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 8: Security, Privacy & Enterprise Architecture
          ========================================================================= */}
      <section id="security" className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-2">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'الحوكمة والأمان' : 'Trust & Architecture'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight">
              {isAr ? content.security.titleAr : content.security.titleEn}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isAr ? content.security.subtitleAr : content.security.subtitleEn}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {content.security.items.map((sec, idx) => (
              <div
                key={idx}
                className="bg-slate-50/70 rounded-2xl border border-slate-200 p-6 space-y-2"
              >
                <h3 className="font-bold text-base text-[#102B46]">
                  {isAr ? sec.titleAr : sec.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? sec.descAr : sec.descEn}
                </p>
              </div>
            ))}
          </div>

          {/* Honest Transparent Platform Limitation Disclosure */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">{isAr ? 'تنويه البنية التحتية: ' : 'Infrastructure Note: '}</span>
            {isAr ? content.security.storageNoteAr : content.security.storageNoteEn}
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 9: Interactive Product Demonstration Callout
          ========================================================================= */}
      <section className="py-20 bg-gradient-to-r from-[#102B46] to-[#168B74] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 text-center md:text-start max-w-2xl">
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">
              {isAr ? 'تجربة حية بدون أي تسجيل' : 'Live Interactive Demo Available'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {isAr
                ? 'استكشف منصة نبض المواهب الآن لـ 1,248 موظفاً'
                : 'Explore the Complete TalentPulse Platform Now with 1,248 Records'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
              {isAr
                ? 'تصفح بيانات مجموعة أيبكس الدولية، واختبر مصفوفة المواهب التساعية، ومحاكي التنبؤ، ومساعد الذكاء الاصطناعي بحرية تامة.'
                : 'Browse realistic employee profiles, test the 9-box talent matrix, simulate workforce forecasts, and query the AI copilot without creating an account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenDemo}
            className="px-8 py-4 rounded-xl bg-white text-[#102B46] hover:bg-slate-100 font-extrabold text-xs uppercase tracking-wider shadow-lg transition cursor-pointer shrink-0"
          >
            {isAr ? 'فتح العرض التفاعلي الكامل' : 'Launch Interactive Demo'}
          </button>
        </div>
      </section>

      {/* =========================================================================
          Section 10: Subscription & Customer Onboarding Journey
          ========================================================================= */}
      <section className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs font-bold text-[#168B74] uppercase tracking-wider">
              {isAr ? 'رحلة الشراكة المؤسسية' : 'Onboarding & Licensing'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#102B46] tracking-tight">
              {isAr
                ? 'كيف تبدأ مؤسستك رحلة الذكاء المؤسسي مع نبض المواهب؟'
                : 'How Your Organization Begins with TalentPulse'}
            </h2>
          </div>

          {/* 6 Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {content.onboardingSteps.map((step) => (
              <div
                key={step.step}
                className="p-6 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2"
              >
                <span className="text-xs font-mono font-bold text-[#168B74]">
                  {step.step}.
                </span>
                <h3 className="font-bold text-sm text-[#102B46]">
                  {isAr ? step.titleAr : step.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr ? step.descAr : step.descEn}
                </p>
              </div>
            ))}
          </div>

          {/* Pricing Tiers Preview */}
          <div className="pt-8 space-y-6">
            <h3 className="text-center font-bold text-lg text-[#102B46]">
              {isAr ? 'باقات الاشتراك المؤسسي' : 'Enterprise Subscription Tiers'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {content.tiers.map((tier) => (
                <div
                  key={tier.code}
                  className={`rounded-2xl p-7 space-y-5 transition ${
                    tier.highlighted
                      ? 'border-2 border-[#168B74] bg-emerald-50/30 shadow-md relative'
                      : 'border border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  {tier.highlighted && (
                    <span className="absolute -top-3 end-6 bg-[#168B74] text-white text-[10px] font-bold px-3 py-0.5 rounded-full">
                      {isAr ? 'الأكثر طلباً' : 'Most Popular'}
                    </span>
                  )}
                  <div>
                    <h4 className="font-bold text-lg text-[#102B46]">
                      {isAr ? tier.nameAr : tier.nameEn}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      {isAr ? tier.targetAr : tier.targetEn}
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                    {(isAr ? tier.featuresAr : tier.featuresEn).map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <span className="text-[#168B74] font-bold">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setShowPresentationModal(true)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      tier.highlighted
                        ? 'bg-[#168B74] hover:bg-[#168B74]/90 text-white'
                        : 'border border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    {isAr ? 'طلب مناقشة الباقة' : 'Inquire for Enterprise'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Section 11: Final Call to Action
          ========================================================================= */}
      <section className="py-24 bg-gradient-to-b from-[#F8FAFC] to-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black text-[#102B46] tracking-tight">
            {isAr ? content.finalCta.headlineAr : content.finalCta.headlineEn}
          </h2>
          <p className="text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {isAr ? content.finalCta.subtextAr : content.finalCta.subtextEn}
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleOpenDemo}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#168B74] hover:bg-[#168B74]/90 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer"
            >
              {isAr ? content.finalCta.ctaDemoAr : content.finalCta.ctaDemoEn}
            </button>
            <button
              type="button"
              onClick={handleOpenApp}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#102B46] hover:bg-[#102B46]/90 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition cursor-pointer"
            >
              {isAr ? content.finalCta.ctaAppAr : content.finalCta.ctaAppEn}
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          Footer
          ========================================================================= */}
      <footer className="bg-[#102B46] text-white py-14 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3 md:col-span-1">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#168B74] text-white flex items-center justify-center font-bold text-xs">
                  TP
                </div>
                <span className="font-bold text-sm tracking-tight">TalentPulse</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                {isAr
                  ? 'منصة ذكاء وإدارة وتطوير القوى العاملة — نبض المواهب.'
                  : 'Enterprise AI Workforce Intelligence & Talent Management Platform.'}
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                {isAr ? content.brand.taglineAr : content.brand.taglineEn}
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold text-slate-200 block">{isAr ? 'المنصة' : 'Platform'}</span>
              <ul className="space-y-1.5 text-slate-400">
                <li>
                  <button type="button" onClick={handleOpenDemo} className="hover:text-white transition cursor-pointer">
                    {isAr ? 'العرض التفاعلي (/demo)' : 'Interactive Demo (/demo)'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={handleOpenApp} className="hover:text-white transition cursor-pointer">
                    {isAr ? 'دخول التطبيق (/app)' : 'Access App (/app)'}
                  </button>
                </li>
                <li>
                  <a href="#differentiators" className="hover:text-white transition">
                    {isAr ? 'لماذا نبض المواهب' : 'Why TalentPulse'}
                  </a>
                </li>
                <li>
                  <a href="#modules" className="hover:text-white transition">
                    {isAr ? 'الوحدات المؤسسية' : 'Platform Modules'}
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold text-slate-200 block">{isAr ? 'القدرات والحلول' : 'Solutions'}</span>
              <ul className="space-y-1.5 text-slate-400">
                <li><a href="#problem" className="hover:text-white transition">{isAr ? 'الأهداف و KPIs' : 'Continuous OKRs & KPIs'}</a></li>
                <li><a href="#differentiators" className="hover:text-white transition">{isAr ? 'مصفوفة المواهب' : 'Nine-Box Matrix'}</a></li>
                <li><a href="#copilot" className="hover:text-white transition">{isAr ? 'مساعد الذكاء الاصطناعي' : 'AI HR Copilot'}</a></li>
                <li><a href="#industries" className="hover:text-white transition">{isAr ? 'القطاعات المدعومة' : 'Supported Verticals'}</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <span className="font-bold text-slate-200 block">{isAr ? 'الأمان واللغة' : 'Security & Language'}</span>
              <ul className="space-y-1.5 text-slate-400">
                <li><a href="#security" className="hover:text-white transition">{isAr ? 'معايير الأمان' : 'Enterprise Isolation'}</a></li>
                <li>
                  <button type="button" onClick={handleToggleLanguage} className="hover:text-white transition cursor-pointer">
                    {isAr ? 'Switch to English' : 'التحويل إلى العربية'}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px]">
            <p>© {new Date().getFullYear()} TalentPulse (نبض المواهب). All rights reserved.</p>
            <p>
              {isAr
                ? 'منصة مؤسسية متعددة المستأجرين مصممة للإدارة الاستراتيجية للقوى العاملة.'
                : 'Enterprise multi-tenant platform engineered for strategic workforce intelligence.'}
            </p>
          </div>
        </div>
      </footer>

      {/* =========================================================================
          Request Presentation Modal
          ========================================================================= */}
      {showPresentationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-black text-lg text-[#102B46]">
                  {isAr ? 'طلب عرض مخصص لمؤسستك' : 'Request Enterprise Presentation'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAr
                    ? 'جلسة استعراض مخصصة تركز على أهداف واحتياجات مؤسستك.'
                    : 'Personalized walkthrough aligned to your workforce requirements.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPresentationModal(false);
                  setPresentationRequested(false);
                }}
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {presentationRequested ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
                <p className="font-bold">
                  {isAr ? 'تم استلام طلبك بنجاح' : 'Request Received Successfully'}
                </p>
                <p className="text-emerald-800 leading-relaxed">
                  {isAr
                    ? 'شكراً لاهتمامك بنبض المواهب. سيتواصل معك فريق الاستشارات المؤسسية قريباً لترتيب الجلسة.'
                    : 'Thank you for your interest in TalentPulse. Our enterprise advisory team will be in touch shortly.'}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPresentationModal(false);
                      setPresentationRequested(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#168B74] text-white font-bold text-xs transition cursor-pointer"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRequestPresentation} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isAr ? 'الاسم والمنصب' : 'Full Name & Title'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isAr ? 'مثال: سارة أحمد - مديرة الموارد البشرية' : 'e.g. Sarah Smith - CHRO'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isAr ? 'البريد الإلكتروني المؤسسي' : 'Work Email'}
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isAr ? 'اسم المؤسسة' : 'Organization Name'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isAr ? 'اسم الشركة أو المجموعة' : 'Company or Group Name'}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isAr ? 'حجم القوى العاملة التقريبي' : 'Workforce Headcount'}
                  </label>
                  <select
                    value={orgSizeInput}
                    onChange={(e) => setOrgSizeInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#168B74]"
                  >
                    <option value="under-100">{isAr ? 'أقل من 100 موظف' : 'Under 100 Employees'}</option>
                    <option value="100-500">{isAr ? '100 إلى 500 موظف' : '100 - 500 Employees'}</option>
                    <option value="500-1000">{isAr ? '500 إلى 1,000 موظف' : '500 - 1,000 Employees'}</option>
                    <option value="over-1000">{isAr ? 'أكثر من 1,000 موظف (مجموعة كبرى)' : '1,000+ Employees (Enterprise Group)'}</option>
                  </select>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPresentationModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#102B46] hover:bg-[#102B46]/90 text-white font-bold transition cursor-pointer"
                  >
                    {isAr ? 'إرسال الطلب' : 'Submit Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
