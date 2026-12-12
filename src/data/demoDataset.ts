export interface DemoEmployee {
  id: string;
  fullName: string;
  fullNameAr: string;
  email: string;
  department: string;
  departmentAr: string;
  position: string;
  positionAr: string;
  branch: string;
  branchAr: string;
  manager: string;
  status: 'active' | 'onleave';
  tenureYears: number;
  performanceScore: number; // out of 100
  potentialRating: 'high' | 'medium' | 'developing';
  nineBoxBox: number; // 1 to 9
  skills: string[];
  salaryBand: string;
  retentionRisk: 'low' | 'medium' | 'high';
  successionReady: boolean;
}

export interface DemoDepartment {
  id: string;
  name: string;
  nameAr: string;
  headCount: number;
  budgetUsd: number;
  headName: string;
  performanceAvg: number;
  skillsGapScore: number; // percentage
}

export interface DemoBranch {
  id: string;
  name: string;
  nameAr: string;
  city: string;
  country: string;
  headCount: number;
}

export interface DemoEvaluation {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameAr: string;
  department: string;
  cycleName: string;
  cycleNameAr: string;
  score: number;
  grade: 'A+' | 'A' | 'B+' | 'B' | 'C';
  status: 'approved' | 'in_review' | 'calibrated';
  managerReview: string;
  managerReviewAr: string;
  competencies: Array<{ name: string; nameAr: string; score: number }>;
}

export interface DemoObjective {
  id: string;
  title: string;
  titleAr: string;
  department: string;
  ownerName: string;
  progressPercent: number;
  kpiMetric: string;
  targetValue: string;
  actualValue: string;
  status: 'on_track' | 'at_risk' | 'completed';
  tasks: Array<{ title: string; completed: boolean }>;
}

export interface DemoCourse {
  id: string;
  title: string;
  titleAr: string;
  category: string;
  durationHours: number;
  enrolledCount: number;
  rating: number;
  level: 'Foundational' | 'Advanced' | 'Executive';
}

export interface DemoSuccession {
  positionTitle: string;
  positionTitleAr: string;
  currentHolder: string;
  criticality: 'High' | 'Critical';
  successors: Array<{
    name: string;
    readiness: 'Ready Now' | '1-2 Years' | '3+ Years';
    readinessAr: 'جاهز فوراً' | '1-2 سنوات' | '3+ سنوات';
    potential: string;
  }>;
}

export interface DemoIntegration {
  id: string;
  name: string;
  category: 'HRIS' | 'ERP' | 'Payroll' | 'LMS' | 'SSO' | 'API';
  status: 'connected_simulated' | 'ready';
  lastSync: string;
  recordsSynced: number;
}

export const APEX_DEMO_COMPANY = {
  id: 'company_apex_demo_01',
  name: 'Apex International Group',
  nameAr: 'مجموعة أيبكس الدولية',
  industry: 'Diversified Enterprise Group',
  industryAr: 'مجموعة شركات متعددة النشاطات',
  totalHeadcount: 1248,
  activeBranchesCount: 5,
  foundedYear: 2012,
  headquarters: 'Dubai & Riyadh',
  headquartersAr: 'دبي والرياض',
};

export const APEX_DEMO_BRANCHES: DemoBranch[] = [
  { id: 'b_dubai', name: 'Dubai Global HQ', nameAr: 'المقر الرئيسي دبي', city: 'Dubai', country: 'UAE', headCount: 520 },
  { id: 'b_riyadh', name: 'Riyadh Regional Hub', nameAr: 'مركز الرياض الإقليمي', city: 'Riyadh', country: 'Saudi Arabia', headCount: 410 },
  { id: 'b_cairo', name: 'Cairo Innovation Center', nameAr: 'مركز القاهرة للابتكار', city: 'Cairo', country: 'Egypt', headCount: 180 },
  { id: 'b_london', name: 'London European Office', nameAr: 'مكتب لندن الأوروبي', city: 'London', country: 'UK', headCount: 88 },
  { id: 'b_singapore', name: 'Singapore APAC Branch', nameAr: 'فرع سنغافورة آسيا والمحيط الهادئ', city: 'Singapore', country: 'Singapore', headCount: 50 },
];

