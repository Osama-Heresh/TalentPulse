import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  CreditCard,
  FileBarChart2,
  FileText,
  GitCompareArrows,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Network,
  Settings,
  Target,
  Users,
} from 'lucide-react';
import type { NavModuleId, Role } from '@/src/types/domain';

export interface NavItemConfig {
  id: NavModuleId;
  group: 'intelligence' | 'organization' | 'performance' | 'administration';
  icon: LucideIcon;
  allowedRoles: Role[];
  implementedInFoundation: boolean;
}

const ALL_ROLES: Role[] = [
  'super_admin',
  'company_owner',
  'hr_manager',
  'dept_manager',
  'supervisor',
  'employee',
];

const LEADERSHIP_AND_HR: Role[] = [
  'super_admin',
  'company_owner',
  'hr_manager',
  'dept_manager',
];

const ADMIN_ROLES: Role[] = ['super_admin', 'company_owner', 'hr_manager'];

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'executive-dashboard',
    group: 'intelligence',
    icon: LayoutDashboard,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'ai-copilot',
    group: 'intelligence',
    icon: Bot,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'organization-builder',
    group: 'organization',
    icon: Network,
    allowedRoles: LEADERSHIP_AND_HR,
    implementedInFoundation: true,
  },
  {
    id: 'departments',
    group: 'organization',
    icon: Building2,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'positions-jds',
    group: 'organization',
    icon: Briefcase,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'employees',
    group: 'organization',
    icon: Users,
    allowedRoles: [...LEADERSHIP_AND_HR, 'supervisor'],
    implementedInFoundation: true,
  },
  {
    id: 'cv-management',
    group: 'organization',
    icon: FileText,
    allowedRoles: LEADERSHIP_AND_HR,
    implementedInFoundation: true,
  },
  {
    id: 'performance-evaluations',
    group: 'performance',
    icon: ClipboardCheck,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'kpis-objectives',
    group: 'performance',
    icon: Target,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'approval-inbox',
    group: 'performance',
    icon: Inbox,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'employee-comparisons',
    group: 'performance',
    icon: GitCompareArrows,
    allowedRoles: [...LEADERSHIP_AND_HR, 'supervisor'],
    implementedInFoundation: false,
  },
  {
    id: 'development-training',
    group: 'performance',
    icon: GraduationCap,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'talent-intelligence',
    group: 'performance',
    icon: Compass,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'management-briefings',
    group: 'performance',
    icon: FileBarChart2,
    allowedRoles: LEADERSHIP_AND_HR,
    implementedInFoundation: true,
  },
  {
    id: 'analytics-reports',
    group: 'performance',
    icon: BarChart3,
    allowedRoles: LEADERSHIP_AND_HR,
    implementedInFoundation: true,
  },
  {
    id: 'notifications',
    group: 'administration',
    icon: Bell,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'company-settings',
    group: 'administration',
    icon: Settings,
    allowedRoles: ALL_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'subscription-billing',
    group: 'administration',
    icon: CreditCard,
    allowedRoles: ADMIN_ROLES,
    implementedInFoundation: true,
  },
  {
    id: 'integration-center',
    group: 'administration',
    icon: Network,
    allowedRoles: ADMIN_ROLES,
    implementedInFoundation: true,
  },
];

export const MODULE_CAPABILITIES: Record<
  NavModuleId,
  {
    en: string[];
    ar: string[];
  }
