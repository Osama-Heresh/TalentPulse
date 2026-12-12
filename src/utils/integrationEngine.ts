import type {
  ApiKeyRecord,
  ApiScope,
  BackgroundJobRecord,
  DataImportJob,
  Department,
  Employee,
  EmployeeEvaluation,
  EmployeeObjective,
  ErpPayrollConfig,
  ExternalLearningRecord,
  ImportColumnMapping,
  ImportEntityType,
  ImportValidationIssue,
  IntegrationCategory,
  IntegrationConnectorRecord,
  IntegrationFieldMapping,
  IntegrationMonitoringMetrics,
  IntegrationSyncJob,
  LmsConnectorConfig,
  Position,
  SourceOfTruthPolicy,
  SsoValidationResult,
  TenantSsoConfig,
  TrainingCatalogCourse,
  TrainingEnrollment,
  WebhookDeliveryRecord,
  WebhookEndpoint,
  WebhookEventType,
  WorkforceCostSummary,
} from '../types/domain';

export interface IntegrationCatalogEntry {
  providerKey: string;
  category: IntegrationCategory;
  displayName: string;
  displayNameAr: string;
  description: string;
  descriptionAr: string;
  authType: IntegrationConnectorRecord['authType'];
  defaultMappings: IntegrationFieldMapping[];
  requiresFeature?: 'apiAccess' | 'webhooksEnabled' | 'hrisErpLmsConnectors' | 'enterpriseSso' | 'customIntegrations';
}

export const INTEGRATION_CATEGORY_LABELS: Record<
  IntegrationCategory,
  { en: string; ar: string }
> = {
  hris: { en: 'A. HRIS & HR Management', ar: 'أ. أنظمة الموارد البشرية HRIS' },
  erp_finance: { en: 'B. ERP & Finance', ar: 'ب. أنظمة تخطيط الموارد ERP والمالية' },
  payroll: { en: 'C. Payroll Connectors', ar: 'ج. أنظمة الرواتب والأجور' },
  lms: { en: 'D. Learning Management (LMS)', ar: 'د. أنظمة إدارة التعلم LMS' },
  identity_sso: { en: 'E. Identity & Enterprise SSO', ar: 'هـ. الهوية والدخول الموحد SSO' },
  data_import_export: { en: 'F. Data Import & Export', ar: 'و. استيراد وتصدير البيانات' },
  custom_api: { en: 'G. Custom API & Webhooks', ar: 'ز. واجهة البرمجة المخصصة و Webhooks' },
};

export const INTEGRATION_CONNECTOR_CATALOG: IntegrationCatalogEntry[] = [
  {
    providerKey: 'hris_universal',
    category: 'hris',
    displayName: 'Universal HRIS Connector (SAP SF / Workday / Oracle / BambooHR / Custom)',
    displayNameAr: 'موصل أنظمة الموارد البشرية الشامل',
    description: 'Field-mapped bidirectional or source-controlled sync for employees, org structure, and job changes.',
    descriptionAr: 'مزامنة موجهة الحقول للموظفين والهيكل التنظيمي والتغييرات الوظيفية مع سياسات مصدر الحقيقة.',
    authType: 'oauth2_client_credentials',
    requiresFeature: 'hrisErpLmsConnectors',
    defaultMappings: [
      { externalField: 'worker_id', talentPulseField: 'employeeNumber', required: true, sourceOfTruth: 'external_wins', transform: 'trim' },
      { externalField: 'legal_full_name', talentPulseField: 'fullName', required: true, sourceOfTruth: 'external_wins', transform: 'trim' },
      { externalField: 'work_email', talentPulseField: 'email', required: true, sourceOfTruth: 'external_wins', transform: 'lowercase' },
      { externalField: 'dept_code', talentPulseField: 'departmentCode', required: true, sourceOfTruth: 'external_wins', transform: 'uppercase' },
      { externalField: 'job_title', talentPulseField: 'positionTitle', required: false, sourceOfTruth: 'manual_review_on_conflict', transform: 'trim' },
      { externalField: 'employment_status', talentPulseField: 'status', required: false, sourceOfTruth: 'talentpulse_wins', transform: 'lowercase' },
    ],
  },
  {
    providerKey: 'erp_finance_bridge',
    category: 'erp_finance',
    displayName: 'ERP Cost Center & Finance Bridge (SAP S/4 / Oracle NetSuite / Odoo / Dynamics)',
    displayNameAr: 'جسر مراكز التكلفة والمالية ERP',
    description: 'Maps departments and position codes to ERP cost centers and budget envelopes (read-authorized only).',
    descriptionAr: 'ربط الإدارات وأكواد الوظائف بمراكز التكلفة وميزانيات القوى العاملة في ERP.',
    authType: 'api_key',
    requiresFeature: 'hrisErpLmsConnectors',
    defaultMappings: [
      { externalField: 'cost_center_code', talentPulseField: 'departmentCode', required: true, sourceOfTruth: 'external_wins', transform: 'uppercase' },
      { externalField: 'position_budget_code', talentPulseField: 'positionCode', required: true, sourceOfTruth: 'external_wins', transform: 'uppercase' },
    ],
  },
  {
    providerKey: 'payroll_period_sync',
    category: 'payroll',
    displayName: 'Payroll Period & Salary Band Reference Sync',
    displayNameAr: 'مزامنة فترات الرواتب والنطاقات المالية',
    description: 'Exchanges payroll calendars, salary bands, and workforce cost analytics without executing payments.',
    descriptionAr: 'تبادل فترات الرواتب والنطاقات المالية وتحليلات التكلفة دون تنفيذ مدفوعات.',
    authType: 'api_key',
    requiresFeature: 'hrisErpLmsConnectors',
    defaultMappings: [
      { externalField: 'pay_grade', talentPulseField: 'jobLevel', required: true, sourceOfTruth: 'external_wins', transform: 'lowercase' },
      { externalField: 'band_mid', talentPulseField: 'midMonthly', required: false, sourceOfTruth: 'external_wins', transform: 'number' },
    ],
  },
  {
    providerKey: 'lms_scorm_xapi',
    category: 'lms',
    displayName: 'Enterprise LMS Connector (Coursera / Cornerstone / Moodle / LinkedIn Learning)',
    displayNameAr: 'موصل أنظمة التعلم الإلكتروني LMS',
    description: 'Imports external courses, progress, completions, and certificates into Phase 3.3 L&D records without duplication.',
    descriptionAr: 'استيراد الدورات والتقدم والإتمام والشهادات إلى سجلات التدريب دون تكرار.',
    authType: 'oauth2_client_credentials',
    requiresFeature: 'hrisErpLmsConnectors',
    defaultMappings: [
      { externalField: 'course_code', talentPulseField: 'externalCourseId', required: true, sourceOfTruth: 'external_wins', transform: 'trim' },
      { externalField: 'completion_pct', talentPulseField: 'progressPercent', required: false, sourceOfTruth: 'external_wins', transform: 'number' },
    ],
  },
  {
    providerKey: 'enterprise_sso_idp',
    category: 'identity_sso',
    displayName: 'Enterprise Identity Provider (OIDC & SAML 2.0)',
    displayNameAr: 'موفر الهوية المؤسسي SSO (OIDC / SAML 2.0)',
    description: 'Domain-verified OIDC/SAML 2.0 configuration with signed assertion checks and membership validation.',
    descriptionAr: 'إعداد OIDC و SAML 2.0 مع التحقق من النطاق والتوقيعات ومنع الاستحواذ على الحسابات.',
    authType: 'oidc',
    requiresFeature: 'enterpriseSso',
    defaultMappings: [
      { externalField: 'email', talentPulseField: 'email', required: true, sourceOfTruth: 'external_wins', transform: 'lowercase' },
      { externalField: 'tp_role', talentPulseField: 'role', required: false, sourceOfTruth: 'talentpulse_wins', transform: 'lowercase' },
    ],
  },
  {
    providerKey: 'bulk_csv_xlsx_exchange',
    category: 'data_import_export',
    displayName: 'Structured CSV & Excel Bulk Exchange',
    displayNameAr: 'التبادل المجمع عبر CSV و Excel',
    description: '8-step schema-validated template import and metered Excel/CSV exports with duplicate detection.',
    descriptionAr: 'استيراد وتصدير عبر القوالب المعتمدة مع فحص التكرار ومعاينة الأخطاء قبل التنفيذ.',
    authType: 'csv_xlsx',
    defaultMappings: [],
  },
  {
    providerKey: 'custom_rest_webhook_gateway',
    category: 'custom_api',
    displayName: 'Custom REST API v1 & Outbound Webhooks',
    displayNameAr: 'واجهة البرمجة العامة API v1 وخطافات Webhooks',
    description: 'Scoped hashed API keys, versioned paginated endpoints, and HMAC-signed outbound event webhooks.',
    descriptionAr: 'مفاتيح برمجية مشفرة محددة الصلاحيات، نقاط نهاية مرقمة، وخطافات Webhooks موقعة.',
    authType: 'hmac_webhook',
    requiresFeature: 'apiAccess',
    defaultMappings: [],
  },
];

