export type Locale = 'en' | 'ar';

export type Role =
  | 'super_admin'
  | 'company_owner'
  | 'hr_manager'
  | 'dept_manager'
  | 'supervisor'
  | 'employee';

export type Industry =
  | 'healthcare'
  | 'education'
  | 'manufacturing'
  | 'construction'
  | 'finance'
  | 'hospitality'
  | 'trade'
  | 'technology';

export type CompanySize = '50-100' | '101-250' | '251-500' | '501-1000' | '1000+';

export type SubscriptionTier =
  | 'trial'
  | 'growth'
  | 'starter'
  | 'business'
  | 'professional'
  | 'enterprise';

export type OrgUnitType = 'department' | 'subdepartment' | 'org_unit' | 'team';

export type JobLevel =
  | 'entry'
  | 'specialist'
  | 'senior'
  | 'lead'
  | 'manager'
  | 'director'
  | 'executive';

export type EmployeeStatus =
  | 'active'
  | 'on_leave'
  | 'suspended'
  | 'resigned'
  | 'terminated'
  | 'retired';

export type NavModuleId =
  | 'executive-dashboard'
  | 'ai-copilot'
  | 'organization-builder'
  | 'departments'
  | 'positions-jds'
  | 'employees'
  | 'cv-management'
  | 'performance-evaluations'
  | 'kpis-objectives'
  | 'approval-inbox'
  | 'employee-comparisons'
  | 'development-training'
  | 'talent-intelligence'
  | 'management-briefings'
  | 'analytics-reports'
  | 'notifications'
  | 'company-settings'
  | 'subscription-billing'
  | 'integration-center';

export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DEPT_CODE_REGEX: /^[A-Z0-9_-]+$/,
  MAX_ID_LENGTH: 128,
  MAX_DISPLAY_NAME_LENGTH: 120,
  MAX_COMPANY_NAME_LENGTH: 120,
  MAX_WEBSITE_LENGTH: 200,
  MAX_EMAIL_DOMAIN_LENGTH: 120,
  MAX_COUNTRY_LENGTH: 80,
  MAX_CITY_LENGTH: 80,
  MAX_LOGO_URL_LENGTH: 500,
  MAX_DEPT_NAME_LENGTH: 120,
  MAX_DEPT_CODE_LENGTH: 24,
  MAX_DEPT_DESC_LENGTH: 500,
  MAX_HEADCOUNT_TARGET: 100000,
  MAX_POSITION_TITLE_LENGTH: 140,
  MAX_POSITION_CODE_LENGTH: 32,
  MAX_JOB_PURPOSE_LENGTH: 1500,
  MAX_NOTIF_TITLE_LENGTH: 160,
  MAX_NOTIF_BODY_LENGTH: 500,
} as const;

export const INDUSTRIES: Industry[] = [
  'healthcare',
  'education',
  'manufacturing',
  'construction',
  'finance',
  'hospitality',
  'trade',
  'technology',
];

export const COMPANY_SIZES: CompanySize[] = [
  '50-100',
  '101-250',
  '251-500',
  '501-1000',
  '1000+',
];

export const ROLES: Role[] = [
  'super_admin',
  'company_owner',
  'hr_manager',
  'dept_manager',
  'supervisor',
  'employee',
];

export const JOB_LEVELS: JobLevel[] = [
  'entry',
  'specialist',
  'senior',
  'lead',
  'manager',
  'director',
  'executive',
];

export const EMPLOYEE_STATUSES: EmployeeStatus[] = [
  'active',
  'on_leave',
  'suspended',
  'resigned',
  'terminated',
  'retired',
];

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  preferredLocale: Locale;
  activeCompanyId?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserMembershipPointer {
  companyId: string;
  userId: string;
  role: Role;
  companyName: string;
  companyNameAr?: string;
  industry: Industry;
  status: 'active' | 'invited' | 'suspended';
  joinedAt: unknown;
}