export const APEX_DEMO_DEPARTMENTS: DemoDepartment[] = [
  { id: 'dept_exec', name: 'Executive Leadership', nameAr: 'الإدارة التنفيذية', headCount: 18, budgetUsd: 8500000, headName: 'Sarah Al-Maktoum', performanceAvg: 94.2, skillsGapScore: 4.5 },
  { id: 'dept_eng', name: 'Engineering & Technology', nameAr: 'الهندسة والتقنية', headCount: 412, budgetUsd: 32000000, headName: 'Tariq Benali', performanceAvg: 89.6, skillsGapScore: 14.2 },
  { id: 'dept_sales', name: 'Global Sales & Growth', nameAr: 'المبيعات والنمو العالمي', headCount: 295, budgetUsd: 18500000, headName: 'Elena Rostova', performanceAvg: 88.1, skillsGapScore: 11.0 },
  { id: 'dept_product', name: 'Product & Design', nameAr: 'المنتج والتصميم', headCount: 110, budgetUsd: 9200000, headName: 'Marcus Vance', performanceAvg: 91.4, skillsGapScore: 8.5 },
  { id: 'dept_hr', name: 'People & Culture', nameAr: 'الموارد البشرية والثقافة المؤسسية', headCount: 68, budgetUsd: 4800000, headName: 'Layla Khalfan', performanceAvg: 90.8, skillsGapScore: 6.2 },
  { id: 'dept_finance', name: 'Finance & Legal', nameAr: 'المالية والشؤون القانونية', headCount: 85, budgetUsd: 6500000, headName: 'David Sterling', performanceAvg: 92.5, skillsGapScore: 5.1 },
  { id: 'dept_ops', name: 'Operations & Supply Chain', nameAr: 'العمليات وسلاسل الإمداد', headCount: 175, budgetUsd: 14200000, headName: 'Omar Al-Farsi', performanceAvg: 87.3, skillsGapScore: 16.8 },
  { id: 'dept_marketing', name: 'Marketing & Brand', nameAr: 'التسويق والعلامة التجارية', headCount: 85, budgetUsd: 7800000, headName: 'Chloe Dupont', performanceAvg: 89.1, skillsGapScore: 9.4 },
];