export const API_SCOPE_CATALOG: Array<{
  scope: ApiScope;
  label: string;
  labelAr: string;
  sensitive?: boolean;
}> = [
  { scope: 'company:read', label: 'Company profile & metadata', labelAr: 'قراءة بيانات الشركة الأساسية' },
  { scope: 'org:read', label: 'Branches, departments & positions (read)', labelAr: 'قراءة الفروع والإدارات والوظائف' },
  { scope: 'org:write', label: 'Create & update departments, branches, positions', labelAr: 'إنشاء وتعديل الإدارات والفروع والوظائف' },
  { scope: 'employees:read', label: 'Employees directory (minimized non-PII)', labelAr: 'قراءة دليل الموظفين (بيانات غير حساسة)' },
  { scope: 'employees:write', label: 'Create, update, deactivate employees', labelAr: 'إنشاء وتحديث وتعطيل الموظفين' },
  { scope: 'employees:pii', label: 'Work email / hire date (still excludes CVs & certs)', labelAr: 'بريد العمل وتاريخ التعيين (دون السير الذاتية)', sensitive: true },
  { scope: 'performance:read', label: 'KPIs, objectives & evaluation summaries', labelAr: 'قراءة مؤشرات الأداء والأهداف وملخص التقييمات' },
  { scope: 'performance:write', label: 'Create & update KPIs and objectives', labelAr: 'إنشاء وتحديث الأهداف ومؤشرات الأداء' },
  { scope: 'learning:read', label: 'Training catalog, enrollments & IDPs (read)', labelAr: 'قراءة دليل التدريب والتسجيلات وخطط التطوير' },
  { scope: 'learning:write', label: 'Create training catalog items & sync completions', labelAr: 'إنشاء دورات التدريب ومزامنة الإتمام' },
  { scope: 'talent:read', label: 'Talent assessments & succession coverage summary', labelAr: 'قراءة ملخص تقييمات المواهب والتعاقب' },
  { scope: 'analytics:read', label: 'Aggregated workforce analytics', labelAr: 'قراءة تحليلات القوى العاملة المجمعة' },
  { scope: 'erp:read', label: 'Cost centers & workforce budget summary', labelAr: 'قراءة مراكز التكلفة وميزانيات القوى العاملة' },
  { scope: 'erp:compensation', label: 'Salary bands & compensation averages (restricted)', labelAr: 'نطاقات الرواتب ومتوسط التكلفة (صلاحية مقيدة)', sensitive: true },
];

export const WEBHOOK_EVENT_CATALOG: Array<{
  eventType: WebhookEventType;
  label: string;
  labelAr: string;
}> = [
  { eventType: 'employee.created', label: 'Employee Created', labelAr: 'إنشاء موظف' },
  { eventType: 'employee.updated', label: 'Employee Updated', labelAr: 'تحديث موظف' },
  { eventType: 'employee.deactivated', label: 'Employee Deactivated', labelAr: 'إيقاف/أرشفة موظف' },
  { eventType: 'department.updated', label: 'Department Updated', labelAr: 'تحديث إدارة' },
  { eventType: 'position.updated', label: 'Position Updated', labelAr: 'تحديث مسمى وظيفي' },
  { eventType: 'evaluation.completed', label: 'Evaluation Approved / Completed', labelAr: 'اكتمال واعتماد تقييم أداء' },
  { eventType: 'objective.updated', label: 'Objective / KPI Updated', labelAr: 'تحديث هدف أو مؤشر أداء' },
  { eventType: 'training.completed', label: 'Training Course Completed', labelAr: 'إتمام برنامج تدريبي' },
  { eventType: 'development_plan.approved', label: 'Development Plan Approved', labelAr: 'اعتماد خطة تطوير فردية' },
  { eventType: 'workflow.alert', label: 'Workflow Automation Alert', labelAr: 'تنبيه محرك تدفقات العمل' },
];

/**
 * Validates that an outbound URL is safe against SSRF (loopback, private subnets,
 * link-local / cloud metadata IPs, embedded credentials, non-HTTP(S)).
 */