export interface Company {
  id: string;
  name: string;
  nameAr?: string;
  website?: string;
  emailDomain: string;
  country: string;
  industry: Industry;
  size: CompanySize;
  logoUrl?: string;
  ownerId: string;
  subscriptionTier: SubscriptionTier;
  status: 'active' | 'suspended';
  onboardingCompleted: boolean;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface CompanyMember {
  userId: string;
  companyId: string;
  displayName: string;
  role: Role;
  departmentId?: string;
  jobTitle?: string;
  status: 'active' | 'invited' | 'suspended';
  joinedAt: unknown;
  updatedAt: unknown;
}

export interface Branch {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  code: string;
  country: string;
  city: string;
  isHeadquarters: boolean;
  status: 'active' | 'archived';
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Department {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  code: string;
  description?: string;
  parentDepartmentId?: string;
  branchId?: string;
  unitType?: OrgUnitType;
  headcountTarget: number;
  currentHeadcount?: number;
  managerName?: string;
  managerEmployeeId?: string;
  status: 'active' | 'archived';
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PositionKpi {
  id: string;
  name: string;
  description: string;
  measurementMethod: string;
  target: string;
  unit: string;
  frequency: 'monthly' | 'quarterly' | 'semi_annual' | 'annual';
  weight: number;
  evidence: string;
}

export interface EvaluationWeights {
  kpisWeight: number;
  competenciesWeight: number;
  behaviorWeight: number;
}

export interface Position {
  id: string;
  companyId: string;
  title: string;
  titleAr?: string;
  code: string;
  departmentId: string;
  jobFamily: string;
  jobLevel: JobLevel;
  reportsToPositionId?: string;
  approvedCount: number;
  occupiedCount: number;
  jobPurpose?: string;
  responsibilities?: string[];
  dailyDuties?: string[];
  requiredQualifications?: string[];
  requiredExperienceYears: number;
  technicalCompetencies?: string[];
  behavioralCompetencies?: string[];
  certifications?: string[];
  requiredSkills?: string[];
  kpis?: PositionKpi[];
  evaluationWeights?: EvaluationWeights;
  aiGenerated: boolean;
  approvalStatus: 'draft' | 'approved' | 'archived';
  approvedBy?: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Employee {
  id: string;
  companyId: string;
  employeeNumber: string;
  fullName: string;
  fullNameAr?: string;
  status: EmployeeStatus;
  departmentId: string;
  positionId?: string;
  branchId?: string;
  managerEmployeeId?: string;
  hireDate?: string;
  employmentHistory?: string[];
  trainingHistory?: string[];
  certifications?: string[];
  skills?: string[];
  education?: string[];
  languages?: string[];
  previousEvaluationsSummary?: string;
  linkedUserId?: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface EmployeeDocumentRef {
  name: string;
  url?: string;
  storagePath: string;
  uploadedAt: string;
}

export interface EmployeePrivateContact {
  employeeId: string;
  companyId: string;
  email?: string;
  phone?: string;
  nationalIdRef?: string;
  cvFileName?: string;
  cvStoragePath?: string;
  cvDownloadUrl?: string;
  documents?: EmployeeDocumentRef[];
  updatedAt: unknown;
}

export interface ExtractedCvData {
  fullName: string;
  fullNameAr?: string;
  email?: string;
  phone?: string;
  education: string[];
  professionalExperience: string[];
  previousPositions: string[];
  skills: string[];
  certifications: string[];
  languages: string[];
  training: string[];
  achievements: string[];
  relevantQualifications: string[];
  estimatedYearsExperience?: number;
}

export interface CvSubmission {
  id: string;
  companyId: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'doc' | 'txt';
  fileSizeBytes: number;
  storagePath?: string;
  storageUrl?: string;
  status: 'pending_review' | 'approved' | 'rejected';
  extractedData: ExtractedCvData;
  duplicateMatchEmployeeId?: string;
  linkedEmployeeId?: string;
  uploadedBy: string;
  reviewedBy?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PositionMatch {
  id: string;
  companyId: string;
  employeeId: string;
  positionId: string;
  matchScore: number;
  matchingQualifications?: string[];
  relevantExperience?: string[];
  matchingSkills?: string[];
  missingCompetencies?: string[];
  trainingRequirements?: string[];
  explanation: string;
  reviewStatus: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AuditLog {
  id: string;
  companyId: string;
  actorUid: string;
  actorName: string;
  actorRole?: Role;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: unknown;
}

export type NotificationCategory =
  | 'system'
  | 'onboarding'
  | 'governance'
  | 'evaluation'
  | 'evaluations'
  | 'objectives_kpis'
  | 'tasks'
  | 'learning_development'
  | 'talent_succession'
  | 'hr_approvals'
  | 'system_announcements';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface CompanyNotification {
  id: string;
  companyId: string;
  recipientUid: string;
  title: string;
  titleAr?: string;
  body: string;
  bodyAr?: string;
  category: NotificationCategory;
  priority?: NotificationPriority;
  relatedEntityType?: string;
  relatedEntityId?: string;
  relatedEmployeeId?: string;
  targetModule?: NavModuleId;
  workflowEventId?: string;
  read: boolean;
  readAt?: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface WorkforceBrief {
  executiveSummary: string;
  priorityKpis: string[];
  governanceCadence: string;
  nextStepRecommendation: string;
}

// =========================================================
// Phase 3 — Milestone 3.1: Performance Evaluation Engine
// =========================================================

export type EvaluationCycleType = 'quarterly' | 'mid_year' | 'annual';

export type EvaluationApprovalWorkflow =
  | 'manager_only'
  | 'manager_then_hr'
  | 'hr_calibration';

export type EvaluationStatus =
  | 'not_started'
  | 'in_progress'
  | 'awaiting_manager'
  | 'returned_for_revision'
  | 'manager_submitted'
  | 'approved'
  | 'closed';

export type EvaluationCriterionSource =
  | 'objective'
  | 'position_kpi'
  | 'competency'
  | 'quality'
  | 'behavior'
  | 'custom'
  | 'position_competency'
  | 'framework_default';

export interface EvaluationCategoryConfig {
  key: string;
  name: string;
  nameAr?: string;
  weight: number;
  description?: string;
}

export interface PerformanceGradeBand {
  key: string;
  label: string;
  labelAr?: string;
  minScore: number;
  maxScore: number;
  color: string;
}

export interface EvaluationFramework {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  categories: EvaluationCategoryConfig[];
  scaleMin: number;
  scaleMax: number;
  grades: PerformanceGradeBand[];
  defaultFrequency: EvaluationCycleType;
  approvalWorkflow: EvaluationApprovalWorkflow;
  applicableDepartmentIds: string[];
  applicableJobFamilies: string[];
  applicablePositionIds: string[];
  isDefault: boolean;
  status: 'active' | 'archived';
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface EvaluationTemplateCriterion {
  id: string;
  categoryKey: string;
  title: string;
  titleAr?: string;
  description?: string;
  target?: string;
  measurementMethod?: string;
  weight: number;
  requiredEvidence: boolean;
  sourceType: EvaluationCriterionSource;
}

export interface EvaluationTemplate {
  id: string;
  companyId: string;
  frameworkId: string;
  title: string;
  titleAr?: string;
  description?: string;
  positionId?: string;
  positionTitle?: string;
  jobFamily?: string;
  categoryWeights: Array<{
    categoryKey: string;
    categoryName: string;
    categoryNameAr?: string;
    weight: number;
  }>;
  criteria: EvaluationTemplateCriterion[];
  approvalStatus: 'draft' | 'approved' | 'archived';
  approvedBy?: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface EvaluationCycle {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  cycleType: EvaluationCycleType;
  periodLabel: string;
  frameworkId: string;
  startDate: string;
  endDate: string;
  measurementCutoffDate?: string;
  selfAssessmentDeadline: string;
  managerReviewDeadline: string;
  departmentIds: string[];
  positionIds: string[];
  employeeIds: string[];
  status: 'draft' | 'open' | 'closed' | 'archived';
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface EvaluationSnapshot {
  employeeName: string;
  employeeNameAr?: string;
  employeeNumber: string;
  departmentName: string;
  positionTitle: string;
  positionTitleAr?: string;
  jobFamily?: string;
  templateTitle: string;
  frameworkName: string;
  scaleMin: number;
  scaleMax: number;
  approvalWorkflow: EvaluationApprovalWorkflow;
  categoryWeights: Array<{
    categoryKey: string;
    categoryName: string;
    categoryNameAr?: string;
    weight: number;
  }>;
  grades: PerformanceGradeBand[];
  criteria: EvaluationTemplateCriterion[];
}

export interface EmployeeEvaluation {
  id: string;
  companyId: string;
  cycleId: string;
  periodLabel: string;
  cycleType: EvaluationCycleType;
  employeeId: string;
  linkedEmployeeUserId?: string;
  evaluatorEmployeeId?: string;
  evaluatorUid?: string;
  evaluatorName?: string;
  departmentId: string;
  positionId?: string;
  branchId?: string;
  templateId: string;
  frameworkId: string;
  dueDate: string;
  measurementCutoffDate?: string;
  status: EvaluationStatus;
  snapshot: EvaluationSnapshot;
  selfSubmittedAt?: string;
  managerSubmittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  returnedReason?: string;
  calculatedScore?: number | null;
  gradeLabel?: string;
  gradeLabelAr?: string;
  gradeColor?: string;
  insufficientDataReason?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SelfAssessmentItem {
  criterionId: string;
  achievementSummary: string;
  completionPercent: number;
  employeeComment: string;
}

export interface SelfAssessmentRecord {
  evaluationId: string;
  companyId: string;
  employeeId: string;
  submittedByUid: string;
  items: SelfAssessmentItem[];
  overallComments: string;
  status: 'draft' | 'submitted' | 'returned';
  submittedAt?: string;
  updatedAt: unknown;
}

export interface ManagerAssessmentItem {
  criterionId: string;
  score: number | null;
  managerComment: string;
  evidenceSummary: string;
}

export interface ManagerAssessmentRecord {
  evaluationId: string;
  companyId: string;
  evaluatorUid: string;
  items: ManagerAssessmentItem[];
  strengths: string[];
  weaknesses: string[];
  trainingRecommendations: string[];
  overallComments: string;
  revisionReason?: string;
  status: 'draft' | 'submitted' | 'returned' | 'approved';
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  updatedAt: unknown;
}

export interface EvaluationEvidenceItem {
  id: string;
  companyId: string;
  evaluationId: string;
  criterionId: string;
  submittedByRole: 'employee' | 'manager' | 'hr';
  uploadedByUid: string;
  uploadedByName: string;
  title: string;
  notes?: string;
  fileName: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
  sourceKind?: 'manual' | 'objective' | 'task' | 'kpi' | 'checkin';
  sourceEntityId?: string;
  createdAt: unknown;
}

export interface EvaluationHistoryEntry {
  id: string;
  companyId: string;
  evaluationId: string;
  actorUid: string;
  actorName: string;
  actorRole?: Role;
  eventType:
    | 'created'
    | 'self_saved'
    | 'self_submitted'
    | 'returned_for_revision'
    | 'manager_saved'
    | 'manager_submitted'
    | 'approved';
  summary: string;
  scoreSnapshot?: number | null;
  gradeSnapshot?: string;
  createdAt: unknown;
}

export interface ScoreCalculationResult {
  canCalculate: boolean;
  calculatedScore: number | null;
  gradeLabel: string | null;
  gradeLabelAr: string | null;
  gradeColor: string | null;
  missingCriteriaTitles: string[];
  missingEvidenceTitles: string[];
  categoryScores: Array<{
    categoryKey: string;
    categoryName: string;
    categoryNameAr?: string;
    weight: number;
    score: number | null;
  }>;
}

// =========================================================
// Phase 3 — Milestone 3.2: Continuous Performance, Objectives & KPI Tracking
// =========================================================

export type ObjectiveType =
  | 'strategic'
  | 'department'
  | 'individual'
  | 'operational'
  | 'development';

export type ObjectiveScope = 'company' | 'department' | 'employee';

export type ObjectiveStatus =
  | 'draft'
  | 'active'
  | 'at_risk'
  | 'completed'
  | 'cancelled';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export type TaskStatus =
  | 'not_started'
  | 'in_progress'
  | 'blocked'
  | 'completed'
  | 'cancelled';

export type TaskApprovalStatus =
  | 'not_required'
  | 'pending'
  | 'approved'
  | 'changes_requested';

export type KpiMetricType =
  | 'numeric'
  | 'percentage'
  | 'currency'
  | 'quantity'
  | 'time'
  | 'quality_compliance'
  | 'qualitative';

export type KpiDirection = 'higher_is_better' | 'lower_is_better';

export type KpiMeasurementStatus =
  | 'pending_measurement'
  | 'pending_review'
  | 'approved'
  | 'invalid';

export type CheckInFrequency = 'weekly' | 'monthly' | 'quarterly';

export type CheckInStatus = 'scheduled' | 'completed' | 'acknowledged' | 'cancelled';

export type TimelineCategory =
  | 'objective'
  | 'task'
  | 'kpi'
  | 'checkin'
  | 'feedback'
  | 'milestone'
  | 'evaluation'
  | 'development'
  | 'training'
  | 'talent'
  | 'succession';

export interface EmployeeObjective {
  id: string;
  companyId: string;
  title: string;
  titleAr?: string;
  description?: string;
  objectiveType: ObjectiveType;
  scope: ObjectiveScope;
  parentObjectiveId?: string;
  departmentId?: string;
  positionId?: string;
  branchId?: string;
  employeeId?: string;
  linkedEmployeeUserId?: string;
  managerEmployeeId?: string;
  managerUid?: string;
  managerName?: string;
  startDate: string;
  dueDate: string;
  targetValue?: number;
  targetDisplay?: string;
  measurementUnit?: string;
  weight: number;
  priority: TaskPriority;
  positionKpiId?: string;
  positionKpiName?: string;
  successCriteria?: string;
  status: ObjectiveStatus;
  progressPercent: number;
  supportingEvidenceNotes?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ObjectiveTask {
  id: string;
  companyId: string;
  objectiveId: string;
  title: string;
  titleAr?: string;
  description?: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  managerUid?: string;
  departmentId?: string;
  priority: TaskPriority;
  startDate: string;
  dueDate: string;
  expectedDeliverable?: string;
  completionPercent: number;
  status: TaskStatus;
  isMilestone: boolean;
  requiresManagerApproval: boolean;
  completionApprovalStatus: TaskApprovalStatus;
  employeeComments?: string;
  managerComments?: string;
  supportingEvidenceSummary?: string;
  evidenceStoragePath?: string;
  evidenceFileName?: string;
  completedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TaskProgressHistoryEntry {
  id: string;
  companyId: string;
  taskId: string;
  objectiveId: string;
  actorUid: string;
  actorName: string;
  actorRole?: Role;
  previousStatus?: TaskStatus;
  newStatus: TaskStatus;
  previousPercent: number;
  newPercent: number;
  note: string;
  actionType:
    | 'created'
    | 'employee_update'
    | 'manager_review'
    | 'approved'
    | 'changes_requested';
  createdAt: unknown;
}

export interface KpiMeasurementRecord {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  branchId?: string;
  positionId?: string;
  positionKpiId?: string;
  objectiveId?: string;
  kpiName: string;
  kpiNameAr?: string;
  metricType: KpiMetricType;
  direction: KpiDirection;
  targetValue: number;
  actualValue: number | null;
  unit: string;
  measurementPeriod: string;
  periodEndDate: string;
  dataSource?: string;
  evidenceNotes?: string;
  evidenceStoragePath?: string;
  evidenceFileName?: string;
  achievementPercent: number | null;
  calculationValid: boolean;
  validationMessage?: string;
  status: KpiMeasurementStatus;
  lastUpdatedDate: string;
  responsibleEmployeeName?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  managerComment?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ManagerCheckIn {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  managerEmployeeId?: string;
  managerUid: string;
  managerName: string;
  departmentId: string;
  branchId?: string;
  frequency: CheckInFrequency;
  scheduledDate: string;
  conductedDate?: string;
  status: CheckInStatus;
  objectiveIds: string[];
  progressSummary?: string;
  challenges?: string;
  managerFeedback?: string;
  obstacles?: string;
  correctiveActions?: string;
  developmentNeeds?: string;
  nextFollowUpDate?: string;
  acknowledgedAt?: string;
  employeeAcknowledgmentNote?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PerformanceTimelineEvent {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  category: TimelineCategory;
  eventType: string;
  title: string;
  titleAr?: string;
  summary: string;
  summaryAr?: string;
  actorUid: string;
  actorName: string;
  actorRole?: Role;
  relatedEntityId?: string;
  eventDate: string;
  visibility: 'employee_and_management' | 'management_only';
  isDemo?: boolean;
  createdAt: unknown;
}

export interface ContinuousEvidenceCandidate {
  sourceKind: 'objective' | 'task' | 'kpi' | 'checkin';
  sourceEntityId: string;
  title: string;
  summary: string;
  activityDate: string;
  metricValueLabel?: string;
  suggestedCategoryKey: 'objectives' | 'job_kpis' | 'quality' | 'collaboration';
  storagePath?: string;
  fileName?: string;
  alreadyLinked: boolean;
}

export interface ContinuousEvidenceBundle {
  evaluationId: string;
  employeeId: string;
  cutoffDate: string;
  objectiveCount: number;
  objectiveCompletionRate: number | null;
  completedTaskCount: number;
  totalTaskCount: number;
  kpiCount: number;
  kpiAchievementAvg: number | null;
  checkInCount: number;
  candidates: ContinuousEvidenceCandidate[];
}

export interface ContinuousDashboardMetrics {
  totalObjectives: number;
  completedObjectives: number;
  objectiveCompletionRate: number;
  totalTasks: number;
  completedTasks: number;
  taskCompletionRate: number;
  overdueTasks: number;
  blockedTasks: number;
  validKpiCount: number;
  kpiAchievementAvg: number | null;
  totalCheckIns: number;
  completedCheckIns: number;
  checkInCompletionRate: number;
  departmentProgress: Array<{
    departmentId: string;
    departmentName: string;
    objectiveCount: number;
    avgObjectiveProgress: number;
    taskCompletionRate: number;
    kpiAvg: number | null;
    overdueTasks: number;
  }>;
  branchComparison: Array<{
    branchId: string;
    branchName: string;
    objectiveCount: number;
    avgObjectiveProgress: number;
    kpiAvg: number | null;
    checkInRate: number;
  }>;
  employeeTrends: Array<{
    employeeId: string;
    employeeName: string;
    departmentName: string;
    objectivesCompleted: number;
    totalObjectives: number;
    avgObjectiveProgress: number;
    kpiAvg: number | null;
    overdueTasks: number;
    acknowledgedCheckIns: number;
  }>;
}

// =========================================================
// Phase 3.3 — AI Learning & Development Intelligence
// =========================================================

export type SkillGapStatus =
  | 'confirmed_gap'
  | 'insufficient_evidence'
  | 'meeting_requirements';

export type SkillGapCategory = 'technical' | 'behavioral' | 'kpi' | 'certification' | 'leadership';

export interface SkillGapFinding {
  skillOrCompetency: string;
  category: SkillGapCategory;
  gapStatus: SkillGapStatus;
  currentLevel: string;
  targetLevel: string;
  priority: TaskPriority;
  explanation: string;
  supportingEvidence: string[];
}

export interface SkillsGapAnalysis {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  positionId?: string;
  positionTitle: string;
  demonstratedSkills: string[];
  improvementSkills: string[];
  missingCompetencies: string[];
  strengths: string[];
  developmentPriorities: string[];
  findings: SkillGapFinding[];
  insufficientEvidenceNotes?: string;
  summaryExplanation: string;
  modelUsed: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerNotes?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type TrainingDeliveryMethod =
  | 'online_course'
  | 'certification'
  | 'technical_training'
  | 'soft_skills'
  | 'leadership'
  | 'compliance'
  | 'on_the_job'
  | 'mentoring'
  | 'coaching'
  | 'knowledge_sharing'
  | 'workshop';

export const TRAINING_DELIVERY_METHODS: TrainingDeliveryMethod[] = [
  'online_course',
  'certification',
  'technical_training',
  'soft_skills',
  'leadership',
  'compliance',
  'on_the_job',
  'mentoring',
  'coaching',
  'knowledge_sharing',
  'workshop',
];

export type IdpActivityStatus = 'planned' | 'in_progress' | 'completed';

export interface IdpActivityItem {
  id: string;
  title: string;
  type: TrainingDeliveryMethod;
  targetSkill: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedDuration: string;
  suggestedCompletionDate: string;
  priority: TaskPriority;
  expectedOutcome: string;
  successMeasurement: string;
  catalogCourseId?: string;
  verifiedCourse: boolean;
  status: IdpActivityStatus;
}

export type IdpApprovalStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'changes_requested'
  | 'completed';

export interface IndividualDevelopmentPlan {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  positionId?: string;
  positionTitle: string;
  managerEmployeeId?: string;
  managerUid?: string;
  managerName?: string;
  skillsGapId?: string;
  title: string;
  titleAr?: string;
  developmentObjectives: string[];
  identifiedSkillGaps: string[];
  desiredCompetencyLevel: string;
  activities: IdpActivityItem[];
  targetCompletionDate: string;
  reviewDates: string[];
  progressPercent: number;
  successCriteria: string;
  supportingEvidenceNotes?: string;
  aiGenerated: boolean;
  approvalStatus: IdpApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  managerComments?: string;
  acknowledgedAt?: string;
  employeeAcknowledgmentNote?: string;
  employeeComments?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TrainingCatalogCourse {
  id: string;
  companyId: string;
  title: string;
  titleAr?: string;
  provider: string;
  category: string;
  deliveryMethod: TrainingDeliveryMethod;
  description: string;
  descriptionAr?: string;
  skillsAddressed: string[];
  learningObjectives: string[];
  durationHours: number;
  durationLabel: string;
  costAmount?: number;
  costCurrency?: string;
  certificationAvailable: boolean;
  verifiedUrl?: string;
  targetJobFamilies: string[];
  prerequisites: string[];
  status: 'active' | 'inactive';
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type TrainingEnrollmentStatus =
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type CertificateVerificationStatus =
  | 'not_submitted'
  | 'pending_verification'
  | 'verified'
  | 'rejected';

export interface TrainingEnrollment {
  id: string;
  companyId: string;
  courseId?: string;
  courseTitle: string;
  courseTitleAr?: string;
  provider: string;
  category: string;
  deliveryMethod: TrainingDeliveryMethod;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  branchId?: string;
  positionId?: string;
  managerUid?: string;
  idpId?: string;
  assignedBy: string;
  assignedByName: string;
  dueDate: string;
  status: TrainingEnrollmentStatus;
  progressPercent: number;
  startedAt?: string;
  completedAt?: string;
  acknowledgedAt?: string;
  employeeFeedback?: string;
  employeeRating?: number;
  costAmount?: number;
  certificateStoragePath?: string;
  certificateFileName?: string;
  verificationStatus: CertificateVerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  verifierComment?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TrainingRecommendationDraft {
  title: string;
  description: string;
  deliveryMethod: TrainingDeliveryMethod;
  targetSkill: string;
  rationale: string;
  expectedOutcome: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedDuration: string;
  suggestedCompletionDate: string;
  priority: TaskPriority;
  successMeasurement: string;
  catalogCourseId?: string;
  verifiedCatalogCourse: boolean;
  unverifiedExternalTopicNote?: string;
}

export interface TrainingEffectivenessComparison {
  enrollmentId: string;
  courseTitle: string;
  courseTitleAr?: string;
  category: string;
  deliveryMethod: TrainingDeliveryMethod;
  employeeId: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  completedDate: string;
  baselinePeriodLabel: string;
  postPeriodLabel: string;
  preKpiAvg: number | null;
  postKpiAvg: number | null;
  kpiDelta: number | null;
  preTaskCompletionRate: number | null;
  postTaskCompletionRate: number | null;
  taskDelta: number | null;
  preEvaluationScore: number | null;
  postEvaluationScore: number | null;
  evaluationDelta: number | null;
  certificationAttained: boolean;
  relatedIdpProgress: number | null;
  evidenceAdequacy: 'sufficient_comparison' | 'partial_evidence' | 'insufficient_baseline';
  assessmentConclusion: string;
  causationDisclaimer: string;
}

export interface LearningAnalyticsMetrics {
  totalEmployeesInScope: number;
  participatingEmployees: number;
  participationRate: number;
  totalEnrollments: number;
  completedEnrollments: number;
  completionRate: number;
  verifiedCertificates: number;
  certificationCoverageRate: number;
  totalCatalogCourses: number;
  activeCatalogCourses: number;
  totalIdps: number;
  approvedOrCompletedIdps: number;
  avgIdpProgress: number;
  confirmedGapCount: number;
  insufficientEvidenceCount: number;
  meetingRequirementsCount: number;
  totalTrainingCost: number;
  avgKpiDeltaPostTraining: number | null;
  avgTaskDeltaPostTraining: number | null;
  avgEvaluationDeltaPostTraining: number | null;
  departmentNeeds: Array<{
    departmentId: string;
    departmentName: string;
    confirmedGaps: number;
    insufficientEvidence: number;
    enrollments: number;
    completedEnrollments: number;
    avgIdpProgress: number;
    topGapTopics: string[];
  }>;
  topSkillGaps: Array<{
    skill: string;
    count: number;
    category: SkillGapCategory;
  }>;
  effectivenessSeries: Array<{
    label: string;
    preAvg: number | null;
    postAvg: number | null;
    completions: number;
  }>;
}

export interface AdvisorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  scopeSummary?: string;
  fairnessNotice?: string;
}

// =========================================================
// Phase 3 — Milestone 3.4: Talent & Retention Intelligence
// =========================================================

export type NineBoxAxisBand = 'high' | 'medium' | 'developing' | 'insufficient_evidence';

export type NineBoxCategoryKey =
  | 'high_perf_high_pot'
  | 'high_perf_med_pot'
  | 'high_perf_dev_pot'
  | 'med_perf_high_pot'
  | 'med_perf_med_pot'
  | 'med_perf_dev_pot'
  | 'dev_perf_high_pot'
  | 'dev_perf_med_pot'
  | 'dev_perf_dev_pot';

export interface NineBoxCategoryConfig {
  key: NineBoxCategoryKey;
  performanceBand: 'high' | 'medium' | 'developing';
  potentialBand: 'high' | 'medium' | 'developing';
  label: string;
  labelAr: string;
  description: string;
  descriptionAr: string;
  developmentRecommendation: string;
  developmentRecommendationAr: string;
  accentHex: string;
}

export interface TalentMatrixConfig {
  id: string;
  companyId: string;
  highMinScore: number;
  mediumMinScore: number;
  minPotentialSignalsRequired: number;
  categories: NineBoxCategoryConfig[];
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TalentPotentialSignals {
  learningAgility: number | null;
  competencyGrowth: number | null;
  responsibilityComplexity: number | null;
  leadershipEvidence: number | null;
  objectiveConsistency: number | null;
  idpProgress: number | null;
  additionalResponsibilities: number | null;
}

export type TalentApprovalStatus =
  | 'draft'
  | 'pending_hr_approval'
  | 'hr_approved'
  | 'rejected';

export type PromotionReadinessStatus =
  | 'ready_for_consideration'
  | 'developing_readiness'
  | 'not_ready'
  | 'insufficient_evidence';

export interface TalentAssessment {
  id: string;
  companyId: string;
  employeeId: string;
  linkedEmployeeUserId?: string;
  departmentId: string;
  branchId?: string;
  positionId?: string;
  jobFamily?: string;
  jobLevel?: JobLevel;
  employmentStatus: EmployeeStatus;
  managerEmployeeId?: string;
  periodId: string;
  periodLabel: string;
  performanceScore: number | null;
  performanceBand: NineBoxAxisBand;
  performanceSourceEvalIds: string[];
  performanceEvidenceNotes: string;
  potentialScore: number | null;
  potentialBand: NineBoxAxisBand;
  potentialSignals: TalentPotentialSignals;
  potentialEvidenceCount: number;
  potentialInsufficientReasons: string[];
  computedBoxKey: NineBoxCategoryKey | 'insufficient_evidence';
  finalBoxKey: NineBoxCategoryKey | 'insufficient_evidence';
  promotionReadiness: PromotionReadinessStatus;
  requiresAdditionalDevelopment: boolean;
  manualOverrideApplied: boolean;
  overrideReason?: string;
  overrideBy?: string;
  overrideByName?: string;
  overrideAt?: string;
  approvalStatus: TalentApprovalStatus;
  hrApprovedBy?: string;
  hrApprovedByName?: string;
  hrApprovedAt?: string;
  hrApprovalNotes?: string;
  evidenceSnapshot: {
    employeeName: string;
    employeeNameAr?: string;
    employeeNumber: string;
    departmentName: string;
    positionTitle: string;
    approvedEvalCount: number;
    latestApprovedEvalScore: number | null;
    avgIdpProgress: number | null;
    completedTasksCount: number;
    verifiedTrainingCount: number;
  };
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type SuccessionCriticality = 'mission_critical' | 'high' | 'medium';

export type SuccessionReadinessLevel =
  | 'ready_now'
  | 'ready_1_2_years'
  | 'ready_3_5_years'
  | 'development_required'
  | 'no_identified_successor';

export interface SuccessionCandidate {
  candidateId: string;
  employeeId: string;
  employeeName: string;
  employeeNameAr?: string;
  currentPositionTitle: string;
  departmentId: string;
  readinessLevel: Exclude<SuccessionReadinessLevel, 'no_identified_successor'>;
  missingCompetencies: string[];
  missingQualifications: string[];
  linkedIdpIds: string[];
  assignedDevelopmentActivities: string[];
  progressPercent: number;
  progressNotes: string;
  lastReviewedAt: string;
}

export interface SuccessionPlan {
  id: string;
  companyId: string;
  positionId: string;
  positionTitle: string;
  positionTitleAr?: string;
  departmentId: string;
  branchId?: string;
  jobFamily: string;
  jobLevel: JobLevel;
  criticality: SuccessionCriticality;
  importanceScore: number;
  vacancyImpactSummary: string;
  incumbentEmployeeId?: string;
  incumbentEmployeeName?: string;
  coverageStatus: 'covered_ready_now' | 'pipeline_in_progress' | 'no_identified_successor';
  successors: SuccessionCandidate[];
  advisoryNotice: string;
  lastReviewedBy?: string;
  lastReviewedByName?: string;
  lastReviewedAt?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface RetentionObservationRecord {
  id: string;
  companyId: string;
  periodLabel: string;
  departmentId: string;
  branchId?: string;
  headcountStart: number;
  headcountEnd: number;
  voluntaryExits: number;
  involuntaryExits: number;
  retirements: number;
  internalTransfersIn: number;
  internalTransfersOut: number;
  engagementSurveyScore?: number | null;
  documentedConcernThemes: string[];
  notes?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface DepartmentRetentionStat {
  departmentId: string;
  departmentName: string;
  totalRecords: number;
  activeCount: number;
  exitedCount: number;
  turnoverRatePercent: number | null;
  stabilityRatePercent: number | null;
  internalTransfersCount: number;
  trainingParticipationRate: number | null;
  avgIdpProgress: number | null;
  criticalRolesCount: number;
  suppressedForPrivacy: boolean;
  suppressionReason?: string;
  trendDirection: 'improving' | 'stable' | 'declining' | 'insufficient_data';
}

export interface TenureBucket {
  key: 'under_1y' | '1_to_3y' | '3_to_5y' | 'over_5y' | 'unknown';
  label: string;
  labelAr: string;
  count: number;
  sharePercent: number;
}

export interface RetentionIntelligenceSummary {
  minAggregationThreshold: number;
  totalActiveHeadcount: number;
  totalHistoricalExits: number;
  organizationTurnoverRate: number | null;
  organizationStabilityRate: number | null;
  internalTransfersTotal: number;
  trainingParticipationRate: number;
  avgEngagementScore: number | null;
  tenureDistribution: TenureBucket[];
  departmentStats: DepartmentRetentionStat[];
  criticalRoleRetentionExposure: Array<{
    positionId: string;
    positionTitle: string;
    departmentName: string;
    criticality: SuccessionCriticality;
    coverageStatus: SuccessionPlan['coverageStatus'];
    deptTurnoverRate: number | null;
    suppressedForPrivacy: boolean;
  }>;
  aggregatedRiskIndicators: Array<{
    indicator: string;
    indicatorAr: string;
    evidenceType: 'historical_fact' | 'statistical_trend';
    severity: 'high' | 'moderate' | 'low';
    recommendedIntervention: string;
    recommendedInterventionAr: string;
  }>;
  documentedThemes: Array<{ theme: string; count: number }>;
  methodologyDisclaimer: string;
}

export interface CapabilityHeatmapCell {
  departmentId: string;
  departmentName: string;
  competency: string;
  requiredByPositionsCount: number;
  employeesInDept: number;
  employeesDemonstrating: number;
  coveragePercent: number;
  gapCount: number;
}

export interface PositionCapabilityGap {
  positionId: string;
  positionTitle: string;
  departmentId: string;
  departmentName: string;
  requiredExperienceYears: number;
  avgEmployeeSkillsMatchPercent: number;
  missingCompetencies: string[];
  missingCertifications: string[];
  qualificationGapSummary: string;
}

export interface WorkforceCapabilityMapSummary {
  totalPositionsAnalyzed: number;
  totalEmployeesInScope: number;
  overallCompetencyCoveragePercent: number;
  certificationCoveragePercent: number;
  topCompetencies: string[];
  heatmapCells: CapabilityHeatmapCell[];
  departmentCoverage: Array<{
    departmentId: string;
    departmentName: string;
    employeeCount: number;
    competencyCoveragePercent: number;
    certificationCoveragePercent: number;
    criticalShortagesCount: number;
    topMissingSkills: string[];
  }>;
  criticalShortages: Array<{
    skill: string;
    positionsRequiring: number;
    employeesWithSkill: number;
    shortageGap: number;
    recommendedTraining: string[];
  }>;
  positionGaps: PositionCapabilityGap[];
}

export interface TalentDashboardMetrics {
  totalAssessed: number;
  totalInScopeEmployees: number;
  highPerformingCount: number;
  highPotentialCount: number;
  readyForPromotionCount: number;
  requiresDevelopmentCount: number;
  insufficientEvidenceCount: number;
  criticalPositionsTotal: number;
  criticalPositionsWithoutSuccessor: number;
  skillsCoveragePercent: number;
  avgIdpProgress: number;
  boxCounts: Record<NineBoxCategoryKey | 'insufficient_evidence', number>;
  departmentDistribution: Array<{
    departmentId: string;
    departmentName: string;
    employeesCount: number;
    assessedCount: number;
    highPerfCount: number;
    highPotCount: number;
    needsDevCount: number;
    avgIdpProgress: number;
  }>;
}

export type TalentReportType =
  | 'talent_distribution'
  | 'nine_box_talent'
  | 'succession_planning'
  | 'critical_position_coverage'
  | 'workforce_retention'
  | 'skills_competency_coverage'
  | 'org_development_priorities';

// =========================================================
// Phase 3.5 — AI HR Copilot, Intelligent Workflows & Management Automation
// =========================================================

export type WorkflowEventType =
  | 'evaluation_cycle_created'
  | 'evaluation_deadline_approaching'
  | 'evaluation_overdue'
  | 'self_assessment_submitted'
  | 'manager_evaluation_submitted'
  | 'evaluation_returned'
  | 'evaluation_approved'
  | 'objective_overdue'
  | 'task_awaiting_approval'
  | 'idp_awaiting_approval'
  | 'employee_acknowledgment_pending'
  | 'training_deadline_approaching'
  | 'training_overdue'
  | 'certificate_awaiting_verification'
  | 'succession_review_due'
  | 'critical_position_no_successor';

export type WorkflowStatus =
  | 'triggered'
  | 'notified'
  | 'acknowledged'
  | 'resolved'
  | 'suppressed';

export interface WorkflowEventRecord {
  id: string;
  companyId: string;
  eventKey: string;
  eventType: WorkflowEventType;
  category: Exclude<NotificationCategory, 'system' | 'onboarding' | 'governance' | 'evaluation'>;
  priority: NotificationPriority;
  status: WorkflowStatus;
  title: string;
  titleAr?: string;
  summary: string;
  summaryAr?: string;
  entityType: string;
  entityId: string;
  departmentId?: string;
  employeeId?: string;
  recipientUids: string[];
  targetModule: NavModuleId;
  dueDate?: string;
  triggerDate: string;
  triggeredByUid: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export type ReminderCategoryKey =
  | 'upcoming_evaluation_deadlines'
  | 'overdue_self_assessments'
  | 'manager_review_deadlines'
  | 'incomplete_objectives'
  | 'delayed_tasks'
  | 'overdue_idp_activities'
  | 'training_completion_deadlines'
  | 'upcoming_certificate_expiry'
  | 'scheduled_succession_reviews';

export interface ReminderRuleSetting {
  category: ReminderCategoryKey;
  enabled: boolean;
  leadDays: number;
  priority: NotificationPriority;
}

export interface CompanyReminderConfig {
  id: string;
  companyId: string;
  scope: 'company_default' | 'department_override';
  departmentId?: string;
  departmentName?: string;
  enabled: boolean;
  rules: ReminderRuleSetting[];
  updatedBy: string;
  updatedByName?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface NotificationPreferenceConfig {
  id: string;
  companyId: string;
  scope: 'role_policy' | 'user_preference';
  targetRole?: Role;
  userId?: string;
  enabledCategories: NotificationCategory[];
  minimumPriority: NotificationPriority;
  inAppEnabled: boolean;
  externalChannelPreference: 'none' | 'email_when_configured' | 'sms_when_configured';
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type ApprovalInboxItemType =
  | 'evaluation_self_review'
  | 'evaluation_manager_review'
  | 'evaluation_hr_approval'
  | 'idp_approval'
  | 'certificate_verification'
  | 'task_completion_approval'
  | 'kpi_review'
  | 'nine_box_approval'
  | 'succession_review'
  | 'employee_acknowledgment';

export interface ApprovalInboxItem {
  id: string;
  itemType: ApprovalInboxItemType;
  entityType: string;
  entityId: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  employeeId?: string;
  employeeName?: string;
  departmentId?: string;
  departmentName?: string;
  priority: NotificationPriority;
  dueDate?: string;
  isOverdue: boolean;
  workflowStatus: string;
  targetModule: NavModuleId;
  permittedActions: Array<'approve' | 'reject' | 'return' | 'open_module'>;
  requiresFullScoringInModule: boolean;
  sourceCollection: string;
  isDemo?: boolean;
}

export type BriefingCadence = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface ManagementBriefingMetricsSnapshot {
  completedEvaluationsCount: number;
  overdueEvaluationsCount: number;
  pendingApprovalsCount: number;
  objectivesTotal: number;
  avgObjectiveProgressPercent: number;
  overdueObjectivesCount: number;
  completedTasksCount: number;
  overdueTasksCount: number;
  idpsTotal: number;
  avgIdpProgressPercent: number;
  trainingCompletionRatePercent: number;
  pendingCertificatesCount: number;
  competencyCoveragePercent: number;
  topCapabilityShortages: string[];
  organizationTurnoverRate: number | null;
  retentionSuppressedDepartmentsCount: number;
  criticalPositionsTotal: number;
  criticalPositionsWithoutSuccessor: number;
  attentionAreas: Array<{
    title: string;
    titleAr: string;
    severity: 'high' | 'moderate';
    detail: string;
    detailAr: string;
    targetModule: NavModuleId;
  }>;
}

export interface ManagementBriefing {
  id: string;
  companyId: string;
  cadence: BriefingCadence;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  departmentId?: string;
  departmentName?: string;
  title: string;
  titleAr?: string;
  executiveNarrative: string;
  executiveNarrativeAr?: string;
  metricsSnapshot: ManagementBriefingMetricsSnapshot;
  dataSourcesUsed: string[];
  status: 'draft' | 'approved';
  aiAssisted: boolean;
  modelUsed?: string;
  generatedBy: string;
  generatedByName: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export type CopilotSuggestedActionType =
  | 'send_evaluation_reminder'
  | 'suggest_idp_review'
  | 'recommend_training_followup'
  | 'suggest_department_review_notice'
  | 'flag_succession_review_reminder';

export interface CopilotSuggestedAction {
  actionId: string;
  actionType: CopilotSuggestedActionType;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  targetEntityType: string;
  targetEntityId: string;
  targetRecordLabel: string;
  recipientUid?: string;
  recipientLabel: string;
  departmentId?: string;
  targetModule: NavModuleId;
  requiresUserConfirmation: true;
  executed?: boolean;
}

export interface CopilotModuleReference {
  label: string;
  labelAr: string;
  moduleId: NavModuleId;
  detail?: string;
}

export interface CopilotResponsePayload {
  model: string;
  answer: string;
  facts: string[];
  analysis: string[];
  recommendations: string[];
  periodUsed: string;
  dataSourcesUsed: string[];
  scopeSummary: string;
  moduleReferences: CopilotModuleReference[];
  suggestedActions: CopilotSuggestedAction[];
  draftBriefing?: {
    cadence: BriefingCadence;
    title: string;
    narrative: string;
  };
  governanceNotice: string;
}

export interface ExternalNotificationPayload {
  companyId: string;
  recipientUid: string;
  channel: 'email' | 'sms';
  title: string;
  body: string;
  priority: NotificationPriority;
  category: NotificationCategory;
}

// =========================================================
// Phase 4.0 — SaaS Business Management, Subscription Control & Platform Administration
// =========================================================

export type PlatformAdminRole =
  | 'platform_owner'
  | 'platform_admin'
  | 'billing_admin'
  | 'support_admin'
  | 'platform_analyst';

export const PLATFORM_ADMIN_ROLES: PlatformAdminRole[] = [
  'platform_owner',
  'platform_admin',
  'billing_admin',
  'support_admin',
  'platform_analyst',
];

export interface PlatformAdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: PlatformAdminRole;
  active: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type BillingInterval = 'monthly' | 'annual';

export type SubscriptionStatus =
  | 'trial'
  | 'active'
  | 'past_due'
  | 'suspended'
  | 'cancelled'
  | 'expired'
  | 'pending_activation';

export type SaasFeatureKey =
  | 'aiCopilot'
  | 'aiGeneration'
  | 'cvParsing'
  | 'talentIntelligence'
  | 'successionPlanning'
  | 'advancedReports'
  | 'excelExports'
  | 'apiAccess'
  | 'webhooksEnabled'
  | 'hrisErpLmsConnectors'
  | 'enterpriseSso'
  | 'customIntegrations';

export interface PlanFeatureEntitlements {
  aiCopilot: boolean;
  aiGeneration: boolean;
  cvParsing: boolean;
  talentIntelligence: boolean;
  successionPlanning: boolean;
  advancedReports: boolean;
  excelExports: boolean;
  apiAccess: boolean;
  webhooksEnabled?: boolean;
  hrisErpLmsConnectors?: boolean;
  enterpriseSso?: boolean;
  customIntegrations: boolean;
}

export interface SubscriptionPlan {
  id: string;
  code: 'STARTER' | 'BUSINESS' | 'PROFESSIONAL' | 'ENTERPRISE' | string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  maxActiveEmployees: number | null; // null = custom / unlimited contract
  countInactiveEmployeesTowardLimit: boolean;
  monthlyAiRequestsLimit: number;
  storageLimitMb: number;
  monthlyExportsLimit: number;
  monthlyApiRequestsLimit?: number;
  maxWebhooksLimit?: number;
  maxActiveIntegrationsLimit?: number;
  trialEligible: boolean;
  defaultTrialDays: number;
  allowedBillingIntervals: BillingInterval[];
  features: PlanFeatureEntitlements;
  availableForNewCustomers: boolean;
  isActive: boolean;
  isCustomEnterprise: boolean;
  sortOrder: number;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface TenantSubscription {
  companyId: string;
  planId: string;
  planCode: string;
  planName: string;
  planNameAr?: string;
  status: SubscriptionStatus;
  billingInterval: BillingInterval;
  currency: string;
  unitPrice: number;
  customAgreementPrice?: number | null;
  customMaxActiveEmployees?: number | null;
  customMonthlyAiRequestsLimit?: number | null;
  customMonthlyApiRequestsLimit?: number | null;
  customStorageLimitMb?: number | null;
  customFeatureOverrides?: Partial<PlanFeatureEntitlements>;
  customContractNotes?: string;
  trialStartDate?: string;
  trialEndDate?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  gracePeriodEndDate?: string;
  renewalDate?: string;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: string;
  cancellationReason?: string;
  billingContactName?: string;
  billingContactEmail?: string;
  billingContactPhone?: string;
  billingAddress?: string;
  taxNumber?: string;
  autoRenew: boolean;
  paymentMode: 'trial' | 'manual' | 'test' | 'verified_live';
  backfilledFromLegacy?: boolean;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SubscriptionHistoryEntry {
  id: string;
  companyId: string;
  eventType:
    | 'trial_started'
    | 'pending_activation'
    | 'activated'
    | 'renewed'
    | 'upgraded'
    | 'downgraded'
    | 'past_due_entered'
    | 'suspended'
    | 'reactivated'
    | 'cancelled'
    | 'expired'
    | 'custom_override_updated'
    | 'backfilled';
  previousPlanId?: string;
  newPlanId?: string;
  previousStatus?: SubscriptionStatus;
  newStatus: SubscriptionStatus;
  actorUid: string;
  actorName: string;
  summary: string;
  summaryAr?: string;
  effectiveAt: string;
  createdAt: unknown;
}

export type MeterMetricKey =
  | 'aiRequestsCount'
  | 'cvParsingCount'
  | 'aiEvalJobCount'
  | 'aiDevelopmentCount'
  | 'aiCopilotCount'
  | 'storageUsedBytes'
  | 'exportsCount'
  | 'apiRequestsCount'
  | 'webhookDeliveriesCount'
  | 'importJobsCount';

export interface TenantUsageMeter {
  id: string; // `${companyId}_${periodKey}`
  companyId: string;
  periodKey: string; // YYYY-MM
  activeEmployeesCount: number;
  inactiveEmployeesCount: number;
  aiRequestsCount: number;
  cvParsingCount: number;
  aiEvalJobCount: number;
  aiDevelopmentCount: number;
  aiCopilotCount: number;
  storageUsedBytes: number;
  exportsCount: number;
  apiRequestsCount?: number;
  webhookDeliveriesCount?: number;
  importJobsCount?: number;
  warnedThresholds: number[];
  isDemo?: boolean;
  updatedAt: unknown;
}

export interface UsageEventRecord {
  id: string; // sanitized idempotencyKey
  companyId: string;
  periodKey: string;
  metric: MeterMetricKey;
  delta: number;
  endpoint: string;
  actorUid: string;
  createdAt: unknown;
}

export type PaymentMode = 'manual' | 'test' | 'verified_live';

export type PaymentProviderId =
  | 'manual'
  | 'paytabs'
  | 'hyperpay'
  | 'tap'
  | 'stripe'
  | 'regional_gateway';

export interface BillingInvoiceLineItem {
  description: string;
  descriptionAr?: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'paid'
  | 'overdue'
  | 'void'
  | 'refunded'
  | 'partially_refunded';

export interface BillingInvoice {
  id: string;
  invoiceNumber: string;
  documentType: 'invoice' | 'credit_note';
  relatedInvoiceId?: string;
  companyId: string;
  companyName: string;
  companyNameAr?: string;
  billingEmail?: string;
  billingAddress?: string;
  country?: string;
  taxNumber?: string;
  subscriptionPlanId: string;
  planName: string;
  planNameAr?: string;
  billingInterval: BillingInterval;
  periodStart: string;
  periodEnd: string;
  issueDate: string;
  dueDate: string;
  lineItems: BillingInvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  taxRatePercent: number;
  taxLabel?: string;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  status: InvoiceStatus;
  paymentMode: PaymentMode;
  paymentProvider: PaymentProviderId;
  paymentReference?: string;
  notes?: string;
  notesAr?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type PaymentRecordStatus =
  | 'pending_verification'
  | 'verified'
  | 'failed'
  | 'refunded'
  | 'adjusted'
  | 'cancelled';

export interface PaymentRecord {
  id: string;
  companyId: string;
  companyName: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  refundedAmount?: number;
  currency: string;
  paymentDate: string;
  paymentMethod:
    | 'bank_transfer'
    | 'wire'
    | 'check'
    | 'cash'
    | 'card_gateway'
    | 'manual_adjustment';
  paymentMode: PaymentMode;
  provider: PaymentProviderId;
  referenceNumber: string;
  confirmationDocRef?: string;
  status: PaymentRecordStatus;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  notes?: string;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface BillingWebhookRecord {
  id: string; // webhookEventId for idempotency
  provider: PaymentProviderId;
  eventType: string;
  companyId?: string;
  invoiceId?: string;
  signatureVerified: boolean;
  processed: boolean;
  processingStatus: 'processed' | 'ignored_duplicate' | 'rejected_invalid_signature' | 'failed';
  payloadSummary: string;
  receivedAt: string;
  createdAt: unknown;
}

export interface SubscriptionRequestRecord {
  id: string;
  companyId: string;
  companyName: string;
  requestedByUid: string;
  requestedByName: string;
  requestType: 'upgrade' | 'downgrade' | 'renewal' | 'cancellation' | 'custom_enterprise' | 'manual_payment_notice';
  currentPlanId: string;
  targetPlanId?: string;
  targetBillingInterval?: BillingInterval;
  reason?: string;
  paymentReference?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reviewedBy?: string;
  reviewedByName?: string;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SupportAccessGrant {
  id: string;
  companyId: string;
  companyName: string;
  supportAdminUid: string;
  supportAdminEmail: string;
  authorizedByUid: string;
  authorizedByName: string;
  scope: 'read_only_diagnostics' | 'billing_support';
  purpose: string;
  expiresAt: string;
  status: 'active' | 'revoked' | 'expired';
  revokedBy?: string;
  revokedAt?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PlatformAuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorPlatformRole: PlatformAdminRole | 'customer_owner' | 'system';
  action: string;
  targetCompanyId?: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: unknown;
}

export interface PlatformSaasSettings {
  id: string; // 'config'
  publicRegistrationEnabled: boolean;
  defaultTrialDays: number;
  defaultGracePeriodDays: number;
  expirationPolicy: 'restrict_writes_allow_export';
  defaultCurrency: string;
  supportedCurrencies: string[];
  taxEnabled: boolean;
  taxLabel: string;
  taxLabelAr: string;
  taxRatePercent: number; // Default 0 — never hardcoded VAT
  invoicePrefix: string;
  nextInvoiceSequence: number;
  usageWarningThresholds: number[]; // e.g. [70, 85, 100]
  platformLegalName: string;
  platformLegalNameAr: string;
  platformBillingEmail: string;
  platformSupportEmail: string;
  platformSupportPhone: string;
  bankTransferInstructions: string;
  bankTransferInstructionsAr: string;
  activeManualPaymentEnabled: boolean;
  updatedBy: string;
  updatedAt: unknown;
}

export interface PaymentProviderStatus {
  provider: PaymentProviderId;
  displayName: string;
  displayNameAr: string;
  configured: boolean;
  mode: PaymentMode;
  regionalCompatibility: string;
  notes: string;
}

export interface EntitlementSnapshot {
  companyId: string;
  planId: string;
  planCode: string;
  planName: string;
  planNameAr: string;
  subscriptionStatus: SubscriptionStatus;
  accessLevel: 'full' | 'grace' | 'restricted_read_export';
  isWriteAllowed: boolean;
  isAiAllowed: boolean;
  isExportAllowed: boolean;
  effectiveMaxActiveEmployees: number | null;
  effectiveMonthlyAiRequestsLimit: number;
  effectiveStorageLimitMb: number;
  effectiveExportsLimit: number;
  effectiveMonthlyApiRequestsLimit: number;
  effectiveMaxWebhooksLimit: number;
  effectiveMaxActiveIntegrationsLimit: number;
  features: PlanFeatureEntitlements;
  usage: {
    periodKey: string;
    activeEmployeesCount: number;
    inactiveEmployeesCount: number;
    aiRequestsCount: number;
    cvParsingCount: number;
    aiEvalJobCount: number;
    aiDevelopmentCount: number;
    aiCopilotCount: number;
    storageUsedMb: number;
    exportsCount: number;
    apiRequestsCount: number;
    webhookDeliveriesCount: number;
    importJobsCount: number;
    activeEmployeesPercent: number | null;
    aiRequestsPercent: number;
    storagePercent: number;
    exportsPercent: number;
    apiRequestsPercent: number;
    activeWarnings: Array<{
      metric: 'activeEmployees' | 'aiRequests' | 'storage' | 'exports' | 'apiRequests';
      thresholdPercent: number;
      currentPercent: number;
    }>;
  };
  restrictionReason?: string;
  restrictionReasonAr?: string;
  daysUntilExpiration?: number | null;
}

export interface PlatformExecutiveMetrics {
  totalCompanies: number;
  activeSubscriptions: number;
  trialCompanies: number;
  pastDueCompanies: number;
  suspendedCompanies: number;
  cancelledCompanies: number;
  expiredCompanies: number;
  pendingActivationCompanies: number;
  approachingRenewalCount: number;
  totalActiveEmployeesCrossTenant: number;
  totalEmployeesCrossTenant: number;
  verifiedLiveAndManualMrrByCurrency: Record<string, number>;
  verifiedLiveMrrByCurrency: Record<string, number>;
  manualMrrByCurrency: Record<string, number>;
  estimatedArrByCurrency: Record<string, number>; // MRR * 12 — explicitly labeled Estimated ARR
  outstandingInvoiceAmountByCurrency: Record<string, number>;
  overdueInvoicesCount: number;
  failedPaymentsCount: number;
  pendingRequestsCount: number;
  planDistribution: Array<{
    planId: string;
    planCode: string;
    planName: string;
    count: number;
  }>;
  monthlyRegistrationTrend: Array<{
    month: string;
    registrations: number;
    activations: number;
  }>;
  crossTenantAiRequestsThisMonth: number;
  crossTenantStorageUsedMb: number;
}

// =========================================================
// Phase 4.1 — Enterprise Integrations, Public API v1 & Interoperability
// =========================================================

export type IntegrationCategory =
  | 'hris'
  | 'erp_finance'
  | 'payroll'
  | 'lms'
  | 'identity_sso'
  | 'data_import_export'
  | 'custom_api';

export type IntegrationConnectionStatus =
  | 'available'
  | 'configured'
  | 'connected'
  | 'degraded'
  | 'disabled'
  | 'error';

export type SyncMode = 'manual' | 'scheduled_hourly' | 'scheduled_daily' | 'incremental' | 'initial';

export type SourceOfTruthPolicy =
  | 'external_wins'
  | 'talentpulse_wins'
  | 'manual_review_on_conflict';

export interface IntegrationFieldMapping {
  externalField: string;
  talentPulseField: string;
  required: boolean;
  sourceOfTruth: SourceOfTruthPolicy;
  transform?: 'trim' | 'lowercase' | 'uppercase' | 'number' | 'iso_date';
}

export interface IntegrationConnectorRecord {
  id: string;
  companyId: string;
  category: IntegrationCategory;
  providerKey: string;
  displayName: string;
  displayNameAr: string;
  status: IntegrationConnectionStatus;
  enabled: boolean;
  syncMode: SyncMode;
  baseUrl?: string;
  authType: 'api_key' | 'oauth2_client_credentials' | 'hmac_webhook' | 'oidc' | 'saml2' | 'csv_xlsx';
  sourceOfTruthDefault: SourceOfTruthPolicy;
  fieldMappings: IntegrationFieldMapping[];
  cursorToken?: string;
  lastSyncAt?: string;
  lastSuccessAt?: string;
  lastErrorAt?: string;
  lastErrorSummary?: string;
  recordsSyncedCount: number;
  conflictsDetectedCount: number;
  isDemo?: boolean;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface IntegrationSyncJob {
  id: string;
  companyId: string;
  integrationId: string;
  providerKey: string;
  category: IntegrationCategory;
  mode: SyncMode;
  status: 'queued' | 'running' | 'completed' | 'completed_with_conflicts' | 'failed';
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  duplicatesDetected: number;
  conflictsFlagged: number;
  errorCount: number;
  sanitizedErrors: Array<{
    externalId?: string;
    field?: string;
    message: string;
  }>;
  conflictItems?: Array<{
    externalId: string;
    employeeName?: string;
    field: string;
    externalValue: string;
    talentPulseValue: string;
    resolution: SourceOfTruthPolicy;
  }>;
  startedAt: string;
  completedAt?: string;
  triggeredBy: string;
  isDemo?: boolean;
  createdAt: unknown;
}

export type ApiScope =
  | 'company:read'
  | 'org:read'
  | 'org:write'
  | 'employees:read'
  | 'employees:write'
  | 'employees:pii'
  | 'performance:read'
  | 'performance:write'
  | 'learning:read'
  | 'learning:write'
  | 'talent:read'
  | 'analytics:read'
  | 'erp:read'
  | 'erp:compensation';

export interface ApiKeyRecord {
  id: string;
  companyId: string;
  name: string;
  description?: string;
  keyPrefix: string; // e.g. tp_live_ab12cd34
  secretHash: string; // scrypt digest, never plaintext
  secretSalt: string;
  scopes: ApiScope[];
  status: 'active' | 'revoked' | 'expired';
  rateLimitPerMinute: number;
  expiresAt?: string;
  lastUsedAt?: string;
  usageCount: number;
  revokedAt?: string;
  revokedBy?: string;
  isDemo?: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type WebhookEventType =
  | 'employee.created'
  | 'employee.updated'
  | 'employee.deactivated'
  | 'department.updated'
  | 'position.updated'
  | 'evaluation.completed'
  | 'objective.updated'
  | 'training.completed'
  | 'development_plan.approved'
  | 'workflow.alert';

export interface WebhookEndpoint {
  id: string;
  companyId: string;
  name: string;
  targetUrl: string;
  subscribedEvents: WebhookEventType[];
  enabled: boolean;
  secretPrefix: string;
  secretHash: string;
  secretSalt: string;
  signingSecretLast4: string;
  consecutiveFailures: number;
  lastDeliveryAt?: string;
  lastSuccessAt?: string;
  lastStatusCode?: number;
  isDemo?: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface WebhookDeliveryRecord {
  id: string;
  companyId: string;
  webhookId: string;
  webhookName: string;
  eventId: string;
  eventType: WebhookEventType;
  targetUrl: string;
  status: 'pending' | 'delivered' | 'retrying' | 'failed';
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt?: string;
  httpStatus?: number;
  latencyMs?: number;
  signatureHeaderPreview: string;
  payloadSummary: string;
  errorMessage?: string;
  deliveredAt?: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ErpCostCenter {
  code: string;
  name: string;
  nameAr?: string;
  departmentId?: string;
  annualBudget: number;
  currency: string;
}

export interface SalaryBandRecord {
  positionCode: string;
  positionTitle: string;
  jobLevel: string;
  currency: string;
  minMonthly: number;
  midMonthly: number;
  maxMonthly: number;
  payrollPeriod: string;
}

export interface WorkforceCostSummary {
  id: string;
  companyId: string;
  payrollPeriod: string;
  currency: string;
  totalMonthlyPayrollBudget: number;
  totalHeadcountCovered: number;
  averageCostPerEmployee: number;
  costCenters: Array<{
    costCenterCode: string;
    costCenterName: string;
    departmentId?: string;
    headcount: number;
    monthlyAllocatedBudget: number;
    variancePercent: number;
  }>;
  salaryBands?: SalaryBandRecord[]; // Strictly redacted for non-admin/non-erp:compensation callers
  generatedAt: string;
  generatedBy: string;
  isDemo?: boolean;
}

export interface ErpPayrollConfig {
  id: string;
  companyId: string;
  providerName: string;
  costCenterMappings: ErpCostCenter[];
  positionCodeMappings: Array<{
    positionId: string;
    erpPositionCode: string;
    costCenterCode: string;
  }>;
  salaryBands: SalaryBandRecord[];
  payrollCalendar: 'monthly' | 'biweekly' | 'semi_monthly';
  defaultCurrency: string;
  authorizedRolesOnly: true;
  lastSyncedAt?: string;
  updatedBy: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ExternalLearningRecord {
  externalCourseId: string;
  externalEnrollmentId: string;
  employeeExternalId?: string;
  employeeEmail?: string;
  courseTitle: string;
  courseTitleAr?: string;
  providerName: string;
  category: string;
  durationHours: number;
  status: 'assigned' | 'in_progress' | 'completed';
  progressPercent: number;
  completedAt?: string;
  certificationCode?: string;
}

export interface LmsConnectorConfig {
  id: string;
  companyId: string;
  providerName: string;
  baseUrl?: string;
  enabled: boolean;
  requireHrCertificateVerification: boolean;
  autoAssignCourseMapping: boolean;
  lastSyncAt?: string;
  syncedCoursesCount: number;
  syncedEnrollmentsCount: number;
  updatedBy: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export type SsoProtocol = 'oidc' | 'saml2';

export interface TenantSsoConfig {
  id: string; // 'default'
  companyId: string;
  protocol: SsoProtocol;
  enabled: boolean; // Never true unless verified & tested
  idpDisplayName: string;
  verifiedDomains: string[];
  domainVerificationStatus: 'unverified' | 'pending_dns' | 'verified';
  domainVerificationToken?: string;
  issuerUrl: string;
  clientId?: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  jwksUri?: string;
  samlSsoUrl?: string;
  samlEntityId?: string;
  x509CertificatePem?: string;
  x509FingerprintSha256?: string;
  redirectUri: string;
  userProvisioningPolicy: 'require_existing_membership' | 'jit_employee_only_verified_domain';
  defaultMappedRole: 'employee' | 'supervisor' | 'dept_manager';
  roleClaimAttribute: string;
  requireSignedAssertions: boolean;
  enforceSsoLogin?: boolean;
  lastTestedAt?: string;
  lastTestStatus: 'untested' | 'passed' | 'failed';
  lastTestMessage?: string;
  updatedBy: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface SsoValidationResult {
  valid: boolean;
  protocol: SsoProtocol;
  checks: Array<{
    check: string;
    passed: boolean;
    detail: string;
  }>;
  resolvedEmail?: string;
  resolvedRole?: string;
  blockedReason?: string;
}

export type ImportEntityType =
  | 'employees'
  | 'departments'
  | 'branches'
  | 'positions'
  | 'skills'
  | 'kpis'
  | 'objectives'
  | 'training_catalog';

export interface ImportColumnMapping {
  sourceColumn: string;
  targetField: string;
}

export interface ImportValidationIssue {
  rowNumber: number;
  field: string;
  severity: 'error' | 'warning' | 'duplicate';
  message: string;
}

export interface DataImportJob {
  id: string;
  companyId: string;
  entityType: ImportEntityType;
  fileName: string;
  fileFormat: 'csv' | 'xlsx';
  totalRows: number;
  validRowsCount: number;
  duplicateRowsCount: number;
  errorRowsCount: number;
  importedRowsCount: number;
  columnMappings: ImportColumnMapping[];
  issues: ImportValidationIssue[];
  status: 'previewed' | 'confirmed' | 'completed' | 'completed_with_errors' | 'failed';
  createdBy: string;
  createdByName: string;
  executedAt?: string;
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface BackgroundJobRecord {
  id: string;
  companyId: string;
  jobType: 'scheduled_sync' | 'bulk_import' | 'webhook_delivery' | 'webhook_retry' | 'health_check';
  targetId: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'retrying';
  attempt: number;
  maxAttempts: number;
  scheduledFor: string;
  startedAt?: string;
  finishedAt?: string;
  summary: string;
  executionMode: 'in_process_runner' | 'external_scheduler_required';
  isDemo?: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface IntegrationMonitoringMetrics {
  totalIntegrations: number;
  activeIntegrations: number;
  failedIntegrations: number;
  successfulSyncsCount: number;
  pendingJobsCount: number;
  webhookDeliveriesTotal: number;
  webhookSuccessRatePercent: number;
  failedWebhookDeliveriesCount: number;
  lastSyncTimestamp?: string;
  apiRequestsThisMonth: number;
  apiRequestsQuota: number;
  rateLimitEventsCount: number;
  recentSanitizedErrors: Array<{
    id: string;
    source: string;
    timestamp: string;
    message: string;
  }>;
}

export interface IntegrationCenterSummary {
  companyId: string;
  entitlement: EntitlementSnapshot;
  connectors: IntegrationConnectorRecord[];
  syncJobs: IntegrationSyncJob[];
  apiKeys: ApiKeyRecord[];
  webhooks: WebhookEndpoint[];
  webhookDeliveries: WebhookDeliveryRecord[];
  erpConfig: ErpPayrollConfig | null;
  workforceCostSummary: WorkforceCostSummary | null;
  lmsConfig: LmsConnectorConfig | null;
  ssoConfig: TenantSsoConfig | null;
  importJobs: DataImportJob[];
  backgroundJobs: BackgroundJobRecord[];
  monitoring: IntegrationMonitoringMetrics;
  schedulerInfrastructureNotice: {
    inProcessAvailable: boolean;
    productionSchedulerRequired: boolean;
    recommendedMechanism: string;
    recommendedMechanismAr: string;
  };
  demoDataset: {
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
  };
}

export interface CompanyIntegrationStatus {
  connectors: IntegrationConnectorRecord[];
  apiKeys: ApiKeyRecord[];
  webhooks: WebhookEndpoint[];
  ssoConfig: TenantSsoConfig | null;
  syncJobs: IntegrationSyncJob[];
  erpConfig: ErpPayrollConfig | null;
  metrics: {
    apiRequestsCount: number;
    webhookDeliveriesCount: number;
    importJobsCount: number;
    activeConnectorsCount: number;
    lastSyncTimestamp?: string | null;
  };
}

// =========================================================
// Phase 4.2 — Advanced Workforce Analytics, Forecasting & Strategic Planning
// =========================================================

export interface StrategicAnalyticsFilters {
  branchId: string; // 'all' or branchId
  departmentId: string; // 'all' or departmentId
  jobFamily: string; // 'all' or jobFamily
  positionId: string; // 'all' or positionId
  jobLevel: string; // 'all' or JobLevel
  reportingPeriod: string; // 'all' | '2025' | '2026' | custom periodLabel
}

export interface ExecutiveWorkforceAnalytics {
  asOfDate: string;
  companyName: string;
  currentHeadcount: number;
  activeHeadcount: number;
  inactiveHeadcount: number;
  approvedHeadcountTarget: number;
  openVacanciesCount: number;
  vacancyRatePercent: number;
  hiringTrend: Array<{
    period: string;
    hires: number;
    departures: number;
    netChange: number;
  }>;
  headcountByDepartment: Array<{
    departmentId: string;
    departmentName: string;
    departmentNameAr?: string;
    branchId?: string;
    approvedTarget: number;
    currentHeadcount: number;
    openVacancies: number;
    utilizationPercent: number;
  }>;
  headcountByPosition: Array<{
    positionId: string;
    positionTitle: string;
    positionTitleAr?: string;
    departmentId: string;
    departmentName: string;
    jobFamily: string;
    jobLevel: JobLevel;
    approvedCount: number;
    occupiedCount: number;
    vacancies: number;
  }>;
  tenureDistribution: TenureBucket[];
  performanceDistribution: Array<{
    bandKey: 'exceeds' | 'meets' | 'developing' | 'unrated';
    label: string;
    labelAr: string;
    count: number;
    sharePercent: number;
  }>;
  skillsCompetencyCoverage: {
    overallCompetencyCoveragePercent: number;
    certificationCoveragePercent: number;
    criticalShortagesCount: number;
    topMissingSkills: string[];
  };
  successionCoverage: {
    criticalPositionsTotal: number;
    coveredReadyNowCount: number;
    pipelineInProgressCount: number;
    uncoveredCriticalCount: number;
    coveragePercent: number;
  };
  trainingInvestmentAndParticipation: {
    totalCatalogCourses: number;
    totalEnrollments: number;
    completedEnrollments: number;
    verifiedCertificates: number;
    participationRatePercent: number;
    estimatedCatalogSpend: number | null;
    currency: string;
  };
  developmentProgress: {
    totalIdps: number;
    approvedIdps: number;
    avgIdpProgressPercent: number;
    employeesWithActiveIdpPercent: number;
  };
  workforceCostSummary: AggregatedWorkforceCostMetrics | null;
  costAccessAuthorized: boolean;
  dataQualityNotes: string[];
  dataQualityNotesAr: string[];
}

export type ForecastHorizonYears = 1 | 3 | 5;

export type ForecastConfidenceLevel = 'high' | 'moderate' | 'low' | 'insufficient_history';

export interface WorkforceForecastAssumptions {
  annualGrowthRatePercent: number;
  expectedAnnualAttritionPercent: number | null; // null => derive from historical if sufficient
  useHistoricalAttritionWhenAvailable: boolean;
  internalPromotionFillRatePercent: number;
  recruitmentLeadTimeDays: number;
  trainingReskillingCapacityPercent: number;
  plannedNewDepartmentsCount: number;
  plannedNewDepartmentHeadcountEach: number;
  automationEfficiencyPercent: number;
  recruitmentCostPerHire: number | null;
  trainingBudgetPerEmployeeAnnual: number | null;
  averageAnnualEmploymentCost: number | null;
  currency: string;
  assumptionNotes: string;
}

export interface WorkforceForecastYearPoint {
  yearIndex: number; // 1..5
  yearLabel: string;
  projectedHeadcount: number;
  baselineActiveBeforeChanges: number;
  expectedAttritions: number;
  expansionDemand: number;
  vacanciesToFill: number;
  internalSuccessionFills: number;
  externalRecruitmentNeeded: number;
  projectedSurplusOrShortage: number; // negative = shortage, positive = surplus
  estimatedEmploymentCost: number | null;
  estimatedRecruitmentCost: number | null;
  estimatedTrainingCost: number | null;
}

export interface DepartmentForecastProjection {
  departmentId: string;
  departmentName: string;
  departmentNameAr?: string;
  currentActive: number;
  approvedTarget: number;
  openVacancies: number;
  projectedEndHeadcount: number;
  totalExternalHiringNeeded: number;
  projectedGapEnd: number; // negative = shortage
  criticalRolesCount: number;
  criticalRolesCoveredCount: number;
  criticalCoverageForecastPercent: number;
  topSkillsNeeded: string[];
}

export interface WorkforceForecastResult {
  horizonYears: ForecastHorizonYears;
  confidenceLevel: ForecastConfidenceLevel;
  historicalPeriodsAvailable: number;
  insufficientHistoricalData: boolean;
  insufficientDataReasons: string[];
  insufficientDataReasonsAr: string[];
  effectiveAttritionPercentUsed: number | null;
  assumptionsApplied: WorkforceForecastAssumptions;
  yearlyProjections: WorkforceForecastYearPoint[];
  departmentProjections: DepartmentForecastProjection[];
  summary: {
    startingHeadcount: number;
    endingProjectedHeadcount: number;
    cumulativeExpectedVacancies: number;
    cumulativeRecruitmentRequirements: number;
    cumulativeInternalSuccessionFills: number;
    endingNetStaffingDelta: number; // projected - current target/demand
    criticalRolesAtRiskCount: number;
    projectedTotalCostHorizon: number | null;
  };
  limitationsDisclaimer: string;
  limitationsDisclaimerAr: string;
}

export interface WorkforceForecastModel {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  horizonYears: ForecastHorizonYears;
  assumptions: WorkforceForecastAssumptions;
  status: 'draft' | 'approved' | 'archived';
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  isDemo?: boolean;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface DepartmentCostAllocation {
  departmentId: string;
  departmentName: string;
  departmentNameAr?: string;
  branchId?: string;
  costCenterCode?: string;
  headcount: number;
  payrollTotalMonthly: number;
  employmentOverheadMonthly: number;
  recruitmentCostPeriod: number;
  trainingBudgetPeriod: number;
  overtimeCostPeriod: number | null; // null if not supplied
  allocatedBudgetPeriod: number;
  variancePercent: number;
}

export interface WorkforceCostPlan {
  id: string;
  companyId: string;
  reportingPeriod: string;
  currency: string;
  erpSourceProvider?: string;
  lastSyncedAt?: string;
  departmentAllocations: DepartmentCostAllocation[];
  positionCostBenchmarks: Array<{
    positionId?: string;
    positionCode: string;
    positionTitle: string;
    jobLevel: JobLevel | string;
    bandMinMonthly: number;
    bandMidMonthly: number;
    bandMaxMonthly: number;
    headcount: number;
  }>;
  totalRecruitmentBudget: number;
  totalTrainingBudget: number;
  totalOvertimeSupplied: number | null;
  totalWorkforceBudget: number;
  notes?: string;
  financialDataNotice: string;
  isDemo?: boolean;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AggregatedWorkforceCostMetrics {
  reportingPeriod: string;
  currency: string;
  sourceLabel: string;
  totalHeadcountCovered: number;
  totalMonthlyPayroll: number;
  totalMonthlyEmploymentCost: number;
  annualizedPayrollTotal: number;
  totalRecruitmentCost: number;
  totalTrainingBudget: number;
  totalOvertimeCost: number | null;
  totalWorkforceBudget: number;
  budgetVariancePercent: number;
  departmentCosts: DepartmentCostAllocation[];
  branchCosts: Array<{
    branchId: string;
    branchName: string;
    headcount: number;
    monthlyPayroll: number;
    annualBudget: number;
  }>;
  salaryBands: SalaryBandRecord[];
  individualSalaryNotice: string;
  individualSalaryNoticeAr: string;
}

export type ScenarioArchetype =
  | 'company_expansion'
  | 'new_department'
  | 'new_hospital_branch'
  | 'factory_production_expansion'
  | 'recruitment_freeze'
  | 'restructuring'
  | 'automation'
  | 'increased_training'
  | 'outsourcing';

export interface ScenarioParameters {
  targetHeadcountDeltaPercent: number;
  newRolesCount: number;
  newBranchOrDeptCount: number;
  recruitmentFreezeActive: boolean;
  restructuringReductionPercent: number;
  automationDisplacementPercent: number;
  reskillingBudgetMultiplier: number;
  outsourcingSharePercent: number;
  horizonYears: ForecastHorizonYears;
  targetDepartmentIds: string[];
  requiredFutureSkills: string[];
  assumedCostPerAddedRoleAnnual: number | null;
  assumedTrainingProgramCost: number | null;
  assumedRecruitmentCostPerHire: number | null;
}

export interface ScenarioImpactResult {
  requiredHeadcount: number;
  baselineHeadcount: number;
  netHeadcountChange: number;
  staffingGapsCount: number;
  recruitmentNeedsCount: number;
  trainingNeedsCount: number;
  redeployableCount: number;
  successionImpactSummary: string;
  successionImpactSummaryAr: string;
  criticalRolesCoveredAfterScenario: number;
  criticalRolesTotal: number;
  estimatedIncrementalCost: number | null;
  estimatedTotalAnnualizedCost: number | null;
  currency: string;
  skillsRequirements: string[];
  unmetSkillsCount: number;
  liveIsolationNotice: string;
}

export interface WorkforceScenario {
  id: string;
  companyId: string;
  name: string;
  nameAr?: string;
  archetype: ScenarioArchetype;
  description: string;
  descriptionAr?: string;
  versionNumber: number;
  status: 'draft' | 'under_review' | 'approved' | 'archived';
  parameters: ScenarioParameters;
  computedImpact: ScenarioImpactResult;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  isDemo?: boolean;
  createdBy: string;
  updatedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface WorkforceScenarioVersion {
  id: string;
  companyId: string;
  scenarioId: string;
  scenarioName: string;
  versionNumber: number;
  parameters: ScenarioParameters;
  computedImpact: ScenarioImpactResult;
  changeSummary: string;
  createdBy: string;
  createdByName: string;
  isDemo?: boolean;
  createdAt: unknown;
}

export interface StrategicPlanSnapshot {
  id: string;
  companyId: string;
  title: string;
  titleAr?: string;
  horizonYears: ForecastHorizonYears;
  reportingPeriod: string;
  scenarioIdsIncluded: string[];
  forecastSummary: WorkforceForecastResult['summary'];
  costSummaryRedacted: boolean;
  totalEstimatedCost?: number | null;
  createdBy: string;
  createdByName: string;
  isDemo?: boolean;
  createdAt: unknown;
}

export interface FutureSkillForecastItem {
  skill: string;
  currentEmployeesWithSkill: number;
  currentPositionsRequiring: number;
  projectedFutureDemandCount: number;
  shortageGap: number;
  severity: 'critical' | 'high' | 'moderate' | 'covered';
  linkedSuccessionCriticalRolesCount: number;
  matchingCatalogCourses: Array<{ id: string; title: string; provider: string; durationLabel: string }>;
  existingActiveIdpsAddressing: number;
  recommendedAction: string;
  recommendedActionAr: string;
}

export interface FutureSkillsIntelligenceReport {
  totalDistinctRequiredSkills: number;
  criticalFutureGapsCount: number;
  trainingCatalogCoveragePercent: number;
  activeIdpAlignmentCount: number;
  certificationRiskCount: number;
  items: FutureSkillForecastItem[];
  learningPriorities: Array<{
    priorityRank: number;
    skill: string;
    targetCohortsCount: number;
    recommendedDelivery: string;
    linkedToPhase33Catalog: boolean;
  }>;
}

export interface StrategicAdvisorResponse {
  model: string;
  answer: string;
  historicalFacts: string[];
  assumptionsUsed: string[];
  projections: string[];
  confidenceAndLimitations: string[];
  recommendations: string[];
  dataSourcesUsed: string[];
  periodUsed: string;
  costDataIncluded: boolean;
  governanceNotice: string;
}

export type StrategicReportType =
  | 'annual_workforce_planning'
  | 'three_year_strategy'
  | 'five_year_outlook'
  | 'workforce_cost_report'
  | 'department_staffing_report'
  | 'skills_gap_forecast'
  | 'scenario_comparison_report'
  | 'executive_workforce_briefing';

export type DemoEnterpriseProfileKey =
  | 'demo_hospital_group'
  | 'demo_manufacturing_co'
  | 'demo_university';

export interface StrategicDemoDatasetBundle {
  profileKey: DemoEnterpriseProfileKey;
  company: Company;
  branches: Branch[];
  departments: Department[];
  positions: Position[];
  employees: Employee[];
  evaluations: EmployeeEvaluation[];
  objectives: EmployeeObjective[];
  kpis: KpiMeasurementRecord[];
  developmentPlans: IndividualDevelopmentPlan[];
  trainingCatalog: TrainingCatalogCourse[];
  trainingEnrollments: TrainingEnrollment[];
  skillsGaps: SkillsGapAnalysis[];
  talentAssessments: TalentAssessment[];
  successionPlans: SuccessionPlan[];
  retentionRecords: RetentionObservationRecord[];
  costPlan: WorkforceCostPlan;
  forecastAssumptions: WorkforceForecastAssumptions;
  scenarios: WorkforceScenario[];
}