export const APEX_DEMO_EMPLOYEES: DemoEmployee[] = [
  {
    id: 'emp_001',
    fullName: 'Sarah Al-Maktoum',
    fullNameAr: 'سارة المكتوم',
    email: 'sarah.maktoum@apex-group.demo',
    department: 'Executive Leadership',
    departmentAr: 'الإدارة التنفيذية',
    position: 'Chief Executive Officer',
    positionAr: 'الرئيس التنفيذي',
    branch: 'Dubai Global HQ',
    branchAr: 'المقر الرئيسي دبي',
    manager: 'Board of Directors',
    status: 'active',
    tenureYears: 9.5,
    performanceScore: 96,
    potentialRating: 'high',
    nineBoxBox: 9,
    skills: ['Strategic Leadership', 'Global Expansion', 'M&A', 'Enterprise Governance'],
    salaryBand: 'Executive Tier A',
    retentionRisk: 'low',
    successionReady: true,
  },
  {
    id: 'emp_002',
    fullName: 'Tariq Benali',
    fullNameAr: 'طارق بنعلي',
    email: 'tariq.benali@apex-group.demo',
    department: 'Engineering & Technology',
    departmentAr: 'الهندسة والتقنية',
    position: 'Chief Technology Officer',
    positionAr: 'رئيس قطاع التكنولوجيا',
    branch: 'Dubai Global HQ',
    branchAr: 'المقر الرئيسي دبي',
    manager: 'Sarah Al-Maktoum',
    status: 'active',
    tenureYears: 7.2,
    performanceScore: 94,
    potentialRating: 'high',
    nineBoxBox: 9,
    skills: ['Cloud Architecture', 'AI & Machine Learning', 'Cybersecurity', 'Engineering Management'],
    salaryBand: 'Executive Tier B',
    retentionRisk: 'low',
    successionReady: true,
  },
  {
    id: 'emp_003',
    fullName: 'Elena Rostova',
    fullNameAr: 'يلينا روستوفا',
    email: 'elena.rostova@apex-group.demo',
    department: 'Global Sales & Growth',
    departmentAr: 'المبيعات والنمو العالمي',
    position: 'VP of Global Enterprise Sales',
    positionAr: 'نائب الرئيس للمبيعات المؤسسية',
    branch: 'London European Office',
    branchAr: 'مكتب لندن الأوروبي',
    manager: 'Sarah Al-Maktoum',
    status: 'active',
    tenureYears: 5.4,
    performanceScore: 92,
    potentialRating: 'high',
    nineBoxBox: 8,
    skills: ['Enterprise Sales', 'Negotiation', 'Key Account Management', 'B2B SaaS'],
    salaryBand: 'Director Tier A',
    retentionRisk: 'medium',
    successionReady: true,
  },
  {
    id: 'emp_004',
    fullName: 'Marcus Vance',
    fullNameAr: 'ماركوس فانس',
    email: 'marcus.vance@apex-group.demo',
    department: 'Product & Design',
    departmentAr: 'المنتج والتصميم',
    position: 'Head of Product Strategy',
    positionAr: 'رئيس استراتيجية المنتجات',
    branch: 'Dubai Global HQ',
    branchAr: 'المقر الرئيسي دبي',
    manager: 'Tariq Benali',
    status: 'active',
    tenureYears: 4.8,
    performanceScore: 93,
    potentialRating: 'high',
    nineBoxBox: 9,
    skills: ['Product Roadmapping', 'UX Research', 'Agile Leadership', 'Data Analytics'],
    salaryBand: 'Director Tier B',
    retentionRisk: 'low',
    successionReady: true,
  },
  {
    id: 'emp_005',
    fullName: 'Layla Khalfan',
    fullNameAr: 'ليلى خلفان',
    email: 'layla.khalfan@apex-group.demo',
    department: 'People & Culture',
    departmentAr: 'الموارد البشرية والثقافة المؤسسية',
    position: 'Chief Human Resources Officer',
    positionAr: 'رئيس قطاع الموارد البشرية',
    branch: 'Riyadh Regional Hub',
    branchAr: 'مركز الرياض الإقليمي',
    manager: 'Sarah Al-Maktoum',
    status: 'active',
    tenureYears: 6.1,
    performanceScore: 91,
    potentialRating: 'high',
    nineBoxBox: 8,
    skills: ['Talent Strategy', 'Organizational Design', 'Change Management', 'HR Analytics'],
    salaryBand: 'Executive Tier B',
    retentionRisk: 'low',
    successionReady: true,
  },
  {
    id: 'emp_006',
    fullName: 'Omar Al-Farsi',
    fullNameAr: 'عمر الفارسي',
    email: 'omar.alfarsi@apex-group.demo',
    department: 'Operations & Supply Chain',
    departmentAr: 'العمليات وسلاسل الإمداد',
    position: 'VP of Global Operations',
    positionAr: 'نائب الرئيس للعمليات العالمية',
    branch: 'Riyadh Regional Hub',
    branchAr: 'مركز الرياض الإقليمي',
    manager: 'Sarah Al-Maktoum',
    status: 'active',
    tenureYears: 8.0,
    performanceScore: 88,
    potentialRating: 'medium',
    nineBoxBox: 6,
    skills: ['Supply Chain Optimization', 'Logistics', 'Six Sigma', 'Vendor Management'],
    salaryBand: 'Director Tier A',
    retentionRisk: 'low',
    successionReady: true,
  },
  {
    id: 'emp_007',
    fullName: 'Amina Mansour',
    fullNameAr: 'أمينة منصور',
    email: 'amina.mansour@apex-group.demo',
    department: 'Engineering & Technology',
    departmentAr: 'الهندسة والتقنية',
    position: 'Principal AI Engineer',
    positionAr: 'مهندس ذكاء اصطناعي أول',
    branch: 'Cairo Innovation Center',
    branchAr: 'مركز القاهرة للابتكار',
    manager: 'Tariq Benali',
    status: 'active',
    tenureYears: 3.2,
    performanceScore: 95,
    potentialRating: 'high',
    nineBoxBox: 9,
    skills: ['Python', 'LLM Fine-Tuning', 'Vector Databases', 'PyTorch'],
    salaryBand: 'Senior Specialist B',
    retentionRisk: 'medium',
    successionReady: true,
  },
  {
    id: 'emp_008',
    fullName: 'Ziad Nabulsi',
    fullNameAr: 'زياد النابلسي',
    email: 'ziad.nabulsi@apex-group.demo',
    department: 'Global Sales & Growth',
    departmentAr: 'المبيعات والنمو العالمي',
    position: 'Senior Enterprise Account Executive',
    positionAr: 'تنفيذي حسابات مؤسسية أول',
    branch: 'Riyadh Regional Hub',
    branchAr: 'مركز الرياض الإقليمي',
    manager: 'Elena Rostova',
    status: 'active',
    tenureYears: 2.5,
    performanceScore: 89,
    potentialRating: 'high',
    nineBoxBox: 8,
    skills: ['B2B Closing', 'CRM Management', 'Public Sector Sales', 'Presentation'],
    salaryBand: 'Senior Specialist A',
    retentionRisk: 'high',
    successionReady: false,
  },
];