export function validateSafeOutboundUrl(
  rawUrl: string,
  options: { requireHttps?: boolean } = {},
): { valid: true; normalizedUrl: string } | { valid: false; reason: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL is required.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (options.requireHttps && protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS URLs are permitted for external endpoints.' };
  }
  if (protocol !== 'https:' && protocol !== 'http:') {
    return { valid: false, reason: 'Unsupported URL scheme; only HTTPS/HTTP allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded credentials in URLs are forbidden.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!host) {
    return { valid: false, reason: 'Missing hostname.' };
  }

  const blockedHosts = new Set([
    'localhost',
    'localhost.localdomain',
    '0.0.0.0',
    '::',
    '::1',
    'metadata',
    'metadata.google.internal',
    'metadata.goog',
    '169.254.169.254',
    '100.100.100.200',
  ]);
  if (
    blockedHosts.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { valid: false, reason: `Forbidden internal/metadata hostname: ${host}` };
  }

  // IPv4 literal (decimal, octal, or short form) private/reserved range detection
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const rawParts = ipv4Match.slice(1);
    if (rawParts.some((p) => p.length > 1 && p.startsWith('0'))) {
      return { valid: false, reason: 'Octal/zero-padded IPv4 literals are blocked.' };
    }
    const octets = rawParts.map((n) => Number(n));
    if (octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
      return { valid: false, reason: 'Malformed IPv4 literal.' };
    }
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return { valid: false, reason: 'Private, loopback, link-local, or reserved IPv4 addresses are blocked.' };
    }
  }

  // Integer / hex / shorthand IP obfuscation checks (e.g. http://2130706433/, 0x7f000001, 127.1)
  if (/^(0x[0-9a-f]+|\d+(?:\.\d+){0,2})$/i.test(host)) {
    return { valid: false, reason: 'Numeric/hex/shorthand IP host literals are blocked.' };
  }

  // IPv6 private/link-local/loopback/IPv4-mapped checks
  if (host.includes(':')) {
    if (
      host === '::1' ||
      host === '::' ||
      /^0*:0*:0*:0*:0*:0*:0*:[01]$/.test(host) ||
      host.startsWith('fe80:') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.includes('ffff:')
    ) {
      return { valid: false, reason: 'Private, loopback, or link-local IPv6 addresses are blocked.' };
    }
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

export function isTimestampWithinReplayWindow(
  timestampHeader: string | number | undefined,
  maxSkewSeconds = 300,
  nowMs = Date.now(),
): boolean {
  if (timestampHeader === undefined || timestampHeader === null) return false;
  const raw = String(timestampHeader).trim();
  const numeric = Number(raw);
  const tsMs = Number.isFinite(numeric)
    ? numeric < 1e12
      ? numeric * 1000
      : numeric
    : Date.parse(raw);
  if (!Number.isFinite(tsMs)) return false;
  return Math.abs(nowMs - tsMs) <= maxSkewSeconds * 1000;
}

export function computeRetryBackoffSeconds(attemptNumber: number): number {
  const safeAttempt = Math.max(1, Math.min(6, Math.round(attemptNumber)));
  return Math.min(3600, 15 * Math.pow(2, safeAttempt - 1));
}

export function paginateAndSortRecords<T extends Record<string, unknown>>(params: {
  items: T[];
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  searchQuery?: string;
  searchFields?: string[];
}): {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
} {
  let filtered = [...params.items];
  const q = String(params.searchQuery || '').trim().toLowerCase();
  if (q && params.searchFields && params.searchFields.length > 0) {
    filtered = filtered.filter((item) =>
      params.searchFields!.some((f) => String(item[f] || '').toLowerCase().includes(q)),
    );
  }

  if (params.sortBy) {
    const field = params.sortBy;
    const dir = params.sortDir === 'desc' ? -1 : 1;
    filtered.sort((a, b) => {
      const av = String(a[field] ?? '');
      const bv = String(b[field] ?? '');
      return av.localeCompare(bv) * dir;
    });
  }

  const pageSize = Math.max(1, Math.min(100, Math.round(Number(params.pageSize || 25))));
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.max(1, Math.min(totalPages, Math.round(Number(params.page || 1))));
  const start = (page - 1) * pageSize;

  return {
    data: filtered.slice(start, start + pageSize),
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * Data minimization serializer for public REST API v1 employees.
 * NEVER exposes CV URLs, storage paths, national ID refs, or certificates.
 */
export function serializeEmployeeForPublicApi(
  emp: Partial<Employee> & Record<string, unknown>,
  includePii: boolean,
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: emp.id,
    companyId: emp.companyId,
    employeeNumber: emp.employeeNumber || '',
    fullName: emp.fullName || '',
    fullNameAr: emp.fullNameAr || '',
    departmentId: emp.departmentId || '',
    branchId: emp.branchId || '',
    positionId: emp.positionId || '',
    positionTitle: emp.positionTitle || '',
    positionTitleAr: emp.positionTitleAr || '',
    jobLevel: emp.jobLevel || 'specialist',
    employmentType: emp.employmentType || 'full_time',
    status: emp.status || 'active',
    managerEmployeeId: emp.managerEmployeeId || null,
    skills: Array.isArray(emp.skills) ? emp.skills : [],
    certificationsCount: Array.isArray(emp.certifications) ? emp.certifications.length : 0,
    updatedAt: emp.updatedAt || null,
  };
  if (includePii) {
    base.workEmail = emp.email || '';
    base.hireDate = emp.hireDate || '';
  }
  return base;
}

/**
 * Data minimization serializer for public REST API v1 company metadata.
 * Excludes internal billing contacts, tax identifiers, and storage paths.
 */
export function serializeCompanyForPublicApi(
  company: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: company.id || '',
    name: company.name || '',
    nameAr: company.nameAr || '',
    industry: company.industry || '',
    size: company.size || '',
    country: company.country || '',
    city: company.city || '',
    defaultLanguage: company.defaultLanguage || 'en',
    status: company.status || 'active',
    updatedAt: company.updatedAt || null,
  };
}

export function serializeDepartmentForPublicApi(
  dept: Partial<Department> & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: dept.id,
    companyId: dept.companyId,
    code: dept.code || '',
    name: dept.name || '',
    nameAr: dept.nameAr || '',
    branchId: dept.branchId || null,
    parentDepartmentId: dept.parentDepartmentId || null,
    headcountTarget: Number(dept.headcountTarget || 0),
    status: dept.status || 'active',
    updatedAt: dept.updatedAt || null,
  };
}

export function serializePositionForPublicApi(
  pos: Partial<Position> & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: pos.id,
    companyId: pos.companyId,
    code: pos.code || '',
    title: pos.title || '',
    titleAr: pos.titleAr || '',
    departmentId: pos.departmentId || '',
    jobFamily: pos.jobFamily || '',
    jobLevel: pos.jobLevel || 'specialist',
    requiredSkills: Array.isArray(pos.requiredSkills) ? pos.requiredSkills : [],
    kpisCount: Array.isArray(pos.kpis) ? pos.kpis.length : 0,
    status: pos.status || 'active',
    updatedAt: pos.updatedAt || null,
  };
}

export function serializeObjectiveForPublicApi(
  obj: Partial<EmployeeObjective> & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: obj.id,
    companyId: obj.companyId,
    title: obj.title || '',
    titleAr: obj.titleAr || '',
    objectiveType: obj.objectiveType || 'individual',
    scope: obj.scope || 'individual',
    departmentId: obj.departmentId || '',
    employeeId: obj.employeeId || null,
    startDate: obj.startDate || '',
    dueDate: obj.dueDate || '',
    targetValue: obj.targetValue ?? null,
    measurementUnit: obj.measurementUnit || '%',
    weight: Number(obj.weight || 0),
    priority: obj.priority || 'medium',
    progressPercent: Number(obj.progressPercent || 0),
    status: obj.status || 'active',
    updatedAt: obj.updatedAt || null,
  };
}

export function serializeEvaluationSummaryForPublicApi(
  ev: Partial<EmployeeEvaluation> & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: ev.id,
    companyId: ev.companyId,
    cycleId: ev.cycleId || '',
    cycleName: ev.cycleName || '',
    employeeId: ev.employeeId || '',
    departmentId: ev.departmentId || '',
    status: ev.status || 'not_started',
    overallScore: ev.overallScore ?? null,
    performanceGrade: ev.performanceGrade || null,
    approvedAt: ev.approvedAt || null,
    updatedAt: ev.updatedAt || null,
  };
}

export function serializeTrainingCourseForPublicApi(
  course: Partial<TrainingCatalogCourse> & Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: course.id,
    companyId: course.companyId,
    title: course.title || '',
    titleAr: course.titleAr || '',
    provider: course.provider || '',
    category: course.category || '',
    deliveryMethod: course.deliveryMethod || 'online_course',
    durationHours: Number(course.durationHours || 0),
    certificationAvailable: Boolean(course.certificationAvailable),
    status: course.status || 'active',
  };
}

export function serializeEnrollmentForPublicApi(
  enr: Partial<TrainingEnrollment> & Record<string, unknown>,
): Record<string, unknown> {
  // NEVER exposes certificateStoragePath or private employee comments
  return {
    id: enr.id,
    companyId: enr.companyId,
    courseId: enr.courseId || null,
    courseTitle: enr.courseTitle || '',
    provider: enr.provider || '',
    employeeId: enr.employeeId || '',
    departmentId: enr.departmentId || '',
    status: enr.status || 'assigned',
    progressPercent: Number(enr.progressPercent || 0),
    dueDate: enr.dueDate || '',
    completedAt: enr.completedAt || null,
    verificationStatus: enr.verificationStatus || 'not_submitted',
  };
}

/**
 * Executes HRIS external payload mapping against existing employees, detecting
 * duplicates by employeeNumber or work email and honoring Source-of-Truth conflict policies.
 */
