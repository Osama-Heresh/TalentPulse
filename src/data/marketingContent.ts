export interface MarketingContent {
  brand: {
    nameEn: string;
    nameAr: string;
    taglineEn: string;
    taglineAr: string;
  };
  hero: {
    badgeEn: string;
    badgeAr: string;
    headlineEn: string;
    headlineAr: string;
    subtextEn: string;
    subtextAr: string;
    ctaDemoEn: string;
    ctaDemoAr: string;
    ctaAppEn: string;
    ctaAppAr: string;
    captionEn: string;
    captionAr: string;
  };
  problems: {
    sectionTitleEn: string;
    sectionTitleAr: string;
    sectionSubtitleEn: string;
    sectionSubtitleAr: string;
    items: Array<{
      titleEn: string;
      titleAr: string;
      descEn: string;
      descAr: string;
    }>;
    conclusionEn: string;
    conclusionAr: string;
  };
  differentiators: Array<{
    id: string;
    number: string;
    headlineEn: string;
    headlineAr: string;
    subheadEn: string;
    subheadAr: string;
    explanationEn: string;
    explanationAr: string;
    workflowEn?: string[];
    workflowAr?: string[];
    featuresEn: string[];
    featuresAr: string[];
    benefitsEn: string[];
    benefitsAr: string[];
    ethicalNoteEn?: string;
    ethicalNoteAr?: string;
  }>;
  modules: Array<{
    id: string;
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
    icon: string;
  }>;
  copilot: {
    titleEn: string;
    titleAr: string;
    subtitleEn: string;
    subtitleAr: string;
    disclaimerEn: string;
    disclaimerAr: string;
    sampleQueries: Array<{
      qEn: string;
      qAr: string;
      aEn: string;
      aAr: string;
    }>;
  };
  industries: Array<{
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
    exampleEn: string;
    exampleAr: string;
  }>;
  outcomes: Array<{
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
  }>;
  security: {
    titleEn: string;
    titleAr: string;
    subtitleEn: string;
    subtitleAr: string;
    items: Array<{
      titleEn: string;
      titleAr: string;
      descEn: string;
      descAr: string;
    }>;
    storageNoteEn: string;
    storageNoteAr: string;
  };
  onboardingSteps: Array<{
    step: string;
    titleEn: string;
    titleAr: string;
    descEn: string;
    descAr: string;
  }>;
  tiers: Array<{
    code: string;
    nameEn: string;
    nameAr: string;
    targetEn: string;
    targetAr: string;
    featuresEn: string[];
    featuresAr: string[];
    highlighted?: boolean;
  }>;
  finalCta: {
    headlineEn: string;
    headlineAr: string;
    subtextEn: string;
    subtextAr: string;
    ctaDemoEn: string;
    ctaDemoAr: string;
    ctaAppEn: string;
    ctaAppAr: string;
  };
}