export const APEX_DEMO_EVALUATIONS: DemoEvaluation[] = [
  {
    id: 'eval_01',
    employeeId: 'emp_001',
    employeeName: 'Sarah Al-Maktoum',
    employeeNameAr: 'سارة المكتوم',
    department: 'Executive Leadership',
    cycleName: 'Annual Strategic Review 2024',
    cycleNameAr: 'المراجعة الاستراتيجية السنوية 2024',
    score: 96,
    grade: 'A+',
    status: 'approved',
    managerReview: 'Visionary leadership delivering 18% YoY revenue expansion and robust entry into Saudi market.',
    managerReviewAr: 'قيادة ملهمة حققت نمواً سنوياً بنسبة 18٪ في الإيرادات ودخولاً قوياً إلى السوق السعودي.',
    competencies: [
      { name: 'Strategic Vision', nameAr: 'الرؤية الاستراتيجية', score: 98 },
      { name: 'Governance & Integrity', nameAr: 'الحوكمة والنزاهة', score: 96 },
      { name: 'Talent Empowerment', nameAr: 'تمكين الكفاءات', score: 94 },
    ],
  },
  {
    id: 'eval_02',
    employeeId: 'emp_002',
    employeeName: 'Tariq Benali',
    employeeNameAr: 'طارق بنعلي',
    department: 'Engineering & Technology',
    cycleName: 'Annual Strategic Review 2024',
    cycleNameAr: 'المراجعة الاستراتيجية السنوية 2024',
    score: 94,
    grade: 'A',
    status: 'approved',
    managerReview: 'Successfully migrated core architecture to microservices with 99.98% uptime.',
    managerReviewAr: 'نجح في ترحيل البنية التحتية إلى الخدمات المصغرة مع تحقيق استقرار بنسبة 99.98٪.',
    competencies: [
      { name: 'Architecture & Scalability', nameAr: 'البنية السحابية وقابلية التوسع', score: 95 },
      { name: 'Engineering Delivery', nameAr: 'تسليم المشاريع الهندسية', score: 93 },
      { name: 'Technical Mentorship', nameAr: 'التوجيه التقني للفرق', score: 94 },
    ],
  },
  {
    id: 'eval_03',
    employeeId: 'emp_007',
    employeeName: 'Amina Mansour',
    employeeNameAr: 'أمينة منصور',
    department: 'Engineering & Technology',
    cycleName: 'H1 Technical Cycle 2024',
    cycleNameAr: 'دورة التقييم الفني للنصف الأول 2024',
    score: 95,
    grade: 'A+',
    status: 'calibrated',
    managerReview: 'Pioneered custom enterprise LLM pipeline, reducing analytical latency by 40%.',
    managerReviewAr: 'قادت تطوير خط أنابيب نماذج الذكاء الاصطناعي المخصصة، مما خفض زمن المعالجة بنسبة 40٪.',
    competencies: [
      { name: 'AI Innovation', nameAr: 'الابتكار في الذكاء الاصطناعي', score: 98 },
      { name: 'Model Optimization', nameAr: 'تحسين أداء النماذج', score: 94 },
      { name: 'Team Collaboration', nameAr: 'العمل الجماعي', score: 93 },
    ],
  },
];