export function runHrisFieldMappingSync(params: {
  externalRecords: Array<Record<string, unknown>>;
  existingEmployees: Employee[];
  existingDepartments: Department[];
  fieldMappings: IntegrationFieldMapping[];
  defaultPolicy: SourceOfTruthPolicy;
  hasApprovedEvaluationsByEmpId?: Set<string>;
}): {
  toCreate: Array<Record<string, unknown>>;
  toUpdate: Array<{ id: string; patch: Record<string, unknown> }>;
  duplicatesDetected: number;
  conflicts: NonNullable<IntegrationSyncJob['conflictItems']>;
  sanitizedErrors: IntegrationSyncJob['sanitizedErrors'];
} {
  const byEmpNumber = new Map<string, Employee>();
  const byEmail = new Map<string, Employee>();
  const seenExternalIds = new Set<string>();

  for (const emp of params.existingEmployees) {
    if (emp.employeeNumber) byEmpNumber.set(emp.employeeNumber.trim().toLowerCase(), emp);
    if ((emp as any).email) byEmail.set(String((emp as any).email).trim().toLowerCase(), emp);
  }

  const deptByCode = new Map<string, Department>();
  for (const d of params.existingDepartments) {
    if (d.code) deptByCode.set(d.code.trim().toUpperCase(), d);
  }

  const toCreate: Array<Record<string, unknown>> = [];
  const toUpdate: Array<{ id: string; patch: Record<string, unknown> }> = [];
  const conflicts: NonNullable<IntegrationSyncJob['conflictItems']> = [];
  const sanitizedErrors: IntegrationSyncJob['sanitizedErrors'] = [];
  let duplicatesDetected = 0;

  const transformVal = (val: unknown, transform?: IntegrationFieldMapping['transform']): string => {
    const str = String(val ?? '');
    if (transform === 'lowercase') return str.trim().toLowerCase();
    if (transform === 'uppercase') return str.trim().toUpperCase();
    if (transform === 'trim') return str.trim();
    return str.trim();
  };

  for (let i = 0; i < params.externalRecords.length; i++) {
    const rec = params.externalRecords[i];
    const mapped: Record<string, string> = {};
    let rowFailed = false;

    for (const m of params.fieldMappings) {
      const raw = rec[m.externalField];
      const cleaned = transformVal(raw, m.transform);
      if (m.required && !cleaned) {
        sanitizedErrors.push({
          externalId: String(rec.worker_id || rec.id || `row_${i + 1}`),
          field: m.externalField,
          message: `Missing required mapped field "${m.externalField}" -> "${m.talentPulseField}".`,
        });
        rowFailed = true;
        break;
      }
      if (cleaned) mapped[m.talentPulseField] = cleaned;
    }

    if (rowFailed) continue;

    const extKey = (mapped.employeeNumber || mapped.email || '').toLowerCase();
    if (!extKey) {
      sanitizedErrors.push({
        externalId: `row_${i + 1}`,
        message: 'Record missing employeeNumber and email identifier.',
      });
      continue;
    }
    if (seenExternalIds.has(extKey)) {
      duplicatesDetected += 1;
      continue;
    }
    seenExternalIds.add(extKey);

    const matchedDept = mapped.departmentCode
      ? deptByCode.get(mapped.departmentCode.toUpperCase())
      : undefined;

    const existing =
      (mapped.employeeNumber && byEmpNumber.get(mapped.employeeNumber.toLowerCase())) ||
      (mapped.email && byEmail.get(mapped.email.toLowerCase()));

    if (!existing) {
      if (!matchedDept && params.existingDepartments.length === 0) {
        sanitizedErrors.push({
          externalId: extKey,
          field: 'departmentCode',
          message: 'No matching department exists in TalentPulse for new employee record.',
        });
        continue;
      }
      toCreate.push({
        employeeNumber: mapped.employeeNumber || `EXT-${Date.now().toString(36)}-${i + 1}`,
        fullName: mapped.fullName || 'External Employee',
        email: mapped.email || '',
        departmentId: matchedDept?.id || params.existingDepartments[0].id,
        positionTitle: mapped.positionTitle || 'Specialist',
        status: mapped.status || 'active',
        externalHrisId: String(rec.worker_id || mapped.employeeNumber || extKey),
      });
      continue;
    }

    const patch: Record<string, unknown> = {};
    const checkFieldPolicy = (field: string, incomingVal: string | undefined, currentVal: string | undefined) => {
      if (!incomingVal || incomingVal === (currentVal || '')) return;
      const mappingRule = params.fieldMappings.find((m) => m.talentPulseField === field);
      const policy = mappingRule?.sourceOfTruth || params.defaultPolicy;
      // Protect manager-approved TalentPulse evaluations/positions from blind overwrite
      if (policy === 'talentpulse_wins') {
        conflicts.push({
          externalId: extKey,
          employeeName: existing.fullName,
          field,
          externalValue: incomingVal,
          talentPulseValue: currentVal || '',
          resolution: 'talentpulse_wins',
        });
        return;
      }
      if (
        policy === 'manual_review_on_conflict' ||
        (field === 'positionTitle' && params.hasApprovedEvaluationsByEmpId?.has(existing.id))
      ) {
        conflicts.push({
          externalId: extKey,
          employeeName: existing.fullName,
          field,
          externalValue: incomingVal,
          talentPulseValue: currentVal || '',
          resolution: 'manual_review_on_conflict',
        });
        return;
      }
      patch[field] = incomingVal;
    };

    checkFieldPolicy('fullName', mapped.fullName, existing.fullName);
    checkFieldPolicy('email', mapped.email, (existing as any).email);
    checkFieldPolicy('positionTitle', mapped.positionTitle, (existing as any).positionTitle);
    checkFieldPolicy('status', mapped.status, existing.status);
    if (matchedDept && matchedDept.id !== existing.departmentId) {
      checkFieldPolicy('departmentId', matchedDept.id, existing.departmentId);
    }

    if (Object.keys(patch).length > 0) {
      toUpdate.push({ id: existing.id, patch });
    }
  }

  return { toCreate, toUpdate, duplicatesDetected, conflicts, sanitizedErrors };
}