> = {
  'executive-dashboard': {
    en: ['Real-time tenant KPIs', 'Department readiness overview', 'AI workforce briefs'],
    ar: ['مؤشرات الأداء التنفيذية', 'جاهزية الإدارات', 'موجز القوى العاملة الذكي'],
  },
  'ai-copilot': {
    en: [
      'Role-scoped bilingual HR assistant grounded in live authorized records',
      'Facts, analysis, and recommendations separated with source & period citations',
      'Human-in-the-loop suggested actions requiring explicit confirmation',
    ],
    ar: [
      'مساعد موارد بشرية ثنائي اللغة مقيد بالصلاحيات ومستند إلى السجلات الحية المصرح بها',
      'فصل واضح بين الحقائق والتحليل والتوصيات مع ذكر الفترة ومصادر البيانات',
      'إجراءات مقترحة تخضع لتأكيد المستخدم الصريح قبل التنفيذ',
    ],
  },
  'organization-builder': {
    en: [
      'Interactive multi-level reporting tree across branches and business units',
      'Department-to-supervisor hierarchy mapping with span-of-control metrics',
      'Drag-and-drop org restructuring with audit history snapshots',
    ],
    ar: [
      'شجرة تقارير تفاعلية متعددة المستويات عبر الفروع ووحدات الأعمال',
      'ربط تسلسل الإدارات بالمشرفين مع قياس نطاق الإشراف',
      'إعادة هيكلة مرنة مع سجل تاريخي للتغييرات التنظيمية',
    ],
  },
  departments: {
    en: ['Department creation and bilingual naming', 'Target headcount budgeting', 'Department lead assignment'],
    ar: ['إنشاء الإدارات وتسميتها بالعربية والإنجليزية', 'ميزانية العدد المستهدف', 'تعيين قادة الإدارات'],
  },
  'positions-jds': {
    en: [
      'Standardized job catalog linked to department structure and grade bands',
      'Bilingual competency frameworks and core technical/leadership requirements',
      'AI-assisted job description drafting from industry benchmarks (Stage 2)',
    ],
    ar: [
      'دليل موحد للمسميات الوظيفية مرتبط بالإدارات والدرجات الوظيفية',
      'أطر الكفاءات ثنائية اللغة والمتطلبات الفنية والقيادية',
      'صياغة مساعدة للأوصاف الوظيفية وفق معايير القطاع (المرحلة الثانية)',
    ],
  },
  employees: {
    en: [
      'Tenant-isolated employee directory with department, supervisor, and role links',
      'Onboarding status, tenure tracking, and employment lifecycle states',
      'Bulk CSV import with schema validation and duplicate detection',
    ],
    ar: [
      'دليل الموظفين المعزول لكل شركة مع ربط الإدارة والمشرف والدور',
      'تتبع حالة الانضمام والأقدمية ودورة حياة الموظف',
      'استيراد جماعي عبر CSV مع التحقق من صحة البيانات',
    ],
  },
  'cv-management': {
    en: [
      'Secure Firebase Storage CV repository per employee profile',
      'Structured skill, certification, and career history extraction via server-side Gemini',
      'Role-fit gap detection against assigned Position & Job Description',
    ],
    ar: [
      'مستودع آمن للسير الذاتية عبر Firebase Storage لكل موظف',
      'استخراج منظم للمهارات والشهادات والخبرات عبر Gemini على الخادم',
      'تحليل فجوات الملاءمة الوظيفية مقارنة بالوصف الوظيفي المعتمد',
    ],
  },
  'performance-evaluations': {
    en: [
      'Configurable quarterly, semi-annual, and annual review cycles',
      'Multi-rater workflows: self-review, supervisor evaluation, and HR calibration',
      'Bilingual rubric scoring with immutable audit trail after sign-off',
    ],
    ar: [
      'دورات تقييم مرنة (ربع سنوية، نصف سنوية، وسنوية)',
      'مسارات متعددة: التقييم الذاتي، تقييم المشرف، ومعايرة الموارد البشرية',
      'نماذج تقييم ثنائية اللغة مع سجل تدقيق غير قابل للتعديل بعد الاعتماد',
    ],
  },
  'kpis-objectives': {
    en: [
      'Cascading company OKRs to department targets and individual KPIs',
      'Weighted goal scorecards with quantitative target/actual tracking',
      'Milestone check-ins and automated overdue alerts',
    ],
    ar: [
      'ربط أهداف الشركة الاستراتيجية بأهداف الإدارات ومؤشرات الأفراد',
      'بطاقات أداء موزونة لمتابعة المستهدف والفعلي رقمياً',
      'نقاط متابعة دورية وتنبيهات تلقائية للتأخر',
    ],
  },
  'approval-inbox': {
    en: [
      'Unified role-authorized queue for evaluations, IDPs, certificates, tasks, and talent reviews',
      'Priority & due-date sorting with direct jump links to original records',
      'Inline permitted approve, return, or reject actions with immutable audit logging',
    ],
    ar: [
      'صندوق موحد مقيد بالصلاحيات للتقييمات وخطط التطوير والشهادات والمهام ومراجعات المواهب',
      'فرز حسب الأولوية وتاريخ الاستحقاق مع روابط مباشرة للسجل الأصلي',
      'إجراءات اعتماد أو إرجاع أو رفض مصرح بها مع سجل تدقيق غير قابل للتعديل',
    ],
  },
  'employee-comparisons': {
    en: [
      'Side-by-side calibration matrix comparing KPIs, competencies, and tenure',
      '9-box talent grid (Performance vs. Potential) for succession planning',
      'Bias-guardrail analytics across departments and supervisory units',
    ],
    ar: [
      'مصفوفة مقارنة جنباً إلى جنب لمؤشرات الأداء والكفاءات والأقدمية',
      'شبكة المواهب التساعية (الأداء مقابل الإمكانات) لتخطيط التعاقب الوظيفي',
      'تحليلات ضبط التوازن والعدالة عبر الإدارات والوحدات',
    ],
  },
  'development-training': {
    en: [
      'Individual Development Plans (IDPs) derived from evaluation & skill gaps',
      'Training program catalog, enrollment tracking, and completion verification',
      'Post-training KPI impact measurement over subsequent review cycles',
    ],
    ar: [
      'خطط التطوير الفردية المستخلصة من فجوات التقييم والمهارات',
      'دليل البرامج التدريبية وتتبع التسجيل وإثبات الإتمام',
      'قياس أثر التدريب على مؤشرات الأداء في الدورات التالية',
    ],
  },
  'talent-intelligence': {
    en: [
      'Nine-Box Talent Matrix with separate performance & potential scoring and HR approval',
      'Critical-position succession planning linked to Phase 3.3 development plans',
      'Organization retention intelligence, capability heatmaps, management reports & AI Advisor',
    ],
    ar: [
      'مصفوفة المواهب التساعية بتقييم منفصل للأداء والإمكانات واعتماد الموارد البشرية',
      'تخطيط التعاقب الوظيفي للوظائف الحرجة وربطه بخطط التطوير الفردية',
      'ذكاء الاحتفاظ بالكفاءات، خريطة القدرات، التقارير الإدارية، ومستشار المواهب الذكي',
    ],
  },
  'management-briefings': {
    en: [
      'Daily, weekly, monthly, and quarterly management briefings from live tenant metrics',
      'Configurable company & department automated reminder rules and workflow triggers',
      'Immutable approved briefing archive with print PDF & Excel export',
    ],
    ar: [
      'موجزات إدارية يومية وأسبوعية وشهرية وربع سنوية مستخرجة من مؤشرات الشركة الحية',
      'قواعد تذكير آلية قابلة للتخصيص على مستوى الشركة والإدارات ومحرك تدفقات العمل',
      'أرشيف موجزات معتمد غير قابل للتعديل مع طباعة PDF وتصدير Excel',
    ],
  },
  'analytics-reports': {
    en: [
      'Executive workforce intelligence, 1Y/3Y/5Y forecasting, and scenario planning',
      'RBAC-gated aggregated workforce cost intelligence and ERP payroll alignment',
      'Future skills intelligence, AI Strategic Advisor, and 8 bilingual PDF/Excel reports',
    ],
    ar: [
      'لوحة ذكاء القوى العاملة التنفيذية، والتنبؤ (سنة/3/5 سنوات)، وتخطيط السيناريوهات',
      'تحليل تكاليف القوى العاملة المجمعة المقيدة بالصلاحيات ومواءمة ERP',
      'ذكاء المهارات المستقبلية، والمستشار الاستراتيجي الذكي، و8 تقارير ثنائية اللغة',
    ],
  },
  notifications: {
    en: ['Tenant-isolated workspace notifications', 'Onboarding and governance alerts'],
    ar: ['إشعارات معزولة داخل مساحة الشركة', 'تنبيهات التأسيس والحوكمة'],
  },
  'company-settings': {
    en: ['Organization profile & branding management', '6-tier RBAC roster and tenant isolation overview'],
    ar: ['إدارة ملف الشركة والهوية', 'دليل الصلاحيات الستة وعزل بيانات الشركة'],
  },
  'subscription-billing': {
    en: [
      'Seat allocation and active employee license metering per tenant',
      'Enterprise tier upgrades (Trial, Growth, Enterprise) with invoice history',
      'SSO, custom domain verification, and data retention controls',
    ],
    ar: [
      'متابعة المقاعد والتراخيص النشطة لكل شركة',
      'ترقية الباقات المؤسسية وسجل الفواتير',
      'إعدادات الدخول الموحد والنطاق المخصص وسياسات الاحتفاظ بالبيانات',
    ],
  },
  'integration-center': {
    en: [
      'Bidirectional HRIS, ERP, and LMS synchronization (SAP SuccessFactors, Workday, BambooHR)',
      'Scoped public API v1 endpoints with SHA-256 hashed keys and rate limits',
      'HMAC-signed outbound webhooks, SAML/OIDC enterprise SSO, and batch CSV imports',
    ],
    ar: [
      'مزامنة ثنائية الاتجاه مع أنظمة HRIS و ERP و LMS (Workday و SAP SF)',
      'نقاط نهاية API v1 عامة محمية بمفاتيح مشفرة ومحددات معدل الطلبات',
      'خطافات ويب موقعة بـ HMAC، دخول موحد SAML/OIDC، واستيراد جماعي عبر CSV',
    ],
  },
};

export { Award };