export const APEX_DEMO_OBJECTIVES: DemoObjective[] = [
  {
    id: 'obj_01',
    title: 'Accelerate Enterprise AI Adoption across GCC Branches',
    titleAr: 'تسريع تبني تقنيات الذكاء الاصطناعي في فروع الخليج',
    department: 'Engineering & Technology',
    ownerName: 'Tariq Benali',
    progressPercent: 82,
    kpiMetric: 'Automated Operations %',
    targetValue: '85%',
    actualValue: '82%',
    status: 'on_track',
    tasks: [
      { title: 'Deploy internal LLM sandbox', completed: true },
      { title: 'Train 250 engineers on Prompt Engineering', completed: true },
      { title: 'Achieve SOC-2 Type II audit', completed: false },
    ],
  },
  {
    id: 'obj_02',
    title: 'Expand Enterprise ARR in Kingdom of Saudi Arabia',
    titleAr: 'توسيع الإيرادات السنوية المتكررة في المملكة العربية السعودية',
    department: 'Global Sales & Growth',
    ownerName: 'Elena Rostova',
    progressPercent: 91,
    kpiMetric: 'Saudi ARR ($M)',
    targetValue: '$45M',
    actualValue: '$41M',
    status: 'on_track',
    tasks: [
      { title: 'Establish dedicated Riyadh sales desk', completed: true },
      { title: 'Sign 12 Tier-1 Enterprise accounts', completed: true },
      { title: 'Host Saudi Workforce Intelligence Summit', completed: true },
    ],
  },
  {
    id: 'obj_03',
    title: 'Automate Warehouse Fulfillment & Logistics Tracking',
    titleAr: 'أتمتة عمليات المستودعات وتتبع الخدمات اللوجستية',
    department: 'Operations & Supply Chain',
    ownerName: 'Omar Al-Farsi',
    progressPercent: 68,
    kpiMetric: 'Dispatch Latency (Hours)',
    targetValue: '4.0 hrs',
    actualValue: '5.2 hrs',
    status: 'at_risk',
    tasks: [
      { title: 'Implement RFID tracking in Dubai hub', completed: true },
      { title: 'Integrate ERP automated replenishment', completed: false },
      { title: 'Upskill warehouse operators', completed: false },
    ],
  },
];

export const APEX_DEMO_COURSES: DemoCourse[] = [
  {
    id: 'c_01',
    title: 'Executive Strategic Leadership in the Age of AI',
    titleAr: 'القيادة الاستراتيجية التنفيذية في عصر الذكاء الاصطناعي',
    category: 'Leadership',
    durationHours: 32,
    enrolledCount: 120,
    rating: 4.9,
    level: 'Executive',
  },
  {
    id: 'c_02',
    title: 'Advanced PyTorch & Large Language Models in Practice',
    titleAr: 'تطبيقات عملية متقدمة في PyTorch ونماذج اللغة الكبيرة',
    category: 'Technology',
    durationHours: 48,
    enrolledCount: 285,
    rating: 4.8,
    level: 'Advanced',
  },
  {
    id: 'c_03',
    title: 'Cross-Border B2B Negotiation for Enterprise Sellers',
    titleAr: 'التفاوض المؤسسي عبر الحدود لصفقات المبيعات الكبرى',
    category: 'Sales',
    durationHours: 24,
    enrolledCount: 165,
    rating: 4.7,
    level: 'Advanced',
  },
  {
    id: 'c_04',
    title: 'Modern Supply Chain Analytics & Predictive Operations',
    titleAr: 'تحليلات سلاسل الإمداد الحديثة والعمليات التنبؤية',
    category: 'Operations',
    durationHours: 28,
    enrolledCount: 190,
    rating: 4.6,
    level: 'Foundational',
  },
];