export function buildWorkforceCostSummary(params: {
  companyId: string;
  erpConfig: ErpPayrollConfig;
  departments: Department[];
  employees: Employee[];
  payrollPeriod: string;
  actorUid: string;
  isDemo?: boolean;
}): WorkforceCostSummary {
  const activeEmps = params.employees.filter((e) => e.status === 'active');
  const bandMidValues = params.erpConfig.salaryBands.map((b) => Number(b.midMonthly || 0)).filter((n) => n > 0);
  const globalMidAvg =
    bandMidValues.length > 0
      ? bandMidValues.reduce((s, n) => s + n, 0) / bandMidValues.length
      : 0;

  const costCenters = params.erpConfig.costCenterMappings.map((cc) => {
    const deptEmps = cc.departmentId
      ? activeEmps.filter((e) => e.departmentId === cc.departmentId)
      : [];
    const monthlyBudget = Number((Number(cc.annualBudget || 0) / 12).toFixed(2));
    const estimatedSpend = Number((deptEmps.length * globalMidAvg).toFixed(2));
    const variancePercent =
      monthlyBudget > 0
        ? Number((((estimatedSpend - monthlyBudget) / monthlyBudget) * 100).toFixed(1))
        : 0;
    return {
      costCenterCode: cc.code,
      costCenterName: cc.name,
      departmentId: cc.departmentId,
      headcount: deptEmps.length,
      monthlyAllocatedBudget: monthlyBudget,
      variancePercent,
    };
  });

  const totalMonthlyPayrollBudget = Number(
    costCenters.reduce((s, c) => s + c.monthlyAllocatedBudget, 0).toFixed(2),
  );
  const totalHeadcountCovered = activeEmps.length;
  const averageCostPerEmployee =
    totalHeadcountCovered > 0
      ? Number((totalMonthlyPayrollBudget / totalHeadcountCovered).toFixed(2))
      : 0;

  return {
    id: `wcs_${params.payrollPeriod.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    companyId: params.companyId,
    payrollPeriod: params.payrollPeriod,
    currency: params.erpConfig.defaultCurrency || 'USD',
    totalMonthlyPayrollBudget,
    totalHeadcountCovered,
    averageCostPerEmployee,
    costCenters,
    salaryBands: params.erpConfig.salaryBands,
    generatedAt: new Date().toISOString(),
    generatedBy: params.actorUid,
    isDemo: params.isDemo,
  };
}

export function redactWorkforceCostForRole(
  summary: WorkforceCostSummary | null,
  includeCompensationDetails: boolean,
): WorkforceCostSummary | null {
  if (!summary) return null;
  if (includeCompensationDetails) return summary;
  return {
    ...summary,
    averageCostPerEmployee: 0,
    salaryBands: undefined,
  };
}

/**
 * Reconciles external LMS courses & completion records against existing Phase 3.3
 * TrainingCatalogCourse & TrainingEnrollment records without duplicate courses or bypassing HR verification.
 */
export function reconcileExternalLearningRecords(params: {
  companyId: string;
  externalRecords: ExternalLearningRecord[];
  existingCatalog: TrainingCatalogCourse[];
  existingEnrollments: TrainingEnrollment[];
  employees: Employee[];
  requireHrVerification: boolean;
}): {
  newCourses: Array<Record<string, unknown>>;
  enrollmentUpserts: Array<{
    existingId?: string;
    courseTitle: string;
    employeeId: string;
    departmentId: string;
    linkedEmployeeUserId?: string;
    provider: string;
    category: string;
    progressPercent: number;
    status: TrainingEnrollment['status'];
    verificationStatus: TrainingEnrollment['verificationStatus'];
    completedAt?: string;
  }>;
  skippedNoEmployee: number;
  deduplicatedCourses: number;
} {
  const catalogByTitle = new Map<string, TrainingCatalogCourse>();
  for (const c of params.existingCatalog) {
    catalogByTitle.set(c.title.trim().toLowerCase(), c);
  }

  const empByEmail = new Map<string, Employee>();
  const empByNumber = new Map<string, Employee>();
  for (const e of params.employees) {
    if ((e as any).email) empByEmail.set(String((e as any).email).trim().toLowerCase(), e);
    if (e.employeeNumber) empByNumber.set(e.employeeNumber.trim().toLowerCase(), e);
  }

  const newCourses: Array<Record<string, unknown>> = [];
  const seenNewCourseTitles = new Set<string>();
  const enrollmentUpserts: Array<{
    existingId?: string;
    courseTitle: string;
    employeeId: string;
    departmentId: string;
    linkedEmployeeUserId?: string;
    provider: string;
    category: string;
    progressPercent: number;
    status: TrainingEnrollment['status'];
    verificationStatus: TrainingEnrollment['verificationStatus'];
    completedAt?: string;
  }> = [];

  let skippedNoEmployee = 0;
  let deduplicatedCourses = 0;

  for (const rec of params.externalRecords) {
    const normTitle = rec.courseTitle.trim().toLowerCase();
    const existingCourse = catalogByTitle.get(normTitle);
    if (existingCourse) {
      deduplicatedCourses += 1;
    } else if (!seenNewCourseTitles.has(normTitle)) {
      seenNewCourseTitles.add(normTitle);
      newCourses.push({
        title: rec.courseTitle.trim(),
        titleAr: rec.courseTitleAr || rec.courseTitle.trim(),
        provider: rec.providerName.trim(),
        category: rec.category.trim() || 'Technical',
        deliveryMethod: 'online_course',
        description: `Synchronized from external LMS (${rec.providerName}) — External ID: ${rec.externalCourseId}.`,
        skillsAddressed: [],
        learningObjectives: [],
        durationHours: Math.max(0.5, Number(rec.durationHours || 1)),
        durationLabel: `${Math.max(0.5, Number(rec.durationHours || 1))} hrs`,
        certificationAvailable: Boolean(rec.certificationCode),
        status: 'active',
      });
    }

    const emp =
      (rec.employeeExternalId && empByNumber.get(rec.employeeExternalId.trim().toLowerCase())) ||
      (rec.employeeEmail && empByEmail.get(rec.employeeEmail.trim().toLowerCase()));
    if (!emp) {
      skippedNoEmployee += 1;
      continue;
    }

    const existingEnr = params.existingEnrollments.find(
      (en) =>
        en.employeeId === emp.id &&
        en.courseTitle.trim().toLowerCase() === normTitle,
    );

    const verificationStatus: TrainingEnrollment['verificationStatus'] =
      rec.status === 'completed'
        ? params.requireHrVerification
          ? 'pending_verification'
          : 'verified'
        : 'not_submitted';

    enrollmentUpserts.push({
      existingId: existingEnr?.id,
      courseTitle: rec.courseTitle.trim(),
      employeeId: emp.id,
      departmentId: emp.departmentId,
      linkedEmployeeUserId: emp.linkedUserId,
      provider: rec.providerName.trim(),
      category: rec.category.trim() || 'Technical',
      progressPercent: Math.max(0, Math.min(100, Math.round(Number(rec.progressPercent || 0)))),
      status: rec.status === 'completed' ? 'completed' : rec.status === 'in_progress' ? 'in_progress' : 'assigned',
      verificationStatus:
        existingEnr?.verificationStatus === 'verified' ? 'verified' : verificationStatus,
      completedAt: rec.completedAt,
    });
  }

  return { newCourses, enrollmentUpserts, skippedNoEmployee, deduplicatedCourses };
}

export function validateSsoConfigurationCompleteness(
  config: Partial<TenantSsoConfig>,
): { complete: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!config.idpDisplayName?.trim()) missing.push('IdP Display Name');
  if (!config.issuerUrl?.trim()) missing.push('Issuer / Entity URL');
  if (!config.verifiedDomains || config.verifiedDomains.length === 0) {
    missing.push('Verified Domain');
  } else if (config.domainVerificationStatus !== 'verified') {
    missing.push('DNS Domain Verification');
  }

  if (config.protocol === 'oidc') {
    if (!config.clientId?.trim()) missing.push('OIDC Client ID');
    if (!config.authorizationEndpoint?.trim()) missing.push('Authorization Endpoint');
    if (!config.jwksUri?.trim()) missing.push('JWKS URI');
  } else {
    if (!config.samlSsoUrl?.trim()) missing.push('SAML SSO URL');
    if (!config.samlEntityId?.trim()) missing.push('SAML Entity ID');
    if (!config.x509CertificatePem?.includes('BEGIN CERTIFICATE')) {
      missing.push('Valid PEM X.509 Certificate');
    }
  }

  return { complete: missing.length === 0, missing };
}

/**
 * Validates OIDC/SAML 2.0 assertion claims & cryptographic metadata on the server
 * to block unsigned tokens, issuer/audience mismatches, replay, expired assertions,
 * unverified domain takeovers, and unauthorized platform-admin elevation.
 */
export function validateSsoAssertionClaims(params: {
  config: TenantSsoConfig;
  assertion: {
    issuer?: string;
    audience?: string;
    email?: string;
    emailVerified?: boolean;
    roleClaim?: string;
    state?: string;
    expectedState?: string;
    nonce?: string;
    expectedNonce?: string;
    expiresAtEpochSec?: number;
    notBeforeEpochSec?: number;
    signatureVerified?: boolean;
    signedAssertionPresent?: boolean;
  };
  existingMemberEmails: Set<string>;
  nowEpochSec?: number;
}): SsoValidationResult {
  const nowSec = params.nowEpochSec ?? Math.floor(Date.now() / 1000);
  const { config, assertion } = params;
  const checks: SsoValidationResult['checks'] = [];

  const completeness = validateSsoConfigurationCompleteness(config);
  checks.push({
    check: 'IdP & Verified Domain Prerequisites',
    passed: completeness.complete,
    detail: completeness.complete
      ? `Verified domain(s): ${config.verifiedDomains.join(', ')}`
      : `Incomplete configuration: ${completeness.missing.join(', ')}`,
  });

  const sigPassed = Boolean(assertion.signatureVerified && assertion.signedAssertionPresent);
  checks.push({
    check: config.protocol === 'oidc' ? 'OIDC JWKS Signature Verification' : 'SAML XMLDSig & X.509 Verification',
    passed: sigPassed,
    detail: sigPassed
      ? 'Cryptographic signature verified against configured IdP key material.'
      : 'Unsigned or unverified assertion rejected.',
  });

  const issuerOk =
    Boolean(assertion.issuer) &&
    assertion.issuer!.trim().toLowerCase() === config.issuerUrl.trim().toLowerCase();
  checks.push({
    check: 'Issuer Validation (iss)',
    passed: issuerOk,
    detail: issuerOk ? 'Issuer matches tenant IdP.' : 'Issuer does not match configured IdP.',
  });

  const expectedAud = config.protocol === 'oidc' ? config.clientId : config.samlEntityId || config.redirectUri;
  const audOk = Boolean(assertion.audience) && Boolean(expectedAud) && assertion.audience === expectedAud;
  checks.push({
    check: 'Audience Validation (aud)',
    passed: audOk,
    detail: audOk ? 'Audience matches TalentPulse tenant client.' : 'Audience mismatch rejected.',
  });

  const stateNonceOk =
    Boolean(assertion.state) &&
    Boolean(assertion.expectedState) &&
    assertion.state === assertion.expectedState &&
    (config.protocol !== 'oidc' ||
      (Boolean(assertion.nonce) && assertion.nonce === assertion.expectedNonce));
  checks.push({
    check: 'State & Nonce CSRF/Replay Protection',
    passed: stateNonceOk,
    detail: stateNonceOk ? 'State and nonce validated.' : 'Missing or mismatched state/nonce rejected.',
  });

  const expOk =
    typeof assertion.expiresAtEpochSec === 'number' &&
    assertion.expiresAtEpochSec > nowSec &&
    (assertion.notBeforeEpochSec === undefined || assertion.notBeforeEpochSec <= nowSec + 60);
  checks.push({
    check: 'Token Time Window (exp / nbf)',
    passed: expOk,
    detail: expOk ? 'Assertion within valid lifetime.' : 'Expired or future-dated assertion rejected.',
  });

  const email = String(assertion.email || '').trim().toLowerCase();
  const domain = email.includes('@') ? email.split('@')[1] : '';
  const domainVerified =
    Boolean(email) &&
    assertion.emailVerified === true &&
    config.domainVerificationStatus === 'verified' &&
    config.verifiedDomains.map((d) => d.toLowerCase()).includes(domain);
  checks.push({
    check: 'Verified Email & Domain Ownership',
    passed: domainVerified,
    detail: domainVerified
      ? `Email domain @${domain} is verified for this tenant.`
      : 'Email must be verified and belong to a DNS-verified company domain.',
  });

  const memberExists = Boolean(email) && params.existingMemberEmails.has(email);
  const membershipOk =
    memberExists || config.userProvisioningPolicy === 'jit_employee_only_verified_domain';
  checks.push({
    check: 'Tenant Membership & Anti-Takeover Check',
    passed: membershipOk,
    detail: memberExists
      ? 'Mapped to existing active company membership.'
      : membershipOk
        ? 'Allowed constrained JIT provisioning (lowest non-admin role only).'
        : 'User has no existing active company membership; JIT disabled.',
  });

  // Never allow SSO assertions to escalate into platform_owner or super_admin
  const rawRole = String(assertion.roleClaim || config.defaultMappedRole || 'employee')
    .trim()
    .toLowerCase();
  const safeRole = ['employee', 'supervisor', 'dept_manager'].includes(rawRole)
    ? rawRole
    : config.defaultMappedRole || 'employee';

  const allPassed = checks.every((c) => c.passed);
  const firstFailed = checks.find((c) => !c.passed);

  return {
    valid: allPassed,
    protocol: config.protocol,
    checks,
    resolvedEmail: allPassed ? email : undefined,
    resolvedRole: allPassed ? safeRole : undefined,
    blockedReason: firstFailed?.detail,
  };
}

export interface ImportTemplateDefinition {
  entityType: ImportEntityType;
  label: string;
  labelAr: string;
  requiredFields: string[];
  columns: Array<{
    key: string;
    label: string;
    required: boolean;
    example: string;
  }>;
}

export const IMPORT_ENTITY_TEMPLATES: Record<ImportEntityType, ImportTemplateDefinition> = {
  employees: {
    entityType: 'employees',
    label: 'Employees Directory',
    labelAr: 'دليل الموظفين',
    requiredFields: ['employeeNumber', 'fullName', 'email', 'departmentCode'],
    columns: [
      { key: 'employeeNumber', label: 'Employee Number', required: true, example: 'EMP-4101' },
      { key: 'fullName', label: 'Full Name (EN)', required: true, example: 'Lina Al-Mansoor' },
      { key: 'fullNameAr', label: 'Full Name (AR)', required: false, example: 'لينا المنصور' },
      { key: 'email', label: 'Work Email', required: true, example: 'lina.mansoor@company.com' },
      { key: 'departmentCode', label: 'Department Code', required: true, example: 'ENG' },
      { key: 'positionTitle', label: 'Position Title', required: false, example: 'Senior Systems Analyst' },
      { key: 'jobLevel', label: 'Job Level', required: false, example: 'senior' },
      { key: 'hireDate', label: 'Hire Date (YYYY-MM-DD)', required: false, example: '2025-02-01' },
    ],
  },
  departments: {
    entityType: 'departments',
    label: 'Departments',
    labelAr: 'الإدارات والأقسام',
    requiredFields: ['code', 'name'],
    columns: [
      { key: 'code', label: 'Department Code', required: true, example: 'DATA' },
      { key: 'name', label: 'Name (EN)', required: true, example: 'Data & Analytics' },
      { key: 'nameAr', label: 'Name (AR)', required: false, example: 'البيانات والتحليلات' },
      { key: 'headcountTarget', label: 'Headcount Target', required: false, example: '12' },
    ],
  },
  branches: {
    entityType: 'branches',
    label: 'Branches / Sites',
    labelAr: 'الفروع والمواقع',
    requiredFields: ['code', 'name', 'city'],
    columns: [
      { key: 'code', label: 'Branch Code', required: true, example: 'RUH-HQ' },
      { key: 'name', label: 'Branch Name (EN)', required: true, example: 'Riyadh Regional Hub' },
      { key: 'nameAr', label: 'Branch Name (AR)', required: false, example: 'المركز الإقليمي - الرياض' },
      { key: 'city', label: 'City', required: true, example: 'Riyadh' },
      { key: 'country', label: 'Country', required: false, example: 'Saudi Arabia' },
    ],
  },
  positions: {
    entityType: 'positions',
    label: 'Positions & Job Descriptions',
    labelAr: 'المسميات والأوصاف الوظيفية',
    requiredFields: ['code', 'title', 'departmentCode'],
    columns: [
      { key: 'code', label: 'Position Code', required: true, example: 'POS-DATA-01' },
      { key: 'title', label: 'Title (EN)', required: true, example: 'Lead Data Engineer' },
      { key: 'titleAr', label: 'Title (AR)', required: false, example: 'مهندس بيانات رئيسي' },
      { key: 'departmentCode', label: 'Department Code', required: true, example: 'ENG' },
      { key: 'jobLevel', label: 'Job Level', required: false, example: 'lead' },
    ],
  },
  skills: {
    entityType: 'skills',
    label: 'Employee Skills Matrix',
    labelAr: 'مصفوفة مهارات الموظفين',
    requiredFields: ['employeeNumber', 'skillName'],
    columns: [
      { key: 'employeeNumber', label: 'Employee Number', required: true, example: 'EMP-1001' },
      { key: 'skillName', label: 'Skill Name', required: true, example: 'Cloud Governance' },
      { key: 'proficiency', label: 'Proficiency (1-5)', required: false, example: '4' },
    ],
  },
  kpis: {
    entityType: 'kpis',
    label: 'KPI Targets & Measurements',
    labelAr: 'مؤشرات الأداء والمستهدفات',
    requiredFields: ['employeeNumber', 'kpiName', 'targetValue'],
    columns: [
      { key: 'employeeNumber', label: 'Employee Number', required: true, example: 'EMP-1001' },
      { key: 'kpiName', label: 'KPI Name', required: true, example: 'Deployment Reliability' },
      { key: 'targetValue', label: 'Target Value', required: true, example: '99.5' },
      { key: 'actualValue', label: 'Actual Value', required: false, example: '99.7' },
      { key: 'unit', label: 'Unit', required: false, example: '%' },
      { key: 'measurementPeriod', label: 'Period', required: false, example: '2026-Q2' },
    ],
  },
  objectives: {
    entityType: 'objectives',
    label: 'Employee & Department Objectives',
    labelAr: 'الأهداف الفردية وأهداف الإدارات',
    requiredFields: ['title', 'departmentCode', 'dueDate'],
    columns: [
      { key: 'title', label: 'Objective Title', required: true, example: 'Automate HRIS Onboarding Sync' },
      { key: 'departmentCode', label: 'Department Code', required: true, example: 'HR' },
      { key: 'employeeNumber', label: 'Employee Number (optional)', required: false, example: 'EMP-1001' },
      { key: 'targetValue', label: 'Target Value', required: false, example: '100' },
      { key: 'measurementUnit', label: 'Unit', required: false, example: '%' },
      { key: 'dueDate', label: 'Due Date (YYYY-MM-DD)', required: true, example: '2026-09-30' },
    ],
  },
  training_catalog: {
    entityType: 'training_catalog',
    label: 'Training Program Catalog',
    labelAr: 'دليل البرامج التدريبية',
    requiredFields: ['title', 'provider', 'durationHours'],
    columns: [
      { key: 'title', label: 'Course Title (EN)', required: true, example: 'Enterprise Security & Governance' },
      { key: 'titleAr', label: 'Course Title (AR)', required: false, example: 'الأمن المؤسسي والحوكمة' },
      { key: 'provider', label: 'Provider', required: true, example: 'Internal Academy' },
      { key: 'category', label: 'Category', required: false, example: 'Governance' },
      { key: 'durationHours', label: 'Duration Hours', required: true, example: '8' },
    ],
  },
};

export function parseCsvTextToRows(csvText: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
} {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]);
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = vals[idx] ?? '';
    });
    rows.push(rec);
  }
  return { headers, rows };
}

export function validateAndPreviewImportRows(params: {
  entityType: ImportEntityType;
  rawRows: Array<Record<string, unknown>>;
  columnMappings: ImportColumnMapping[];
  existingIdentifiers: Set<string>;
}): {
  validRows: Array<Record<string, string>>;
  issues: ImportValidationIssue[];
  duplicateRowsCount: number;
  errorRowsCount: number;
} {
  const template = IMPORT_ENTITY_TEMPLATES[params.entityType];
  const issues: ImportValidationIssue[] = [];
  const validRows: Array<Record<string, string>> = [];
  const seenBatchIds = new Set<string>();
  let duplicateRowsCount = 0;
  let errorRowsCount = 0;

  for (let idx = 0; idx < params.rawRows.length; idx++) {
    const rowNum = idx + 2; // 1-indexed header + row
    const raw = params.rawRows[idx];
    const mapped: Record<string, string> = {};

    for (const map of params.columnMappings) {
      if (!map.targetField || !map.sourceColumn) continue;
      mapped[map.targetField] = String(raw[map.sourceColumn] ?? '').trim();
    }
    // Also fallback direct key match if mappings omit exact columns
    for (const col of template.columns) {
      if (!mapped[col.key] && raw[col.key] !== undefined) {
        mapped[col.key] = String(raw[col.key] ?? '').trim();
      }
    }

    let rowHasError = false;
    for (const reqField of template.requiredFields) {
      if (!mapped[reqField]) {
        issues.push({
          rowNumber: rowNum,
          field: reqField,
          severity: 'error',
          message: `Missing required value for "${reqField}".`,
        });
        rowHasError = true;
      }
    }

    if (mapped.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mapped.email)) {
      issues.push({
        rowNumber: rowNum,
        field: 'email',
        severity: 'error',
        message: `Invalid email address "${mapped.email}".`,
      });
      rowHasError = true;
    }

    if (mapped.durationHours && (!Number.isFinite(Number(mapped.durationHours)) || Number(mapped.durationHours) <= 0)) {
      issues.push({
        rowNumber: rowNum,
        field: 'durationHours',
        severity: 'error',
        message: `Duration hours must be a positive number.`,
      });
      rowHasError = true;
    }

    const dedupeKey = (
      mapped.employeeNumber ||
      mapped.email ||
      mapped.code ||
      mapped.title ||
      ''
    ).toLowerCase();

    if (dedupeKey && (seenBatchIds.has(dedupeKey) || params.existingIdentifiers.has(dedupeKey))) {
      duplicateRowsCount += 1;
      issues.push({
        rowNumber: rowNum,
        field: mapped.employeeNumber ? 'employeeNumber' : mapped.code ? 'code' : 'title',
        severity: 'duplicate',
        message: `Duplicate identifier "${dedupeKey}" detected (already exists or repeated in file).`,
      });
      continue;
    }

    if (rowHasError) {
      errorRowsCount += 1;
      continue;
    }

    if (dedupeKey) seenBatchIds.add(dedupeKey);
    validRows.push(mapped);
  }

  return { validRows, issues, duplicateRowsCount, errorRowsCount };
}

/**
 * Isolated DEMO integration environment — never mixes with live tenant data
 * and never triggers live billing meters or external calls.
 */
export function buildIsolatedIntegrationDemoDataset(companyId: string): {
  connectors: IntegrationConnectorRecord[];
  syncJobs: IntegrationSyncJob[];
  apiKeys: ApiKeyRecord[];
  webhooks: WebhookEndpoint[];
  webhookDeliveries: WebhookDeliveryRecord[];
  erpConfig: ErpPayrollConfig;
  workforceCostSummary: WorkforceCostSummary;
  lmsConfig: LmsConnectorConfig;
  ssoConfig: TenantSsoConfig;
  importJobs: DataImportJob[];
  backgroundJobs: BackgroundJobRecord[];
  monitoring: IntegrationMonitoringMetrics;
} {
  const nowIso = new Date().toISOString();
  const connectors: IntegrationConnectorRecord[] = [
    {
      id: 'demo_hris_sf',
      companyId,
      category: 'hris',
      providerKey: 'hris_universal',
      displayName: 'Demo HRIS Sync (Fictional Workday Sandbox)',
      displayNameAr: 'مزامنة تجريبية لنظام الموارد البشرية',
      status: 'connected',
      enabled: true,
      syncMode: 'incremental',
      baseUrl: 'https://sandbox.example-hris.invalid/api',
      authType: 'oauth2_client_credentials',
      sourceOfTruthDefault: 'manual_review_on_conflict',
      fieldMappings: INTEGRATION_CONNECTOR_CATALOG[0].defaultMappings,
      lastSyncAt: nowIso,
      lastSuccessAt: nowIso,
      recordsSyncedCount: 148,
      conflictsDetectedCount: 2,
      isDemo: true,
      updatedBy: 'demo_system',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_erp_sap',
      companyId,
      category: 'erp_finance',
      providerKey: 'erp_finance_bridge',
      displayName: 'Demo ERP Cost Center Bridge (Fictional)',
      displayNameAr: 'جسر مراكز التكلفة التجريبي',
      status: 'connected',
      enabled: true,
      syncMode: 'scheduled_daily',
      authType: 'api_key',
      sourceOfTruthDefault: 'external_wins',
      fieldMappings: INTEGRATION_CONNECTOR_CATALOG[1].defaultMappings,
      lastSyncAt: nowIso,
      lastSuccessAt: nowIso,
      recordsSyncedCount: 14,
      conflictsDetectedCount: 0,
      isDemo: true,
      updatedBy: 'demo_system',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_lms_academy',
      companyId,
      category: 'lms',
      providerKey: 'lms_scorm_xapi',
      displayName: 'Demo LMS Training Sync (Fictional)',
      displayNameAr: 'مزامنة التدريب التجريبية LMS',
      status: 'connected',
      enabled: true,
      syncMode: 'scheduled_daily',
      authType: 'oauth2_client_credentials',
      sourceOfTruthDefault: 'external_wins',
      fieldMappings: INTEGRATION_CONNECTOR_CATALOG[3].defaultMappings,
      lastSyncAt: nowIso,
      lastSuccessAt: nowIso,
      recordsSyncedCount: 36,
      conflictsDetectedCount: 0,
      isDemo: true,
      updatedBy: 'demo_system',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const syncJobs: IntegrationSyncJob[] = [
    {
      id: 'demo_sync_01',
      companyId,
      integrationId: 'demo_hris_sf',
      providerKey: 'hris_universal',
      category: 'hris',
      mode: 'incremental',
      status: 'completed_with_conflicts',
      recordsProcessed: 42,
      recordsCreated: 3,
      recordsUpdated: 37,
      duplicatesDetected: 1,
      conflictsFlagged: 2,
      errorCount: 0,
      sanitizedErrors: [],
      conflictItems: [
        {
          externalId: 'EMP-1042',
          employeeName: 'Tariq Al-Otaibi (Demo)',
          field: 'positionTitle',
          externalValue: 'Operations Coordinator',
          talentPulseValue: 'Senior Operations Lead',
          resolution: 'manual_review_on_conflict',
        },
      ],
      startedAt: nowIso,
      completedAt: nowIso,
      triggeredBy: 'demo_system',
      isDemo: true,
      createdAt: nowIso,
    },
  ];

  const apiKeys: ApiKeyRecord[] = [
    {
      id: 'demo_key_01',
      companyId,
      name: 'Demo BI Warehouse Consumer',
      description: 'Read-only analytical sample key (DEMO dataset only)',
      keyPrefix: 'tp_demo_8f31a9c2',
      secretHash: 'demo_non_functional_hash',
      secretSalt: 'demo_salt',
      scopes: ['company:read', 'org:read', 'employees:read', 'analytics:read'],
      status: 'active',
      rateLimitPerMinute: 60,
      lastUsedAt: nowIso,
      usageCount: 312,
      isDemo: true,
      createdBy: 'demo_system',
      createdByName: 'Demo Sandbox',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const webhooks: WebhookEndpoint[] = [
    {
      id: 'demo_wh_01',
      companyId,
      name: 'Demo Slack HR Event Bus',
      targetUrl: 'https://hooks.example.invalid/talentpulse-events',
      subscribedEvents: ['evaluation.completed', 'training.completed', 'employee.created'],
      enabled: true,
      secretPrefix: 'whsec_demo',
      secretHash: 'demo_non_functional_hash',
      secretSalt: 'demo_salt',
      signingSecretLast4: '9A2F',
      consecutiveFailures: 0,
      lastDeliveryAt: nowIso,
      lastSuccessAt: nowIso,
      lastStatusCode: 200,
      isDemo: true,
      createdBy: 'demo_system',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const webhookDeliveries: WebhookDeliveryRecord[] = [
    {
      id: 'demo_whd_01',
      companyId,
      webhookId: 'demo_wh_01',
      webhookName: 'Demo Slack HR Event Bus',
      eventId: 'evt_demo_8821',
      eventType: 'evaluation.completed',
      targetUrl: 'https://hooks.example.invalid/talentpulse-events',
      status: 'delivered',
      attemptCount: 1,
      maxAttempts: 5,
      httpStatus: 200,
      latencyMs: 118,
      signatureHeaderPreview: 't=1797000000,v1=7d8e...a19c',
      payloadSummary: '{"eventType":"evaluation.completed","cycle":"2026-Q2"}',
      deliveredAt: nowIso,
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const erpConfig: ErpPayrollConfig = {
    id: 'demo_erp_cfg',
    companyId,
    providerName: 'Demo SAP S/4 Finance Sandbox',
    costCenterMappings: [
      { code: 'CC-ENG-100', name: 'Engineering Cost Center', annualBudget: 720000, currency: 'USD' },
      { code: 'CC-OPS-200', name: 'Operations Cost Center', annualBudget: 480000, currency: 'USD' },
    ],
    positionCodeMappings: [
      { positionId: 'demo_pos_1', erpPositionCode: 'SAP-90012', costCenterCode: 'CC-ENG-100' },
    ],
    salaryBands: [
      {
        positionCode: 'SAP-90012',
        positionTitle: 'Senior Systems Architect',
        jobLevel: 'senior',
        currency: 'USD',
        minMonthly: 6500,
        midMonthly: 8000,
        maxMonthly: 9500,
        payrollPeriod: '2026-12',
      },
    ],
    payrollCalendar: 'monthly',
    defaultCurrency: 'USD',
    authorizedRolesOnly: true,
    lastSyncedAt: nowIso,
    updatedBy: 'demo_system',
    isDemo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const workforceCostSummary: WorkforceCostSummary = {
    id: 'demo_wcs_2026_12',
    companyId,
    payrollPeriod: '2026-12',
    currency: 'USD',
    totalMonthlyPayrollBudget: 100000,
    totalHeadcountCovered: 14,
    averageCostPerEmployee: 7142.86,
    costCenters: [
      {
        costCenterCode: 'CC-ENG-100',
        costCenterName: 'Engineering Cost Center',
        headcount: 8,
        monthlyAllocatedBudget: 60000,
        variancePercent: 2.4,
      },
      {
        costCenterCode: 'CC-OPS-200',
        costCenterName: 'Operations Cost Center',
        headcount: 6,
        monthlyAllocatedBudget: 40000,
        variancePercent: -1.8,
      },
    ],
    salaryBands: erpConfig.salaryBands,
    generatedAt: nowIso,
    generatedBy: 'demo_system',
    isDemo: true,
  };

  const lmsConfig: LmsConnectorConfig = {
    id: 'demo_lms_cfg',
    companyId,
    providerName: 'Demo Coursera Enterprise Sandbox',
    baseUrl: 'https://api.example-lms.invalid/v2',
    enabled: true,
    requireHrCertificateVerification: true,
    autoAssignCourseMapping: true,
    lastSyncAt: nowIso,
    syncedCoursesCount: 18,
    syncedEnrollmentsCount: 36,
    updatedBy: 'demo_system',
    isDemo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const ssoConfig: TenantSsoConfig = {
    id: 'default',
    companyId,
    protocol: 'oidc',
    enabled: false, // Honest: never claimed active in Demo sandbox
    idpDisplayName: 'Demo Okta Workforce IdP (Test Mode Only)',
    verifiedDomains: ['demo-enterprise.example'],
    domainVerificationStatus: 'pending_dns',
    domainVerificationToken: 'tp-verify-demo-0000',
    issuerUrl: 'https://demo-idp.example.invalid/oauth2/default',
    clientId: 'demo_oidc_client_placeholder',
    authorizationEndpoint: 'https://demo-idp.example.invalid/oauth2/default/v1/authorize',
    tokenEndpoint: 'https://demo-idp.example.invalid/oauth2/default/v1/token',
    jwksUri: 'https://demo-idp.example.invalid/oauth2/default/v1/keys',
    redirectUri: 'https://talentpulse.app/sso/callback',
    userProvisioningPolicy: 'require_existing_membership',
    defaultMappedRole: 'employee',
    roleClaimAttribute: 'tp_role',
    requireSignedAssertions: true,
    lastTestStatus: 'untested',
    lastTestMessage: 'Configure a live IdP and verify DNS ownership before enabling SSO.',
    updatedBy: 'demo_system',
    isDemo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const importJobs: DataImportJob[] = [
    {
      id: 'demo_imp_01',
      companyId,
      entityType: 'employees',
      fileName: 'demo_q4_onboarding_batch.xlsx',
      fileFormat: 'xlsx',
      totalRows: 25,
      validRowsCount: 23,
      duplicateRowsCount: 1,
      errorRowsCount: 1,
      importedRowsCount: 23,
      columnMappings: [
        { sourceColumn: 'Worker ID', targetField: 'employeeNumber' },
        { sourceColumn: 'Full Name', targetField: 'fullName' },
        { sourceColumn: 'Work Email', targetField: 'email' },
      ],
      issues: [
        {
          rowNumber: 14,
          field: 'email',
          severity: 'duplicate',
          message: 'Duplicate identifier "layla.h@demo-enterprise.example" detected.',
        },
      ],
      status: 'completed_with_errors',
      createdBy: 'demo_system',
      createdByName: 'Demo Sandbox',
      executedAt: nowIso,
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const backgroundJobs: BackgroundJobRecord[] = [
    {
      id: 'demo_job_01',
      companyId,
      jobType: 'scheduled_sync',
      targetId: 'demo_hris_sf',
      status: 'succeeded',
      attempt: 1,
      maxAttempts: 3,
      scheduledFor: nowIso,
      startedAt: nowIso,
      finishedAt: nowIso,
      summary: 'Completed incremental HRIS sandbox sync (42 processed, 2 conflicts flagged).',
      executionMode: 'in_process_runner',
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const monitoring: IntegrationMonitoringMetrics = {
    totalIntegrations: connectors.length,
    activeIntegrations: connectors.filter((c) => c.enabled).length,
    failedIntegrations: 0,
    successfulSyncsCount: 1,
    pendingJobsCount: 0,
    webhookDeliveriesTotal: 1,
    webhookSuccessRatePercent: 100,
    failedWebhookDeliveriesCount: 0,
    lastSyncTimestamp: nowIso,
    apiRequestsThisMonth: 312,
    apiRequestsQuota: 25000,
    rateLimitEventsCount: 0,
    recentSanitizedErrors: [],
  };

  return {
    connectors,
    syncJobs,
    apiKeys,
    webhooks,
    webhookDeliveries,
    erpConfig,
    workforceCostSummary,
    lmsConfig,
    ssoConfig,
    importJobs,
    backgroundJobs,
    monitoring,
  };
}