export const MARKETING_DATA: MarketingContent = {
  brand: {
    nameEn: 'TalentPulse',
    nameAr: 'نبض المواهب',
    taglineEn: 'Measure Performance. Discover Potential. Develop People.',
    taglineAr: 'من تقييم الأداء إلى تطوير القدرات واتخاذ القرار.',
  },
  hero: {
    badgeEn: 'Enterprise AI Workforce Intelligence',
    badgeAr: 'منصة ذكاء وإدارة وتطوير القوى العاملة',
    headlineEn: 'Your Workforce Is Your Greatest Asset. Make Every Decision Count.',
    headlineAr: 'قوة مؤسستك تبدأ من موظفيها. حوّل بيانات الموارد البشرية إلى قرارات ذكية.',
    subtextEn:
      'TalentPulse transforms workforce data into actionable intelligence. Connect employee performance, skills, development, talent potential and strategic workforce planning in one integrated AI-powered platform.',
    subtextAr:
      'تجمع نبض المواهب إدارة الأداء والمهارات والتطوير الوظيفي وتحليل المواهب والتخطيط الاستراتيجي للقوى العاملة ضمن منصة ذكية ومتكاملة.',
    ctaDemoEn: 'Explore Interactive Demo',
    ctaDemoAr: 'استكشف العرض التفاعلي',
    ctaAppEn: 'Access TalentPulse',
    ctaAppAr: 'الدخول إلى المنصة',
    captionEn: 'Enterprise-ready · Multi-tenant architecture · Bilingual EN/AR',
    captionAr: 'جاهزية مؤسسية · بنية متعددة المستأجرين · واجهة ثنائية اللغة',
  },
  problems: {
    sectionTitleEn: 'The Disconnected Workforce Dilemma',
    sectionTitleAr: 'تحديات إدارة القوى العاملة التقليدية',
    sectionSubtitleEn:
      'Most organizations manage talent through fragmented tools, isolated annual reviews, and spreadsheet estimations that obscure genuine capability.',
    sectionSubtitleAr:
      'تعاني معظم المنصات التقليدية من تشتت البيانات بين تقييمات سنوية منفصلة، ومؤشرات أداء غير مترابطة، وملفات مهارات غير محدثة.',
    items: [
      {
        titleEn: 'Disconnected Evaluations',
        titleAr: 'تقييمات منفصلة عن واقع العمل',
        descEn: 'Employee appraisals occur in annual isolation, disconnected from daily milestone completions, peer collaboration, and objective deliverables.',
        descAr: 'تتم تقييمات الموظفين دورياً بمعزل عن الإنجازات اليومية، مما يجعلها انطباعية وتفتقر للأدلة الملموسة.',
      },
      {
        titleEn: 'Annual Appraisal Blindspots',
        titleAr: 'انعدام الرؤية المستمرة للأداء',
        descEn: 'Leadership lacks real-time visibility into workforce progress, discovering performance blockages months after they materialize.',
        descAr: 'تفتقر الإدارة التنفيذية إلى رؤية مباشرة لمسار أداء الموظفين، ولا تظهر المشكلات إلا في نهاية العام.',
      },
      {
        titleEn: 'Inconsistent KPI Measurement',
        titleAr: 'صعوبة قياس الأهداف ومؤشرات الأداء',
        descEn: 'Goals lack standard quantitative formulas, higher-is-better and lower-is-better distinctions, or automated task progress tracking.',
        descAr: 'غياب صيغ معيارية ومحددة للمؤشرات، مما يؤدي إلى عدم وضوح أوزان الأهداف وطرق احتسابها.',
      },
      {
        titleEn: 'Invisible Skills Gaps',
        titleAr: 'فجوات مهارات غير مرئية عبر الأقسام',
        descEn: 'Organizations invest heavily in hiring while remaining unaware of exact competency deficiencies already hindering existing teams.',
        descAr: 'صعوبة تحديد الفجوات المهارية بدقة، مما يدفع الشركات للتوظيف الخارجي بدلاً من تأهيل كفاءاتها.',
      },
      {
        titleEn: 'Untracked Training Investments',
        titleAr: 'استثمارات تدريبية غير متصلة بأثر ملموس',
        descEn: 'Learning budgets are allocated without measurable pre- and post-training capability evaluations or link to strategic position needs.',
        descAr: 'إنفاق ميزانيات تدريب ضخمة دون قياس أثر التدريب الفعلي على أداء الموظف أو جاهزيته الوظيفية.',
      },
      {
        titleEn: 'Assumption-Based Succession',
        titleAr: 'تعاقب وظيفي مبني على التخمين لا الأدلة',
        descEn: 'Critical leadership roles lack objective readiness pipelines, creating major continuity risks whenever senior staff depart.',
        descAr: 'غياب خطط تعاقب واضحة ومبنية على الجدارة للوظائف الحرجة، مما يهدد استمرارية العمل عند مغادرة القيادات.',
      },
      {
        titleEn: 'Executive Decision Silos',
        titleAr: 'غياب رؤية موحدة لقيادات المؤسسة',
        descEn: 'CEOs, CFOs, and HR Directors navigate divergent datasets, preventing cohesive multi-year workforce capability planning.',
        descAr: 'تضارب البيانات بين الإدارات المالية والتنفيذية والموارد البشرية يمنع التخطيط المستقبلي السليم.',
      },
    ],
    conclusionEn:
      'TalentPulse connects these disconnected processes into one intelligent workforce management and decision-support environment.',
    conclusionAr:
      'تربط نبض المواهب هذه العمليات المنفصلة في بيئة موحدة وذكية لإدارة وتطوير القوى العاملة ودعم اتخاذ القرار.',
  },
  differentiators: [
    {
      id: 'diff-continuous-performance',
      number: '01',
      headlineEn: 'Performance Should Be Measured Throughout the Year, Not Just Once a Year.',
      headlineAr: 'قياس الأداء مسار مستمر طوال العام، وليس حدثاً سنوياً عابراً.',
      subheadEn: 'Continuous, Evidence-Based Performance Intelligence',
      subheadAr: 'إدارة أداء مبنية على الأدلة والمؤشرات المستمرة',
      explanationEn:
        'TalentPulse bridges strategic goals to daily operations by linking organizational objectives directly with employee tasks, milestones, and calibrated evaluations.',
      explanationAr:
        'تربط المنصة الأهداف الاستراتيجية الكبرى بالمهام التنفيذية اليومية، مع توثيق الأدلة ومتابعة الإنجاز لحظة بلحظة.',
      featuresEn: [
        'Cascading organizational, departmental, and individual objectives (OKRs).',
        'Direct task tracking, milestone verification, and progress percentage rollups.',
        'Seven KPI metric types with higher-is-better and lower-is-better calibration.',
        'Continuous manager check-ins and performance timeline event logging.',
      ],
      featuresAr: [
        'أهداف متسلسلة من المستوى المؤسسي إلى القسمي ثم الفردي.',
        'تتبع مباشر للمهام مع أدلة الإنجاز وتحديث تلقائي لنسب التقدم.',
        'سبعة أنواع من مؤشرات الأداء (KPIs) تدعم صيغ القياس التصاعدية والتنازلية.',
        'جلسات متابعة دورية (Check-ins) وتوثيق زمني لجميع محطات الأداء.',
      ],
      benefitsEn: [
        'More transparent, defensible performance evaluations based on verified artifacts.',
        'Early detection of struggling objectives before cycle deadlines expire.',
        'Clear alignment between company priorities and individual responsibilities.',
      ],
      benefitsAr: [
        'تقييمات عادلة وموثقة تستند إلى أدلة وإنجازات مسجلة.',
        'اكتشاف مبكر للعثرات وتصحيح المسار قبل انتهاء الفترات الزمنية.',
        'مواءمة كاملة بين تطلعات الإدارة وواجبات الموظفين اليومية.',
      ],
    },
    {
      id: 'diff-skills-learning',
      number: '02',
      headlineEn: 'Turn Skills Gaps into Development Opportunities.',
      headlineAr: 'حوّل فجوات المهارات إلى مسارات نمو وتطوير واعدة.',
      subheadEn: 'AI-Powered Skills Gap & Learning Intelligence',
      subheadAr: 'ذكاء ردم فجوات الكفاءات والتطوير الفردي',
      explanationEn:
        'Instead of generic training lists, TalentPulse compares verified position competency profiles with employee evaluations to pinpoint precise capability deficiencies.',
      explanationAr:
        'بدلاً من التدريب العشوائي، تقارن المنصة متطلبات الوظيفة بكفاءات الموظف الفعلية لتحديد الفجوات بدقة واقتراح برامج التطوير المناسبة.',
      workflowEn: [
        'Position Requirements',
        'Skills Assessment',
        'Gap Identification',
        'Individual Development Plan',
        'Training Recommendations',
        'Effectiveness Evaluation',
      ],
      workflowAr: [
        'متطلبات الوظيفة',
        'تقييم المهارات',
        'تحديد الفجوات',
        'خطة التطوير الفردي',
        'توصيات التدريب',
        'قياس الأثر والفاعلية',
      ],
      featuresEn: [
        'Algorithmic skills-gap scoring across all departments and job families.',
        'Personalized Individual Development Plans (IDPs) with defined milestones.',
        'Curated training program recommendations mapped to identified deficiencies.',
        'Pre- and post-training assessment to verify tangible capability growth.',
      ],
      featuresAr: [
        'احتساب دقيق لدرجات الفجوات المهارية لكل قسم ومستوى وظيفي.',
        'خطط تطوير فردية (IDP) مصممة خصيصاً لكل موظف بمواعيد وأهداف واضحة.',
        'ترشيح برامج تدريبية تسد فجوات الكفاءات المحددة مباشرة.',
        'تقييم قبلي وبعدي للتأكد من المردود الفعلي للتدريب على الموظف.',
      ],
      benefitsEn: [
        'Maximized return on learning budgets through targeted intervention.',
        'Accelerated internal mobility and promotion readiness.',
        'Clear, motivating career growth pathways for ambitious employees.',
      ],
      benefitsAr: [
        'تعظيم العائد على الاستثمار في ميزانيات التدريب والتأهيل.',
        'تسريع وتيرة الترقية الداخلية وتدوير الكفاءات بين الأقسام.',
        'مسارات تطور مهني واضحة ومحفزة للمواهب الواعدة.',
      ],
    },
    {
      id: 'diff-talent-matrix',
      number: '03',
      headlineEn: 'Discover Potential Through Evidence, Not Assumptions.',
      headlineAr: 'اكتشف المواهب الواعدة بالأدلة الملموسة لا بالانطباعات.',
      subheadEn: 'Evidence-Based Talent Intelligence & Nine-Box Calibration',
      subheadAr: 'ذكاء المواهب ومصفوفة التساعية (Nine-Box Matrix)',
      explanationEn:
        'TalentPulse evaluates performance and potential as independent dimensions, preventing current output from masking future leadership capacity.',
      explanationAr:
        'تفصل المنصة بدقة بين الأداء الحالي والإمكانات المستقبلية، مما يمنع الخلط الشائع بين الإنجاز الروتيني والقدرة على القيادة.',
      featuresEn: [
        'Interactive Nine-Box Talent Matrix with box-level distribution calibration.',
        'Independent potential scoring calibrated across behavioral rubrics.',
        'Explicit "Insufficient Evidence" designation preventing premature labeling.',
        'Talent risk and growth category segregation.',
      ],
      featuresAr: [
        'مصفوفة تساعية تفاعلية لمعايرة وتوزيع المواهب حسب الأداء والإمكانات.',
        'تقييم مستقل للقدرات الكامنة مبني على معايير سلوكية معتمدة.',
        'تصنيف "أدلة غير كافية" يمنع الحكم المتسرع على الموظفين الجدد.',
        'تحديد دقيق لفئات النجوم، والداعمين، والموظفين المحتاجين للدعم.',
      ],
      benefitsEn: [
        'Unbiased, transparent talent reviews that build trust across leadership.',
        'Targeted retention strategies focused on genuine high-impact contributors.',
        'Structured support plans for underperforming team members.',
      ],
      benefitsAr: [
        'مراجعات مواهب شفافة وموضوعية تعزز ثقة الموظفين والقيادات.',
        'استراتيجيات استباقية للاحتفاظ بالكوادر النادرة والمؤثرة.',
        'خطط دعم واضحة لتأهيل الموظفين الذين يواجهون صعوبات.',
      ],
      ethicalNoteEn: 'AI provides calibrated decision-support for authorized managers; it never replaces managerial judgment or claims infallible human insight.',
      ethicalNoteAr: 'الذكاء الاصطناعي أداة لدعم اتخاذ القرار وتوجيه المديرين المخولين، ولا يحل محل التقدير الإنساني أو يدعي معرفة الغيب.',
    },
    {
      id: 'diff-succession-retention',
      number: '04',
      headlineEn: "Prepare Your Organization for Tomorrow's Leadership Needs.",
      headlineAr: 'استعد للغد واضمن جاهزية القيادات البديلة للمناصب الحرجة.',
      subheadEn: 'Succession & Organizational Retention Intelligence',
      subheadAr: 'تعاقب القيادات والاستقرار المؤسسي',
      explanationEn:
        'TalentPulse maps mission-critical roles, builds structured talent benches, and assesses organizational retention health to safeguard institutional continuity.',
      explanationAr:
        'تحدد المنصة الوظائف والمناصب الاستراتيجية في المؤسسة، وتبني خطط تعاقب متدرجة الجاهزية تضمن استمرارية الأعمال بسلاسة.',
      featuresEn: [
        'Critical position identification based on operational and strategic impact.',
        'Multi-tiered successor benches: Ready-Now, 1–2 Years, and 3+ Years pipelines.',
        'Organizational retention indicators tracking department stability health.',
        'Institutional capability mapping to prevent single-point knowledge loss.',
      ],
      featuresAr: [
        'تحديد الوظائف الحرجة استناداً إلى أثرها المباشر على العمليات.',
        'قوائم خلفاء متعددة الجاهزية: جاهز فوراً، خلال سنة إلى سنتين، أو على المدى المتوسط.',
        'مؤشرات استقرار تنظيمي تقيس مستويات الرضا والاستقرار المؤسسي.',
        'حماية المعرفة المؤسسية من التلاشي عند تقاعد أو انتقال الكفاءات.',
      ],
      benefitsEn: [
        'Zero downtime when key leadership transitions occur.',
        'Clear visibility into vacant leadership benches before departures happen.',
        'Strategic continuity protecting enterprise valuation and momentum.',
      ],
      benefitsAr: [
        'انتقال قيادي سلس وسريع دون أي ارتباك في سير العمليات.',
        'رؤية مبكرة لأي شواغر قيادية غير مغطاة بخلفاء مؤهلين.',
        'حماية الأصول المعرفية والقيمة السوقية للمؤسسة واستقرارها.',
      ],
      ethicalNoteEn: 'Retention telemetry measures aggregate organizational stability factors; it does not claim to predict individual personal intent.',
      ethicalNoteAr: 'تحليلات الاستقرار ترصد العوامل المؤسسية المجمعة، ولا تدعي التنبؤ بالنوايا الشخصية الفردية للموظفين.',
    },
    {
      id: 'diff-strategic-planning',
      number: '05',
      headlineEn: 'Move from Managing Employees to Planning Organizational Capability.',
      headlineAr: 'انتقل من الإدارة الروتينية للأفراد إلى التخطيط الاستراتيجي للقدرات.',
      subheadEn: 'Strategic Workforce Planning & Executive Intelligence',
      subheadAr: 'التخطيط الاستراتيجي للقوى العاملة والتحليلات التنفيذية',
      explanationEn:
        'TalentPulse empowers executive teams to simulate multi-year growth scenarios, forecast headcount needs, and align workforce investments with strategic roadmaps.',
      explanationAr:
        'تتيح المنصة للإدارات العليا محاكاة سيناريوهات التوسع والانكماش، والتنبؤ باحتياجات التوظيف لسنوات قادمة وفق معطيات واضحة.',
      featuresEn: [
        'Executive workforce dashboard synthesizing headcount, tenure, and cost plans.',
        'Multi-horizon headcount forecasting (1-year, 3-year, and 5-year projections).',
        'Scenario modeling: regional expansion, automation restructuring, and M&A integration.',
        'Rigorous separation between verified historical facts and projection assumptions.',
      ],
      featuresAr: [
        'لوحات قيادة تنفيذية شاملة تجمع أعداد الموظفين ومتوسطات الخدمة وخطط التكاليف.',
        'نماذج تنبؤ متعددة الآفاق تغطي احتياجات سنة و3 سنوات و5 سنوات.',
        'محاكاة سيناريوهات التوسع الإقليمي، والأتمتة، والاندماجات والاستحواذات.',
        'فصل قاطع بين البيانات التاريخية الموثقة والافتراضات التنبؤية.',
      ],
      benefitsEn: [
        'Aligned hiring pace matched to verified revenue and operational projections.',
        'Proactive capability building ahead of major organizational shifts.',
        'Actionable executive briefings presented clearly in English and Arabic.',
      ],
      benefitsAr: [
        'تنسيق وتيرة التوظيف مع معدلات النمو والإيرادات التشغيلية الفعلية.',
        'بناء القدرات والمهارات استباقياً قبل بدء التحولات الكبرى في السوق.',
        'تقارير تنفيذية متقدمة وموجزة مصممة لرؤساء مجالس الإدارة والمديرين التنفيذيين.',
      ],
    },
  ],
  modules: [
    {
      id: 'org',
      titleEn: 'Organization Builder',
      titleAr: 'الهيكل التنظيمي والفروع',
      descEn: 'Model multi-branch structures, departments, and reporting hierarchies with total clarity.',
      descAr: 'بناء وتحديث الهياكل المؤسسية، والفروع، والإدارات، وخطوط التبعية الإدارية بدقة.',
      icon: 'Building2',
    },
    {
      id: 'emp',
      titleEn: 'Employee Intelligence',
      titleAr: 'سجلات وملفات الموظفين',
      descEn: 'Comprehensive career histories, verified qualifications, job allocations, and profile tracking.',
      descAr: 'ملفات تفصيلية تشمل السجلات المهنية، والمؤهلات، والمهام الحالية، وتاريخ الإنجاز.',
      icon: 'Users',
    },
    {
      id: 'cv',
      titleEn: 'CV & Profile Parsing',
      titleAr: 'تحليل السير الذاتية بالذكاء الاصطناعي',
      descEn: 'Extract and structure candidate and employee skills directly into organized competency profiles.',
      descAr: 'استخراج المهارات والخبرات آلياً من السير الذاتية ودمجها في بطاقات الكفاءات.',
      icon: 'FileText',
    },
    {
      id: 'eval',
      titleEn: 'Performance Evaluations',
      titleAr: 'إدارة دورات التقييم',
      descEn: 'Configurable evaluation cycles, multi-manager reviews, score weighting, and grade calibration.',
      descAr: 'دورات تقييم مخصصة، مراجعات متعددة المراحل، أوزان نسبية، ومعايرة عادلة للدرجات.',
      icon: 'Award',
    },
    {
      id: 'okr',
      titleEn: 'Objectives, Tasks & KPIs',
      titleAr: 'الأهداف المستمرة ومؤشرات الأداء',
      descEn: 'Cascading goals with real-time milestone checkboxes and seven quantitative KPI metric types.',
      descAr: 'أهداف ذكية مرتبطة بمهام تنفيذية، وتتبع لسبعة أنواع معتمدة من مؤشرات الأداء.',
      icon: 'Target',
    },
    {
      id: 'lnd',
      titleEn: 'Learning & Development',
      titleAr: 'التدريب وتطوير الكفاءات',
      descEn: 'Position competency mapping, Individual Development Plans, and pre/post training measurement.',
      descAr: 'تحديد الفجوات التدريبية، خطط التطوير الفردي (IDP)، وقياس الأثر قبل وبعد التدريب.',
      icon: 'GraduationCap',
    },
    {
      id: 'talent',
      titleEn: 'Talent & Retention Health',
      titleAr: 'ذكاء المواهب والاستقرار',
      descEn: 'Nine-Box matrix visualization, potential assessments, and aggregate retention telemetry.',
      descAr: 'مصفوفة التساعية، تقييم القدرات الكامنة، ومؤشرات الاستقرار المؤسسي.',
      icon: 'Compass',
    },
    {
      id: 'succ',
      titleEn: 'Succession Planning',
      titleAr: 'تعاقب القيادات والمناصب الحرجة',
      descEn: 'Critical role registers, ready-now successor pipelines, and continuity safeguards.',
      descAr: 'سجل الوظائف الاستراتيجية، وقوائم الخلفاء الجاهزين لضمان استمرارية الأعمال.',
      icon: 'GitFork',
    },
    {
      id: 'copilot',
      titleEn: 'AI HR Copilot',
      titleAr: 'مساعد الموارد البشرية الذكي',
      descEn: 'Natural language queries over organizational data supporting managerial decisions.',
      descAr: 'استعلام ذكي باللغة الطبيعية عن القوى العاملة لدعم قرارات المديرين التنفيذيين.',
      icon: 'Bot',
    },
    {
      id: 'analytics',
      titleEn: 'Workforce Analytics',
      titleAr: 'التحليلات والتنبؤ بالقوى العاملة',
      descEn: 'Interactive forecasting simulators, tenure distributions, and competency coverage metrics.',
      descAr: 'محاكاة التنبؤ بالقوى العاملة، وتحليل فترات الخدمة، ومؤشرات تغطية الكفاءات.',
      icon: 'BarChart3',
    },
    {
      id: 'strat',
      titleEn: 'Strategic Workforce Planning',
      titleAr: 'التخطيط الاستراتيجي المستقبلي',
      descEn: 'Multi-year expansion scenarios, automated restructuring models, and cost summaries.',
      descAr: 'سيناريوهات التوسع 3-5 سنوات، ونماذج أتمتة العمليات، وتخطيط تكاليف القوى العاملة.',
      icon: 'TrendingUp',
    },
    {
      id: 'integrations',
      titleEn: 'Enterprise Integration Center',
      titleAr: 'مركز التكامل مع الأنظمة المؤسسية',
      descEn: 'Connect with Workday, SAP, Oracle, payroll gateways, LMS platforms, and public REST APIs.',
      descAr: 'ربط سلس مع أنظمة الموارد البشرية، وتخطيط الموارد (ERP)، وبوابات الرواتب، وواجهات API.',
      icon: 'Cpu',
    },
    {
      id: 'saas',
      titleEn: 'Multi-Tenant SaaS Administration',
      titleAr: 'إدارة الاشتراكات والمستأجرين',
      descEn: 'Tiered entitlements, quota management, automated invoicing, and role-based permissions.',
      descAr: 'إدارة باقات الاشتراك، وحصص الموظفين والذكاء الاصطناعي، وإصدار الفواتير الرسمية.',
      icon: 'ShieldCheck',
    },
  ],
  copilot: {
    titleEn: 'AI-Powered Decision Support for People Leaders',
    titleAr: 'مساعد الذكاء الاصطناعي لدعم قرارات القيادات التنفيذية',
    subtitleEn: 'Ask direct questions in English or Arabic and receive synthesized findings rooted in your authorized organization data.',
    subtitleAr: 'اطرح استفساراتك باللغة العربية أو الإنجليزية واحصل على إجابات فورية مستندة إلى بيانات مؤسستك المعتمدة.',
    disclaimerEn: 'TalentPulse AI acts as decision support for authorized managers; it does not replace executive accountability or human judgment.',
    disclaimerAr: 'يعمل الذكاء الاصطناعي كمساعد تحليلي لدعم المديرين المخولين ولا يحل محل المسؤولية القيادية والتقدير الإنساني.',
    sampleQueries: [
      {
        qEn: 'Which departments have the largest skills gaps?',
        qAr: 'ما هي الأقسام التي تعاني من أكبر فجوات في المهارات؟',
        aEn: 'Operations & Supply Chain exhibits the highest competency gap (16.8%), primarily driven by new automated warehouse protocols. Engineering follows at 14.2% due to emerging cloud security requirements.',
        aAr: 'يسجل قطاع العمليات وسلاسل الإمداد أكبر فجوة كفاءات (16.8٪) بسبب بروتوكولات الأتمتة الجديدة. يليه قطاع الهندسة (14.2٪) بسبب معايير أمن السحابة المتقدمة.',
      },
      {
        qEn: 'Which critical positions lack ready-now successors?',
        qAr: 'ما هي الوظائف الحرجة التي تفتقر لخلفاء جاهزين فوراً؟',
        aEn: 'Across 84 identified critical positions, 12 roles currently lack an immediate successor. Priority attention is recommended for Regional Operations Director and Head of Enterprise Treasury.',
        aAr: 'من بين 84 وظيفة حرجة معتمدة، هناك 12 وظيفة تفتقر لخلف جاهز فوراً، وتبرز الأولوية لمنصبي مدير العمليات الإقليمي ورئيس الخزينة المؤسسية.',
      },
      {
        qEn: 'What training investments should management prioritize?',
        qAr: 'ما هي أولويات التدريب التي يجب على الإدارة التركيز عليها؟',
        aEn: 'Top ROI allocations: 1) Advanced Cloud Infrastructure (Engineering), 2) Cross-Border B2B Negotiation (Sales), and 3) Predictive Logistics Analytics (Operations).',
        aAr: 'أفضل الاستثمارات التدريبية الموصى بها: 1) البنية السحابية المتقدمة (الهندسة)، 2) التفاوض المؤسسي الدولي (المبيعات)، 3) تحليلات اللوجستيات التنبؤية (العمليات).',
      },
      {
        qEn: 'What workforce requirements should we prepare for over the next three years?',
        qAr: 'ما هي متطلبات القوى العاملة التي يجب الاستعداد لها خلال الثلاث سنوات القادمة؟',
        aEn: 'Based on 10% annual revenue growth and 5% baseline attrition, you will require 210 net additions by Year 3, with 60% concentrated in software engineering and sales consulting.',
        aAr: 'بناءً على افتراض نمو 10٪ سنوياً ومعدل تسرب 5٪، ستحتاج المؤسسة إلى إضافة 210 كفاءة صافية بحلول العام الثالث، يتركز 60٪ منها في الاستشارات الفنية والتقنية.',
      },
    ],
  },
  industries: [
    {
      titleEn: 'Healthcare & Hospital Groups',
      titleAr: 'المستشفيات والقطاع الصحي',
      descEn: 'Track clinical credentialing, nursing competencies, continuous shift objectives, and department head succession.',
      descAr: 'إدارة مؤهلات الكادر الطبي والتمريضي، ومتابعة أداء الأقسام السريرية، وخطط تعاقب رؤساء الأقسام الطبية.',
      exampleEn: 'Clinical credential compliance and medical leadership continuity.',
      exampleAr: 'الامتثال للمؤهلات الطبية وضمان استمرارية القيادات الصحية.',
    },
    {
      titleEn: 'Universities & Educational Institutions',
      titleAr: 'الجامعات والمؤسسات التعليمية',
      descEn: 'Align faculty research goals, academic accreditation rubrics, administrative staff OKRs, and dean succession pipelines.',
      descAr: 'مواءمة أهداف البحث العلمي لأعضاء هيئة التدريس، ومعايير الاعتماد الأكاديمي، وتطوير الكفاءات الإدارية.',
      exampleEn: 'Academic accreditation readiness and research output tracking.',
      exampleAr: 'الجاهزية للاعتماد الأكاديمي وتتبع مخرجات النشر والأبحاث.',
    },
    {
      titleEn: 'Manufacturing & Industrial Groups',
      titleAr: 'المجموعات الصناعية والمصانع',
      descEn: 'Monitor safety KPIs, plant manager succession, engineering skills gaps, and shift productivity benchmarks.',
      descAr: 'متابعة مؤشرات السلامة المهنية، وتعاقب مديري المصانع، وسد فجوات المهارات الفنية لخطوط الإنتاج.',
      exampleEn: 'Zero-incident safety tracking and plant supervisor benches.',
      exampleAr: 'تتبع مؤشرات السلامة التشغيلية وجاهزية مشرفي المواقع.',
    },
    {
      titleEn: 'Construction & Engineering Contractors',
      titleAr: 'شركات المقاولات والهندسة',
      descEn: 'Evaluate project managers, track milestone delivery KPIs, build site leadership pipelines, and upskill technical trades.',
      descAr: 'تقييم مديري المشاريع، وتتبع مؤشرات إنجاز المراحل، وتأهيل مديري المواقع للمشاريع الكبرى.',
      exampleEn: 'Multi-site project leadership and engineering competence matrices.',
      exampleAr: 'إدارة قيادات المشاريع المتعددة ومصفوفات المهارات الهندسية.',
    },
    {
      titleEn: 'Financial Institutions & Banking',
      titleAr: 'البنوك والخدمات المالية',
      descEn: 'Strict governance compliance, risk management competencies, relationship manager OKRs, and executive treasury succession.',
      descAr: 'حوكمة مصرفية صارمة، وتتبع مهارات إدارة المخاطر والامتثال، وأهداف مديري العلاقات والخزينة.',
      exampleEn: 'Regulatory compliance tracking and wealth management development plans.',
      exampleAr: 'متابعة الالتزام الرقابي وخطط تطوير كوادر إدارة الثروات.',
    },
    {
      titleEn: 'Retail & Multi-Branch Trading',
      titleAr: 'شركات التجزئة وسلاسل الفروع',
      descEn: 'Area manager KPI rollups, branch customer satisfaction metrics, store supervisor pipelines, and front-line training.',
      descAr: 'متابعة مؤشرات أداء الفروع، ومؤشرات خدمة العملاء، وتأهيل مديري الفروع ومشرفي المبيعات.',
      exampleEn: 'Regional store performance and supervisor advancement pathways.',
      exampleAr: 'تحليل أداء الفروع الإقليمية ومسارات الترقية للمشرفين.',
    },
    {
      titleEn: 'Hospitality & Services',
      titleAr: 'الضيافة والخدمات الفندقية',
      descEn: 'Service excellence calibration, seasonal workforce planning, guest satisfaction KPIs, and hotel manager succession.',
      descAr: 'معايرة جودة الخدمة، والتخطيط للقوى العاملة الموسمية، ومؤشرات رضا الضيوف، وتعاقب مديري الفنادق.',
      exampleEn: 'Guest experience metrics and department supervisor readiness.',
      exampleAr: 'مؤشرات تجربة الضيوف وجاهزية رؤساء أقسام الضيافة.',
    },
  ],
  outcomes: [
    {
      titleEn: 'Transparent Performance Visibility',
      titleAr: 'شفافية كاملة في قياس الأداء',
      descEn: 'Eliminate subjective appraisal arguments with continuous milestone evidence and explicit mathematical KPI formulas.',
      descAr: 'القضاء على الخلافات التقييمية بفضل توثيق الإنجازات المستمر وصيغ المؤشرات الحسابية الدقيقة.',
    },
    {
      titleEn: 'Targeted Employee Development',
      titleAr: 'تطوير موجه ومثمر للكفاءات',
      descEn: 'Stop wasting training budgets on generic courses; target verifiable competency gaps directly linked to position requirements.',
      descAr: 'توجيه ميزانيات التدريب لمعالجة الفجوات الحقيقية بدلاً من الدورات العامة غير المجدية.',
    },
    {
      titleEn: 'Objective Talent Identification',
      titleAr: 'اكتشاف موضوعي للمواهب الكامنة',
      descEn: 'Identify high-potential future leaders systematically with calibrated Nine-Box evaluation rather than casual hallway reputations.',
      descAr: 'التعرف المنهجي على القيادات المستقبلية عبر مصفوفة التساعية بدلاً من الانطباعات الشخصية.',
    },
    {
      titleEn: 'Resilient Leadership Succession',
      titleAr: 'خطط تعاقب متينة للوظائف الاستراتيجية',
      descEn: 'Protect enterprise momentum by maintaining ready-now pipelines for critical executive and technical functions.',
      descAr: 'حماية استقرار المؤسسة بوجود خلفاء مؤهلين فورياً للمناصب القيادية والفنية الحساسة.',
    },
    {
      titleEn: 'Proactive Multi-Year Planning',
      titleAr: 'تخطيط استباقي متعدد السنوات',
      descEn: 'Simulate hiring pace, attrition impacts, and restructuring scenarios 1–5 years ahead of operational strain.',
      descAr: 'محاكاة التوظيف والتسرب وإعادة الهيكلة لـ 1-5 سنوات قبل حدوث أي ضغوط تشغيلية مفاجئة.',
    },
    {
      titleEn: 'High-Confidence Executive Decisions',
      titleAr: 'قرارات تنفيذية مبنية على حقائق موثوقة',
      descEn: 'Equip CEOs, Board members, and HR Directors with bilingual, synthesized intelligence that unifies human and financial strategy.',
      descAr: 'تمكين مجالس الإدارة والمديرين التنفيذيين من بيانات موحدة تجمع بين الاستراتيجية البشرية والمالية.',
    },
  ],
  security: {
    titleEn: 'Enterprise Security & Isolation Architecture',
    titleAr: 'بنية أمنية مؤسسية وعزل صارم للبيانات',
    subtitleEn: 'Engineered with defense-in-depth principles protecting sensitive workforce intelligence.',
    subtitleAr: 'مصممة وفق أعلى معايير الحماية لضمان سرية وعزل بيانات القوى العاملة للمؤسسات.',
    items: [
      {
        titleEn: 'Strict Multi-Tenant Isolation',
        titleAr: 'عزل تام لبيانات كل مستأجر',
        descEn: 'Every organization is partitioned cryptographically; users from Company A can never read, query, or mutate Company B records.',
        descAr: 'بيانات كل شركة معزولة تماماً ولا يمكن لأي مستخدم من مؤسسة الاطلاع على سجلات مؤسسة أخرى.',
      },
      {
        titleEn: 'Firebase Authentication & Verified Identity',
        titleAr: 'مصادقة هويات مشددة',
        descEn: 'Token-based authentication requiring verified email identity and active organization membership checks.',
        descAr: 'التحقق الصارم من الرموز المميزة وتأكيد البريد الإلكتروني ونشاط العضوية في المؤسسة.',
      },
      {
        titleEn: 'Server-Side Role-Based Access Control',
        titleAr: 'صلاحيات دقيقة على مستوى الخادم',
        descEn: 'Granular permissions (Super Admin, Owner, HR Manager, Dept Manager, Supervisor, Employee) enforced in backend routes.',
        descAr: 'صلاحيات محكمة للأدوار المختلفة يتم التحقق منها خادمياً قبل معالجة أي طلب.',
      },
      {
        titleEn: 'Controlled AI Execution Gateway',
        titleAr: 'بوابة آمنة ومضبوطة للذكاء الاصطناعي',
        descEn: 'Server-side Gemini AI proxy with sliding-window rate limiting, timeout defense, and zero raw credential client exposure.',
        descAr: 'معالجة خادمة لطلبات الذكاء الاصطناعي مع تحديد معدل الاستخدام وحماية كاملة للمفاتيح السرية.',
      },
    ],
    storageNoteEn:
      'Current Platform Configuration: Cloud document binary upload is currently in storage-independent mode (STORAGE_ENABLED=false) for Starter Tier compliance. All structured employee records, competencies, OKRs, and metadata remain fully functional.',
    storageNoteAr:
      'ملاحظة البنية الحالية: تخزين ملفات المستندات السحابية يعمل حالياً في وضع الاستقلال التخزيني (STORAGE_ENABLED=false) للامتثال لبيئة التشغيل المبدئية، مع استمرار العمل الكامل لجميع السجلات والبيانات الوصفية المنظمة.',
  },
  onboardingSteps: [
    {
      step: '01',
      titleEn: 'Request a Business Presentation',
      titleAr: 'طلب عرض تعريفي للمؤسسة',
      descEn: 'Connect with our enterprise advisors for a tailored walkthrough addressing your organization size and industry.',
      descAr: 'التواصل مع مستشارينا لترتيب جلسة استعراض مخصصة لحجم واحتياجات قطاعك.',
    },
    {
      step: '02',
      titleEn: 'Discovery & Requirement Mapping',
      titleAr: 'تحليل الاحتياجات وتحديد الأهداف',
      descEn: 'Review existing HRIS sources, job hierarchies, evaluation frameworks, and strategic KPI structures.',
      descAr: 'مراجعة الهيكل الوظيفي الحالي، ومصادر البيانات، ومعايير تقييم الأداء المعتمدة.',
    },
    {
      step: '03',
      titleEn: 'Plan Selection & Licensing',
      titleAr: 'اختيار الباقة المؤسسية الملائمة',
      descEn: 'Select from Starter, Professional, or Custom Enterprise tiers matched to your headcount and feature requirements.',
      descAr: 'تحديد الباقة المناسبة (البداية، المتقدمة، أو المؤسسات غير المحدودة) وفق حجم الفريق.',
    },
    {
      step: '04',
      titleEn: 'Organization & Role Setup',
      titleAr: 'تهيئة بيئة العمل والصلاحيات',
      descEn: 'Configure branches, departments, positions, manager assignments, and role-based permissions (RBAC).',
      descAr: 'إعداد الفروع، والأقسام، والوظائف، وتوزيع صلاحيات المديرين والمشرفين بدقة.',
    },
    {
      step: '05',
      titleEn: 'Employee & Manager Onboarding',
      titleAr: 'انضمام الموظفين والقيادات',
      descEn: 'Invite team members via email, initialize baseline skill inventories, and assign initial objective cycles.',
      descAr: 'دعوة الموظفين، وتفعيل حساباتهم، وتحديد أهداف الدورة التقييمية الأولى.',
    },
    {
      step: '06',
      titleEn: 'Continuous Intelligence & Governance',
      titleAr: 'بدء دورة الذكاء المؤسسي المستمر',
      descEn: 'Track continuous OKRs, conduct calibrated evaluations, analyze talent matrices, and forecast future capability.',
      descAr: 'متابعة الأداء اللحظي، ومعايرة المصفوفة التساعية، والاستفادة من تحليلات الذكاء الاصطناعي.',
    },
  ],
  tiers: [
    {
      code: 'starter',
      nameEn: 'Starter Tier',
      nameAr: 'باقة البداية (Starter)',
      targetEn: 'For emerging organizations up to 100 employees',
      targetAr: 'للشركات النامية والناشئة حتى 100 موظف',
      featuresEn: [
        'Up to 100 active employees',
        'Standard performance evaluation cycles',
        'Continuous Objectives (OKRs) & task tracking',
        'Standard department & branch builder',
        'Bilingual English & Arabic interface',
      ],
      featuresAr: [
        'حتى 100 موظف نشط',
        'دورات تقييم أداء قياسية',
        'متابعة الأهداف والمهام اليومية (OKRs)',
        'بناء الهياكل الإدارية والفروع',
        'واجهة كاملة باللغتين العربية والإنجليزية',
      ],
    },
    {
      code: 'professional',
      nameEn: 'Professional Tier',
      nameAr: 'الباقة المتقدمة (Professional)',
      targetEn: 'For established enterprises up to 500 employees',
      targetAr: 'للمؤسسات والشركات المتوسطة حتى 500 موظف',
      featuresEn: [
        'Up to 500 active employees',
        'Nine-Box Talent Matrix & potential calibration',
        'Skills-gap analysis & Individual Development Plans',
        'AI HR Copilot intelligence queries',
        'Pre-configured HRIS data import templates',
      ],
      featuresAr: [
        'حتى 500 موظف نشط',
        'مصفوفة المواهب التساعية ومعايرة الإمكانات',
        'تحليل فجوات المهارات وخطط التطوير الفردي',
        'مساعد الموارد البشرية الذكي (AI Copilot)',
        'قوالب استيراد البيانات من أنظمة HRIS',
      ],
      highlighted: true,
    },
    {
      code: 'enterprise',
      nameEn: 'Enterprise Unlimited',
      nameAr: 'باقة المؤسسات الكبرى (Enterprise)',
      targetEn: 'For diversified holding groups and multinational organizations',
      targetAr: 'للمجموعات القابضة والشركات الكبرى متعددة الفروع',
      featuresEn: [
        '1,000+ Unlimited employee capacity',
        'Full critical-position succession planning',
        'Multi-horizon headcount forecasting (1-5 years)',
        'Strategic expansion & automation scenario modeling',
        'Bi-directional ERP, HRIS & Payroll integration center',
        'Dedicated enterprise support & SLA guarantees',
      ],
      featuresAr: [
        'سعة غير محدودة لأكثر من 1,000 موظف',
        'خطط تعاقب القيادات الشاملة للمناصب الحرجة',
        'محاكاة التنبؤ بالقوى العاملة لـ 1-5 سنوات',
        'نمذجة سيناريوهات التوسع والأتمتة والاستحواذ',
        'مركز تكامل مؤسسي مع أنظمة ERP والرواتب',
        'دعم فني مخصص واتفاقية مستوى خدمة (SLA)',
      ],
    },
  ],
  finalCta: {
    headlineEn: 'Your People. Your Performance. Your Future.',
    headlineAr: 'موظفوك. أداؤك. ومستقبل مؤسستك.',
    subtextEn:
      'Bring continuous performance, talent development, and strategic workforce intelligence together with TalentPulse.',
    subtextAr:
      'اجمع بين إدارة الأداء المستمرة، وتطوير الكفاءات، والتخطيط الاستراتيجي الذكي في منصة واحدة متكاملة.',
    ctaDemoEn: 'Explore Interactive Demo',
    ctaDemoAr: 'استكشف العرض التفاعلي',
    ctaAppEn: 'Access TalentPulse',
    ctaAppAr: 'الدخول إلى المنصة',
  },
};