export const APEX_DEMO_SUCCESSIONS: DemoSuccession[] = [
  {
    positionTitle: 'Chief Technology Officer',
    positionTitleAr: 'رئيس قطاع التكنولوجيا',
    currentHolder: 'Tariq Benali',
    criticality: 'Critical',
    successors: [
      { name: 'Amina Mansour', readiness: 'Ready Now', readinessAr: 'جاهز فوراً', potential: 'High (Box 9)' },
      { name: 'Marcus Vance', readiness: '1-2 Years', readinessAr: '1-2 سنوات', potential: 'High (Box 9)' },
    ],
  },
  {
    positionTitle: 'VP of Global Enterprise Sales',
    positionTitleAr: 'نائب الرئيس للمبيعات المؤسسية',
    currentHolder: 'Elena Rostova',
    criticality: 'Critical',
    successors: [
      { name: 'Ziad Nabulsi', readiness: 'Ready Now', readinessAr: 'جاهز فوراً', potential: 'High (Box 8)' },
    ],
  },
  {
    positionTitle: 'VP of Global Operations',
    positionTitleAr: 'نائب الرئيس للعمليات العالمية',
    currentHolder: 'Omar Al-Farsi',
    criticality: 'High',
    successors: [
      { name: 'Farhan Zaidi', readiness: '1-2 Years', readinessAr: '1-2 سنوات', potential: 'Medium (Box 6)' },
    ],
  },
];

export const APEX_DEMO_INTEGRATIONS: DemoIntegration[] = [
  { id: 'int_1', name: 'Workday HRIS Core', category: 'HRIS', status: 'connected_simulated', lastSync: '10 mins ago', recordsSynced: 1248 },
  { id: 'int_2', name: 'SAP S/4HANA Enterprise Cloud', category: 'ERP', status: 'connected_simulated', lastSync: '25 mins ago', recordsSynced: 3420 },
  { id: 'int_3', name: 'ADP Global Payroll Gateway', category: 'Payroll', status: 'connected_simulated', lastSync: '1 hour ago', recordsSynced: 1248 },
  { id: 'int_4', name: 'Cornerstone OnDemand LMS', category: 'LMS', status: 'connected_simulated', lastSync: '4 hours ago', recordsSynced: 820 },
  { id: 'int_5', name: 'Microsoft Entra ID / Okta SSO', category: 'SSO', status: 'connected_simulated', lastSync: 'Real-time', recordsSynced: 1248 },
  { id: 'int_6', name: 'TalentPulse Public REST API v1', category: 'API', status: 'ready', lastSync: 'Listening', recordsSynced: 14500 },
];

export const COPILOT_DEMO_QA = [
  {
    question: 'Which departments have the largest skills gaps?',
    questionAr: 'ما هي الأقسام التي تعاني من أكبر فجوات في المهارات؟',
    answer: 'Based on competency assessments across Apex International Group, Operations & Supply Chain exhibits the largest skills gap (16.8%), primarily driven by rapid adoption of automated warehouse robotics and predictive logistics. Engineering & Technology follows at 14.2% due to emerging requirements in generative AI deployment and cloud security compliance.',
    answerAr: 'بناءً على تقييمات الكفاءات في مجموعة أيبكس الدولية، تسجل العمليات وسلاسل الإمداد أكبر فجوة مهارات بنسبة 16.8٪، ويرجع ذلك أساساً إلى التحول السريع نحو روبوتات المستودعات الآلية والخدمات اللوجستية التنبؤية. يليه قطاع الهندسة والتقنية بنسبة 14.2٪ بسبب المتطلبات الناشئة في نشر الذكاء الاصطناعي التوليدي والامتثال لأمن السحابة.',
  },
  {
    question: 'Who are the highest-potential employees?',
    questionAr: 'من هم الموظفون ذوو الإمكانات العالية؟',
    answer: 'Apex International Group has 142 employees placed in Box 9 of the Nine-Box Talent Matrix (High Performance & High Potential). Top leaders include Sarah Al-Maktoum (CEO), Tariq Benali (CTO), Marcus Vance (Head of Product), and Amina Mansour (Principal AI Engineer).',
    answerAr: 'تضم مجموعة أيبكس الدولية 142 موظفاً في الخانة 9 من مصفوفة المواهب (أداء عالي وإمكانات عالية). ومن أبرز القيادات: سارة المكتوم (الرئيس التنفيذي)، طارق بنعلي (رئيس التقنية)، ماركوس فانس (رئيس المنتجات)، وأمينة منصور (مهندس ذكاء اصطناعي أول).',
  },
  {
    question: 'Which employees require performance improvement plans?',
    questionAr: 'ما هو الموظفون الذين يحتاجون إلى خطط تحسين الأداء؟',
    answer: 'Currently, 34 employees (approx. 2.7% of headcount) are flagged in performance improvement monitoring. HR and department managers have initiated structured 90-day development plans with targeted mentoring in Operations and Sales.',
    answerAr: 'حالياً، يوجد 34 موظفاً (حوالي 2.7٪ من القوى العاملة) مسجلين في برامج متابعة تحسين الأداء. وقد بدأت إدارة الموارد البشرية ومديرو الأقسام خطط تطوير هيكلية لمدة 90 يوماً مع توجيه موجه في قطاعي العمليات والمبيعات.',
  },
  {
    question: 'What training should we prioritize?',
    questionAr: 'ما هو التدريب الذي يجب أن نضع له الأولوية؟',
    answer: 'Priority training allocations for Q1/Q2 include: 1) Advanced Cloud Architecture & Security (Engineering), 2) Cross-Border Enterprise Negotiation (Sales), and 3) Predictive Supply Chain Analytics (Operations). Total projected enrollment: 650 employees.',
    answerAr: 'تشمل أولويات التدريب للفصلين الأول والثاني: 1) هندسة السحابة المتقدمة والأمن (الهندسة)، 2) التفاوض المؤسسي عبر الحدود (المبيعات)، 3) تحليلات سلاسل الإمداد التنبؤية (العمليات). إجمالي المتدربين المستهدفين: 650 موظفاً.',
  },
  {
    question: 'Which critical positions lack successors?',
    questionAr: 'ما هي الوظائف الحرجة التي تفتقر إلى خلفاء جاهزين؟',
    answer: 'Out of 84 mission-critical leadership and technical positions, 12 positions currently lack an immediate (ready-now) successor. Priority attention is required for Regional Director APAC and Head of Enterprise Treasury.',
    answerAr: 'من أصل 84 وظيفة قيادية وتقنية حرجة، توجد 12 وظيفة تفتقر حالياً إلى خلف جاهز فورياً. تتطلب الوظائف الإقليمية في آسيا ورئيس الخزينة المؤسسية اهتماماً عاجلاً.',
  },
  {
    question: 'What workforce risks should management address?',
    questionAr: 'ما هي مخاطر القوى العاملة التي يجب على الإدارة معالجتها؟',
    answer: 'Key workforce risks identified: 1) Voluntary attrition risk in senior AI engineering talent (14% risk index), 2) Geographic concentration of technical talent in Dubai HQ, and 3) Skill obsolescence in legacy logistics roles.',
    answerAr: 'مخاطر القوى العاملة الرئيسية المحددة: 1) خطر التسرب الطوعي لمواهب هندسة الذكاء الاصطناعي المتميزة (مؤشر خطر 14٪)، 2) التركز الجغرافي للمواهب التقنية في المقر الرئيسي بدبي، 3) تقادم المهارات في وظائف الخدمات اللوجستية التقليدية.',
  },
];
